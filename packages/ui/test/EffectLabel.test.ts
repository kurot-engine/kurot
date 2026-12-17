import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Rectangle } from '@kurot/core';
import { PropertyEvent, EffectLabel, UIContext } from '../src/index.js';
import { createTextMetrics } from './helpers/text-metrics.js';

const context = {
	font: '',
	letterSpacing: '0px',
	measureText(text: string): TextMetrics {
		const size = Number(/([\d.]+)px/.exec(this.font)?.[1]);
		const advance = size / 2 + Number.parseFloat(this.letterSpacing);
		return {
			...createTextMetrics(text.length * advance),
			fontBoundingBoxAscent: size,
			fontBoundingBoxDescent: size / 4,
		};
	},
};

beforeEach(() => {
	vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context as unknown as CanvasRenderingContext2D);
});
afterEach(() => vi.restoreAllMocks());

describe('EffectLabel', () => {
	it('uses a single stable line, includes tracking and sends one notification per text change', () => {
		const label = new EffectLabel('1234\nignored');
		label.size = 20;
		label.fontWeight = 900;
		label.letterSpacing = 2;
		expect([label.width, label.height]).toEqual([48, 25]);
		const changes: string[] = [];
		label.addEventListener(PropertyEvent.PROPERTY_CHANGE, event => changes.push(event.property));
		label.text = '12';
		label.text = '12';
		expect([label.width, label.height]).toEqual([24, 25]);
		label.text = '';
		expect([label.width, label.height]).toEqual([0, 0]);
		expect(changes).toEqual(['text', 'text']);
	});
});

it('fits the effects inside a fixed frame, retaining authored size and minimum overflow', () => {
	const label = new EffectLabel('8888');
	label.size = 40;
	label.stroke = 2;
	label.depth = 3;
	label.glow = 4;
	expect(label.width).toBeGreaterThan(96);
	expect(label.height).toBeGreaterThan(69);
	label.textFit = 'shrink';
	label.width = 70;
	expect(label.height).toBeLessThan(69);
	expect(label.renderedSize).toBeLessThan(40);
	expect(label.size).toBe(40);
	label.width = 2;
	label.validateSize();
	expect(label.renderedSize).toBe(12);
	expect(label.textFitOverflow).toBe(true);
	label.width = NaN;
	expect(label.width).toBeGreaterThan(96);
	expect(label.renderedSize).toBe(40);
	expect(label.textFitOverflow).toBe(false);
});

it('copies color stops on both boundaries and rejects invalid styles atomically', () => {
	const label = new EffectLabel('HEIST');
	const stops = [{ offset: 0, color: 0 }, { offset: 0.5, color: 1 }, { offset: 0.5, color: 2 }];
	label.gradientStops = stops;
	stops[0].color = 5;
	const snapshot = label.gradientStops!;
	expect(snapshot[0].color).toBe(0);
	snapshot[0].color = 6;
	expect(label.gradientStops?.[0].color).toBe(0);
	for (const invalid of [[], stops.slice(1, 2), [...stops].reverse(), [...stops, { offset: 1.2, color: 0 }],
		[...stops, { offset: NaN, color: 0 }], [...stops, { offset: 1, color: -1 }]]) {
		expect(() => label.gradientStops = invalid).toThrow(RangeError);
	}
	expect(label.gradientStops?.length).toBe(3);
	label.gradientStops = undefined;
	expect(label.gradientStops).toBeUndefined();
	expect(() => label.fontWeight = 1001).toThrow(RangeError);
	expect(() => label.size = Infinity).toThrow(RangeError);
	expect(() => label.glow = -1).toThrow(RangeError);
	expect(() => label.stroke = NaN).toThrow(RangeError);
	expect(() => label.depth = -1).toThrow(RangeError);
	expect(() => label.minFontSize = 0).toThrow(RangeError);
	expect(() => label.textColor = 0x1000000).toThrow(RangeError);
});

it('keeps the preferred width independent of a temporary parent allocation', () => {
	const label = new EffectLabel('1234567890');
	label.size = 30;
	label.textFit = 'shrink';
	label.validateSize();
	expect(label.width).toBe(150);
	label.setLayoutBoundsSize(80, NaN);
	label.validateSize();
	expect(label.renderedSize).toBeCloseTo(16, 0);
	const bounds = new Rectangle();
	label.getPreferredBounds(bounds);
	expect(bounds.width).toBe(150);
	label.setLayoutBoundsSize(NaN, NaN);
	expect(label.width).toBe(150);
	expect(label.renderedSize).toBe(30);
	label.maxWidth = 100;
	expect(label.height).toBe(25);
	expect(label.renderedSize).toBeCloseTo(20, 0);
});

it('uses the UI font, recovers after temporary constraints and refreshes measurements on font readiness', () => {
	const scope = new UIContext({ skins: {}, assetAdapter: { getAsset: vi.fn() }, fontFamily: 'Initial' });
	const label = scope.run(() => new EffectLabel('1234'));
	label.size = 30;
	expect(label.fontFamily).toBe('Initial');
	expect(label.width).toBe(60);
	vi.spyOn(context, 'measureText').mockImplementation(value => ({
		...createTextMetrics(20 * value.length), fontBoundingBoxAscent: 32, fontBoundingBoxDescent: 8,
	}));
	label.invalidateSize();
	expect([label.width, label.height]).toEqual([80, 40]);
	scope.dispose();
});
