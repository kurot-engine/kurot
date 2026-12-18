import type { BitmapData } from '../../display/texture/BitmapData.js';
import type { PackedVideoFrame } from '../../display/texture/PackedVideoFrame.js';
import type { WebGLProgram } from './WebGLProgram.js';
import type { WebGLRenderContext } from './WebGLRenderContext.js';
import { WebGLRenderTarget } from './WebGLRenderTarget.js';
import { SYM_SMOOTHING, SYM_PREMULTIPLIED } from './WebGLUtils.js';
import { withVideoTarget } from './video-target.js';

interface PackedUpload {
	version: number;
	texture: WebGLTexture;
	gpu?: { input: WebGLTexture; target: WebGLRenderTarget; program: WebGLProgram };
}

/**
 * Input and output never alias. Cache a fallback until the context
 * releases this source, so later tiles avoid retrying allocation.
 */
export class PackedVideoTextures {
	private readonly _frames = new WeakMap<BitmapData, PackedUpload>();

	public constructor(
		private readonly _context: WebGLRenderContext,
		private readonly _register: (data: BitmapData) => void,
	) {}

	public upload(data: BitmapData, frame: PackedVideoFrame): WebGLTexture | undefined {
		const ctx = this._context;
		const { video } = frame;
		let entry = this._frames.get(data);
		if (!frame.valid || video.readyState < 2 || ctx.contextLost) {
			return entry?.texture;
		}
		const version = data.contentVersion;
		if (entry?.version === version) {
			data.webGLTexture = entry.texture;
			return entry.texture;
		}
		if (!ctx.activatedBuffer && frame.mode !== 'cpu' && (!entry || entry.gpu)) {
			return entry?.texture;
		}
		if (!entry) {
			entry = this.prepare(frame, version);
			if (!entry) {
				return undefined;
			}
			this._frames.set(data, entry);
			this._register(data);
		} else if (entry.gpu) {
			const { target, input, program } = entry.gpu;
			ctx.updateTexture(input, video);
			frame.uploads++;
			withVideoTarget(ctx, () => ctx.$drawPackedVideo(program, input, target));
			frame.composites++;
			entry.version = version;
		} else {
			ctx.updateTexture(entry.texture, frame.canvas(version));
			frame.uploads++;
			entry.version = version;
		}
		data.webGLTexture = entry.texture;
		return entry.texture;
	}

	public release(data: BitmapData, lost: boolean): void {
		const entry = this._frames.get(data);
		if (!entry) {
			return;
		}
		this._frames.delete(data);
		if (data.webGLTexture === entry.texture) {
			data.webGLTexture = undefined;
		}
		if (!lost) {
			entry.gpu?.target.dispose();
			this._context.deleteTexture(entry.gpu?.input ?? entry.texture);
		}
	}

	private prepare(frame: PackedVideoFrame, version: number): PackedUpload | undefined {
		const ctx = this._context;
		const { gl } = ctx;
		const { width, height, video } = frame;
		if (Math.max(width, height) > ctx.maxTextureSize) {
			frame.fallback = 'output-size';
			return undefined;
		}
		if (frame.mode === 'cpu') {
			frame.fallback = 'cpu';
		} else if (height * 2 > ctx.maxTextureSize || Math.max(width, height) > ctx.maxRenderDimension) {
			frame.fallback = 'input-size';
		} else if (!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) {
			frame.fallback = 'precision';
		} else {
			const result = withVideoTarget(ctx, (): PackedUpload | undefined => {
				const target = new WebGLRenderTarget(gl, width, height);
				let input: WebGLTexture | undefined;
				let program: WebGLProgram | undefined;
				try {
					program = ctx.$getPackedVideoProgram();
					target.initFrameBuffer();
					if (!target.texture || gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
						throw new Error('Incomplete packed video framebuffer');
					}
					input = ctx.createTexture(video);
					frame.uploads++;
					ctx.$drawPackedVideo(program, input, target);
					frame.composites++;
					const flags = target.texture as Record<string, unknown>;
					flags[SYM_SMOOTHING] = flags[SYM_PREMULTIPLIED] = true;
					frame.fallback = undefined;
					return { version, texture: target.texture, gpu: { input, target, program } };
				} catch {
					target.dispose();
					if (input) {
						ctx.deleteTexture(input);
					}
					frame.fallback = program ? 'allocation' : 'shader';
					return undefined;
				}
			});
			if (result || gl.isContextLost()) {
				return result;
			}
		}
		const texture = ctx.createTexture(frame.canvas(version));
		frame.uploads++;
		(texture as Record<string, unknown>)[SYM_SMOOTHING] = true;
		return { version, texture };
	}
}
