import { describe, it, expect, vi } from 'vitest';
import { fitResolution, validatePolicy } from '../src/kurot/player/resolution-policy.js';
import { FrameWindow } from '../src/kurot/player/frame-stats.js';
import { BitmapData } from '../src/kurot/display/texture/BitmapData.js';
import { createTextureUploadHarness } from './helpers/texture-upload-harness.js';
import { smoothMinFilter } from '../src/kurot/player/webgl/texture-minification.js';

describe('device density limits', () => {
	it('fits native density, optional caps, hardware limits and fractional DPR', () => {
		expect(fitResolution(694, 390, 3, {})).toEqual({ resolution: 3, width: 2082, height: 1170 });
		expect(fitResolution(694, 390, 3, { maxResolution: 2 }).width).toBe(1388);
		expect(fitResolution(800, 400, 2.625, {}, 2048).height).toBe(1024);
		expect(fitResolution(800, 400, 3, { maxDimension: 1000 }).width).toBe(1000);
	});
	it('never rounds past a hard pixel budget, including extreme aspect ratios', () => {
		for (const maxPixels of [1, 7, 9999, 1000000]) {
			for (const [w, h] of [
				[0, 0],
				[1, 9999],
				[333, 555],
				[694, 390],
			]) {
				const size = fitResolution(w, h, 3, { maxPixels });
				expect(size.width * size.height).toBeLessThanOrEqual(maxPixels);
				expect(Math.min(size.width, size.height)).toBeGreaterThan(0);
			}
		}
	});
	it('rejects invalid policies', () => {
		for (const policy of [
			{ maxPixels: 0 },
			{ maxDimension: 1.5 },
			{ maxResolution: Infinity },
			{ maxResolution: NaN },
		]) {
			expect(() => validatePolicy(policy)).toThrow(RangeError);
		}
	});
});
describe('frame statistics', () => {
	it('bounds the window, skips pause gaps and reports nearest ranks without changing history', () => {
		const w = new FrameWindow(3);
		expect(w.snapshot(1, 1, 0, 0).samples).toBe(0);
		for (const t of [0, 999, 1015, 1065]) {
			w.record(t);
		}
		w.interrupt();
		w.record(5000);
		w.record(5060);
		expect(w.snapshot(10, 12, 4, 2)).toEqual({
			samples: 3,
			p50Ms: 50,
			p95Ms: 60,
			p99Ms: 60,
			longFrames: 1,
			width: 10,
			height: 12,
			textureUploads: 4,
			mipmapBuilds: 2,
		});
		w.record(5062);
		w.record(5063);
		expect(w.snapshot(1, 1, 0, 0).p50Ms).toBe(2);
		expect(() => new FrameWindow(-1)).toThrow(RangeError);
	});
});
function harness(webgl2: boolean) {
	const ctx = Object.assign(createTextureUploadHarness(), { isWebGL2: webgl2, textureUploads: 0, mipmapBuilds: 0 });
	Object.assign(ctx.gl, { generateMipmap: vi.fn(), LINEAR_MIPMAP_NEAREST: 0x2701, LINEAR_MIPMAP_LINEAR: 0x2703 });
	return ctx;
}
describe('shared page minification', () => {
	it('generates once per upload, reuses levels on filter changes and rebuilds after restoration', () => {
		const ctx = harness(true),
			canvas = document.createElement('canvas'),
			data = new BitmapData(canvas);
		const texture = ctx.getWebGLTexture(data)!;
		expect(ctx.mipmapBuilds).toBe(0);
		data.minification = 'mipmap';
		ctx.getWebGLTexture(data);
		expect(smoothMinFilter(ctx.gl, texture)).toBe(ctx.gl.LINEAR_MIPMAP_NEAREST);
		data.minification = 'trilinear';
		ctx.getWebGLTexture(data);
		expect(smoothMinFilter(ctx.gl, texture)).toBe(ctx.gl.LINEAR_MIPMAP_LINEAR);
		expect([ctx.textureUploads, ctx.mipmapBuilds]).toEqual([1, 1]);
		BitmapData.invalidate(data);
		ctx.getWebGLTexture(data);
		ctx.getWebGLTexture(data);
		expect([ctx.textureUploads, ctx.mipmapBuilds]).toEqual([2, 2]);
		data.webGLTexture = undefined;
		const restored = ctx.getWebGLTexture(data)!;
		expect(ctx.mipmapBuilds).toBe(3);
		data.minification = 'linear';
		ctx.getWebGLTexture(data);
		expect(smoothMinFilter(ctx.gl, restored)).toBe(ctx.gl.LINEAR);
	});
	it('keeps NPOT pages complete on WebGL 1 and avoids automatic video chains', () => {
		for (const webgl2 of [false, true]) {
			const ctx = harness(webgl2);
			for (const tag of ['canvas', 'video'] as const) {
				const source = document.createElement(tag);
				source.width = tag === 'canvas' ? 97 : 128;
				source.height = 64;
				if (source instanceof HTMLVideoElement) {
					Object.defineProperties(source, {
						videoWidth: { value: 128 },
						videoHeight: { value: 64 },
						readyState: { value: 4 },
					});
				}
				const data = new BitmapData(source);
				data.minification = 'mipmap';
				expect(ctx.getWebGLTexture(data)).toBeDefined();
			}
			expect(ctx.mipmapBuilds).toBe(webgl2 ? 1 : 0);
		}
	});
});
