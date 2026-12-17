import type { EffectColorStop, EffectLabel } from '@kurot/ui';
import { isUIGradientStops } from '@kurot/ui-document';
import { invalidRuntimeValue, requireNumber, requireString } from './valueGuards.js';

/**
 * Skin states bypass ordinary setters in the adapter. Normalize the same two
 * authored values before either direct assignment or native SetProperty.
 */
export function nativeEffectValue(name: string, value: unknown, path: string): unknown {
	if (name === 'gradientStops') {
		return requireStops(value, path);
	}
	if (name === 'fontFamily') {
		return requireFamily(value, path);
	}
	return value;
}

function requireFamily(value: unknown, path: string): string {
	const family = requireString(value, path);
	if (family.startsWith('@style:')) {
		throw invalidRuntimeValue('a CSS family expanded with resolveUILabelStyles()', path);
	}
	return family;
}

function requireStops(value: unknown, path: string): readonly EffectColorStop[] | undefined {
	if (!isUIGradientStops(value)) {
		throw invalidRuntimeValue('an ordered gradientStops array', path);
	}
	if (value.length === 0) {
		return undefined;
	}
	if (!value.every((stop): stop is EffectColorStop => typeof stop.color === 'number')) {
		throw invalidRuntimeValue('a gradient with resolved RGB colors', path);
	}
	return value;
}

/**
 * Apply the single-line surface only. All native setters retain ownership of cached pixels.
 */
export function applyEffectLabelProperty(target: EffectLabel, name: string, value: unknown, path: string): boolean {
	switch (name) {
		case 'text':
			target.text = requireString(value, path);
			return true;
		case 'fontFamily':
			target.fontFamily = requireFamily(value, path);
			return true;
		case 'gradientStops':
			target.gradientStops = requireStops(value, path);
			return true;
		case 'textFit':
			if (value !== 'none' && value !== 'shrink') {
				throw invalidRuntimeValue('none or shrink', path);
			}
			target.textFit = value;
			return true;
		case 'textAlign':
			if (value !== 'left' && value !== 'center' && value !== 'right') {
				throw invalidRuntimeValue('left, center or right', path);
			}
			target.textAlign = value;
			return true;
		case 'verticalAlign':
			if (value !== 'top' && value !== 'middle' && value !== 'bottom') {
				throw invalidRuntimeValue('top, middle or bottom', path);
			}
			target.verticalAlign = value;
			return true;
		case 'size':
		case 'fontWeight':
		case 'minFontSize':
		case 'letterSpacing':
		case 'textColor':
		case 'stroke':
		case 'strokeColor':
		case 'depth':
		case 'depthColor':
		case 'glow':
		case 'glowColor':
		case 'glowAlpha':
			target[name] = requireNumber(value, path);
			return true;
		default:
			return false;
	}
}
