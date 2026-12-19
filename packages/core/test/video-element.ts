import { vi } from 'vitest';

// Only replace the browser decoder. Exercise real DOM events, textures and clocks.
export function decoder() {
	const video = document.createElement('video');
	let paused = true;
	let ready = 0;
	let time = 0;
	let id = 0;
	const callbacks = new Map<number, VideoFrameRequestCallback>();
	const play = vi.fn(async () => {
		paused = false;
	});
	const pause = vi.fn(() => {
		paused = true;
	});
	const load = vi.fn();
	Object.defineProperties(video, {
		paused: { get: () => paused },
		currentTime: { get: () => time, set: (value: number) => { time = value; } },
		readyState: { get: () => ready },
		videoWidth: { value: 256 },
		videoHeight: { value: 128 },
		src: { get: () => video.getAttribute('src'), set: (url: string) => video.setAttribute('src', url) },
		play: { value: play },
		pause: { value: pause },
		load: { value: load },
		requestVideoFrameCallback: { configurable: true, value: (fn: VideoFrameRequestCallback) => {
			callbacks.set(++id, fn);
			return id;
		} },
		cancelVideoFrameCallback: { value: (key: number) => callbacks.delete(key) },
	});
	vi.spyOn(document, 'createElement').mockReturnValueOnce(video);
	return {
		video, play, pause, load, callbacks,
		ready(): void {
			ready = 4;
			video.dispatchEvent(new Event('loadeddata'));
		},
		frame(seconds: number): void {
			time = seconds;
			for (const [key, cb] of [...callbacks]) {
				callbacks.delete(key);
				cb(performance.now(), { mediaTime: seconds } as VideoFrameCallbackMetadata);
			}
		},
	};
}
