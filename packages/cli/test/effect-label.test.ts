import { describe, expect, it } from 'vitest';
import { parseUIStyleSheet } from '@kurot/ui-document';
import { compileKUI, generateCode, parseKUISkin } from '../src/core/kui/index.js';

const styleSheet = parseUIStyleSheet({
	schemaVersion: 1,
	fonts: { default: 'ui', families: { ui: { fallback: ['sans-serif'], faces: [{ url: 'ui.ttf', weight: 400 }] } } },
	colors: { gold: '#FFAA00', black: '#000000' },
});
const wrap = (body: string): string => `<Skin xmlns="https://kurot.dev/ui/1" class="WinSkin" states="down,up">${body}</Skin>`;
const stops = '<ColorStop offset="0" color="#FFFFFF"/><ColorStop offset="1" color="@style:colors:gold"/>';

describe('EffectLabel compilation', () => {
	it('emits typed components and resolved arrays without helper nodes or runtime document dependencies', () => {
		const ir = parseKUISkin(wrap(`
			<EffectLabel id="title" width="100%" size="48" fontWeight="900" fontFamily="@style:fonts:ui"
				depthColor="@style:colors:black" text="100%" glowAlpha="0" letterSpacing="-2" fontFamily.down="100">
				<gradientStops>${stops}</gradientStops><gradientStops.down/>
			</EffectLabel>
			<EffectLabel id="amount" text="0.30" textFit="shrink" minFontSize="12" fontFamily.up="@style:fonts:ui">
				<gradientStops.up>${stops}</gradientStops.up>
			</EffectLabel>
		`), undefined, [], [], undefined, styleSheet);
		expect(ir.unresolvedTags).toEqual([]);
		expect(ir.skinParts).toEqual(['title', 'amount']);
		expect(ir.children[0]?.children).toEqual([]);
		const code = generateCode(ir);
		const array = '[{"offset":0,"color":16777215},{"offset":1,"color":16755200}]';
		expect(code).toContain('new EffectLabel()');
		expect(code).toContain('title.gradientStops = ' + array);
		expect(code).toContain('title.fontFamily = ' + JSON.stringify('"kurot-ui", sans-serif'));
		expect(code).toContain('title.text = "100%"');
		expect(code).toContain('amount.text = "0.30"');
		expect(code).toContain('title.percentWidth = 100');
		expect(code).toContain('title.depthColor = 0');
		expect(code).toContain('title.glowAlpha = 0');
		expect(code).toContain('new SetProperty("title", "gradientStops", undefined)');
		expect(code).toContain('new SetProperty("amount", "gradientStops", ' + array + ')');
		expect(code).toContain('new SetProperty("amount", "fontFamily", ' + JSON.stringify('"kurot-ui", sans-serif'));
		expect(code).not.toMatch(/amount\.gradientStops =|ui-document|ui-runtime|ColorStop|@style:/);
	});

	it('emits an explicit solid assignment only when authored', () => {
		const code = compileKUI(wrap('<EffectLabel id="title"><gradientStops/></EffectLabel><EffectLabel id="plain"/>'));
		expect(code).toContain('title.gradientStops = undefined');
		expect(code).not.toContain('plain.gradientStops =');
	});

	it.each([
		'fontWeight="0"', 'size="0"', 'glowAlpha.down="2"', 'depth="-1"', 'textAlign="justify"',
		'textFit="grow"', 'multiline="false"', 'renderedSize="10"', 'textStyle="@style:labels:body"',
		'fontFamily="@style:fonts:missing"', 'gradientStops="[]"',
		'depth="@style:colors:black"', 'glowAlpha.down="@style:colors:black"',
	])('rejects invalid fields %s', attributes => {
		expect(() => compileKUI(wrap(`<EffectLabel id="title" ${attributes}/>`), undefined, { styleSheet })).toThrow();
	});

	it('diagnoses malformed or unresolved state stops and forbids display children', () => {
		const source = wrap(`<EffectLabel id="title"><gradientStops.down>${stops}</gradientStops.down></EffectLabel>`);
		expect(() => compileKUI(source)).toThrow(/down.*color.*gold/);
		expect(() => compileKUI(source.replace('offset="1"', 'offset="2"'))).toThrow(/title.gradientStops.down.*offset/);
		expect(() => compileKUI(wrap('<EffectLabel id="title"><Label/></EffectLabel>'))).toThrow(/display children/);
	});
});
