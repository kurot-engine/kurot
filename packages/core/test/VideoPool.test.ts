import { afterEach, expect, it, vi } from 'vitest';
import { VideoPool } from '../src/index.js';
import { decoder } from './video-element.js';

const options = { url: 'symbol.webm', loop: true };

afterEach(() => {
	vi.restoreAllMocks();
	vi.useRealTimers();
});

it('shares a clock for 30 leases and closes only after the last release', async () => {
	const pool = new VideoPool();
	const clip = decoder();
	const leases = Array.from({ length: 30 }, () => pool.acquire('symbol', options));
	clip.ready();
	await Promise.resolve();
	expect(clip.play).toHaveBeenCalledOnce();
	expect(leases[0].state).toBe('playing');
	const texture = leases[0].texture;
	expect(texture).toBeDefined();
	expect(leases.every(lease => lease.texture === texture)).toBe(true);
	expect(clip.callbacks.size).toBe(1);
	for (const lease of leases.slice(1)) {
		lease.release();
		lease.release();
		expect(lease.texture).toBeUndefined();
	}
	expect(clip.load).not.toHaveBeenCalled();
	expect(leases[0].texture).toBe(texture);
	leases[0].release();
	expect(clip.load).toHaveBeenCalledOnce();
	expect(pool.stats).toMatchObject({ active: 0, idle: 0, created: 1, peak: 1 });
	pool.dispose();
});

it('does not merge independent clocks or conflicting variants under a live key', async () => {
	const pool = new VideoPool();
	const left = decoder();
	const a = pool.acquire('left', options);
	const right = decoder();
	const b = pool.acquire('right', options);
	left.ready();
	right.ready();
	await Promise.resolve();
	expect(a.texture).not.toBe(b.texture);
	expect(() => pool.acquire('left', { ...options, url: 'new.webm' })).toThrow();
	expect(() => pool.acquire('left', { ...options, packedAlpha: 'cpu' })).toThrow();
	expect(() => pool.acquire('left', { ...options, muted: false })).toThrow();
	a.release();
	expect(right.video.paused).toBe(false);
	pool.dispose();
	expect(b.state).toBe('disposed');
	b.release();
	expect(right.load).toHaveBeenCalledOnce();
	expect(() => pool.acquire('a', options)).toThrow();
});

it('resumes parked frames and expires idle sources without another render', async () => {
	vi.useFakeTimers();
	const pool = new VideoPool({ maxIdle: 2, idleTimeout: 1600 });
	const clip = decoder();
	const first = pool.acquire('icon', options);
	clip.ready();
	await Promise.resolve();
	const image = first.texture;
	first.release();
	expect(clip.video.paused).toBe(true);
	expect(clip.callbacks.size).toBe(0);
	expect(pool.stats.idle).toBe(1);
	vi.advanceTimersByTime(1599);
	const next = pool.acquire('icon', options);
	await Promise.resolve();
	expect(next.texture).toBe(image);
	expect(clip.play).toHaveBeenCalledTimes(2);
	vi.advanceTimersByTime(1);
	expect(clip.load).not.toHaveBeenCalled();
	next.release();
	vi.advanceTimersByTime(1600);
	expect(pool.stats).toEqual({ active: 0, idle: 0, created: 1, reused: 1, peak: 1 });
	expect(clip.load).toHaveBeenCalledOnce();
	pool.dispose();
});

it('evicts oldest idle sources, discards incompatible parked variants and permits flushing', async () => {
	vi.useFakeTimers();
	const pool = new VideoPool({ maxIdle: 1, idleTimeout: 500 });
	const first = decoder();
	const a = pool.acquire('a', options);
	const second = decoder();
	const b = pool.acquire('b', options);
	first.ready();
	second.ready();
	await Promise.resolve();
	a.release();
	b.release();
	expect(first.load).toHaveBeenCalledOnce();
	expect(second.load).not.toHaveBeenCalled();
	const last = decoder();
	const c = pool.acquire('b', { ...options, url: 'other.webm' });
	expect(second.load).toHaveBeenCalledOnce();
	last.ready();
	await Promise.resolve();
	c.release();
	pool.clearIdle();
	expect(last.load).toHaveBeenCalledOnce();
	expect(pool.stats).toMatchObject({ created: 3, idle: 0, peak: 2 });
	pool.dispose();
	expect(vi.getTimerCount()).toBe(0);
});

it('keeps group pause independent and does not park blocked, pending or hidden videos', async () => {
	const pool = new VideoPool({ maxIdle: 1, idleTimeout: 500 });
	const blocked = decoder();
	blocked.play.mockRejectedValueOnce(new DOMException('Tap', 'NotAllowedError'));
	const a = pool.acquire('a', options);
	await Promise.resolve();
	expect(a.state).toBe('blocked');
	a.release();
	expect(blocked.load).toHaveBeenCalledOnce();
	const pending = decoder();
	pool.acquire('b', options).release();
	expect(pending.load).toHaveBeenCalledOnce();
	const clip = decoder();
	const c = pool.acquire('c', options);
	clip.ready();
	await Promise.resolve();
	c.release();
	window.dispatchEvent(new Event('pagehide'));
	expect(clip.load).toHaveBeenCalledOnce();
	window.dispatchEvent(new Event('pageshow'));
	pool.pause();
	const next = decoder();
	const d = pool.acquire('d', options);
	next.ready();
	expect(next.play).not.toHaveBeenCalled();
	pool.resume();
	await Promise.resolve();
	expect(d.state).toBe('playing');
	pool.pause();
	d.release();
	expect(next.load).toHaveBeenCalledOnce();
	pool.dispose();
});

it('rejects invalid retention windows and keeps default retention off', () => {
	for (const options of [{ maxIdle: -1 }, { maxIdle: 1.2 }, { idleTimeout: Infinity }, { idleTimeout: -1 }]) {
		expect(() => new VideoPool(options)).toThrow(RangeError);
	}
});

it('retires expired entries even when the host has not delivered its timer', async () => {
	const now = vi.spyOn(performance, 'now').mockReturnValue(100);
	const pool = new VideoPool({ maxIdle: 2, idleTimeout: 100 });
	const original = decoder();
	const a = pool.acquire('icon', options);
	original.ready();
	await Promise.resolve();
	a.release();
	now.mockReturnValue(200);
	const replacement = decoder();
	const b = pool.acquire('icon', options);
	expect(original.load).toHaveBeenCalledOnce();
	expect(replacement.play).toHaveBeenCalledOnce();
	expect(pool.stats.reused).toBe(0);
	b.release();
	pool.dispose();
});

it('retries blocked clocks, keeps ended clips stopped and changes packed mode for every view', async () => {
	const pool = new VideoPool();
	const clip = decoder();
	clip.play.mockRejectedValueOnce(new DOMException('Tap', 'NotAllowedError'));
	const a = pool.acquire('packed', { url: 'page.mp4', packedAlpha: 'auto' });
	clip.ready();
	await Promise.resolve();
	expect(a.state).toBe('blocked');
	pool.resume();
	await Promise.resolve();
	pool.setPackedMode('packed', 'cpu');
	const b = pool.acquire('packed', { url: 'page.mp4', packedAlpha: 'cpu' });
	expect(a.texture).toBe(b.texture);
	expect(b.texture?.bitmapData?.$packedVideo?.mode).toBe('cpu');
	expect(clip.callbacks.size).toBe(1);
	clip.video.dispatchEvent(new Event('ended'));
	pool.pause();
	pool.resume();
	expect(clip.play).toHaveBeenCalledTimes(2);
	expect(b.state).toBe('ended');
	pool.dispose();
	expect(a.texture).toBeUndefined();
	expect(b.texture).toBeUndefined();
});

it('finishes releasing other clocks when a GPU disposer fails', async () => {
	const pool = new VideoPool();
	const a = decoder();
	const first = pool.acquire('one', options);
	const b = decoder();
	pool.acquire('two', options);
	a.ready();
	b.ready();
	await Promise.resolve();
	const data = first.texture!.bitmapData!;
	data.$setTextureDisposer(() => {
		throw new Error('release failed');
	}, {});
	const otherContext = vi.fn();
	data.$setTextureDisposer(otherContext, {});
	expect(() => pool.dispose()).toThrow(AggregateError);
	expect(otherContext).toHaveBeenCalledOnce();
	expect(data.source).toBeUndefined();
	expect(b.load).toHaveBeenCalledOnce();
	expect(pool.stats.active).toBe(0);
	pool.dispose();
});

it('defers acquisitions between pagehide and pageshow even before visibilitychange', async () => {
	const pool = new VideoPool();
	window.dispatchEvent(new Event('pagehide'));
	const clip = decoder();
	const lease = pool.acquire('late', options);
	clip.ready();
	expect(clip.play).not.toHaveBeenCalled();
	window.dispatchEvent(new Event('pageshow'));
	await Promise.resolve();
	expect(lease.state).toBe('playing');
	pool.dispose();
});
