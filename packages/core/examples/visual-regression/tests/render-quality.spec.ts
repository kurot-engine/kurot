import { test, expect } from '@playwright/test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

declare global {
	interface Window {
		qualitySDK: typeof import('../../../src/index.js');
	}
}
let bundle: string;
test.beforeAll(async () => {
	const result = await build({
		entryPoints: [fileURLToPath(new URL('../../../src/index.ts', import.meta.url))],
		bundle: true,
		write: false,
		format: 'iife',
		globalName: 'qualitySDK',
		target: 'es2022',
	});
	bundle = result.outputFiles[0].text;
});
test.use({ deviceScaleFactor: 3 });
for (const backend of ['webgl2', 'webgl1', 'canvas'] as const) {
	test(backend + ' density, shared sampling, pixel output and restoration', async ({ page }) => {
		await page.setContent('<div style="width:64px;height:64px"><canvas></canvas></div>');
		await page.addScriptTag({ content: bundle });
		const report = await page.evaluate(async backend => {
			const { createPlayer, Bitmap, BitmapData, Texture } = window.qualitySDK;
			const canvas = document.querySelector('canvas')!;
			if (backend === 'canvas') {
				canvas.getContext('2d');
			}
			if (backend === 'webgl1') {
				canvas.getContext('webgl', { stencil: true });
			}
			const app = createPlayer({ canvas, contentWidth: 64, contentHeight: 64 });
			const { player, screenAdapter } = app;
			const widths = [canvas.width];
			screenAdapter.resolutionPolicy = {};
			widths.push(canvas.width);
			screenAdapter.resolutionPolicy = { maxPixels: 96 * 96 };
			widths.push(canvas.width);
			screenAdapter.resolution = 1;
			widths.push(canvas.width);
			const source = document.createElement('canvas');
			source.width = source.height = 64;
			const c = source.getContext('2d')!;
			c.fillStyle = 'black';
			c.fillRect(0, 0, 64, 64);
			c.fillStyle = 'white';
			for (let x = 3; x < 64; x += 8) {
				c.fillRect(x, 0, 2, 64);
			}
			const data = new BitmapData(source),
				texture = new Texture();
			texture.setBitmapData(data);
			for (let i = 0; i < 3; i++) {
				const b = new Bitmap(texture);
				b.width = b.height = 8;
				b.x = i * 8;
				b.smoothing = i !== 1;
				app.stage.addChild(b);
			}
			player.setFrameStatsWindow(10);
			const gl =
				backend === 'canvas'
					? null
					: backend === 'webgl1'
						? canvas.getContext('webgl')
						: canvas.getContext('webgl2');
			const sample = () => {
				player.render(true, 0);
				const bytes = new Uint8Array(24 * 4);
				if (gl) {
					gl.bindFramebuffer(gl.FRAMEBUFFER, null);
					gl.readPixels(0, 63, 24, 1, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
				} else {
					bytes.set(canvas.getContext('2d')!.getImageData(0, 0, 24, 1).data);
				}
				return [bytes[0], bytes[32], bytes[64]];
			};
			const linear = sample();
			data.minification = 'trilinear';
			const filtered = sample();
			sample();
			const before = player.getFrameStats();
			const ext = gl?.getExtension('WEBGL_lose_context');
			if (ext) {
				await new Promise<void>(resolve => {
					canvas.addEventListener('webglcontextlost', () => setTimeout(() => ext.restoreContext(), 80), {
						once: true,
					});
					canvas.addEventListener('webglcontextrestored', () => resolve(), { once: true });
					ext.loseContext();
				});
			}
			const restored = sample();
			data.minification = 'linear';
			const reset = sample();
			const result = {
				widths,
				logical: app.stage.stageWidth,
				linear,
				filtered,
				restored,
				reset,
				before,
				after: player.getFrameStats(),
				lost: !!ext,
				error: gl?.getError(),
			};
			texture.dispose();
			app.destroy();
			return result;
		}, backend);
		expect(report.widths).toEqual([128, 192, 96, 64]);
		expect(report.logical).toBe(64);
		expect(report.before?.samples).toBe(2);
		expect(report.reset).toEqual(report.linear);
		expect(report.restored).toEqual(report.filtered);
		if (backend === 'canvas') {
			expect(report.before?.mipmapBuilds).toBe(0);
			expect(report.filtered).toEqual(report.linear);
		} else {
			expect(report.error).toBe(0);
			expect(report.linear).toEqual([255, 255, 255]);
			expect(report.filtered[0]).toBeCloseTo(64, 0);
			expect(report.filtered[1]).toBe(255);
			expect(report.filtered[2]).toBe(report.filtered[0]);
			expect(report.before?.mipmapBuilds).toBe(1);
			expect(report.after?.mipmapBuilds).toBe(report.lost ? 2 : 1);
		}
	});
}

test('rejects conflicting startup settings before binding a renderer', async ({ page }) => {
	await page.addScriptTag({ content: bundle });
	expect(
		await page.evaluate(() => {
			const canvas = document.createElement('canvas');
			try {
				window.qualitySDK.createPlayer({ canvas, resolution: 1, resolutionPolicy: {} });
			} catch (error) {
				return error instanceof TypeError && !!canvas.getContext('2d');
			}
			return false;
		}),
	).toBe(true);
});
