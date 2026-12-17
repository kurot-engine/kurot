import { isPlainRecord } from '../validation/validationHelpers.js';
import { isUIDesignTokenReference } from './UIReference.js';
import type { UIDesignTokenReference } from './UIReference.js';

/**
 * A vertical position and either a literal RGB integer or a project palette reference.
 */
export type UIGradientStop = {
	readonly offset: number;
	readonly color: number | (UIDesignTokenReference & { readonly tokenType: 'color' });
};

/**
 * An empty list explicitly selects solid fill. Populated lists contain at least two stops.
 */
export type UIGradientStops = readonly UIGradientStop[];

/**
 * Reports the first invalid field without sorting or changing an authored hard edge.
 */
export function gradientStopsError(value: unknown): string | undefined {
	if (!Array.isArray(value) || value.length === 1) {
		return 'expected an empty list or at least two color stops';
	}
	let previous = 0;
	for (const [index, stop] of value.entries()) {
		if (!isPlainRecord(stop) || Object.keys(stop).some(key => key !== 'offset' && key !== 'color')) {
			return `[${index}] expected only offset and color`;
		}
		const { offset, color } = stop;
		if (typeof offset !== 'number' || !Number.isFinite(offset) || offset < previous || offset > 1) {
			return `[${index}].offset must be in [0, 1] and in nondecreasing order`;
		}
		previous = offset;
		if (typeof color === 'number' && Number.isInteger(color) && color >= 0 && color <= 0xffffff) {
			continue;
		}
		if (!isUIDesignTokenReference(color) || color.tokenType !== 'color') {
			return `[${index}].color must be an RGB integer or a color token`;
		}
	}
	return undefined;
}

/**
 * Validates the complete semantic value, including any unresolved color tokens.
 */
export function isUIGradientStops(value: unknown): value is UIGradientStops {
	return gradientStopsError(value) === undefined;
}
