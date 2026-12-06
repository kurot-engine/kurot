import { expect, it } from 'vitest';
import { packAtlas, packAtlasPages } from '../src/index.js';
import { packEncodedAtlasPages } from '../src/encode/index.js';
import { makeSource } from './helpers.js';

const a = makeSource('a', 4, 4);
const b = makeSource('b', 4, 4, 100);
const options = { maxWidth: 6, maxHeight: 6, deduplicate: true };

it('retains single-page output and groups aliases across page boundaries', () => {
	expect(packAtlasPages([a], options)).toEqual([packAtlas([a], options)]);
	const input = [a, b, { ...a, name: 'again' }];
	const pages = packAtlasPages(input, options);
	expect(pages.map(p => p.data.file)).toEqual(['atlas_p0.png', 'atlas_p1.png']);
	expect(pages[0]!.data.frames.again).toEqual(pages[0]!.data.frames.a);
	expect(packEncodedAtlasPages(input, options).map(p => p.data)).toEqual(pages.map(p => p.data));
});

it('rejects oversized cuts and enforces the combined file budget', () => {
	expect(() => packAtlasPages([a], { ...options, maxWidth: 5 })).toThrow();
	const pages = packEncodedAtlasPages([a, b], options);
	const maxBytes = pages.reduce((sum, p) => sum + p.png.length, 0) - 1;
	expect(() => packEncodedAtlasPages([a, b], { ...options, maxBytes })).toThrow(/byte limit/);
});
