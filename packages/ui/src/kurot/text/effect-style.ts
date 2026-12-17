import type { EffectColorStop } from '../components/EffectLabel.js';

export interface EffectStyle {
	size: number;
	fontWeight: number;
	letterSpacing: number;
	minFontSize: number;
	stroke: number;
	depth: number;
	glow: number;
	textColor: number;
	strokeColor: number;
	depthColor: number;
	glowColor: number;
	glowAlpha: number;
}

export function createEffectStyle(size: number, textColor: number): EffectStyle {
	return {
		size,
		fontWeight: 400,
		letterSpacing: 0,
		minFontSize: 12,
		stroke: 0,
		depth: 0,
		glow: 0,
		textColor,
		strokeColor: 0,
		depthColor: 0,
		glowColor: 0xffffff,
		glowAlpha: 1,
	};
}

export function checked(value: number, min = 0, max: number = Infinity): number {
	if (!Number.isFinite(value) || value < min || value > max) {
		throw new RangeError(`Expected a finite value in [${min}, ${max}].`);
	}
	return value;
}

export function color(value: number): number {
	if (!Number.isInteger(value)) {
		throw new RangeError('Expected a 24-bit RGB color.');
	}
	return checked(value, 0, 0xffffff);
}

export function copyStops(stops?: readonly EffectColorStop[]): EffectColorStop[] | undefined {
	if (!stops) {
		return undefined;
	}
	if (stops.length < 2) {
		throw new RangeError('A gradient needs at least two color stops.');
	}
	let previous = 0;
	return Array.from(stops, stop => {
		if (!stop) {
			throw new RangeError('Missing gradient color stop.');
		}
		previous = checked(stop.offset, previous, 1);
		return { offset: previous, color: color(stop.color) };
	});
}

export function sameStops(a?: EffectColorStop[], b?: EffectColorStop[]): boolean {
	if (!a || !b) {
		return a === b;
	}
	return a.length === b.length && a.every((stop, i) => stop.color === b[i].color && stop.offset === b[i].offset);
}
