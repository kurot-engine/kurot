import type { AtlasImage } from '../AtlasTypes.js';

export interface Palette {
	depth: number;
	rgb: Uint8Array;
	alpha: Uint8Array;
	indices: Map<number, number>;
}

function color(pixels: AtlasImage['pixels'], offset: number): number {
	return pixels[offset]! | (pixels[offset + 1]! << 8) | (pixels[offset + 2]! << 16) | (pixels[offset + 3]! << 24);
}

// Equality includes all four bytes, even hidden RGB. Never quantize or
// collapse different alpha values of the same RGB triplet.
export function paletteFor(pixels: AtlasImage['pixels']): Palette | undefined {
	const colors = new Set<number>();
	// Repeated pixels are common in transparent margins and flat artwork.
	let previous: number | undefined;
	for (let i = 0; i < pixels.length; i += 4) {
		const value = color(pixels, i);
		if (value === previous) {
			continue;
		}
		previous = value;
		colors.add(value);
		if (colors.size > 256) {
			return undefined;
		}
	}
	// Opaque entries at the end need no tRNS bytes. Stable order within
	// each group keeps the result independent of platform byte order.
	const keys = [...colors].sort((a, b) => Number(a >>> 24 === 255) - Number(b >>> 24 === 255));
	const depth = keys.length <= 2 ? 1 : keys.length <= 4 ? 2 : keys.length <= 16 ? 4 : 8;
	const rgb = new Uint8Array(keys.length * 3);
	const alpha = new Uint8Array(keys.filter(key => key >>> 24 !== 255).length);
	const indices = new Map<number, number>();
	for (const [i, key] of keys.entries()) {
		indices.set(key, i);
		rgb[i * 3] = key;
		rgb[i * 3 + 1] = key >>> 8;
		rgb[i * 3 + 2] = key >>> 16;
		if (i < alpha.length) {
			alpha[i] = key >>> 24;
		}
	}
	return { depth, rgb, alpha, indices };
}

export function indexedRows(image: AtlasImage, palette: Palette, stride: number): Uint8Array {
	const rows = new Uint8Array(stride * image.height);
	const { depth, indices } = palette;
	let offset = 0;
	let previous: number | undefined;
	let index = 0;
	for (let y = 0; y < image.height; y++) {
		// Each scanline starts on a new byte, most significant bits first.
		const start = y * stride + 1;
		for (let x = 0; x < image.width; x++, offset += 4) {
			const value = color(image.pixels, offset);
			if (value !== previous) {
				previous = value;
				index = indices.get(value)!;
			}
			const bit = x * depth;
			const at = start + (bit >>> 3);
			rows[at] = rows[at]! | (index << (8 - depth - (bit & 7)));
		}
	}
	return rows;
}
