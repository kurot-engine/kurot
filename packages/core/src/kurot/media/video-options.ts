import type { BitmapData } from '../display/texture/BitmapData.js';
import { resolveResourceUrl } from '../net/resource-url.js';

/**
 * Settings for one inline playback clock. The source owns its video element.
 */
export interface VideoSourceOptions {
	/**
	 * Media URL, resolved with the current release resource version.
	 */
	readonly url: string;
	/**
	 * Repeat the clip. Defaults to false.
	 */
	readonly loop?: boolean;
	/**
	 * Optional fixed frame rate for time-based fallback. Omit for variable-rate media.
	 */
	readonly frameRate?: number;
	/**
	 * Maximum wait in milliseconds for each play attempt. Zero (default) leaves timing to the browser.
	 */
	readonly startTimeout?: number;
	/**
	 * Mute audio. Defaults to true for inline playback.
	 */
	readonly muted?: boolean;
	/**
	 * Defaults to linear. Only standalone, unpacked frames support prefilter.
	 */
	readonly videoSampling?: BitmapData['videoSampling'];
	/**
	 * Opt into stacked RGB and red-channel opacity planes. Omit for ordinary video.
	 */
	readonly packedAlpha?: 'auto' | 'cpu';
}

/**
 * A blocked source can retry in a user gesture. Failed and disposed sources are terminal.
 */
export type VideoSourceState = 'loading' | 'ready' | 'playing' | 'buffering' | 'paused' | 'blocked' | 'ended' | 'failed' | 'disposed';

export function videoOptions(options: VideoSourceOptions): VideoSourceOptions {
	if (!options.url.trim()) {
		throw new TypeError('VideoSource requires a URL.');
	}
	if (options.frameRate !== undefined && (!Number.isFinite(options.frameRate) || options.frameRate <= 0)) {
		throw new RangeError('Expected a positive video frame rate.');
	}
	const timeout = options.startTimeout ?? 0;
	if (!Number.isFinite(timeout) || timeout < 0 || timeout > 2147483647) {
		throw new RangeError('Invalid video start timeout.');
	}
	if (options.packedAlpha && options.videoSampling === 'prefilter') {
		throw new TypeError('Packed alpha requires linear sampling.');
	}
	return {
		url: resolveResourceUrl(options.url),
		frameRate: options.frameRate,
		startTimeout: timeout,
		loop: options.loop ?? false,
		muted: options.muted ?? true,
		videoSampling: options.videoSampling ?? 'linear',
		packedAlpha: options.packedAlpha,
	};
}
