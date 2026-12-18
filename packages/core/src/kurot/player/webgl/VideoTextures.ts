import type { BitmapData } from '../../display/texture/BitmapData.js';
import type { Matrix } from '../../geom/Matrix.js';
import type { WebGLRenderContext } from './WebGLRenderContext.js';
import { WebGLRenderTarget } from './WebGLRenderTarget.js';
import { SYM_SMOOTHING } from './WebGLUtils.js';

interface Level {
	target: WebGLRenderTarget;
	version: number;
}

interface Upload {
	texture: WebGLTexture;
	width: number;
	height: number;
	premultiplied: boolean;
	version: number;
	levels: Level[];
	failedFrame?: number;
}

// Preserve the more detailed axis. Stop before the next level would
// require upscaling. Odd dimensions cannot form uniform 2x2 footprints.
export function videoLevel(
	width: number, height: number, destWidth: number, destHeight: number,
	matrix: Pick<Matrix, 'a' | 'b' | 'c' | 'd'>,
): number {
	const x = Math.abs(destWidth) * Math.hypot(matrix.a, matrix.b);
	const y = Math.abs(destHeight) * Math.hypot(matrix.c, matrix.d);
	if (!(x > 0 && y > 0)) {
		return 0;
	}
	const reduction = Math.min(width / x, height / y);
	if (reduction < 2) {
		return 0;
	}
	const limit = Math.min(3, Math.floor(Math.log2(reduction)));
	let level = 0;
	while (level < limit && width % 2 === 0 && height % 2 === 0) {
		width /= 2;
		height /= 2;
		level++;
	}
	return level;
}

/**
 * One cache per renderer. A frame owns an immutable full-resolution upload
 * for the duration of a draw, plus independent, lazily refreshed levels.
 */
export class VideoTextures {
	public passes: number = 0;
	public failures: number = 0;
	private readonly _uploads: WeakMap<BitmapData, Upload> = new WeakMap();

	public constructor(
		private readonly _context: WebGLRenderContext,
		private readonly _register: (data: BitmapData) => void,
	) {}

	public upload(data: BitmapData, source: HTMLVideoElement): WebGLTexture | undefined {
		const width = source.videoWidth;
		const height = source.videoHeight;
		if (!width || !height) {
			return undefined;
		}
		const version = data.contentVersion;
		const premultiplied = data.premultipliedAlpha;
		let entry = this._uploads.get(data);
		if (source.readyState < 2) {
			// During a seek, hold the last complete picture without consuming
			// the pending revision. Replacing the source evicts this entry.
			return entry?.width === width && entry.height === height ? entry.texture : undefined;
		}
		if (!entry) {
			const texture = this._context.createTexture(source, premultiplied);
			(texture as Record<string, unknown>)[SYM_SMOOTHING] = true;
			entry = { texture, version, width, height, premultiplied, levels: [] };
			this._uploads.set(data, entry);
			this._register(data);
		} else {
			const changed = width !== entry.width || height !== entry.height || premultiplied !== entry.premultiplied;
			if (changed || entry.version !== version) {
				this._context.updateTexture(entry.texture, source, premultiplied);
				if (changed) {
					this.clearLevels(entry);
					entry.failedFrame = undefined;
					entry.width = width;
					entry.height = height;
					entry.premultiplied = premultiplied;
				}
				entry.version = version;
			}
			if (data.videoSampling !== 'prefilter' && entry.levels.length) {
				this.clearLevels(entry);
			}
		}
		data.webGLTexture = entry.texture;
		return entry.texture;
	}

	public sample(data: BitmapData, destWidth: number, destHeight: number): WebGLTexture {
		const ctx = this._context;
		const parent = ctx.activatedBuffer!;
		const entry = this._uploads.get(data)!;
		if (!ctx.isWebGL2 && ((entry.width & (entry.width - 1)) || (entry.height & (entry.height - 1)))) {
			return entry.texture;
		}
		const depth = videoLevel(entry.width, entry.height, destWidth, destHeight, parent.globalMatrix);
		if (!depth || entry.failedFrame === ctx.videoFrameId) {
			return entry.texture;
		}
		const cached = entry.levels[depth - 1];
		if (cached?.version === entry.version) {
			return cached.target.texture!;
		}

		// Resolve queued nearest switches and masks before borrowing the target.
		// Returning to a cached level never interrupts batching.
		ctx.flush();
		const gl = ctx.gl;
		const blend = gl.isEnabled(gl.BLEND);
		const stencil = gl.isEnabled(gl.STENCIL_TEST);
		const scissor = gl.isEnabled(gl.SCISSOR_TEST);
		const nearest = (entry.texture as Record<string, unknown>)[SYM_SMOOTHING] === false;
		try {
			gl.disable(gl.BLEND);
			gl.disable(gl.STENCIL_TEST);
			gl.disable(gl.SCISSOR_TEST);
			if (nearest) {
				this.setFilter(entry.texture, gl.LINEAR);
			}
			let input = entry.texture;
			for (let i = 0; i < depth; i++) {
				const divisor = 2 ** (i + 1);
				const level = entry.levels[i] ?? this.allocate(entry.width / divisor, entry.height / divisor);
				if (!level) {
					// Retry on a later render, never once per tile.
					this.failures++;
					entry.failedFrame = ctx.videoFrameId;
					return entry.texture;
				}
				entry.levels[i] = level;
				if (level.version !== entry.version) {
					ctx.$drawVideoLevel(input, level.target);
					level.version = entry.version;
					this.passes++;
				}
				input = level.target.texture!;
			}
			return input;
		} finally {
			if (nearest) {
				this.setFilter(entry.texture, gl.NEAREST);
			}
			parent.rootRenderTarget.activate();
			ctx.onResize(parent.width, parent.height);
			// A mask or filter can allocate and bind another FBO before the
			// queued bitmap is submitted. The flush consumed its activation.
			ctx.drawCmdManager.pushActivateBuffer(parent);
			if (blend) {
				gl.enable(gl.BLEND);
			}
			if (stencil) {
				gl.enable(gl.STENCIL_TEST);
			}
			if (scissor) {
				gl.enable(gl.SCISSOR_TEST);
			}
		}
	}

	public release(data: BitmapData, lost = false): void {
		const entry = this._uploads.get(data);
		if (!entry) {
			return;
		}
		this._uploads.delete(data);
		if (data.webGLTexture === entry.texture) {
			data.webGLTexture = undefined;
		}
		if (!lost) {
			this.clearLevels(entry);
			this._context.deleteTexture(entry.texture);
		}
	}

	private allocate(width: number, height: number): Level | undefined {
		if (Math.max(width, height) > this._context.maxRenderDimension) {
			return undefined;
		}
		const gl = this._context.gl;
		const target = new WebGLRenderTarget(gl, width, height);
		try {
			target.initFrameBuffer();
			if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
				throw new Error('Incomplete video framebuffer');
			}
			(target.texture as Record<string, unknown>)[SYM_SMOOTHING] = true;
			return { target, version: -1 };
		} catch {
			// Only target allocation is optional. Shader and draw errors
			// propagate to the renderer's normal abort/recovery path.
			target.dispose();
			return undefined;
		}
	}

	private setFilter(texture: WebGLTexture, filter: number): void {
		const gl = this._context.gl;
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
	}

	private clearLevels(entry: Upload): void {
		for (const level of entry.levels) {
			level.target.dispose();
		}
		entry.levels.length = 0;
	}
}
