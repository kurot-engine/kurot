import type { Texture } from '../display/texture/Texture.js';
import type { VideoSource } from './VideoSource.js';
import type { VideoSourceState } from './video-options.js';

/**
 * One reference to a pool-owned playback clock. Views borrow its texture.
 */
export interface VideoLease {
	/**
	 * Current image, undefined before first decode or after release.
	 */
	readonly texture: Texture | undefined;
	/**
	 * State of the shared source, or disposed for a released handle.
	 */
	readonly state: VideoSourceState;
	/**
	 * Gesture or media error of the shared source, if present.
	 */
	readonly error: Error | MediaError | undefined;
	/**
	 * Drop this reference once, after switching the display to another texture.
	 */
	release(): void;
}

/**
 * @internal
 */
export class Lease implements VideoLease {
	public constructor(private _source: VideoSource | undefined, private _drop?: () => void) {}

	public get texture(): Texture | undefined {
		return this._source?.texture;
	}

	public get state(): VideoSourceState {
		return this._source?.state ?? 'disposed';
	}

	public get error(): Error | MediaError | undefined {
		return this._source?.error;
	}

	public release(): void {
		const drop = this._drop;
		this._drop = undefined;
		this._source = undefined;
		drop?.();
	}
}
