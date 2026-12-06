import { expect, test } from 'vitest';
import { packAtlas } from '../src/index.js';
import { encodePNG, packEncodedAtlas } from '../src/encode/index.js';
import { decodePNG, packPNGAtlas } from '../src/png/index.js';
import { makeSource, setPixel } from './helpers.js';

test('sharing compares rendered RGBA and retains each trim origin and logical canvas', () => {
	const a = makeSource('a', 4, 4, 0);
	const b = makeSource('b', 8, 6, 0);
	setPixel(a, 1, 2, [13, 5, 7, 100]);
	setPixel(b, 5, 3, [13, 5, 7, 100]);
	const options = { deduplicate: true, trimMargin: 0 };
	const packed = packAtlas([b, a], options);
	const { a: first, b: second } = packed.data.frames;
	expect(first).toMatchObject({ x: 1, y: 1, offX: 1, offY: 2, sourceW: 4 });
	expect(second).toMatchObject({ x: 1, y: 1, offX: 5, offY: 3, sourceW: 8 });
	expect(packed.image.width * packed.image.height).toBe(9);
	expect(packAtlas([a, b], options)).toEqual(packed);
	setPixel(b, 5, 3, [13, 5, 7, 101]);
	const distinct = packAtlas([a, b], options);
	expect(distinct.image.width * distinct.image.height).toBeGreaterThan(9);
});

test('fixed, square, rounding and maximum bounds are enforced together', () => {
	const items = [makeSource('a', 9, 4), makeSource('b', 7, 4)];
	const result = packAtlas(items, { square: true, sizeMode: 'multiple-of-four', maxWidth: 16, maxHeight: 24 });
	expect(result.image.width).toBe(result.image.height);
	expect(result.image.width % 4).toBe(0);
	expect(packAtlas(items, { fixedSize: { width: 19, height: 17 } }).image).toMatchObject({ width: 19, height: 17 });
	expect(() => packAtlas(items, { fixedSize: { width: 10, height: 10 } })).toThrow();
	expect(() => packAtlas(items, { square: true, fixedSize: { width: 12, height: 16 } })).toThrow();
	expect(() => packAtlas(items, { sizeMode: 'power-of-two', fixedSize: { width: 19, height: 17 } })).toThrow();
});

test('all compression budgets preserve samples and best includes standard', () => {
	const image = makeSource('a', 45, 37);
	for (const compression of ['fast', 'standard', 'best'] as const) {
		const png = encodePNG(image, { compression });
		expect(Array.from(decodePNG(png).pixels)).toEqual(Array.from(image.pixels));
	}
	expect(encodePNG(image, { compression: 'best' }).length).toBeLessThanOrEqual(encodePNG(image).length);
});

test('encoded goals compare complete files deterministically and respect the trial budget', () => {
	const items = Array.from({ length: 9 }, (_, i) => makeSource('s' + i, 7 + i, 5 + (i % 3)));
	for (const quality of ['fast', 'standard', 'best'] as const) {
		const area = packEncodedAtlas(items, { quality, goal: 'area' });
		const balanced = packEncodedAtlas(items, { quality, goal: 'balanced' });
		const file = packEncodedAtlas(items, { quality, goal: 'file' });
		expect(area.trials).toBe(1);
		expect(file.trials).toBeGreaterThan(1);
		expect(file.trials).toBeLessThanOrEqual(6);
		expect(file.png.length).toBeLessThanOrEqual(area.png.length);
		expect(area.width * area.height).toBeLessThanOrEqual(file.width * file.height);
		const score = (r: typeof area) => r.width * r.height * r.png.length;
		expect(score(balanced)).toBeLessThanOrEqual(Math.min(score(area), score(file)));
		expect(packEncodedAtlas(items.slice().reverse(), { quality, goal: 'file' })).toEqual(file);
	}
});

test('hidden RGB can share but unrelated names remain independent by default', () => {
	const a = makeSource('a', 3, 3, 0);
	const b = makeSource('b', 3, 3, 0);
	setPixel(b, 1, 1, [250, 12, 5, 0]);
	const shared = packAtlas([a, b], { trim: false, deduplicate: true });
	expect(shared.data.frames.a).toEqual(shared.data.frames.b);
	expect(shared.image.pixels.every(v => v === 0)).toBe(true);
	const separate = packAtlas([a, b], { trim: false });
	expect(separate.data.frames.a).not.toEqual(separate.data.frames.b);
});

test('deep search includes the standard file and balanced finalists', () => {
	const items = Array.from({ length: 15 }, (_, i) => makeSource('k' + i, 8 + ((i * 13) % 29), 7 + ((i * 11) % 23)));
	for (const goal of ['file', 'balanced'] as const) {
		const score = (r: ReturnType<typeof packEncodedAtlas>) =>
			r.png.length * (goal === 'file' ? 1 : r.width * r.height);
		const normal = packEncodedAtlas(items, { goal });
		const deep = packEncodedAtlas(items, { goal, quality: 'best' });
		expect(score(deep)).toBeLessThanOrEqual(score(normal));
	}
});

test('fixed dimensions never crop overflow and square respects the smaller cap', () => {
	const items = [makeSource('a', 20, 4)];
	expect(() => packEncodedAtlas(items, { fixedSize: { width: 21, height: 50 } })).toThrow();
	expect(() => packAtlas(items, { maxWidth: 32, maxHeight: 16, square: true })).toThrow();
	expect(() => packAtlas(items, { fixedSize: { width: 256, height: 256 }, maxPixels: 1024 })).toThrow();
	expect(() => packAtlas(items, { fixedSize: { width: 20.5, height: 22 } })).toThrow();
});

test('default portable encoding keeps the pixel packer layout and encodes only once', () => {
	const sources = [makeSource('a_b', 9, 18), makeSource('c_01', 15, 8), makeSource('d', 9, 5)];
	const packed = packAtlas(sources);
	const encoded = packEncodedAtlas(sources.slice().reverse());
	expect(encoded.trials).toBe(1);
	expect(encoded.data).toEqual(packed.data);
	expect(encoded.png).toEqual(encodePNG(packed.image));
});

test('Node PNG adapter preserves portable layout choices and shared frame names', () => {
	const first = makeSource('first', 8, 12);
	const sources = [first, { ...first, name: 'alias' }, makeSource('last', 6, 7)];
	const images = sources.map(source => ({ name: source.name, png: encodePNG(source) }));
	const options = { goal: 'balanced', compression: 'fast', deduplicate: true } as const;
	const expected = packEncodedAtlas(sources, options);
	const actual = packPNGAtlas(images, options);
	expect(actual.data.frames.alias).toEqual(actual.data.frames.first);
	expect(actual.data).toEqual(expected.data);
	expect(actual.png).toEqual(expected.png);
});
