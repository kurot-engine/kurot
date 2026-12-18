import { describe, expect, it, vi } from 'vitest';
import { BitmapData } from '../src/kurot/display/texture/BitmapData.js';
import { createTextureUploadHarness } from './helpers/texture-upload-harness.js';

function video(height = 1536): HTMLVideoElement {
	const source = document.createElement('video');
	Object.defineProperties(source, {
		videoWidth: { value: 1024 },
		videoHeight: { value: height },
		readyState: { value: 4, configurable: true },
	});
	return source;
}

function context(complete = true) {
	const ctx = Object.assign(createTextureUploadHarness(), {
		maxTextureSize: 4096,
		maxRenderDimension: 4096,
		flush: vi.fn(),
		onResize: vi.fn(),
		drawCmdManager: { pushActivateBuffer: vi.fn() },
		$getPackedVideoProgram: vi.fn(() => ({})),
		$drawPackedVideo: vi.fn(),
		_currentBuffer: { width: 880, height: 1592, rootRenderTarget: { activate: vi.fn() } },
	});
	Object.assign(ctx.gl, {
		FRAMEBUFFER_COMPLETE: 0x8cd5,
		getShaderPrecisionFormat: () => ({ precision: 23 }),
		createFramebuffer: vi.fn(() => ({})),
		checkFramebufferStatus: () => complete ? 0x8cd5 : 0,
		bindFramebuffer: vi.fn(),
		framebufferTexture2D: vi.fn(),
		deleteFramebuffer: vi.fn(),
		isContextLost: () => false,
		isEnabled: () => true,
		disable: vi.fn(),
		enable: vi.fn(),
	});
	return ctx;
}

describe('packed video', () => {
	it('exposes logical dimensions only for complete planes', () => {
		expect(() => BitmapData.fromPackedVideo(video(0))).toThrow(RangeError);
		expect(() => BitmapData.fromPackedVideo(video(1535))).toThrow(RangeError);
		const data = BitmapData.fromPackedVideo(video());
		expect([data.width, data.height]).toEqual([1024, 768]);
	});

	it('shares one upload and one pass across 30 views and retains a pending revision during seek', () => {
		const ctx = context();
		const source = video();
		const data = BitmapData.fromPackedVideo(source);
		const output = ctx.getWebGLTexture(data);
		expect(output).toBeDefined();
		for (let i = 0; i < 30; ++i) {
			expect(ctx.getWebGLTexture(data)).toBe(output);
		}
		Object.defineProperty(source, 'readyState', { value: 1 });
		BitmapData.invalidate(data);
		expect(ctx.getWebGLTexture(data)).toBe(output);
		expect(ctx.$drawPackedVideo).toHaveBeenCalledTimes(1);
		Object.defineProperty(source, 'readyState', { value: 2 });
		expect(ctx.getWebGLTexture(data)).toBe(output);
		expect(vi.mocked(ctx.gl.texImage2D).mock.calls.filter(args => args.at(-1) === source)).toHaveLength(2);
		expect(ctx.$drawPackedVideo).toHaveBeenCalledTimes(2);
		expect(ctx.$getPackedVideoProgram).toHaveBeenCalledOnce();
		expect(data.packedVideoStats).toMatchObject({ uploads: 2, composites: 2, cpuFrames: 0 });
		expect(ctx._currentBuffer.rootRenderTarget.activate).toHaveBeenCalledTimes(2);
		expect(ctx.onResize).toHaveBeenCalledWith(880, 1592);
		expect(ctx.gl.enable).toHaveBeenCalledTimes(6);
		expect(ctx.drawCmdManager.pushActivateBuffer).toHaveBeenCalledWith(ctx._currentBuffer);
	});

	it('deletes both textures and their target once per context', () => {
		const data = BitmapData.fromPackedVideo(video());
		const a = context();
		const b = context();
		const first = a.getWebGLTexture(data);
		const second = b.getWebGLTexture(data);
		expect(first).not.toBe(second);
		data.$releaseTextureUpload(a);
		expect(a.gl.deleteTexture).toHaveBeenCalledTimes(2);
		expect(a.gl.deleteFramebuffer).toHaveBeenCalledTimes(1);
		expect(b.getWebGLTexture(data)).toBe(second);
		expect(b.gl.deleteTexture).not.toHaveBeenCalled();
		expect(a.getWebGLTexture(data)).not.toBe(first);
		data.dispose();
		data.dispose();
		expect(a.gl.deleteTexture).toHaveBeenCalledTimes(4);
		expect(b.gl.deleteTexture).toHaveBeenCalledTimes(2);
		expect(b.gl.deleteFramebuffer).toHaveBeenCalledTimes(1);
	});

	it.each(['cpu', 'precision', 'input-size', 'output-size'])('checks %s eligibility before allocation', reason => {
		const data = BitmapData.fromPackedVideo(video(), reason === 'cpu' ? 'cpu' : 'auto');
		const cpu = vi.spyOn(data.$packedVideo!, 'canvas').mockReturnValue(document.createElement('canvas'));
		const ctx = context();
		if (reason === 'precision') {
			vi.spyOn(ctx.gl, 'getShaderPrecisionFormat').mockReturnValue({ precision: 0, rangeMax: 0, rangeMin: 0 });
		} else if (reason === 'input-size') {
			ctx.maxTextureSize = 1024;
		} else if (reason === 'output-size') {
			ctx.maxTextureSize = 512;
		}
		const fits = reason !== 'output-size';
		expect(!!ctx.getWebGLTexture(data)).toBe(fits);
		expect(ctx.gl.createFramebuffer).not.toHaveBeenCalled();
		expect(ctx.gl.texImage2D).toHaveBeenCalledTimes(fits ? 1 : 0);
		expect(cpu).toHaveBeenCalledTimes(fits ? 1 : 0);
		expect(data.packedVideoStats?.fallback).toBe(reason);
	});

	it('avoids a second upload if the program fails to compile', () => {
		const data = BitmapData.fromPackedVideo(video());
		const surface = document.createElement('canvas');
		vi.spyOn(data.$packedVideo!, 'canvas').mockReturnValue(surface);
		const ctx = context();
		ctx.$getPackedVideoProgram.mockImplementation(() => {
			throw new Error('Shader unavailable');
		});
		const texture = ctx.getWebGLTexture(data);
		expect(ctx.getWebGLTexture(data)).toBe(texture);
		expect(ctx.gl.texImage2D).toHaveBeenCalledOnce();
		expect(ctx.gl.createFramebuffer).not.toHaveBeenCalled();
		expect(data.packedVideoStats).toMatchObject({ uploads: 1, composites: 0, fallback: 'shader' });
	});

	it('discards incomplete targets and caches the fallback per revision', () => {
		const data = BitmapData.fromPackedVideo(video());
		const cpu = vi.spyOn(data.$packedVideo!, 'canvas').mockReturnValue(document.createElement('canvas'));
		const ctx = context(false);
		const output = ctx.getWebGLTexture(data);
		expect(ctx.getWebGLTexture(data)).toBe(output);
		BitmapData.invalidate(data);
		expect(ctx.getWebGLTexture(data)).toBe(output);
		expect(cpu).toHaveBeenCalledTimes(2);
		expect(ctx.gl.createFramebuffer).toHaveBeenCalledTimes(1);
		expect(ctx.gl.deleteFramebuffer).toHaveBeenCalledTimes(1);
		expect(ctx.gl.deleteTexture).toHaveBeenCalledTimes(1);
		expect(data.packedVideoStats).toMatchObject({ fallback: 'allocation', composites: 0 });
		expect(ctx.$drawPackedVideo).not.toHaveBeenCalled();
		expect(ctx._currentBuffer.rootRenderTarget.activate).toHaveBeenCalledOnce();
	});
});
