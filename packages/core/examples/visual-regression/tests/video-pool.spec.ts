import { test } from '@playwright/test';

for (const mode of ['webgl1', 'webgl2', 'canvas']) {
	test(mode + ' pooled video pixels, clocks, idle reuse and final release', async ({ page }) => {
		await page.goto('http://127.0.0.1:4174/visual-regression/filter-tests.html?backend=' + mode);
		await page.evaluate(async canvasMode => {
			const path = './video/pool.ts';
			const tools: typeof import('../video/pool.js') = await import(path);
			await tools.pooledPlayback(canvasMode);
		}, mode === 'canvas');
	});
}
