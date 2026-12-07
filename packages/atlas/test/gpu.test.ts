import { expect, it } from 'vitest';
import { astcBytes, packAtlas, sharedAstcBlocks } from '../src/index.js';

it('rounds partial blocks, distinguishes aliases and counts each shared block once', () => {
	expect(astcBytes(5, 7, 4)).toBe(64);
	const a = { x: 0, y: 0, w: 1, h: 2 };
	expect(sharedAstcBlocks(8, 8, 4, [a, a])).toBe(0);
	expect(sharedAstcBlocks(8, 8, 4, [a, { ...a, x: 1 }, { ...a, x: 2 }])).toBe(1);
	expect(() => sharedAstcBlocks(8, 8, 4, [{ ...a, x: 8 }])).toThrow();
});

it('isolates extrusions without changing sprite dimensions', () => {
	for (const blockAlignment of [4, 5, 6] as const) {
		const sources = Array.from({ length: 17 }, (_, i) => ({
			name: String(i),
			width: 7 + i,
			height: 9,
			pixels: new Uint8Array((7 + i) * 9 * 4).fill(255),
		}));
		const { data, image } = packAtlas(sources, { blockAlignment, borderPadding: 1, trim: false });
		const cells = Object.entries(data.frames).map(([key, r]) => {
			expect(r.w).toBe(7 + Number(key));
			expect((r.x - 1) % blockAlignment).toBe(0);
			expect((r.y - 1) % blockAlignment).toBe(0);
			return { x: r.x - 1, y: r.y - 1, w: r.w + 2, h: r.h + 2 };
		});
		expect(sharedAstcBlocks(image.width, image.height, blockAlignment, cells)).toBe(0);
	}
});

it('rejects paths before starting the optional native tool', async () => {
	const { encodeGpuPage } = await import('../src/gpu/index.js');
	await expect(encodeGpuPage(new Uint8Array(), { encoder: 'unused', file: '../page.ktx2' })).rejects.toThrow(
		RangeError,
	);
});
