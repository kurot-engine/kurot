import { afterEach, describe, expect, it, vi } from 'vitest';
import { BitmapData } from '../src/kurot/display/texture/BitmapData.js';
import { VideoFrames } from '../src/kurot/media/VideoFrames.js';

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
});

function fallback(counter: 'quality' | 'decoded' | 'time') {
	const video = document.createElement('video');
	const counters = { totalVideoFrames: 1, droppedVideoFrames: 0 };
	let currentTime = 0;
	Object.defineProperties(video, {
		requestVideoFrameCallback: { value: undefined },
		getVideoPlaybackQuality: { value: counter === 'quality' ? () => counters : undefined },
		webkitDecodedFrameCount: { get: () => counter === 'decoded' ? counters.totalVideoFrames : undefined },
		currentTime: { get: () => currentTime },
		readyState: { value: 4 },
	});
	const data = new BitmapData(video);
	const clock = new VideoFrames(video, data);
	let next: FrameRequestCallback;
	vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => {
		next = fn;
		return 0;
	});
	vi.stubGlobal('cancelAnimationFrame', vi.fn());
	clock.start();
	return { counter, video, counters, data, clock, tick(time: number): void {
		currentTime = time;
		next(time * 1000);
	} };
}

describe('Video playback revisions', () => {
	it.each(['quality', 'decoded'] as const)('polls %s at 120 Hz without treating every tick as video', counter => {
		const { clock, tick, counters, data } = fallback(counter);
		for (let i = 1; i <= 120; i++) {
			if (i % 4 === 0) {
				counters.totalVideoFrames++;
			}
			tick(i / 120);
		}
		expect(data.contentVersion).toBe(30);
		tick(0.01);
		expect(data.contentVersion).toBe(31);
		clock.stop();
		tick(0);
		expect(data.contentVersion).toBe(31);
		expect(cancelAnimationFrame).toHaveBeenCalledWith(0);
		clock.dispose();
	});

	it('excludes dropped frames, handles counter resets and observes a paused seek exactly once', () => {
		const { video, clock, counters, tick, data } = fallback('quality');
		counters.totalVideoFrames = 3;
		counters.droppedVideoFrames = 2;
		tick(1);
		expect(data.contentVersion).toBe(0);
		counters.totalVideoFrames = 5;
		tick(2);
		counters.totalVideoFrames = 1;
		counters.droppedVideoFrames = 0;
		tick(3);
		expect(data.contentVersion).toBe(2);
		clock.stop();
		video.dispatchEvent(new Event('seeked'));
		clock.start();
		tick(3);
		expect(data.contentVersion).toBe(3);
		clock.dispose();
		video.dispatchEvent(new Event('seeked'));
		expect(data.contentVersion).toBe(3);
	});

	it('estimates by changed media time only if no frame counter is available', () => {
		const { tick, data, clock } = fallback('time');
		for (const time of [0, 0, 0.3, 0.3, 0.3, 0.6]) {
			tick(time);
		}
		expect(data.contentVersion).toBe(2);
		clock.dispose();
	});

	it('ignores callbacks queued before a pause, restart or disposal', () => {
		const video = document.createElement('video');
		const callbacks: Array<() => void> = [];
		Object.assign(video, {
			requestVideoFrameCallback: (fn: () => void) => callbacks.push(fn),
			cancelVideoFrameCallback: vi.fn(),
		});
		const data = new BitmapData(video);
		const clock = new VideoFrames(video, data);
		clock.start();
		clock.stop();
		clock.start();
		callbacks[0]();
		callbacks[1]();
		clock.dispose();
		callbacks[2]();
		expect(callbacks).toHaveLength(3);
		expect(data.contentVersion).toBe(1);
	});
});
