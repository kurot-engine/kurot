import { VideoFrames } from './VideoFrames.js';
import { Bitmap } from '../display/Bitmap.js';
import { BitmapData } from '../display/texture/BitmapData.js';
import { Texture } from '../display/texture/Texture.js';
import { Event } from '../events/Event.js';
import { IOErrorEvent } from '../events/IOErrorEvent.js';
import { ImageLoader } from '../net/ImageLoader.js';
import { resolveResourceUrl } from '../net/resource-url.js';

/**
 * Renderable Bitmap whose texture follows a video element or poster.
 * Media playback and loading are asynchronous. Close the media when the
 * owning view exits; removal from the display list alone is not cleanup.
 */
export class Video extends Bitmap {
	// ── Instance fields ───────────────────────────────────────────────────────
	public fullscreen = true;

	private readonly _video: HTMLVideoElement;
	private _src = '';
	private _poster = '';
	private _posterData?: BitmapData;
	private _videoData?: BitmapData;
	private _videoTexture?: Texture;
	private _loaded = false;
	private _waiting = false;
	private _userPause = false;
	private _userPlay = false;
	private _isPlayed = false;
	private _frames?: VideoFrames;
	private _videoSampling: BitmapData['videoSampling'] = 'linear';

	// ── Constructor ───────────────────────────────────────────────────────────
	public constructor(url?: string) {
		super();
		this._video = document.createElement('video');
		this._video.playsInline = true;
		this._video.setAttribute('webkit-playsinline', 'true');
		this._video.controls = false;

		this._video.addEventListener('canplaythrough', this.onVideoLoaded);
		this._video.addEventListener('ended', this.onVideoEnded);
		this._video.addEventListener('error', this.onVideoError);
		this._video.addEventListener('waiting', this.onVideoWaiting);
		this._video.addEventListener('canplay', this.onVideoCanPlay);

		if (url) {
			this.load(url);
		}
	}

	// ── Getters / Setters ─────────────────────────────────────────────────────
	/**
	 * Sampling for standalone video frames, including subsequent loads.
	 * Defaults to linear. Posters and fullscreen DOM playback are unaffected.
	 */
	public get videoSampling(): BitmapData['videoSampling'] {
		return this._videoSampling;
	}
	public set videoSampling(value: BitmapData['videoSampling']) {
		this._videoSampling = value;
		if (this._videoData) {
			this._videoData.videoSampling = value;
		}
	}

	public get src(): string {
		return this._src;
	}
	public set src(value: string) {
		this.clearVideoFrame();
		this._src = value;
		this._video.src = resolveResourceUrl(value);
	}

	public get poster(): string {
		return this._poster;
	}
	public set poster(value: string) {
		if (this._poster === value) {
			return;
		}
		this._poster = value;
		if (value) {
			this.loadPoster(value);
		}
	}

	public get volume(): number {
		return this._video.volume;
	}
	public set volume(value: number) {
		this._video.volume = Math.max(0, Math.min(1, value));
	}

	public get muted(): boolean {
		return this._video.muted;
	}
	public set muted(value: boolean) {
		this._video.muted = value;
		this._video.defaultMuted = value;
	}

	public get loop(): boolean {
		return this._video.loop;
	}
	public set loop(value: boolean) {
		this._video.loop = value;
	}

	public get playsInline(): boolean {
		return this._video.playsInline;
	}
	public set playsInline(value: boolean) {
		this._video.playsInline = value;
	}

	public get position(): number {
		return this._video.currentTime;
	}
	public set position(value: number) {
		this._video.currentTime = value;
	}

	public get paused(): boolean {
		return this._video.paused;
	}

	public get length(): number {
		return this._video.duration || 0;
	}

	// ── Public methods ────────────────────────────────────────────────────────
	public load(url: string): void {
		this.clearVideoFrame();
		this._src = url;

		if (url.startsWith('http://') || url.startsWith('https://')) {
			this._video.crossOrigin = 'anonymous';
		}
		this._video.src = resolveResourceUrl(url);
		this._video.load();
	}

	public play(startTime?: number, loop = false): void {
		if (!this._loaded) {
			this.load(this._src);
			this.once(Event.COMPLETE, () => this.play(startTime, loop));
			return;
		}
		this._isPlayed = true;
		this.loop = loop;
		this.texture = this._videoTexture;
		if (startTime !== undefined) {
			this._video.currentTime = startTime;
		}

		if (this.fullscreen) {
			this.enterFullscreen();
		} else {
			this.videoPlay();
		}
	}

	public pause(): void {
		this._userPlay = false;
		this._frames?.stop();
		if (this._waiting) {
			this._userPause = true;
			return;
		}
		this._userPause = false;
		this._video.pause();
	}

	public close(): void {
		this._video.pause();
		this._video.removeEventListener('canplaythrough', this.onVideoLoaded);
		this._video.removeEventListener('ended', this.onVideoEnded);
		this._video.removeEventListener('error', this.onVideoError);
		this._video.removeEventListener('waiting', this.onVideoWaiting);
		this._video.removeEventListener('canplay', this.onVideoCanPlay);
		this.clearVideoFrame();
		this._video.removeAttribute('src');
		this._video.load();
	}

	// ── Private methods ───────────────────────────────────────────────────────
	private clearVideoFrame(): void {
		this._frames?.dispose();
		this._frames = undefined;
		this._waiting = this._userPlay = this._userPause = false;
		this._loaded = false;
		this._isPlayed = false;
		this.texture = this.makePosterTexture();
		this._videoData = undefined;
		this._videoTexture = undefined;
	}

	private videoPlay(): void {
		this._userPause = false;
		if (this._waiting) {
			this._userPlay = true;
			return;
		}
		this._userPlay = false;
		const frames = this._frames;
		void this._video
			.play()
			.then(() => {
				if (frames === this._frames && this._isPlayed && !this._video.paused) {
					frames?.start();
				}
			})
			.catch(() => {
				IOErrorEvent.dispatchIOErrorEvent(this);
			});
	}

	private enterFullscreen(): void {
		if (!this._video.parentElement) {
			document.body.appendChild(this._video);
		}
		void this._video.requestFullscreen();
		this.videoPlay();
	}

	private exitFullscreen(): void {
		if (document.fullscreenElement) {
			void document.exitFullscreen();
		}
		this._video.remove();
	}

	private loadPoster(url: string): void {
		const loader = new ImageLoader();
		loader.once(Event.COMPLETE, () => {
			if (!loader.data) return;
			this._posterData = loader.data;
			if (!this._isPlayed) {
				this.texture = this.makePosterTexture();
			}
		});
		loader.load(url);
	}

	private makePosterTexture(): Texture | undefined {
		if (!this._posterData) return undefined;
		const texture = new Texture();
		texture.disposeBitmapData = false;
		texture.setBitmapData(this._posterData);
		return texture;
	}

	private onVideoLoaded = (): void => {
		if (
			this._loaded &&
			this._videoData?.width === this._video.videoWidth &&
			this._videoData.height === this._video.videoHeight
		) {
			// A rebuffer or seek can trigger canplaythrough again on the same
			// source. Keep its upload and clock while preserving the event.
			this.dispatchEventWith(Event.COMPLETE);
			return;
		}
		this._frames?.dispose();
		this._loaded = true;
		const bitmapData = new BitmapData(this._video);
		bitmapData.videoSampling = this._videoSampling;
		bitmapData.deleteSource = false;
		bitmapData.width = this._video.videoWidth;
		bitmapData.height = this._video.videoHeight;

		const texture = new Texture();
		texture.disposeBitmapData = false;
		texture.setBitmapData(bitmapData);
		this._frames = new VideoFrames(this._video, bitmapData);
		this._videoData = bitmapData;
		this._videoTexture = texture;
		this.texture = texture;
		if (this._isPlayed && !this._video.paused) {
			this._frames.start();
		}
		this.dispatchEventWith(Event.COMPLETE);
	};

	private onVideoEnded = (): void => {
		this._frames?.stop();
		this._isPlayed = false;
		if (this.fullscreen) {
			this.exitFullscreen();
		}
		this.dispatchEventWith(Event.ENDED);
	};

	private onVideoError = (): void => {
		IOErrorEvent.dispatchIOErrorEvent(this);
	};

	private onVideoWaiting = (): void => {
		this._waiting = true;
	};

	private onVideoCanPlay = (): void => {
		this._waiting = false;
		if (this._userPause) {
			this.pause();
		} else if (this._userPlay) {
			this.videoPlay();
		}
	};
}
