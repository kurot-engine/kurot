import { expect, test } from '@playwright/test';
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';

const packages = fileURLToPath(new URL('../../../', import.meta.url));
const alias = {
	'@kurot/core': packages + 'core/src/index.ts',
	'@kurot/ui': packages + 'ui/dist/index.js',
	'@kurot/ui-document': packages + 'ui-document/src/index.ts',
	'@kurot/ui-runtime': packages + 'ui-runtime/src/index.ts',
};
const source = `<Skin xmlns="https://kurot.dev/ui/1" class="Score" states="up,down,disabled">
	<EffectLabel id="title" width="280" height="140" text="HEIST" size="60" fontWeight="900"
		fontFamily="@style:fonts:ui" letterSpacing="2" textAlign="center" depth="3" depthColor="#77460A"
		stroke="1" strokeColor="#77460A" textColor.disabled="#C0C0C0" glow.down="6" glowColor.down="#428AFF">
		<gradientStops>
			<ColorStop offset="0" color="#FFF4AE"/>
			<ColorStop offset="0.68" color="@style:colors:gold"/>
			<ColorStop offset="1" color="#E89715"/>
		</gradientStops>
		<gradientStops.down>
			<ColorStop offset="0" color="#FFFFFF"/>
			<ColorStop offset="1" color="@style:colors:blue"/>
		</gradientStops.down>
		<gradientStops.disabled/>
	</EffectLabel>
	<EffectLabel id="amount" x="280" width="280" height="140" text="0.30" size="60"
		fontFamily="@style:fonts:ui" textColor="#EAF6FF" fontWeight="900" textAlign="center"
		textFit="shrink" text.down="123456.78" />
</Skin>`;
const style = {
	schemaVersion: 1,
	fonts: { default: 'ui', families: { ui: { fallback: ['Arial', 'sans-serif'], faces: [{ url: 'ui.ttf', weight: 400 }] } } },
	colors: { gold: '#FFBD30', blue: '#26A8FF' },
};

let bundle: string;
test.beforeAll(async () => {
	// Use the checkout compiler and semantic kernel even when these SDKs are not published together.
	const tools = await build({
		stdin: {
			contents: `import { compileKUI } from './cli/src/core/kui/index.ts';
				import { parseUIStyleSheet } from '@kurot/ui-document';
				export const compile = (source, sheet) => compileKUI(source, undefined, {styleSheet: parseUIStyleSheet(sheet)});`,
			resolveDir: packages,
		},
		alias, bundle: true, write: false, format: 'esm', platform: 'node', target: 'es2022',
	});
	const compiler: { compile(xml: string, sheet: typeof style): string } =
		await import('data:text/javascript;base64,' + Buffer.from(tools.outputFiles[0].contents).toString('base64'));
	const skin = compiler.compile(source, style);
	expect(skin).not.toMatch(/ui-runtime|ui-document|@style:|new ColorStop/);
	const result = await build({
		alias, bundle: true, write: false, format: 'iife', target: 'es2022',
		entryPoints: [packages + 'ui/test/browser/effect-label-kui-fixture.ts'],
		define: { KUI_XML: JSON.stringify(source), KUI_STYLE: JSON.stringify(style) },
		plugins: [{
			name: 'compiled-skin',
			setup(builder) {
				builder.onResolve({ filter: /effect-label-skin\.js$/ }, () => ({ path: 'Score', namespace: 'skin' }));
				builder.onLoad({ filter: /.*/, namespace: 'skin' }, () => ({ contents: skin, resolveDir: packages }));
			},
		}],
	});
	bundle = result.outputFiles[0].text;
});

for (const backend of ['canvas', 'webgl1', 'webgl2'] as const) {
	test(`EffectLabel native, compiled Skin and runtime pixels match on ${backend}`, async ({ page }) => {
		await page.setContent('<!doctype html>');
		await page.addScriptTag({ content: bundle });
		for (const scale of [1, 2, 3]) {
			const result = await page.evaluate(([mode, density]) => window.compareEffect(mode, density), [backend, scale] as const);
			expect(result.maxDiff).toBe(0);
			expect(result.minInk).toBeGreaterThan(1000 * scale ** 2);
			expect(new Set(result.hashes.slice(0, 3)).size).toBe(3);
			// A growing WebGL texture can round an edge channel differently after the size change.
			expect(result.restoredDiff).toBeLessThanOrEqual(backend === 'canvas' ? 0 : 2);
		}
	});
}
