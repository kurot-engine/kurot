import { expect, it } from 'vitest';
import { AtlasError, findAtlasSpace } from '../src/index.js';

it('matches exhaustive placement on fragmented pages and never mutates the mask', () => {
	for (let bits = 0; bits < 512; bits++) {
		const mask = Uint8Array.from({ length: 9 }, (_, i) => (bits >> i) & 1);
		const before = mask.slice();
		for (let w = 1; w <= 3; w++) {
			for (let h = 1; h <= 3; h++) {
				let expected: { x: number; y: number } | undefined;
				for (let y = 0; y <= 3 - h && !expected; y++) {
					for (let x = 0; x <= 3 - w && !expected; x++) {
						if (mask.every((v, i) => !v || i % 3 < x || i % 3 >= x + w || i < y * 3 || i >= (y + h) * 3)) {
							expected = { x, y };
						}
					}
				}
				expect(findAtlasSpace(mask, 3, w, h)).toEqual(expected);
			}
		}
		expect(mask).toEqual(before);
	}
});

it('distinguishes invalid masks from valid requests that do not fit', () => {
	const mask = new Uint8Array(6);
	expect(() => findAtlasSpace(new Uint8Array(), 1, 1, 1)).toThrow(AtlasError);
	expect(() => findAtlasSpace(new Uint8Array(16_385), 1, 1, 1)).toThrow(AtlasError);
	expect(() => findAtlasSpace(mask, 3, 16_385, 1)).toThrow(AtlasError);
	expect(findAtlasSpace(mask, 3, 4, 2)).toBeUndefined();
	expect(findAtlasSpace(mask, 3, 1, 3)).toBeUndefined();
	expect(() => findAtlasSpace(mask, 4, 1, 2)).toThrow(AtlasError);
	expect(() => findAtlasSpace(mask, 3, 0, 1)).toThrow(AtlasError);
	expect(() => findAtlasSpace(mask, 3, 1, 0.5)).toThrow(AtlasError);
});

it('handles the maximum column height and reserves every nonzero mask value', () => {
	const mask = new Uint8Array(2 * 16_384);
	mask[0] = 255;
	expect(findAtlasSpace(mask, 2, 1, 16_384)).toEqual({ x: 1, y: 0 });
	expect(findAtlasSpace(mask, 2, 2, 16_383)).toEqual({ x: 0, y: 1 });
});
