/**
 * @internal
 * One top-RGB / bottom-red video. Only Canvas, explicit pixel access or
 * a failed GPU allocation needs CPU surfaces. Never start a second clock.
 */
export class PackedVideoFrame {
	public uploads = 0;
	public composites = 0;
	public cpuFrames = 0;
	public fallback?: string;
	private _input?: CanvasRenderingContext2D;
	private _output?: CanvasRenderingContext2D;
	private _version = -1;

	public constructor(
		public readonly video: HTMLVideoElement,
		public readonly mode: 'auto' | 'cpu',
		public readonly width: number = video.videoWidth,
		public readonly height: number = video.videoHeight / 2,
	) {
		if (!width || !height || !Number.isInteger(height)) {
			throw new RangeError('Packed video needs decoded dimensions and two equal vertical planes.');
		}
	}

	public get valid(): boolean {
		return this.video.videoWidth === this.width && this.video.videoHeight === 2 * this.height;
	}

	public canvas(version: number): HTMLCanvasElement {
		const { width, height, video } = this;
		const output = this._output ??= this.createSurface(height, false);
		if (this._version !== version && this.valid && video.readyState >= 2) {
			const input = this._input ??= this.createSurface(height * 2, true);
			input.drawImage(video, 0, 0);
			const frame = input.getImageData(0, 0, width, 2 * height);
			const pixels = frame.data;
			const offset = width * height * 4;
			for (let i = 0; i < offset; i += 4) {
				pixels[i + 3] = pixels[offset + i];
			}
			output.putImageData(frame, 0, 0, 0, 0, width, height);
			this._version = version;
			this.cpuFrames++;
		}
		return output.canvas;
	}

	public dispose(): void {
		for (const surface of [this._input, this._output]) {
			if (surface) {
				surface.canvas.width = surface.canvas.height = 0;
			}
		}
		this._input = this._output = undefined;
		this._version = -1;
	}

	private createSurface(height: number, read: boolean): CanvasRenderingContext2D {
		const canvas = document.createElement('canvas');
		canvas.width = this.width;
		canvas.height = height;
		const ctx = canvas.getContext('2d', { willReadFrequently: read });
		if (!ctx) {
			throw new Error('Packed video fallback requires a Canvas 2D context.');
		}
		return ctx;
	}
}
