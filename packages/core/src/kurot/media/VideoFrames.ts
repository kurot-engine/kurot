import { BitmapData } from '../display/texture/BitmapData.js';

/**
 * One invalidation clock per Video. The element and playback lifecycle stay
 * with Video. A manually wrapped BitmapData never installs another clock.
 */
export class VideoFrames {
	private _cancel?: () => void;
	private _lastFrame?: number;
	private _lastTime: number = 0;

	public constructor(private readonly _video: HTMLVideoElement, private readonly _data: BitmapData) {
		this._lastTime = _video.currentTime;
		if (typeof _video.requestVideoFrameCallback !== 'function') {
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
			const next = (): void => {
				if (this._cancel === stop) {
					BitmapData.invalidate(this._data);
					id = video.requestVideoFrameCallback(next);
				}
			};
			const stop = (): void => video.cancelVideoFrameCallback(id);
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

	private poll(): void {
		const video = this._video;
		if (video.seeking || video.readyState < 2) {
			return;
		}
		const frame = this.frameNumber();
		const time = video.currentTime;
		if (time < this._lastTime || (frame === undefined ? time !== this._lastTime : frame !== this._lastFrame)) {
			BitmapData.invalidate(this._data);
		}
		this._lastFrame = frame;
		this._lastTime = time;
	}

	private onSeeked = (): void => {
		if (!this._cancel || typeof this._video.requestVideoFrameCallback !== 'function') {
			this._lastFrame = this.frameNumber();
			this._lastTime = this._video.currentTime;
			BitmapData.invalidate(this._data);
		}
	};
}
