import { expect, test } from '@playwright/test';
import type {} from '../FilterHarness.js';

for (const backend of ['webgl1', 'webgl2']) {
	const url = 'http://127.0.0.1:4174/visual-regression/filter-tests.html?backend=' + backend;

	test(backend + ' packed video pixels, shared uploads and restoration', async ({ page }) => {
		await page.goto(url);
		await page.evaluate(async () => {
			const path = './video/packed.ts';
			const tools: typeof import('../video/packed.js') = await import(path);
			await tools.packedPlayback();
		});
	});

	test(backend + ' experimental packed color and alpha planes share the engine context', async ({ page }) => {
		await page.goto(url);
		const result = await page.evaluate(async () => {
			const path = '/benchmark/video/packed.ts';
			const tools: typeof import('../../benchmark/video/packed.js') = await import(path);
			return tools.packed(tools.packedCard());
		});
		expect(result).toEqual({
			alphaMAE: 0, rgbMAE: 0, seamMax: 0, nonPMA: 0, glErrors: 0, viewportWidth: 900, restored: 1,
		});
	});

	test(backend + ' video level reuse, masks, caches, fallback and context recovery', async ({ page }) => {
		await page.goto(url);
		await page.evaluate(async () => {
			const path = './video/lifetime.ts';
			const test: typeof import('../video/lifetime.js') = await import(path);
			await test.lifetime();
		});
	});

	test(backend + ' video edge and motion error against the same RGBA master', async ({ page }) => {
		await page.goto(url);
		for (const size of [134, 138, 256, 512, 640]) {
			const result = await page.evaluate(async size => {
				const path = './video/quality.ts';
				const tools: typeof import('../video/quality.js') = await import(path);
				return tools.compare(size, 512, size < 256 ? 8 : 2);
			}, size);
			const { linear, prefilter } = result;
			expect(prefilter.stepMAE).toBeLessThanOrEqual(2);
			expect(prefilter.stepP95).toBeLessThanOrEqual(5);
			if (size < 256) {
				expect(prefilter.motionMAE).toBeLessThan(linear.motionMAE * 0.6);
				expect(prefilter.lineMAE).toBeLessThan(linear.lineMAE * 0.6);
				expect(prefilter.edgeMAE).toBeLessThan(linear.edgeMAE * 0.7);
				expect(prefilter.blackMAE).toBeLessThan(linear.blackMAE);
				expect(prefilter.whiteMAE).toBeLessThan(2);
				expect(result['mip-control'].motionMAE).toBeLessThan(linear.motionMAE);
			} else {
				expect(prefilter.lineMAE).toBeCloseTo(linear.lineMAE, 0);
				expect(prefilter.stepMAE).toBeCloseTo(linear.stepMAE, 1);
			}
		}
		expect(await page.evaluate(() => window.filterHarness.errors())).toEqual([]);
	});
}

test('30 views use a single upload and reduction per presented source revision', async ({ page }) => {
	await page.goto('http://127.0.0.1:4174/visual-regression/filter-tests.html?backend=webgl2');
	const result = await page.evaluate(async () => {
		const path = '/benchmark/video/VideoBenchmark.ts';
		const { measure }: typeof import('../../benchmark/video/VideoBenchmark.js') = await import(path);
		return measure('prefilter', 512, false, 0.4, 0.8);
	});
	expect(result.updates).toBeGreaterThan(0);
	expect(result.uploads).toBe(result.updates);
	expect(result.passes).toBe(result.uploads);
	expect(result.failures).toBe(0);
});

for (const mode of ['canvas', 'webgl', 'poll']) {
	test(mode + ' native Video clocks, paused seeks, loops, restarts and close', async ({ page }) => {
		await page.goto('http://127.0.0.1:4174/visual-regression/filter-tests.html?backend=webgl2');
		await page.evaluate(async mode => {
			const path = './video/playback.ts';
			const tools: typeof import('../video/playback.js') = await import(path);
			await tools.playback(mode === 'canvas', mode === 'poll');
		}, mode);
	});
}
