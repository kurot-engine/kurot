import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import type {} from './digit-cache-fixture.js';

let bundle: string;
test.beforeAll(async () => {
	const result = await build({
		alias: { '@kurot/core': fileURLToPath(new URL('../../../core/src/index.ts', import.meta.url)) },
		entryPoints: [fileURLToPath(new URL('./digit-cache-fixture.ts', import.meta.url))],
		bundle: true, write: false, format: 'iife', target: 'es2022',
	});
	bundle = result.outputFiles[0].text;
});

for (const backend of ['webgl2', 'webgl1', 'canvas'] as const) {
	for (const effect of [false, true]) {
		test.describe(backend + (effect ? ' EffectLabel' : ' Label'), () => {
			test.beforeEach(async ({ page }) => {
				await page.setContent('<canvas></canvas>');
				await page.addScriptTag({ content: bundle });
				await page.evaluate(args => {
					window.digits = window.mountDigits(args.backend, args.effect);
				}, { backend, effect });
			});
			test('matches the uncached row through resize, alignment, signs, kerning and fitting', async ({ page }) => {
				const rows = await page.evaluate(() => {
					const { first, second, resize, compare } = window.digits;
					const results = [];
					second.cacheDigits = true;
					for (const scale of [1, 1.5, 2, 3, 1]) {
						resize(scale);
						for (const text of ['11111.11', '-1,204.50', '+98.76%', '10.34x', '888888888888888.88']) {
							for (const label of [first, second]) {
								label.text = text;
								label.textAlign = scale === 1 ? 'left' : scale === 2 ? 'center' : 'right';
								label.verticalAlign = scale === 1 ? 'bottom' : scale === 3 ? 'top' : 'middle';
								label.textFit = 'shrink';
							}
							results.push({ text, scale, ...compare() });
						}
					}
					return results;
				});
				for (const row of rows) {
					expect(row.ink).toBeGreaterThan(0);
					expect(row.sizes[0]).toBe(row.sizes[1]);
					expect(row.overflow).toEqual([false, false]);
					expect(row.delta, JSON.stringify(row)).toBeLessThanOrEqual(1);
					expect(row.error, JSON.stringify(row)).toBeLessThan(backend === 'canvas' ? 0.00001 : 0.15);
					expect(row.color, JSON.stringify(row)).toBeLessThan(backend === 'canvas' ? 0.00001 : 0.15);
				}
			});

			test('falls back as one run for clipping, missing characters and unsupported paint', async ({ page }) => {
				const rows = await page.evaluate(() => {
					const { first, second, compare } = window.digits;
					const results = [];
					second.cacheDigits = true;
					compare();
					for (const text of ['5元', '1.2×', '10\n32', '1\u00a0234', '01234567890123456789012', '7.02']) {
						for (const label of [first, second]) {
							label.text = text;
							if (text === '7.02') {
								if ('glow' in label) {
									label.glow = 4;
								} else {
									label.displayAsPassword = true;
								}
							}
						}
						results.push(compare());
					}
					return results;
				});
				for (const row of rows) {
					expect(row.ink).toBeGreaterThan(0);
					expect(row).toMatchObject({ delta: 0, error: 0 });
					// Different surface capacities can round the final color channel by one level.
					expect(row.color).toBeLessThan(0.00001);
				}
			});

			test('refreshes paint, falls back on overflow and re-enters after a detach', async ({ page }) => {
				const result = await page.evaluate(() => {
					const { first, second, player, counters, compare, draw } = window.digits;
					second.cacheDigits = true;
					const original = compare();
					for (const label of [first, second]) {
						label.strokeColor = 0xff0022;
						label.textColor = 0x0000cc;
						if ('gradientStops' in label) {
							label.gradientStops = [{ offset: 0, color: 0xee2255 }, { offset: 1, color: 0x00ffff }];
						}
					}
					const recolored = compare();
					for (const label of [first, second]) {
						label.textFit = 'shrink';
						label.width = 70;
						label.minFontSize = 35;
					}
					const clipped = compare();
					first.width = second.width = 320;
					first.text = second.text = '';
					const blank = compare();
					first.text = second.text = '88.00';
					draw();
					player.stage.removeChild(second);
					player.stage.addChild(second);
					const restored = compare();
					second.cacheDigits = false;
					const disabled = compare();
					counters.reset();
					first.text = second.text = '9.99';
					draw();
					return { original, recolored, clipped, blank, restored, disabled, after: counters.read() };
				});
				expect(result.original.ink).toBeGreaterThan(0);
				for (const row of [result.recolored, result.restored]) {
					expect(row.ink).toBeGreaterThan(0);
					expect(row.color).toBeLessThan(0.12);
				}
				expect(result.clipped.overflow).toEqual([true, true]);
				expect(result.clipped.error).toBe(0);
				expect(result.blank.ink).toBe(0);
				expect(result.disabled.error).toBeLessThan(0.00001);
				expect(result.after.uploads).toBe(backend === 'canvas' ? 0 : 2);
			});

			if (backend !== 'canvas') {
				test('keeps drawing oversized glyphs without allocating an over-budget page', async ({ page }) => {
					const result = await page.evaluate(() => {
						const { first, second, resize, draw, counters } = window.digits;
						resize(4);
						first.text = '';
						second.cacheDigits = true;
						second.size = 240;
						second.height = 320;
						second.y = 0;
						second.text = '1';
						draw();
						counters.reset();
						second.text = '2';
						draw();
						return counters.read();
					});
					expect(result).toMatchObject({ rasters: 1, uploads: 1 });
				});

				test('falls back when all 32 pages are in use and recovers a free slot', async ({ page }) => {
					const result = await page.evaluate(() => {
						const { first, second, counters, player, draw } = window.digits;
						first.cacheDigits = second.cacheDigits = true;
						const others = [];
						for (let i = 1; i <= 31; i++) {
							const other = window.digits.create();
							other.strokeColor = i;
							other.cacheDigits = true;
							other.validateNow();
							others.push(other);
						}
						second.strokeColor = 32;
						draw();
						counters.reset();
						second.text = '9001';
						draw();
						const full = counters.read();
						player.stage.removeChild(others[0]);
						second.text = '9002';
						draw();
						counters.reset();
						second.text = '9003';
						draw();
						return { full, recovered: counters.read() };
					});
					expect(result.full.uploads).toBe(1);
					expect(result.recovered.uploads).toBe(0);
				});

				test('uses whole runs while the fitted style changes, then shares again', async ({ page }) => {
					const result = await page.evaluate(() => {
						const { first, second, counters, draw } = window.digits;
						first.cacheDigits = second.cacheDigits = true;
						draw();
						counters.reset();
						for (let i = 1; i <= 8; i++) {
							first.size = second.size = 40 + i;
							first.text = second.text = String(125 + i);
							draw();
						}
						const varying = counters.read();
						first.text = second.text = '124';
						draw();
						counters.reset();
						first.text = second.text = '126';
						draw();
						return { varying, stable: counters.read() };
					});
					expect(result.varying.deletions).toBeLessThan(8);
					expect(result.varying.rasters).toBeGreaterThan(0);
					expect(result.stable).toMatchObject({ uploads: 0, canvases: 0, rasters: 0 });
				});

				test('rebuilds the page after loading the requested font', async ({ page }) => {
					const path = new URL('../../../core/test/fixtures/text/fonts/barlow-bold.woff2', import.meta.url);
					const result = await page.evaluate(async encoded => {
						const { first, second, compare, counters, draw } = window.digits;
						first.fontFamily = second.fontFamily = 'LateBarlow, Arial';
						second.cacheDigits = true;
						const before = compare();
						const bytes = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
						const face = await new FontFace('LateBarlow', bytes, { weight: '700' }).load();
						document.fonts.add(face);
						await document.fonts.ready;
						first.invalidateSize();
						second.invalidateSize();
						const after = compare();
						first.cacheDigits = true;
						draw();
						counters.reset();
						first.text = second.text = '91.35';
						draw();
						return { before, after, changes: counters.read() };
					}, (await readFile(path)).toString('base64'));
					expect(result.before.ink).not.toBe(result.after.ink);
					expect(result.after.delta).toBeLessThanOrEqual(1);
					expect(result.after.error).toBeLessThan(0.15);
					expect(result.changes.uploads).toBe(0);
				});

				test('restores the shared upload once after losing the WebGL context', async ({ page }) => {
					const result = await page.evaluate(async () => {
						const { first, second, canvas, gl, player, compare, draw } = window.digits;
						const ext = gl!.getExtension('WEBGL_lose_context')!;
						const once = (name: string): Promise<unknown> =>
							new Promise(resolve => canvas.addEventListener(name, resolve, { once: true }));
						first.cacheDigits = second.cacheDigits = true;
						const initial = compare();
						const lost = once('webglcontextlost');
						ext.loseContext();
						await lost;
						await new Promise(resolve => setTimeout(resolve, 60));
						const ready = once('webglcontextrestored');
						ext.restoreContext();
						await ready;
						const before = player.textureContext!.textureUploads;
						const restored = compare();
						const after = player.textureContext!.textureUploads;
						first.text = second.text = '8888.88';
						draw();
						const next = player.textureContext!.textureUploads;
						player.destroy();
						player.destroy();
						return { initial, restored, uploaded: after - before, updated: next - after };
					});
					expect(result.initial.ink).toBeGreaterThan(0);
					expect(result.restored).toEqual(result.initial);
					expect(result.uploaded).toBe(1);
					expect(result.updated).toBe(0);
				});
			}

			test('shares a single page across changes and releases it with the final owner', async ({ page }) => {
				const result = await page.evaluate(() => {
					const { first, second, player, counters, draw } = window.digits;
					const defaults = [first.cacheDigits, second.cacheDigits];
					first.cacheDigits = second.cacheDigits = true;
					counters.reset();
					const uploads = player.textureContext?.textureUploads ?? 0;
					draw();
					const warm = (player.textureContext?.textureUploads ?? 0) - uploads;
					counters.reset();
					for (const value of ['888.99', '-1,230.45', '+7.89x', '100.00']) {
						first.text = value;
						second.text = '5' + value;
						draw();
					}
					const changes = counters.read();
					counters.reset();
					player.stage.removeChild(first);
					const one = counters.read();
					player.stage.removeChild(second);
					const last = counters.read();
					return { defaults, warm, changes, one, last };
				});
				expect(result.defaults).toEqual([false, false]);
				if (backend === 'canvas') {
					expect(result.changes.rasters).toBeGreaterThan(0);
					return;
				}
				expect(result.warm).toBe(1);
				expect(result.changes).toMatchObject({ rasters: 0, uploads: 0, allocations: 0, canvases: 0, deletions: 0 });
				expect(result.one.deletions).toBe(0);
				expect(result.last.deletions).toBe(1);
			});
		});
	}
}
