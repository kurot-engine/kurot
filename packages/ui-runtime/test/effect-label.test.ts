import { describe, expect, it, vi } from 'vitest';
import { Stage, ticker } from '@kurot/core';
import { Button, EffectLabel } from '@kurot/ui';
import {
	createUIAppearanceReference, createUIAssetContract, createUIDocument, createUINode, parseUIDocument,
	parseUIStyleSheet, resolveUILabelStyles, UIAssetRegistry,
} from '@kurot/ui-document';
import { createKurotUI } from '../src/index.js';
import { mockTextMeasurement, requireInstance } from './text-component-fixtures.js';

mockTextMeasurement();

const pair = '<ColorStop offset="0" color="#ffffff"/><ColorStop offset="1" color="@style:colors:ink"/>';
const stops = [{ offset: 0, color: 0xffffff }, { offset: 1, color: 0 }];
const skin = (body: string): string =>
	`<Skin xmlns="https://kurot.dev/ui/1" class="Score" states="up,down,disabled">${body}</Skin>`;
const style = parseUIStyleSheet({
	schemaVersion: 1, fonts: { default: 'ui', families: { ui: { fallback: ['serif'], faces: [{ url: 'ui.ttf', weight: 400 }] } } },
});

function project(): UIAssetRegistry {
	const assets = new UIAssetRegistry();
	assets.registerToken({ key: 'ink', tokenType: 'color', value: 0 });
	return assets;
}

function button(): ReturnType<typeof createUIDocument> {
	return createUIDocument({
		id: 'screen',
		root: createUINode({ id: 'host', type: 'kui.Button', appearance: createUIAppearanceReference('Score') }),
	});
}

describe('EffectLabel materialization', () => {
	it('applies native typography, layout, solid colors, and resolved color stops with snapshot ownership', () => {
		const authored = parseUIDocument(skin(`
			<EffectLabel id="title" text="0.30" size="42" fontFamily="@style:fonts:ui" fontWeight="900"
				letterSpacing="-1" textAlign="right" verticalAlign="bottom" textFit="shrink" minFontSize="16"
				textColor="#123456" stroke="2" strokeColor="#000001" depth="3" depthColor="@style:colors:ink"
				glow="8" glowColor="#554433" glowAlpha="0"><gradientStops>${pair}</gradientStops></EffectLabel>
			<EffectLabel id="plain"/><EffectLabel id="solid"><gradientStops/></EffectLabel>
		`));
		const result = createKurotUI(resolveUILabelStyles(authored, style), { assets: project() });
		const title = requireInstance(result.instances.get('title'), EffectLabel);
		expect(title).toMatchObject({
			text: '0.30', size: 42, fontWeight: 900, fontFamily: '"kurot-ui", serif', letterSpacing: -1,
			textAlign: 'right', verticalAlign: 'bottom', textFit: 'shrink', minFontSize: 16,
			textColor: 0x123456, stroke: 2, strokeColor: 1, depth: 3, depthColor: 0, glow: 8, glowColor: 0x554433,
			glowAlpha: 0, gradientStops: stops,
		});
		expect(result.instances.size).toBe(4);
		const copy = title.gradientStops!;
		copy[0]!.color = 0;
		expect(title.gradientStops).toEqual(stops);
		for (const key of ['plain', 'solid']) {
			const label = requireInstance(result.instances.get(key), EffectLabel);
			expect(label.gradientStops).toBeUndefined();
			expect(label.fontWeight).toBe(400);
		}
		result.dispose();
	});

	it.each([true, false])('clears, replaces, and restores a gradient in live Skin states (base present %s)', base => {
		const authored = parseUIDocument(skin(`
			<EffectLabel id="title" text="READY" textColor="#FFCC00" textColor.disabled="@style:colors:ink"
				text.down="false" fontFamily="Arial" fontFamily.down="@style:fonts:ui" depth="3" depth.disabled="0">
				${base ? '<gradientStops>' + pair + '</gradientStops>' : ''}
				<gradientStops.down>${pair.replace('#ffffff', '#ff0000')}</gradientStops.down>
				<gradientStops.disabled/>
			</EffectLabel>
		`));
		const assets = project();
		assets.registerAsset(resolveUILabelStyles({ ...authored, contract: { ...authored.contract, targetType: 'kui.Button' } }, style));
		const result = createKurotUI(button(), { assets });
		const host = requireInstance(result.root, Button);
		const live = host.skin!;
		const title = requireInstance(live.getPart('title'), EffectLabel);
		const stage = new Stage();
		stage.addChild(host);
		try {
			for (let i = 0; i < 2; i++) {
				live.currentState = 'down';
				expect(title.gradientStops).toEqual([{ offset: 0, color: 0xff0000 }, { offset: 1, color: 0 }]);
				expect([title.text, title.fontFamily]).toEqual(['false', '"kurot-ui", serif']);
				live.currentState = 'disabled';
				expect(title.gradientStops).toBeUndefined();
				expect([title.textColor, title.depth, title.text]).toEqual([0, 0, 'READY']);
				live.currentState = 'up';
				expect(title.gradientStops).toEqual(base ? stops : undefined);
				expect([title.textColor, title.depth, title.fontFamily]).toEqual([0xffcc00, 3, 'Arial']);
			}
		} finally {
			stage.removeChild(host);
			result.dispose();
		}
	});

	it('keeps programmatic color transitions in RGB range and restores the original on exit', () => {
		vi.useFakeTimers();
		const appearance = parseUIDocument(skin('<EffectLabel id="title" textColor="#FF0000"/>'));
		const assets = project();
		assets.registerAsset({
			...appearance,
			contract: {
				...appearance.contract,
				targetType: 'kui.Button',
				states: {
					up: { overrides: [] },
					down: { overrides: [{
						targetId: 'title', property: 'textColor', value: 0x0000ff,
						transition: { duration: 30, easing: 'linear' },
					}] },
				},
			},
		});
		const result = createKurotUI(button(), { assets });
		const host = requireInstance(result.root, Button);
		const live = host.skin!;
		const label = requireInstance(live.getPart('title'), EffectLabel);
		const stage = new Stage();
		stage.addChild(host);
		try {
			live.currentState = 'down';
			vi.advanceTimersByTime(15);
			ticker.update(true);
			expect(label.textColor).toBe(0x800080);
			vi.advanceTimersByTime(15);
			ticker.update(true);
			expect(label.textColor).toBe(0x0000ff);
			live.currentState = 'up';
			expect(label.textColor).toBe(0xff0000);
		} finally {
			live.currentState = 'up';
			stage.removeChild(host);
			result.dispose();
			vi.useRealTimers();
		}
	});

	it('supports typed gradient bindings and retains the last good value after invalid updates', () => {
		const doc = createUIDocument({
			id: 'amount',
			contract: createUIAssetContract({
				dataFields: { fill: { valueType: 'array', format: 'gradient-stops' } },
				dataBindings: { update: { source: 'fill', targetId: 'title', property: 'gradientStops' } },
			}),
			root: createUINode({ id: 'title', type: 'kui.EffectLabel' }),
		});
		const result = createKurotUI(doc, { data: { fill: stops }, assets: project() });
		const title = requireInstance(result.root, EffectLabel);
		expect(title.gradientStops).toEqual(stops);
		result.data.setValue('fill', []);
		expect(title.gradientStops).toBeUndefined();
		result.data.setValue('fill', stops);
		expect(() => result.data.setValue('fill', [stops[0]!])).toThrow();
		expect(() => result.data.setValue('fill', [
			stops[0]!, { offset: 1, color: { kind: 'token', tokenType: 'color', key: 'missing' } },
		])).toThrow(/missing/);
		expect(title.gradientStops).toEqual(stops);
		expect(result.data.getValue('fill')).toEqual(stops);
		result.dispose();
	});

	it('diagnoses unresolved font roles and missing colors before painting a state', () => {
		expect(() => createKurotUI(parseUIDocument(skin('<EffectLabel fontFamily="@style:fonts:ui"/>')))).toThrow(/resolveUILabelStyles/);
		const assets = project();
		const appearance = parseUIDocument(skin('<EffectLabel fontFamily.down="@style:fonts:ui"/>'));
		assets.registerAsset({ ...appearance, contract: { ...appearance.contract, targetType: 'kui.Button' } });
		expect(() => createKurotUI(button(), { assets })).toThrow(/resolveUILabelStyles/);
		expect(() => createKurotUI(parseUIDocument(skin(`<EffectLabel><gradientStops>${pair}</gradientStops></EffectLabel>`)))).toThrow(
			expect.objectContaining({ code: 'invalid-document', diagnostics: expect.arrayContaining([
				expect.objectContaining({ code: 'unknown-token', path: expect.stringContaining('gradientStops[1].color') }),
			]) }),
		);
	});
});
