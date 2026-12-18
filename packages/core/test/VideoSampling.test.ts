import { describe, expect, it, vi } from 'vitest';
import { BitmapData } from '../src/kurot/display/texture/BitmapData.js';
import { videoLevel, type VideoTextures } from '../src/kurot/player/webgl/VideoTextures.js';
import { createTextureUploadHarness } from './helpers/texture-upload-harness.js';

function videoData(): BitmapData {
	const video = document.createElement('video');
	Object.defineProperties(video, {
		videoWidth: { value: 512, configurable: true },
		videoHeight: { value: 512 },
		readyState: { value: 4, configurable: true },
	});
	const data = new BitmapData(video);
	data.width = data.height = 512;
	return data;
}

describe('isolated video frames', () => {
	it('uses physical projected edges including rotation, reflection and the less reduced axis', () => {
		const m = { a: 0, b: -1, c: -1, d: 0 };
		for (const [size, level] of [[134, 1], [138, 1], [128, 2], [256, 1], [512, 0], [768, 0], [2, 3]]) {
			expect(videoLevel(512, 512, size, size, m)).toBe(level);
		}
		expect(videoLevel(512, 512, 135, 135, { ...m, b: 2 })).toBe(0);
		expect(videoLevel(512, 512, 135, 135, { ...m, c: 4 })).toBe(0);
		expect(videoLevel(512, 512, 0, 135, m)).toBe(0);
		expect(videoLevel(502, 502, 100, 100, m)).toBe(1);
	});

	it('changes the policy without inventing a new decoder frame', () => {
		const data = videoData();
		expect(data.videoSampling).toBe('linear');
		const version = data.contentVersion;
		const context = createTextureUploadHarness();
		const texture = context.getWebGLTexture(data);
		data.videoSampling = 'prefilter';
		expect(data.contentVersion).toBe(version);
		expect(context.getWebGLTexture(data)).toBe(texture);
		expect(context.gl.texImage2D).toHaveBeenCalledTimes(1);
	});

	it('uses the original upload for non-power-of-two video on WebGL 1', () => {
		const data = videoData();
		data.videoSampling = 'prefilter';
		Object.defineProperty(data.source, 'videoWidth', { value: 504 });
		const ctx = Object.assign(createTextureUploadHarness(), {
			isWebGL2: false,
			videoTextures: undefined as VideoTextures | undefined,
		});
		const upload = ctx.getWebGLTexture(data);
		expect(upload).toBeDefined();
		expect(ctx.videoTextures?.sample(data, 134, 134)).toBe(upload);
		expect(ctx.videoTextures?.passes).toBe(0);
		expect(ctx.videoTextures?.failures).toBe(0);
	});

	it('holds the previous complete picture while seeking without consuming a pending revision', () => {
		const data = videoData();
		const ctx = createTextureUploadHarness();
		const ready = (value: number): void => {
			Object.defineProperty(data.source, 'readyState', { value });
		};
		ready(1);
		expect(ctx.getWebGLTexture(data)).toBeUndefined();
		ready(2);
		const first = ctx.getWebGLTexture(data);
		expect(first).toBeDefined();
		ready(1);
		BitmapData.invalidate(data);
		expect(ctx.getWebGLTexture(data)).toBe(first);
		expect(ctx.gl.texImage2D).toHaveBeenCalledTimes(1);
		ready(4);
		expect(ctx.getWebGLTexture(data)).toBe(first);
		expect(ctx.gl.texImage2D).toHaveBeenCalledTimes(2);
	});

	it('retires only the intended context and detaches all remaining uploads on replacement', () => {
		const data = videoData();
		const a = createTextureUploadHarness();
		const b = createTextureUploadHarness();
		const first = a.getWebGLTexture(data);
		const second = b.getWebGLTexture(data);
		data.$releaseTextureUpload(a);
		expect(a.gl.deleteTexture).toHaveBeenCalledExactlyOnceWith(first);
		expect(b.getWebGLTexture(data)).toBe(second);
		expect(b.gl.deleteTexture).not.toHaveBeenCalled();
		data.source = videoData().source;
		expect(b.gl.deleteTexture).toHaveBeenCalledExactlyOnceWith(second);
		expect(b.getWebGLTexture(data)).not.toBe(second);
		expect(b.gl.texImage2D).toHaveBeenCalledTimes(2);
		data.source = document.createElement('canvas');
		expect(b.gl.deleteTexture).toHaveBeenCalledTimes(2);
		expect(b.getWebGLTexture(data)).toBeDefined();
		data.source = videoData().source;
		expect(b.gl.deleteTexture).toHaveBeenCalledTimes(3);
	});

	it('owns one source per context and revision, retrying failed uploads and dimension changes', () => {
		const data = videoData();
		const a = createTextureUploadHarness();
		const b = createTextureUploadHarness();
		const first = a.getWebGLTexture(data);
		const second = b.getWebGLTexture(data);
		expect(second).not.toBe(first);
		for (let i = 0; i < 30; i++) {
			expect(a.getWebGLTexture(data)).toBe(first);
		}
		expect(a.gl.texImage2D).toHaveBeenCalledTimes(1);
		BitmapData.invalidate(data);
		vi.mocked(a.gl.texImage2D).mockImplementationOnce(() => {
			throw new Error('unavailable frame');
		});
		expect(() => a.getWebGLTexture(data)).toThrow('unavailable frame');
		expect(a.getWebGLTexture(data)).toBe(first);
		expect(a.gl.texImage2D).toHaveBeenCalledTimes(3);
		Object.defineProperty(data.source, 'videoWidth', { value: 256 });
		a.getWebGLTexture(data);
		expect(a.gl.texImage2D).toHaveBeenCalledTimes(4);
		data.$releaseTextureUpload();
		data.$releaseTextureUpload();
		expect(a.gl.deleteTexture).toHaveBeenCalledExactlyOnceWith(first);
		expect(b.gl.deleteTexture).toHaveBeenCalledExactlyOnceWith(second);
	});
});
