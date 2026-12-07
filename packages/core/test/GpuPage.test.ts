import { describe, it, expect, vi } from 'vitest';
import { decodePage, GpuTextureLoader } from '../src/gpu/index.js';

// A solid 8×8 red page emitted by the offline encoder.
const fixture = Uint8Array.from(
	Buffer.from(
		'q0tUWCAyMLsNChoKnQAAAAEAAAAIAAAACAAAAAAAAAAAAAAAAQAAAAEAAAACAAAAaAAAACwAAACUAAAAHAAAAAAAAAAAAAAAAAAAAAAAAACwAAAAAAAAACAAAAAAAAAAQAAAAAAAAAAsAAAAAAAAAAIAKACiAQEBAwMAABAAAAAAAAAAAAB/AAAAAAAAAAAA/////xYAAABLVFh3cml0ZXIAS3Vyb3QgQXRsYXMAAAAotS/9JECdAABY/P3//PwAAAAA//8CAM0M3oIhMzSxVw==',
		'base64',
	),
);
const page = { file: 'red.ktx2', width: 8, height: 8, block: 4 as const, bytes: fixture.length, sha256: '' };

describe('GPU pages', () => {
	it('decodes one checked KTX2 level and rejects mismatched metadata', async () => {
		const blocks = await decodePage(fixture.buffer, page);
		expect(blocks.length).toBe(64);
		expect(blocks.slice(0, 16)).toEqual(blocks.slice(48));
		await expect(decodePage(fixture.buffer, { ...page, width: 7 })).rejects.toThrow();
		const straight = fixture.slice();
		straight[119] = 0;
		await expect(decodePage(straight.buffer, page)).rejects.toThrow();
		const truncated = fixture.slice(0, -1);
		await expect(decodePage(truncated.buffer, { ...page, bytes: truncated.length })).rejects.toThrow();
	});
	it('does not fetch GPU bytes for Canvas or cancelled work', async () => {
		const loader = new GpuTextureLoader(undefined);
		const read = vi.fn(async () => fixture.buffer);
		expect(await loader.load(page, read)).toBeUndefined();
		const controller = new AbortController();
		controller.abort();
		await expect(loader.load(page, read, controller.signal)).rejects.toThrow();
		expect(read).not.toHaveBeenCalled();
		loader.dispose();
	});
});
