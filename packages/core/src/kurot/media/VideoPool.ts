import { Lease } from './VideoLease.js';
import type { VideoLease } from './VideoLease.js';
import { VideoSource } from './VideoSource.js';
import { observeVideoPage } from './video-page.js';
import { videoOptions } from './video-options.js';
import type { VideoSourceOptions } from './video-options.js';

/**
 * Optional retention of paused clips. Both limits default to zero.
 */
export interface VideoPoolOptions {
	/**
	 * Maximum retained sources, oldest retired first. Active leases are never evicted.
	 */
	readonly maxIdle?: number;
	/**
	 * Milliseconds to retain a paused source after its final release.
	 */
	readonly idleTimeout?: number;
}

/**
 * Source counts for one pool. These count owned elements, not hardware decoders.
 */
export interface VideoPoolStats {
	/**
	 * Referenced clocks, including loading and paused ones.
	 */
	readonly active: number;
	/**
	 * Unreferenced clocks parked for reuse.
	 */
	readonly idle: number;
	/**
	 * Total clocks opened since construction.
	 */
	readonly created: number;
	/**
	 * Maximum simultaneous active and idle clocks.
	 */
	readonly peak: number;
	/**
	 * Retired clocks acquired again before expiration.
	 */
	readonly reused: number;
}

interface Entry {
	source: VideoSource;
	options: VideoSourceOptions;
	users: number;
}

interface Idle {
	entry: Entry;
	expires: number;
	timer: number;
}

function matches(a: VideoSourceOptions, b: VideoSourceOptions): boolean {
	return a.url === b.url && a.startTimeout === b.startTimeout && a.frameRate === b.frameRate && a.loop === b.loop && a.muted === b.muted
		&& a.videoSampling === b.videoSampling && a.packedAlpha === b.packedAlpha;
}

/**
 * Scene-owned video clocks. The caller chooses a key for each independent timeline.
 */
export class VideoPool {
	private readonly _active = new Map<string, Entry>();
	private readonly _idle = new Map<string, Idle>();
	private readonly _unwatch: () => void;
	private readonly _maxIdle: number;
	private readonly _timeout: number;
	private _paused = false;
	private _hidden = false;
	private _reused = 0;
	private _created = 0;
	private _peak = 0;
	private _disposed = false;

	/**
	 * Creates a pool with immediate final release unless both idle limits are positive.
	 */
	public constructor(options: VideoPoolOptions = {}) {
		this._maxIdle = options.maxIdle ?? 0;
		this._timeout = options.idleTimeout ?? 0;
		if (!Number.isSafeInteger(this._maxIdle) || this._maxIdle < 0 ||
			!Number.isFinite(this._timeout) || this._timeout < 0 || this._timeout > 2147483647) {
			throw new RangeError('Invalid video idle capacity or timeout.');
		}
		this._unwatch = observeVideoPage(hidden => {
			this._hidden = hidden;
			if (hidden) {
				this.clearIdle();
			}
		});
	}

	/**
	 * Snapshot of playback source counts.
	 */
	public get stats(): VideoPoolStats {
		return { active: this._active.size, idle: this._idle.size, created: this._created, peak: this._peak, reused: this._reused };
	}

	/**
	 * Borrow one clock and start it on first use. Keep the lease across renders.
	 * A live key requires matching URL and options. Use distinct keys for independent start times.
	 */
	public acquire(key: string, options: VideoSourceOptions): VideoLease {
		if (this._disposed) {
			throw new Error('VideoPool is disposed.');
		}
		const config = videoOptions(options);
		let entry = this._active.get(key);
		if (entry && !matches(entry.options, config)) {
			throw new Error('Conflicting playback options for active video key: ' + key);
		}
		if (!entry) {
			const idle = this.takeIdle(key);
			if (idle && idle.expires > performance.now() && idle.entry.source.state === 'paused' &&
				matches(idle.entry.options, config)) {
				entry = idle.entry;
				this._reused++;
			} else {
				idle?.entry.source.dispose();
				entry = { source: new VideoSource(config), options: config, users: 0 };
				this._created++;
			}
			this._active.set(key, entry);
			this._peak = Math.max(this._peak, this._active.size + this._idle.size);
			if (!this._paused) {
				void entry.source.play();
			}
		}
		entry.users++;
		return new Lease(entry.source, () => this.release(key, entry));
	}

	/**
	 * Suspend this group and discard parked clips. Other pools are unaffected.
	 */
	public pause(): void {
		this._paused = true;
		for (const { source } of this._active.values()) {
			if (source.state !== 'ended') {
				source.pause();
			}
		}
		this.clearIdle();
	}

	/**
	 * Resume the group. Call from a user gesture to retry blocked sources.
	 */
	public resume(): void {
		const paused = this._paused;
		this._paused = false;
		for (const { source } of this._active.values()) {
			if (source.state === 'blocked' || source.state === 'paused' || (paused && source.state !== 'ended')) {
				void source.resume();
			}
		}
	}

	/**
	 * Change composition for the whole active packed clock, keeping all existing views.
	 */
	public setPackedMode(key: string, mode: 'auto' | 'cpu'): void {
		const entry = this._active.get(key);
		if (entry) {
			entry.source.setPackedMode(mode);
			entry.options = { ...entry.options, packedAlpha: mode };
		}
	}

	/**
	 * Discard all parked sources immediately, for example on a quality change.
	 */
	public clearIdle(): void {
		if (this._idle.size) {
			this.drain([]);
		}
	}

	/**
	 * Release all owned clocks, even those with outstanding leases.
	 */
	public dispose(): void {
		this._disposed = true;
		this._unwatch();
		const entries = [...this._active.values()];
		this._active.clear();
		this.drain(entries);
	}

	private drain(entries: Entry[]): void {
		for (const idle of this._idle.values()) {
			window.clearTimeout(idle.timer);
			entries.push(idle.entry);
		}
		this._idle.clear();
		const errors: unknown[] = [];
		for (const { source } of entries) {
			try {
				source.dispose();
			} catch (error) {
				errors.push(error);
			}
		}
		if (errors.length) {
			throw new AggregateError(errors, 'VideoPool cleanup failed.');
		}
	}

	private release(key: string, entry: Entry): void {
		if (this._disposed || --entry.users > 0) {
			return;
		}
		this._active.delete(key);
		const source = entry.source;
		if (!this._timeout || !this._maxIdle || this._paused || this._hidden || source.state !== 'playing') {
			source.dispose();
			return;
		}
		source.pause();
		const oldest = this._idle.size >= this._maxIdle ? this._idle.keys().next().value : undefined;
		const evicted = oldest === undefined ? undefined : this.takeIdle(oldest);
		const expires = performance.now() + this._timeout;
		const timer = window.setTimeout(() => {
			if (this._idle.get(key)?.entry === entry) {
				this._idle.delete(key);
				source.dispose();
			}
		}, this._timeout);
		this._idle.set(key, { entry, expires, timer });
		evicted?.entry.source.dispose();
	}

	private takeIdle(key: string): Idle | undefined {
		const idle = this._idle.get(key);
		if (idle) {
			window.clearTimeout(idle.timer);
			this._idle.delete(key);
		}
		return idle;
	}
}
