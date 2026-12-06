import { expect, test, vi } from 'vitest';
import { encodePNG } from '../src/encode/index.js';
import * as filters from '../src/encode/filter.js';
import { decodePNG } from '../src/png/index.js';
import { makeSource, setPixel } from './helpers.js';

// A deterministic, nonuniform palette exercises partial alpha and hidden RGB.
function artwork() {
	const image = makeSource('art', 512, 384);
	let seed = 13;
	for (let i = 0; i < image.pixels.length; i += 4) {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		const n = seed >>> 24;
		image.pixels.set([n, (n * 71) & 255, (n * 23) & 255, n & 127], i);
	}
	return image;
}

test('sampled auto can avoid full RGBA compression without changing a single sample', () => {
	const image = artwork();
	const original = Buffer.from(image.pixels);
	const exact = encodePNG(image);
	const spy = vi.spyOn(filters, 'compress');
	try {
		const png = encodePNG(image, { sampleColorMode: true });
		expect(spy.mock.calls.some(([rows, , step]) => step === 4 && rows.length >= original.length)).toBe(false);
		expect(png[25]).toBe(3);
		expect(Buffer.from(png).equals(exact)).toBe(true);
		expect(Buffer.from(decodePNG(png).pixels).equals(original)).toBe(true);
		expect(Buffer.from(image.pixels).equals(original)).toBe(true);
	} finally {
		spy.mockRestore();
	}
});

test('empty bands, tiny images and explicit compression or color modes retain complete comparisons', () => {
	const sparse = makeSource('sparse', 512, 384);
	sparse.pixels.fill(0);
	setPixel(sparse, 0, 0, [12, 24, 36, 0]);
	const spy = vi.spyOn(filters, 'compress');
	try {
		encodePNG(sparse, { sampleColorMode: true });
		expect(spy.mock.calls.some(([rows, , step]) => step === 4 && rows.length > sparse.pixels.length)).toBe(true);
	} finally {
		spy.mockRestore();
	}

	const tiny = makeSource('small', 15, 19);
	for (const compression of ['fast', 'standard', 'best'] as const) {
		for (const colorMode of ['auto', 'indexed', 'rgba'] as const) {
			const options = { compression, colorMode };
			expect(encodePNG(tiny, { ...options, sampleColorMode: true })).toEqual(encodePNG(tiny, options));
		}
	}
});

test('palette eligibility always checks every pixel, including colors outside sampled bands', () => {
	const image = artwork();
	setPixel(image, 0, 0, [2, 3, 4, 255]);
	const png = encodePNG(image, { sampleColorMode: true });
	expect(png[25]).toBe(6);
	expect(Buffer.from(decodePNG(png).pixels).equals(Buffer.from(image.pixels))).toBe(true);
	expect(() => encodePNG(image, { sampleColorMode: true, colorMode: 'indexed' })).toThrow(/256/);
});
