import { Buffer } from 'node:buffer';
import { PNG } from 'pngjs';
import { expect, test } from 'vitest';
import { AtlasError } from '../src/index.js';
import { decodePNG, encodePNG, packPNGAtlas } from '../src/png/index.js';
import { makeSource, pixel } from './helpers.js';

test('PNG roundtrip retains every RGBA byte, including straight alpha', () => {
	const source = makeSource('image', 5, 3, 128);
	expect(decodePNG(encodePNG(source))).toEqual({ width: source.width, height: source.height, pixels: source.pixels });
});

test('packs named PNG inputs and emits readable RGBA8 without altering source bytes', () => {
	const source = makeSource('button', 3, 2, 128);
	const bytes = encodePNG(source);
	const before = bytes.slice();
	const result = packPNGAtlas([{ name: 'button', png: bytes }], { file: 'r_basis.png', colorMode: 'rgba' });
	const png = PNG.sync.read(Buffer.from(result.png));
	expect(png.depth).toBe(8);
	expect(png.colorType).toBe(6);
	expect([png.width, png.height]).toEqual([result.width, result.height]);
	const frame = result.data.frames.button!;
	expect(pixel(decodePNG(result.png), frame.x + 1, frame.y + 1)).toEqual(pixel(source, 1, 1));
	expect(bytes).toEqual(before);
	expect(packPNGAtlas([{ name: 'button', png: bytes }], { file: 'r_basis.png', colorMode: 'rgba' })).toEqual(result);
});

test('accepts RGB and grayscale PNG inputs and normalizes to RGBA', () => {
	const png = new PNG({ width: 2, height: 1 });
	png.data.set([50, 50, 50, 255, 70, 70, 70, 255]);
	for (const colorType of [0, 2] as const) {
		const result = decodePNG(PNG.sync.write(png, { colorType }));
		expect(Array.from(result.pixels)).toEqual(Array.from(png.data));
	}
});

test('rejects malformed signatures, truncated chunks and corrupted CRC', () => {
	expect(() => decodePNG(new Uint8Array(40))).toThrow(/signature/);
	const bytes = encodePNG(makeSource('a', 2, 2));
	expect(() => decodePNG(bytes.slice(0, 36))).toThrow(AtlasError);
	const corrupt = bytes.slice();
	corrupt[29] = corrupt[29]! ^ 255;
	expect(() => decodePNG(corrupt)).toThrow(/decode PNG/);
});

test('limits dimensions from the header before decoding and total batch size', () => {
	const bytes = encodePNG(makeSource('a', 2, 2));
	expect(() => decodePNG(bytes, 3)).toThrow(/maxPixels/);
	expect(() =>
		packPNGAtlas(
			[
				{ name: 'a', png: bytes },
				{ name: 'b', png: bytes },
			],
			{ maxPixels: 7 },
		),
	).toThrow(/source pixels/);
	const giant = Buffer.from(bytes);
	giant.writeUInt32BE(100_000, 16);
	giant.writeUInt32BE(100_000, 20);
	expect(() => decodePNG(giant)).toThrow(/maxPixels/);
	expect(() => decodePNG(bytes, NaN)).toThrow(/limit/);
});

test('rejects APNG rather than silently packing just the first frame', () => {
	const bytes = encodePNG(makeSource('a', 2, 2));
	const chunk = Buffer.alloc(20);
	chunk.writeUInt32BE(8, 0);
	chunk.write('acTL', 4, 'ascii');
	const animated = Buffer.concat([bytes.slice(0, 33), chunk, bytes.slice(33)]);
	expect(() => decodePNG(animated)).toThrow(/Animated/);
});

test('rejects invalid output images and empty PNG batches', () => {
	expect(() => encodePNG({ width: 1, height: 2, pixels: new Uint8Array(4) })).toThrow(/Invalid RGBA/);
	expect(() => packPNGAtlas([])).toThrow(/between/);
});

test('rejects a second IHDR before decoding a larger image', () => {
	const small = encodePNG(makeSource('small', 1, 1));
	const larger = encodePNG(makeSource('large', 8, 8));
	const input = Buffer.concat([small.subarray(0, 33), larger.subarray(8)]);
	expect(() => decodePNG(input, 1)).toThrow(/IHDR/);
	expect(() => packPNGAtlas([{ name: 'icon', png: input }], { maxPixels: 1 })).toThrow(/IHDR/);
});

test('bounds inflated Adam7 scanlines and preserves ordinary interlaced PNGs', () => {
	// One RGBA pixel in pass 1; the second fixture declares the same pixel but expands to 4 KiB.
	const valid = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAFoEvQfAAAADUlEQVR4nGPgEpH7DwABpAE8k4sOtwAAAABJRU5ErkJggg==',
		'base64',
	);
	const oversized = Buffer.from(
		'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAFoEvQfAAAAGklEQVR4nO3BAQ0AAADCoPdPbQ8HFAAAAPBuEAAAAUueozwAAAAASUVORK5CYII=',
		'base64',
	);
	expect([...decodePNG(valid, 1).pixels]).toEqual([10, 20, 30, 255]);
	expect(() => decodePNG(oversized, 1)).toThrow(AtlasError);
});

for (const [count, depth] of [
	[1, 1],
	[2, 1],
	[3, 2],
	[4, 2],
	[5, 4],
	[16, 4],
	[17, 8],
	[256, 8],
] as const) {
	test('round-trips ' + count + ' colors including partial alpha and odd row widths', () => {
		const width = 19;
		const height = 17;
		const pixels = new Uint8ClampedArray(width * height * 4);
		for (let i = 0; i < width * height; i++) {
			const c = i % count;
			pixels.set([17, 33, 99, c], i * 4);
		}
		const image = { width, height, pixels };
		const before = pixels.slice();
		const indexed = encodePNG(image, { colorMode: 'indexed' });
		expect([indexed[24], indexed[25]]).toEqual([depth, 3]);
		expect(decodePNG(indexed).pixels).toEqual(new Uint8Array(before));
		const rgba = encodePNG(image, { colorMode: 'rgba' });
		const auto = encodePNG(image);
		expect(auto).toEqual(indexed.length < rgba.length ? indexed : rgba);
		expect(decodePNG(auto).pixels).toEqual(new Uint8Array(before));
		expect(pixels).toEqual(before);
	});
}

test('auto can select indexed, includes palette overhead and preserves opaque odd rows', () => {
	const image = makeSource('opaque', 101, 50);
	const encoded = encodePNG(image, { colorMode: 'indexed' });
	expect(decodePNG(encoded).pixels).toEqual(image.pixels);
	expect(Buffer.from(encoded).includes('tRNS')).toBe(false);
	expect(encodePNG(makeSource('tiny', 1, 1))[25]).toBe(6);
	let seed = 42;
	for (let i = 0; i < image.pixels.length; i += 4) {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		const n = seed >>> 30;
		image.pixels.set([n * 50, 40, 55, n === 0 ? 0 : 255], i);
	}
	const auto = encodePNG(image);
	expect(auto[25]).toBe(3);
	expect(decodePNG(auto).pixels).toEqual(image.pixels);
	expect(encodePNG(image)).toEqual(auto);
});

test('a 257th exact color falls back without quantization, including hidden RGB', () => {
	const image = makeSource('colors', 257, 1, 0);
	image.pixels.set([0, 0, 0, 0], 256 * 4);
	const auto = encodePNG(image);
	expect(auto[25]).toBe(6);
	expect(decodePNG(auto).pixels).toEqual(image.pixels);
	expect(() => encodePNG(image, { colorMode: 'indexed' })).toThrow(/256/);
});

test('Node batch forwards explicit color mode and reports a stable palette overflow', () => {
	const source = { name: 'icon', png: encodePNG(makeSource('a', 3, 3)) };
	const result = packPNGAtlas([source], { colorMode: 'indexed' });
	expect(result.png[25]).toBe(3);
	const image = makeSource('colors', 257, 1, 0);
	image.pixels.set([0, 0, 0, 0], 256 * 4);
	expect(() => encodePNG(image, { colorMode: 'indexed' })).toThrow(
		expect.objectContaining({ code: 'palette-overflow' }),
	);
});
