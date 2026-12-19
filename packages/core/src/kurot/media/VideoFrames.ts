import { BitmapData } from '../display/texture/BitmapData.js';

/**
 * One invalidation clock per source. VideoSource opts into stall recovery.
 * A manually wrapped BitmapData never installs another clock.
 */
export class VideoFrames {
	private _cancel?: () => void;
	private _lastFrame?: number;
	private _lastTime: number = 0;

	public constructor(
		private readonly _video: HTMLVideoElement,
		private readonly _data: BitmapData,
		private readonly _recovery?: { readonly frameRate?: number },
	) {
		this._lastTime = _video.currentTime;
		if (_recovery || typeof _video.requestVideoFrameCallback !== 'function') {
			this._lastFrame = this.frameNumber();
		}
		_video.addEventListener('seeked', this.onSeeked);
	}

	public start(): void {
		if (this._cancel) {
			return;
		}
		const video = this._video;
		// A cancelled callback can already have been queued. Each play
		// interval has its own identity, including a pause followed by play.
		if (typeof video.requestVideoFrameCallback === 'function') {
			// Healthy callbacks only need a low-frequency watchdog. Poll at display
			// cadence during a gap and stop as soon as presentation resumes.
			let last = this._recovery ? performance.now() : 0;
			let fallback: number | undefined;
			let sampled = false;
			const recover = (): void => {
				if (this._cancel === stop && performance.now() - last >= 200) {
					// A stopped media clock cannot produce a new picture.
					if (video.currentTime !== this._lastTime) {
						sampled = this.poll() || sampled;
					}
					fallback = requestAnimationFrame(recover);
				}
			};
			const watch = this._recovery && window.setInterval(() => {
				if (fallback === undefined) {
					recover();
				}
			}, 100);
			const next: VideoFrameRequestCallback = (_, metadata) => {
				if (this._cancel !== stop) {
					return;
				}
				if (fallback !== undefined) {
					cancelAnimationFrame(fallback);
					fallback = undefined;
				}
				if (this._recovery) {
					last = performance.now();
				}
				const time = metadata?.mediaTime ?? video.currentTime;
				if (!sampled || this.changedTime(time)) {
					BitmapData.invalidate(this._data);
				}
				sampled = false;
				this._lastTime = time;
				id = video.requestVideoFrameCallback(next);
			};
			const stop = (): void => {
				video.cancelVideoFrameCallback(id);
				if (watch !== undefined) {
					window.clearInterval(watch);
				}
				if (fallback !== undefined) {
					cancelAnimationFrame(fallback);
				}
			};
			let id = video.requestVideoFrameCallback(next);
			this._cancel = stop;
		} else {
			const poll = (): void => {
				if (this._cancel === stop) {
					this.poll();
					id = requestAnimationFrame(poll);
				}
			};
			const stop = (): void => cancelAnimationFrame(id);
			let id = requestAnimationFrame(poll);
			this._cancel = stop;
		}
	}

	public stop(): void {
		const cancel = this._cancel;
		this._cancel = undefined;
		cancel?.();
	}

	public dispose(): void {
		this.stop();
		this._video.removeEventListener('seeked', this.onSeeked);
		this._data.$releaseTextureUpload();
	}

	// Playback counters may run ahead of presentation. Media time alone is
	// only an estimate when the browser exposes neither callbacks nor counts.
	private frameNumber(): number | undefined {
		const q = this._video.getVideoPlaybackQuality?.();
		if (q && q.totalVideoFrames > 0 && q.droppedVideoFrames <= q.totalVideoFrames) {
			return q.totalVideoFrames - q.droppedVideoFrames;
		}
		const decoded: unknown = Reflect.get(this._video, 'webkitDecodedFrameCount');
		return typeof decoded === 'number' && decoded > 0 ? decoded : undefined;
	}

	private changedTime(time: number): boolean {
		const fps = this._recovery?.frameRate;
		return fps ? Math.floor(time * fps) !== Math.floor(this._lastTime * fps) : time !== this._lastTime;
	}

	private poll(): boolean {
		const video = this._video;
		if (video.seeking || video.readyState < 2) {
			return false;
		}
		const time = video.currentTime;
		const frame = this._recovery?.frameRate ? undefined : this.frameNumber();
		const changed = time < this._lastTime || (frame === undefined ? this.changedTime(time) : frame !== this._lastFrame);
		if (changed) {
			BitmapData.invalidate(this._data);
		}
		this._lastFrame = frame;
		this._lastTime = time;
		return changed;
	}

	private onSeeked = (): void => {
		if (!this._cancel || typeof this._video.requestVideoFrameCallback !== 'function') {
			this._lastFrame = this.frameNumber();
			this._lastTime = this._video.currentTime;
			BitmapData.invalidate(this._data);
		}
	};
}
