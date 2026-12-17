import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import type {} from './effect-label-fixture.js';

let bundle: string;
test.beforeAll(async () => {
	const result = await build({
		alias: { '@kurot/core': fileURLToPath(new URL('../../../core/src/index.ts', import.meta.url)) },
		entryPoints: [fileURLToPath(new URL('./effect-label-fixture.ts', import.meta.url))],
		bundle: true, write: false, format: 'iife', target: 'es2022',
	});
	bundle = result.outputFiles[0].text;
});

for (const backend of ['canvas', 'webgl1', 'webgl2'] as const) {
	test.describe(backend, () => {
		test.beforeEach(async ({ page }) => {
			await page.setContent('<style>body{margin:0;background:#0c1224}</style><canvas width="560" height="140"></canvas>');
			await page.addScriptTag({ content: bundle });
			await page.evaluate(mode => { window.effect = window.mountEffect(mode); }, backend);
		});

		test('paints the title, amount and depth at actual stage density', async ({ page }) => {
			for (const scale of [1, 1.5, 2, 3, 1]) {
				const image = await page.evaluate(ratio => {
					window.effect.counters.reset();
					window.effect.resize(ratio);
					const pixels = window.effect.pixels();
					return { ...pixels, titleScale: window.effect.counters.titleScale };
				}, scale);
				expect(image.width).toBe(560 * scale);
				expect(image.titleScale).toBe(scale);
				expect(image.title.light).toBeGreaterThan(200 * scale ** 2);
				expect(image.title.dark).toBeGreaterThan(200 * scale ** 2);
				expect(image.title.brown).toBeGreaterThan(100 * scale ** 2);
				expect(image.amount.white).toBeGreaterThan(400 * scale ** 2);
				expect(image.amount.light).toBe(0);
				expect(Math.abs(image.title.top - image.amount.top)).toBeLessThanOrEqual(2);
			}
			const portrait = await page.evaluate(() => {
				const { player, title, amount, pixels, counters } = window.effect;
				player.updateStageSize(280, 560, 560, 1120);
				for (const label of [title, amount]) {
					label.width = 140;
					label.size = 32;
					label.y = 210;
				}
				amount.x = 140;
				return { ...pixels(), scale: counters.titleScale };
			});
			expect(portrait.scale).toBe(2);
			expect(portrait.title.light).toBeGreaterThan(200);
			expect(portrait.amount.white).toBeGreaterThan(400);
			expect(Math.abs(portrait.title.top - portrait.amount.top)).toBeLessThanOrEqual(2);
		});

		test('caches transforms, updates only the amount and releases textures on removal', async ({ page }) => {
			const result = await page.evaluate(() => {
				const { title, clip, pixels, counters, benchmark, resize } = window.effect;
				resize(2);
				const first = pixels();
				const runs = [benchmark('idle'), benchmark('transform'), benchmark('count')];
				const last = pixels();
				counters.reset();
				clip.removeChild(title);
				const blank = pixels();
				clip.addChild(title);
				const restored = pixels();
				clip.removeChild(title);
				title.dispose();
				return { runs, first, last, blank, restored, release: counters.read() };
			});
			console.log(backend, JSON.stringify(result.runs));
			for (const run of result.runs) {
				const edits = run.mode === 'count' ? 300 : 0;
				expect(run).toMatchObject({
					rasters: edits, titles: 0, uploads: backend === 'canvas' ? 0 : edits,
					canvases: 0, allocations: 0, deletions: 0,
				});
			}
			expect(result.last.title.hash).toBe(result.first.title.hash);
			expect(result.last.amount.hash).not.toBe(result.first.amount.hash);
			expect(result.last.amount.bottom).toBe(result.first.amount.bottom);
			expect(result.blank.title.count).toBe(0);
			expect(result.restored.title.hash).toBe(result.first.title.hash);
			expect(result.release.deletions).toBe(backend === 'canvas' ? 0 : 2);
		});

		test('restores styles and obeys overflow, parent clipping and fractional density', async ({ page }) => {
			const result = await page.evaluate(() => {
				const { title, amount, clip, pixels, resize, Rectangle } = window.effect;
				resize(1.5);
				const plain = pixels();
				const original = window.effect.readPixels().rgba;
				title.glowColor = 0xffb000;
				title.glow = 9;
				const bright = pixels();
				title.glow = 0;
				const restored = pixels();
				const clear = window.effect.readPixels().rgba;
				let maxDiff = 0;
				for (let i = 0; i < clear.length; i++) {
					maxDiff = Math.max(maxDiff, Math.abs(clear[i] - original[i]));
				}
				title.gradientStops = undefined;
				title.textColor = 0xffffff;
				title.text = 'READY';
				title.textAlign = 'right';
				title.verticalAlign = 'bottom';
				amount.text = '';
				const ready = pixels();
				title.textFit = 'shrink';
				title.text = '12,345,678,901.00';
				title.minFontSize = 14;
				const shrunk = pixels();
				const fit = [title.size, title.renderedSize, title.textFitOverflow];
				title.width = 45;
				const clipped = pixels();
				const overflow = [title.renderedSize, title.textFitOverflow];
				title.textAlign = 'left';
				const leftClip = pixels();
				title.textAlign = 'right';
				title.text = 'HEIST';
				title.width = 280;
				title.textAlign = 'center';
				clip.scrollRect = new Rectangle(0, 0, 126, 140);
				const masked = pixels();
				return { plain, bright, restored, maxDiff, ready, shrunk, fit, clipped, leftClip, overflow, masked };
			});
			expect(result.plain.width).toBe(840);
			expect(result.bright.title.count).toBeGreaterThan(result.plain.title.count * 1.15);
			// Growing the backing store changes normalized UV rounding on WebGL.
			expect(result.maxDiff).toBeLessThanOrEqual(2);
			expect(result.restored.title.count).toBe(result.plain.title.count);
			expect(result.ready.amount.count).toBe(0);
			expect(result.ready.title.white).toBeGreaterThan(300);
			expect(result.ready.title.right).toBeGreaterThan(266);
			expect(result.ready.title.bottom).toBeGreaterThan(115);
			expect(result.fit[0]).toBe(60);
			expect(result.fit[1]).toBeLessThan(60);
			expect(result.fit[2]).toBe(false);
			expect(result.shrunk.title.right).toBeLessThan(280);
			expect(result.overflow).toEqual([14, true]);
			expect(result.clipped.title.right).toBeLessThan(45);
			expect(result.leftClip.title.hash).not.toBe(result.clipped.title.hash);
			expect(result.masked.title.count).toBeGreaterThan(0);
			expect(result.masked.title.right).toBeLessThan(126);
		});

		test('remeasures after fonts load, paints CJK and reclaims growing textures', async ({ page }) => {
			const load = async (name: string) => (await readFile(
				new URL('../../../core/test/fixtures/text/fonts/' + name + '.woff2', import.meta.url),
			)).toString('base64');
			const result = await page.evaluate(async ([latin, chinese]) => {
				const { clip, title, amount, counters, pixels, render } = window.effect;
				title.fontFamily = 'Delayed, Arial';
				title.width = NaN;
				title.fontWeight = 700;
				const first = pixels();
				const before = title.width;
				for (const [name, bytes] of [['Delayed', latin], ['Chinese', chinese]]) {
					const face = new FontFace(name, 'url(data:font/woff2;base64,' + bytes + ')');
					document.fonts.add(await face.load());
				}
				title.invalidateSize();
				const second = pixels();
				const after = title.width;
				title.fontFamily = 'Chinese';
				title.text = '领取奖励';
				title.size = 45;
				const cjk = pixels();
				counters.reset();
				amount.width = NaN;
				amount.text = '1.00';
				render();
				amount.text = '123456789.00';
				render();
				amount.text = '1.00';
				const short = pixels();
				const growth = counters.read();
				clip.removeChild(amount);
				counters.reset();
				for (let i = 0; i < 10; i++) {
					clip.addChild(amount);
					render();
					clip.removeChild(amount);
				}
				return { first, second, before, after, cjk, short, growth, cycles: counters.read() };
			}, [await load('barlow-bold'), await load('simplified')]);
			expect(result.after).toBeLessThan(result.before);
			expect(result.second.title.hash).not.toBe(result.first.title.hash);
			expect(result.cjk.title.count).toBeGreaterThan(900);
			expect(result.short.amount.right).toBeLessThan(440);
			const gpu = backend === 'canvas' ? 0 : 1;
			expect(result.growth).toMatchObject({ allocations: gpu, deletions: gpu });
			expect(result.cycles).toMatchObject({ allocations: 10 * gpu, deletions: 10 * gpu });
		});
	});
}
