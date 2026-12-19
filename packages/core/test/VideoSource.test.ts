import { afterEach, expect, it, vi } from 'vitest';
import { VideoSource } from '../src/index.js';
import { decoder } from './video-element.js';

afterEach(() => {
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
	vi.useRealTimers();
});

it('waits for playback and the first usable image, then drives one reusable texture', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'resource/loop.webm', loop: true, videoSampling: 'prefilter' });
	const started = source.play();
	expect(source.texture).toBeUndefined();
	clip.ready();
	expect(await started).toBe(true);
	const texture = source.texture!;
	const data = texture.bitmapData!;
	expect([texture.textureWidth, texture.textureHeight, data.videoSampling]).toEqual([256, 128, 'prefilter']);
	const revision = data.contentVersion;
	clip.frame(0.1);
	expect(data.contentVersion).toBe(revision + 1);
	expect(source.texture).toBe(texture);
	source.pause();
	expect(clip.callbacks.size).toBe(0);
	expect(await source.resume()).toBe(true);
	expect(clip.callbacks.size).toBe(1);
	source.dispose();
	source.dispose();
	expect(clip.load).toHaveBeenCalledOnce();
	expect(clip.video.hasAttribute('src')).toBe(false);
	expect(clip.callbacks.size).toBe(0);
	expect(data.source).toBeUndefined();
});

it('settles superseded requests and ignores an old rejection after a later play succeeds', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'loop.webm' });
	let rejectFirst!: (error: Error) => void;
	clip.play.mockImplementationOnce(() => new Promise<void>((_, reject) => {
		rejectFirst = reject;
	}));
	const first = source.play();
	const next = source.resume();
	await Promise.resolve();
	expect(source.state).toBe('loading');
	clip.ready();
	expect(await next).toBe(true);
	rejectFirst(new DOMException('Late', 'NotAllowedError'));
	expect(await first).toBe(false);
	expect(source.state).toBe('playing');
	expect(source.error).toBeUndefined();
	source.dispose();
});

it('distinguishes user gesture blocking from failure and cancels pending work on close', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'loop.webm' });
	clip.play.mockRejectedValueOnce(new DOMException('Gesture', 'NotAllowedError'));
	expect(await source.play()).toBe(false);
	expect(source.state).toBe('blocked');
	clip.ready();
	expect(await source.resume()).toBe(true);
	clip.video.dispatchEvent(new Event('ended'));
	expect(source.state).toBe('ended');
	const pending = source.play();
	source.dispose();
	clip.ready();
	expect(await pending).toBe(false);
	expect(source.state).toBe('disposed');
	expect(source.texture).toBeUndefined();
	expect(await source.play()).toBe(false);
});

it('keeps a paused source paused on page restore and restarts only wanted playback', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'loop.webm' });
	clip.ready();
	await source.play();
	window.dispatchEvent(new Event('pagehide'));
	expect(clip.video.paused).toBe(true);
	expect(clip.callbacks.size).toBe(0);
	window.dispatchEvent(new Event('pageshow'));
	await Promise.resolve();
	expect(clip.play).toHaveBeenCalledTimes(2);
	window.dispatchEvent(new Event('pagehide'));
	source.pause();
	window.dispatchEvent(new Event('pageshow'));
	expect(clip.play).toHaveBeenCalledTimes(2);
	source.dispose();
});

it('terminates a pending attempt on decode failure and cancels all frame work', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'bad.webm' });
	const pending = source.play();
	clip.video.dispatchEvent(new Event('error'));
	expect(await pending).toBe(false);
	expect(source.state).toBe('failed');
	expect(source.error).toBeDefined();
	clip.ready();
	expect(source.texture).toBeUndefined();
	expect(clip.callbacks.size).toBe(0);
	source.dispose();
});

it('changes packed composition without replacing the video, clock or sheet data', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'packed.mp4', packedAlpha: 'auto' });
	clip.ready();
	await source.play();
	const texture = source.texture!;
	const data = texture.bitmapData!;
	expect(texture.textureHeight).toBe(64);
	const release = vi.fn();
	data.$setTextureDisposer(release, {});
	source.setPackedMode('cpu');
	expect(release).toHaveBeenCalledOnce();
	expect(source.texture).toBe(texture);
	expect(texture.bitmapData).toBe(data);
	expect(data.source).toBe(clip.video);
	expect(data.$packedVideo?.mode).toBe('cpu');
	expect(clip.play).toHaveBeenCalledOnce();
	expect(clip.callbacks.size).toBe(1);
	expect(clip.video.src).toBe('packed.mp4');
	source.dispose();
});

it('observes paused seeks, validates speed and rejects invalid packed options', async () => {
	expect(() => new VideoSource({ url: 'pack', packedAlpha: 'auto', videoSampling: 'prefilter' })).toThrow();
	const clip = decoder();
	const source = new VideoSource({ url: 'url' });
	clip.ready();
	const data = source.texture!.bitmapData!;
	const revision = data.contentVersion;
	source.position = 2;
	clip.video.dispatchEvent(new Event('seeked'));
	expect(source.position).toBe(2);
	expect(data.contentVersion).toBe(revision + 1);
	source.playbackRate = 1.5;
	expect(clip.video.playbackRate).toBe(1.5);
	expect(() => { source.playbackRate = 0; }).toThrow();
	expect(() => source.setPackedMode('cpu')).toThrow();
	source.dispose();
});

it('recovers a stalled frame callback and avoids double-counting the recovered picture', async () => {
	vi.useFakeTimers();
	const clip = decoder();
	const source = new VideoSource({ url: 'url', frameRate: 30 });
	clip.ready();
	await source.play();
	const data = source.texture!.bitmapData!;
	clip.frame(0.1);
	const revision = data.contentVersion;
	clip.video.currentTime = 0.2;
	vi.advanceTimersByTime(400);
	expect(data.contentVersion).toBe(revision + 1);
	clip.frame(0.2);
	expect(data.contentVersion).toBe(revision + 1);
	clip.frame(0.3);
	expect(data.contentVersion).toBe(revision + 2);
	source.pause();
	clip.video.currentTime = 1;
	vi.advanceTimersByTime(500);
	expect(data.contentVersion).toBe(revision + 2);
	source.dispose();
	expect(vi.getTimerCount()).toBe(0);
});

it('uses fixed-rate estimates at high host cadence when callbacks are absent', async () => {
	const clip = decoder();
	Object.defineProperty(clip.video, 'requestVideoFrameCallback', { value: undefined });
	let next!: FrameRequestCallback;
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		next = callback;
		return 0;
	});
	vi.stubGlobal('cancelAnimationFrame', vi.fn());
	const source = new VideoSource({ url: 'url', frameRate: 30 });
	clip.ready();
	await source.play();
	const data = source.texture!.bitmapData!;
	const revision = data.contentVersion;
	for (let i = 1; i <= 120; i++) {
		clip.video.currentTime = i / 120;
		next(i * 1000 / 120);
	}
	expect(data.contentVersion - revision).toBe(30);
	source.dispose();
});

it('keeps late fulfillment from restarting paused playback and honors release URLs', async () => {
	document.head.innerHTML = '<base href="/game/"><meta name="kurot-resource-version" content="123">';
	try {
		const clip = decoder();
		const source = new VideoSource({ url: 'resource/loop.webm?quality=1#t=1' });
		expect(clip.video.src).toBe(window.location.origin + '/game/resource/loop.webm?quality=1&v=123#t=1');
		let finish!: () => void;
		clip.play.mockImplementationOnce(() => new Promise<void>(resolve => {
			finish = resolve;
		}));
		const pending = source.play();
		source.pause();
		expect(await pending).toBe(false);
		finish();
		clip.ready();
		await Promise.resolve();
		expect(clip.callbacks.size).toBe(0);
		expect(source.state).toBe('paused');
		source.dispose();
	} finally {
		document.head.innerHTML = '';
	}
});

it('requires both page visibility and application intent before waking a suspended source', async () => {
	const visible = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
	const clip = decoder();
	const source = new VideoSource({ url: 'url' });
	expect(await source.play()).toBe(false);
	clip.ready();
	window.dispatchEvent(new Event('pagehide'));
	visible.mockReturnValue(false);
	document.dispatchEvent(new Event('visibilitychange'));
	expect(clip.play).not.toHaveBeenCalled();
	window.dispatchEvent(new Event('pageshow'));
	await Promise.resolve();
	expect(source.state).toBe('playing');
	source.dispose();
	document.dispatchEvent(new Event('visibilitychange'));
	expect(clip.play).toHaveBeenCalledOnce();
});

it('limits a stalled startup when a timeout is configured', async () => {
	vi.useFakeTimers();
	const clip = decoder();
	const source = new VideoSource({ url: 'url', startTimeout: 500 });
	clip.play.mockImplementationOnce(() => new Promise<void>(() => {}));
	const pending = source.play();
	vi.advanceTimersByTime(500);
	expect(source.state).toBe('failed');
	expect(source.error?.message).toContain('timed out');
	expect(await pending).toBe(false);
	source.dispose();
	expect(vi.getTimerCount()).toBe(0);
});

it('resumes clock updates after waiting without starting a second play attempt', async () => {
	const clip = decoder();
	const source = new VideoSource({ url: 'url' });
	clip.ready();
	await source.play();
	const page = source.texture;
	clip.video.dispatchEvent(new Event('waiting'));
	expect(source.state).toBe('buffering');
	expect(source.texture).toBe(page);
	expect(clip.callbacks.size).toBe(0);
	clip.video.dispatchEvent(new Event('playing'));
	expect(clip.callbacks.size).toBe(1);
	expect(clip.play).toHaveBeenCalledOnce();
	source.pause();
	clip.video.dispatchEvent(new Event('playing'));
	expect(clip.callbacks.size).toBe(0);
	source.dispose();
});
