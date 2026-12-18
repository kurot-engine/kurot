import type { EffectLabel } from '../components/EffectLabel.js';
import { getOutlineInsets } from './outline-insets.js';

export interface EffectLine {
	text: string;
	size: number;
	advance: number;
	width: number;
	height: number;
	left: number;
	top: number;
	frame: number;
	baseline: number;
	overflow: boolean;
}

export function applyFont(ctx: CanvasRenderingContext2D, label: EffectLabel, size: number): void {
	ctx.font = `${label.fontWeight} ${size}px ${label.fontFamily}`;
	ctx.textBaseline = 'alphabetic';
	ctx.textAlign = 'left';
	if ('letterSpacing' in ctx) {
		ctx.letterSpacing = label.letterSpacing + 'px';
	}
}

export function fitEffectLine(
	ctx: CanvasRenderingContext2D, label: EffectLabel, width: number, height: number,
): EffectLine {
	const text = label.text.split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/, 1)[0];
	if (!text) {
		return { text, size: label.size, advance: 0, width: 0, height: 0, left: 0, top: 0, frame: 0, baseline: 0, overflow: false };
	}
	const outline = label.stroke ? getOutlineInsets(label.stroke, label.size, false) : { x: 0, y: 0 };
	const halo = Math.ceil(2 * label.glow);
	const left = outline.x + halo;
	const top = outline.y + halo;

	function measure(size: number): EffectLine {
		applyFont(ctx, label, size);
		// Match Core's dynamic line frame. Fallback glyphs must not move the baseline or gradient.
		const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } = ctx.measureText('');
		const frame = Math.max(size, ascent + descent);
		const ink = ctx.measureText(text);
		const x = Math.max(left, Math.ceil(ink.actualBoundingBoxLeft) + label.stroke + halo);
		const right = Math.max(left, Math.ceil(ink.actualBoundingBoxRight - ink.width) + label.stroke + halo);
		const w = ink.width + x + right;
		const h = frame + 2 * top + label.depth;
		return {
			text, size, advance: ink.width, width: w, height: h, left: x, top, frame,
			baseline: top + (frame + ascent - descent) / 2,
			overflow: label.textFit === 'shrink' && (w > width || h > height),
		};
	}

	const natural = measure(label.size);
	if (!natural.overflow) {
		return natural;
	}
	const minimum = Math.min(label.minFontSize, label.size);
	let best = measure(minimum);
	if (best.overflow) {
		return best;
	}
	let high = label.size;
	for (let i = 0; i < 16 && high - best.size > 0.1; i++) {
		const candidate = measure((best.size + high) / 2);
		if (candidate.overflow) {
			high = candidate.size;
		} else {
			best = candidate;
		}
	}
	return best;
}

export function limit(layout: number, explicit: number, max: number): number {
	return Number.isFinite(layout) ? layout : Number.isFinite(explicit) ? explicit : max === 100000 ? Infinity : max;
}
