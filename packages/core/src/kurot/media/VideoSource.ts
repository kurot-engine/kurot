import { BitmapData } from '../display/texture/BitmapData.js';
import { Texture } from '../display/texture/Texture.js';
import { videoOptions } from './video-options.js';
import type { VideoSourceOptions, VideoSourceState } from './video-options.js';
import { VideoFrames } from './VideoFrames.js';
import { observeVideoPage } from './video-page.js';

/**
 * One independently controlled inline video and its borrowed texture.
 * Detach all views before disposal. See docs/video-playback.md.
 */
export class VideoSource {
	private readonly _video: HTMLVideoElement;
	private readonly _options: VideoSourceOptions;
	private _packed?: 'auto' | 'cpu';
	private readonly _unwatch: () => void;
	private _texture?: Texture;
	private _frames?: VideoFrames;
	private _state: VideoSourceState = 'loading';
	private _error?: Error | MediaError;
	private _hidden = false;
	private _timer?: number;
	private _wanted = false;
	private _started = false;
	private _pending?: (success: boolean) => void;

	/**
	 * Preloads a clip without starting playback.
	 */
	public constructor(options: VideoSourceOptions) {
		const config = this._options = videoOptions(options);
		this._packed = config.packedAlpha;
		const video = this._video = document.createElement('video');
		video.playsInline = true;
		video.loop = config.loop ?? false;
		video.defaultMuted = video.muted = config.muted ?? true;
		video.preload = 'auto';
		video.crossOrigin = 'anonymous';
		this.updateListeners('addEventListener');
		this._unwatch = observeVideoPage(this.visibility);
		video.src = config.url;
	}

	/**
	 * Shared, source-owned texture. Undefined before the first image or after disposal.
	 */
	public get texture(): Texture | undefined {
		return this._texture;
	}

	/**
	 * Current playback state. Check texture separately for the last usable image.
	 */
	public get state(): VideoSourceState {
		return this._state;
	}

	/**
	 * Most recent blocking or terminal error, cleared on retry.
	 */
	public get error(): Error | MediaError | undefined {
		return this._error;
	}

	/**
	 * Media position in seconds. Seeking also refreshes a paused texture.
	 */
	public get position(): number {
		return this._video.currentTime;
	}

	public set position(seconds: number) {
		if (!Number.isFinite(seconds) || seconds < 0) {
			throw new RangeError('Expected a nonnegative media position.');
		}
		if (!this.terminal) {
			this._video.currentTime = seconds;
		}
	}

	/**
	 * Positive playback speed, subject to browser limits. Defaults to one.
	 */
	public get playbackRate(): number {
		return this._video.playbackRate;
	}

	public set playbackRate(rate: number) {
		if (!Number.isFinite(rate) || rate <= 0) {
			throw new RangeError('Expected a positive playback rate.');
		}
		if (!this.terminal) {
			this._video.playbackRate = rate;
		}
	}

	/**
	 * Starts or retries playback. Resolves true when both playback and the first
	 * image are ready. Rejection, cancellation or page suspension resolves false.
	 */
	public play(): Promise<boolean> {
		if (this.terminal) {
			return Promise.resolve(false);
		}
		this._wanted = true;
		this._error = undefined;
		if (this._hidden) {
			this._state = 'paused';
			return Promise.resolve(false);
		}
		if (this._state === 'playing' && !this._video.paused) {
			return Promise.resolve(true);
		}
		this.settle(false);
		this._state = 'loading';
		this._started = false;
		return new Promise(resolve => {
			// A previous play promise may settle after a pause, a retry or disposal.
			this._pending = resolve;
			if (this._options.startTimeout) {
				this._timer = window.setTimeout(() => {
					if (resolve === this._pending) {
						this._error = new Error('Video playback timed out.');
						this.stop('failed');
					}
				}, this._options.startTimeout);
			}
			void this.start(resolve);
		});
	}

	/**
	 * Stops the clock while keeping its last image. Page restoration respects this pause.
	 */
	public pause(): void {
		if (!this.terminal) {
			this._wanted = false;
			this.stop('paused');
		}
	}

	/**
	 * Continues at the current media position, including retries from a user gesture.
	 */
	public resume(): Promise<boolean> {
		return this.play();
	}

	/**
	 * Switches packed composition in place. Existing views keep their page and clock.
	 */
	public setPackedMode(mode: 'auto' | 'cpu'): void {
		if (!this._packed) {
			throw new Error('This clip does not use packed alpha.');
		}
		if (this._packed !== mode && !this.terminal) {
			this._texture?.bitmapData?.$setPackedMode(mode);
			this._packed = mode;
		}
	}

	/**
	 * Cancels callbacks, releases the owned texture and unloads the element once.
	 */
	public dispose(): void {
		if (this._state === 'disposed') {
			return;
		}
		this._unwatch();
		const video = this._video;
		this.updateListeners('removeEventListener');
		this.stop('disposed');
		const texture = this._texture;
		this._texture = undefined;
		try {
			try {
				this._frames?.dispose();
			} finally {
				this._frames = undefined;
				if (texture?.bitmapData) {
					// The element belongs to this source, even when an upload disposer throws.
					texture.bitmapData.source = undefined;
					texture.dispose();
				}
			}
		} finally {
			video.removeAttribute('src');
			video.load();
		}
	}

	private get terminal(): boolean {
		return this._state === 'disposed' || this._state === 'failed';
	}

	private updateListeners(method: 'addEventListener' | 'removeEventListener'): void {
		const video = this._video;
		video[method]('loadeddata', this.onReady);
		video[method]('canplay', this.onReady);
		video[method]('waiting', this.onWaiting);
		video[method]('playing', this.onReady);
		video[method]('ended', this.onEnded);
		video[method]('error', this.onError);
	}

	private async start(attempt: (success: boolean) => void): Promise<void> {
		try {
			await this._video.play();
		} catch (cause) {
			if (attempt === this._pending) {
				this._error = cause instanceof Error ? cause : new Error('Video playback rejected.', { cause });
				const name = this._error.name;
				this.stop(name === 'NotAllowedError' ? 'blocked' : name === 'AbortError' ? 'paused' : 'failed');
			}
			return;
		}
		if (attempt === this._pending) {
			this._started = true;
			this.onReady();
		}
	}

	private settle(success: boolean): void {
		if (this._timer !== undefined) {
			window.clearTimeout(this._timer);
			this._timer = undefined;
		}
		this._pending?.(success);
		this._pending = undefined;
	}

	private stop(state: VideoSourceState): void {
		this._state = state;
		this._started = false;
		this.settle(false);
		this._frames?.stop();
		this._video.pause();
	}

	private visibility = (hidden: boolean): void => {
		this._hidden = hidden;
		if (!this._wanted || this.terminal || this._state === 'blocked') {
			return;
		}
		if (hidden) {
			this.stop('paused');
		} else {
			void this.play();
		}
	};

	private onReady = (): void => {
		const video = this._video;
		if (this.terminal || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
			return;
		}
		if (!this._texture) {
			if (this._packed && video.videoHeight % 2 !== 0) {
				this._error = new RangeError('Packed alpha requires two equal planes.');
				this.stop('failed');
				return;
			}
			const data = this._packed ? BitmapData.fromPackedVideo(video, this._packed) : new BitmapData(video);
			if (!this._packed) {
				data.width = video.videoWidth;
				data.height = video.videoHeight;
				data.videoSampling = this._options.videoSampling ?? 'linear';
			}
			this._texture = new Texture();
			this._texture.setBitmapData(data);
			this._frames = new VideoFrames(video, data, this._options);
		}
		if (this._started) {
			this._state = 'playing';
			this._frames?.start();
			this.settle(true);
		} else if (!this._pending && this._state === 'loading') {
			this._state = 'ready';
		}
	};

	private onWaiting = (): void => {
		if (this._state === 'playing') {
			this._state = 'buffering';
			this._frames?.stop();
		}
	};

	private onEnded = (): void => {
		if (this._wanted && !this.terminal && !this._hidden) {
			this._wanted = false;
			this.stop('ended');
		}
	};

	private onError = (): void => {
		this._error = this._video.error ?? new Error('Video failed to load.');
		this.stop('failed');
	};
}
