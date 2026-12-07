/** Snapshot of recent render-start intervals and renderer lifetime counters. */
export interface FrameStats {
	/** Number of intervals in the rolling window. Empty windows return zero timings. */
	readonly samples: number;
	/** Median interval in milliseconds, including time outside the renderer. */
	readonly p50Ms: number;
	/** Nearest-rank 95th percentile interval in milliseconds. */
	readonly p95Ms: number;
	/** Nearest-rank 99th percentile interval in milliseconds. */
	readonly p99Ms: number;
	/** Number of intervals strictly longer than 50 milliseconds. */
	readonly longFrames: number;
	/** Actual canvas backing width, in pixels. */
	readonly width: number;
	/** Actual canvas backing height, in pixels. */
	readonly height: number;
	/** Submitted WebGL source upload calls since player creation. Zero on Canvas. */
	readonly textureUploads: number;
	/** WebGL mip chain generation calls since player creation. Zero on Canvas. */
	readonly mipmapBuilds: number;
}

export class FrameWindow {
	private readonly values: Float64Array;
	private count = 0;
	private cursor = 0;
	private previous?: number;

	public constructor(capacity: number) {
		if (!Number.isInteger(capacity) || capacity < 1 || capacity > 3600) {
			throw new RangeError('Frame window must contain 1 to 3600 intervals.');
		}
		this.values = new Float64Array(capacity);
	}

	public interrupt(): void {
		this.previous = undefined;
	}

	public record(now: number): void {
		if (this.previous !== undefined) {
			this.values[this.cursor] = now - this.previous;
			this.cursor = (this.cursor + 1) % this.values.length;
			this.count = Math.min(this.values.length, this.count + 1);
		}
		this.previous = now;
	}

	public snapshot(width: number, height: number, textureUploads: number, mipmapBuilds: number): FrameStats {
		const sorted = this.values.slice(0, this.count).sort();
		const percentile = (p: number): number => sorted[Math.ceil(this.count * p) - 1] ?? 0;
		return {
			samples: this.count,
			p50Ms: percentile(0.5),
			p95Ms: percentile(0.95),
			p99Ms: percentile(0.99),
			longFrames: sorted.reduce((n, value) => n + Number(value > 50), 0),
			width,
			height,
			textureUploads,
			mipmapBuilds,
		};
	}
}
