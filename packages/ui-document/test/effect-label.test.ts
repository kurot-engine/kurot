import { describe, expect, it } from 'vitest';
import {
	createKurotUIFoundationRegistry, findUINode, isUIGradientStops, isUIPropertyDefinitionAssignable,
	matchesUIPropertyDefinition, parseUIDocument, parseUIStyleSheet, resolveUILabelStyles, resolveUIStyleColors,
	serializeUIDocument, UIAssetRegistry, UIDocumentHistory, validateUIAssetRegistry, validateUIDocumentComponents,
} from '../src/index.js';
import type { UIGradientStops, UIPropertyValue } from '../src/index.js';

const registry = createKurotUIFoundationRegistry();
const pair = '<ColorStop offset="0" color="#000000"/><ColorStop offset="1" color="@style:colors:gold"/>';
const skin = (body: string): string =>
	`<Skin xmlns="https://kurot.dev/ui/1" class="Win" states="up,down">${body}</Skin>`;
const source = skin(`<EffectLabel id="title" text="0.30" text.down="false" fontWeight="900" size="48"
	fontFamily="@style:fonts:primary" fontFamily.down="@style:fonts:alt" textColor="#FFFFFF" depthColor="@style:colors:gold"
	stroke="1" strokeColor="#000000" depth="3" glow="8" glowAlpha="0" glowColor="#FF0000" letterSpacing="-1"
	textAlign="center" verticalAlign="middle" textFit="shrink" minFontSize="16">
	<gradientStops>${pair}</gradientStops><gradientStops.down/><gradientStops.up>${pair}</gradientStops.up>
</EffectLabel><EffectLabel id="empty"/>`);
const style = parseUIStyleSheet({
	schemaVersion: 1, colors: { gold: '#FFAA00' },
	fonts: { default: 'primary', families: {
		primary: { fallback: ['sans-serif'], faces: [{ url: 'primary.ttf', weight: 400 }] },
		alt: { fallback: [], faces: [{ url: 'alt.ttf', weight: 400 }] },
	} },
});

describe('EffectLabel authoring', () => {
	it('round-trips stops, state clears, project roles, literal strings and omitted defaults', () => {
		const doc = parseUIDocument(source);
		const stops: UIGradientStops = [{ offset: 0, color: 0 }, { offset: 1, color: { kind: 'token', tokenType: 'color', key: 'gold' } }];
		const value: UIPropertyValue = stops;
		expect(doc.root.children[0]?.properties).toMatchObject({ gradientStops: value, text: '0.30', glowAlpha: 0 });
		expect(doc.root.children[0]?.children).toEqual([]);
		expect(doc.root.children[1]?.properties).toEqual({});
		expect(doc.contract.states.down?.overrides.map(item => item.value)).toEqual(['false', '@style:fonts:alt', []]);
		expect(validateUIDocumentComponents(doc, registry)).toEqual([]);
		const xml = serializeUIDocument(doc);
		expect(xml).toContain('<gradientStops.down />');
		expect(xml).toContain('<ColorStop offset="1" color="@style:colors:gold" />');
		expect(parseUIDocument(xml)).toEqual(doc);
		const resolved = resolveUIStyleColors(resolveUILabelStyles(doc, style), style.colors);
		expect(resolved.root.children[0]?.properties).toMatchObject({
			depthColor: 0xffaa00, fontFamily: '"kurot-primary", sans-serif',
			gradientStops: [{ offset: 0, color: 0 }, { offset: 1, color: 0xffaa00 }],
		});
		expect(resolved.contract.states.down?.overrides[1]?.value).toBe('"kurot-alt"');
		expect(resolved.contract.states.up?.overrides[0]?.value).toEqual(resolved.root.children[0]?.properties.gradientStops);
		expect(serializeUIDocument(doc)).toBe(xml);
		expect(() => resolveUILabelStyles(doc)).toThrow(/title.*fontFamily/);
		expect(() => resolveUIStyleColors(doc, {})).toThrow(/gold/);
		const assets = new UIAssetRegistry();
		assets.registerAsset(doc);
		expect(validateUIAssetRegistry(assets).some(item => item.path.endsWith('gradientStops[1].color.key'))).toBe(true);
		assets.registerToken({ key: 'gold', tokenType: 'color', value: 0xffaa00 });
		expect(validateUIAssetRegistry(assets)).toEqual([]);
	});

	it('keeps explicit empty distinct from omission through editing and undo', () => {
		const doc = parseUIDocument(skin('<EffectLabel id="title"/>'));
		const history = new UIDocumentHistory(doc);
		history.commit({ id: 'stops', expectedRevision: 0, summary: 'Solid fill', operations: [
			{ kind: 'set-node-property', nodeId: 'title', property: 'gradientStops', value: [] },
		] });
		expect(serializeUIDocument(history.snapshot.document)).toContain('<gradientStops />');
		history.undo();
		expect(serializeUIDocument(history.snapshot.document)).not.toContain('gradientStops');
		history.redo();
		expect(findUINode(history.snapshot.document.root, 'title')?.properties.gradientStops).toEqual([]);
	});

	it('accepts equal offsets and constrains the direction of typed bindings', () => {
		const property = registry.resolve('kui.EffectLabel')!.properties.gradientStops!;
		expect(property.format).toBe('gradient-stops');
		expect(matchesUIPropertyDefinition([{ offset: 0.5, color: 0 }, { offset: 0.5, color: 0xffffff }], property)).toBe(true);
		expect(isUIPropertyDefinitionAssignable({ valueType: 'array' }, property)).toBe(false);
		expect(isUIPropertyDefinitionAssignable({ valueType: 'array', format: 'text-flow' }, property)).toBe(false);
		expect(isUIPropertyDefinitionAssignable(property, property)).toBe(true);
		expect(isUIPropertyDefinitionAssignable(property, { valueType: 'array' })).toBe(true);
		expect(() => registry.register({ type: 'custom.Bad', properties: {
			stops: { valueType: 'object', format: 'gradient-stops' },
		} })).toThrow('array value type');
		for (const stop of [
			{ offset: Infinity, color: 0 }, { offset: NaN, color: 0 }, { offset: -0.1, color: 1 }, { offset: 1.1, color: 1 },
			{ offset: 0, color: -1 }, { offset: 1, color: 0.5 }, { offset: 1, color: 0x1000000 },
			{ offset: 0, color: 1, extra: true }, { offset: 1, color: { kind: 'token', tokenType: 'number', key: 'x' } },
		]) {
			expect(isUIGradientStops([{ offset: 0, color: 0 }, stop])).toBe(false);
		}
		expect(isUIGradientStops(new Array(2))).toBe(false);
		expect(isUIGradientStops([{ offset: 0, color: 0 }])).toBe(false);
	});

	it.each([
		'<gradientStops><ColorStop offset="0" color="#000000" /></gradientStops>',
		`<gradientStops>${pair.replace('offset="1"', 'offset="-1"')}</gradientStops>`,
		`<gradientStops>${pair.replace('offset="1"', 'offset="0.2"').replace('offset="0"', 'offset="1"')}</gradientStops>`,
		`<gradientStops>${pair.replace('#000000', '0.5')}</gradientStops>`,
		`<gradientStops>${pair.replace('#000000', '@token:color:x')}</gradientStops>`,
		`<gradientStops>${pair.replace('offset="0"', 'extra="0"')}</gradientStops>`,
		'<gradientStops a="1"/>', '<gradientStops><Span/></gradientStops>', '<gradientStops.bad/>',
		'<gradientStops/><gradientStops/>', '<gradientStops.down/><gradientStops.down/>',
	])('rejects invalid metadata with component identity and property %s', body => {
		expect(() => parseUIDocument(skin(`<EffectLabel id="win">${body}</EffectLabel>`))).toThrow(/win.*gradientStops/);
	});

	it('keeps existing scalar properties on custom components and supports metadata on project subclasses', () => {
		const wrap = (children: string): string => skin(children).replace('<Skin ',
			'<Skin xmlns:custom="https://kurot.dev/components/custom" ');
		const doc = parseUIDocument(wrap(`
			<custom:Chart id="chart" gradientStops="warm" gradientStops.down="cool"/>
			<custom:Headline id="title"><gradientStops>${pair}</gradientStops><gradientStops.down/></custom:Headline>
		`));
		expect(doc.root.children[0]?.properties.gradientStops).toBe('warm');
		expect(doc.contract.states.down?.overrides.map(item => item.value)).toEqual(['cool', []]);
		expect(parseUIDocument(serializeUIDocument(doc))).toEqual(doc);
		expect(() => parseUIDocument(wrap('<custom:Chart gradientStops="warm"><gradientStops/></custom:Chart>')))
			.toThrow(/duplicate/);
		expect(() => parseUIDocument(wrap('<custom:Chart gradientStops.down="warm"><gradientStops.down/></custom:Chart>')))
			.toThrow(/duplicate/);
	});

	it('resolves font roles for variants without changing authored values', () => {
		const doc = parseUIDocument(skin('<EffectLabel id="title"/>'));
		const variants = { compact: { overrides: [{ targetId: 'title', property: 'fontFamily', value: '@style:fonts:alt' }] } };
		const preview = resolveUILabelStyles({ ...doc, contract: { ...doc.contract, variants } }, style);
		expect(preview.contract.variants.compact?.overrides[0]?.value).toBe('"kurot-alt"');
		expect(variants.compact.overrides[0]?.value).toBe('@style:fonts:alt');
	});

	it('rejects foreign targets, attributes, invalid scalar ranges, and non-effect fields', () => {
		expect(() => parseUIDocument(skin('<Label><gradientStops/></Label>'))).toThrow(/gradientStops/);
		expect(() => parseUIDocument(skin('<EffectLabel gradientStops.down="[]"/>'))).toThrow(/property element/);
		for (const property of ['multiline="true"', 'size="0"', 'minFontSize="0"', 'textFit="auto"', 'fontWeight="0"',
			'fontWeight="1001"', 'glowAlpha="1.2"', 'depth="-1"', 'glow="-1"', 'textAlign="justify"', 'bold="true"']) {
			const doc = parseUIDocument(skin(`<EffectLabel ${property}/>`));
			expect(validateUIDocumentComponents(doc, registry)).toHaveLength(1);
		}
	});
});
