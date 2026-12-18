import type { BitmapGlyph } from '@kurot/bitmap-font';
import { BitmapData } from '../display/texture/BitmapData.js';
import { Texture, textureScaleFactor } from '../display/texture/Texture.js';
import { BitmapFont } from './BitmapFont.js';

export const DIGIT_CHARACTERS = '0123456789.,+-x%';

/**
 * Logical font and paint metrics for a single digit page. The paint callback
 * receives an alphabetic baseline and a left-aligned, density-scaled context.
 */
export interface DigitStyle {
	readonly font: string;
	readonly letterSpacing: number;
	readonly stroke: number;
	readonly depth: number;
	readonly paintKey: string;
	readonly paint: (ctx: CanvasRenderingContext2D, character: string, x: number, baseline: number) => void;
}

export interface DigitAtlas {
	readonly font: BitmapFont;
	readonly canvas: HTMLCanvasElement;
	readonly pixels: number;
}

function configure(ctx: CanvasRenderingContext2D, style: DigitStyle): void {
	ctx.font = style.font;
	ctx.textBaseline = 'alphabetic';
	ctx.textAlign = 'left';
	if ('letterSpacing' in ctx) {
		ctx.letterSpacing = style.letterSpacing + 'px';
	}
}

/**
 * Store geometry in backing pixels. Two transparent texels protect each
 * sample rect from adjacent cells under bilinear filtering.
 */
export function createDigitAtlas(
	style: DigitStyle, scale: number, maxSide: number, availablePixels: number,
): DigitAtlas | undefined {
	if (textureScaleFactor !== 1 || !(availablePixels > 0) || !(scale > 0)) {
		return undefined;
	}
	const canvas = document.createElement('canvas');
	// The page is painted once and read by texImage2D. Prefer a CPU-backed
	// source to avoid flushing an accelerated Canvas on the first upload.
	const ctx = canvas.getContext('2d', { willReadFrequently: true });
	if (!ctx) {
		return undefined;
	}
	configure(ctx, style);
	const characters = [...DIGIT_CHARACTERS];
	const metrics = characters.map(c => ctx.measureText(c));
	const pad = style.stroke * scale + 2;
	const origin = Math.ceil(Math.max(0, ...metrics.map(m => m.actualBoundingBoxLeft)) * scale + pad);
	const baseline = Math.ceil(Math.max(0, ...metrics.map(m => m.actualBoundingBoxAscent)) * scale + pad);
	const width = origin + Math.ceil(Math.max(...metrics.map(m => m.actualBoundingBoxRight)) * scale + pad);
	const height = baseline + Math.ceil((Math.max(...metrics.map(m => m.actualBoundingBoxDescent)) + style.depth) * scale + pad);
	const columns = Math.min(characters.length, Math.floor(maxSide / width));
	const rows = Math.ceil(characters.length / columns);
	const pixels = columns * rows * width * height;
	if (!Number.isFinite(pixels) || pixels <= 0 || pixels > availablePixels || rows * height > maxSide ||
		metrics.some(m => !Number.isFinite(m.width) || m.width <= 0)) {
		return undefined;
	}

	canvas.width = columns * width;
	canvas.height = rows * height;
	configure(ctx, style);
	ctx.setTransform(scale, 0, 0, scale, 0, 0);
	const glyphs: Record<string, BitmapGlyph> = {};
	const kernings: Record<string, number> = {};
	for (const [i, character] of characters.entries()) {
		const x = (i % columns) * width;
		const y = Math.floor(i / columns) * height;
		const advance = metrics[i].width * scale;
		glyphs[character] = {
			x, y, width, height, xOffset: -origin, yOffset: -baseline, xAdvance: advance,
			logicalWidth: advance, logicalHeight: height,
		};
		style.paint(ctx, character, (x + origin) / scale, (y + baseline) / scale);
	}
	for (const a of characters) {
		for (const b of characters) {
			const delta = ctx.measureText(a + b).width * scale - glyphs[a].xAdvance - glyphs[b].xAdvance;
			if (Math.abs(delta) > 1e-6) {
				kernings[a.charCodeAt(0) + ',' + b.charCodeAt(0)] = delta;
			}
		}
	}
	const texture = new Texture();
	texture.setBitmapData(new BitmapData(canvas));
	const font = new BitmapFont(texture, { version: 1, lineHeight: height, baseline, spaceAdvance: 0, glyphs, kernings });
	return { font, canvas, pixels };
}
