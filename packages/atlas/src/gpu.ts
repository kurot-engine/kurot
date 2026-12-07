export type AstcBlock = 4 | 5 | 6;

export interface GpuPage {
	file: string;
	width: number;
	height: number;
	block: AstcBlock;
	bytes: number;
	sha256: string;
}

/**
 * Base-level ASTC allocation. Edge blocks are padded internally, preserving UVs.
 */
export function astcBytes(width: number, height: number, block: AstcBlock): number {
	if (![4, 5, 6].includes(block) || ![width, height].every(n => Number.isSafeInteger(n) && n > 0 && n <= 8192)) {
		throw new RangeError('Invalid ASTC page');
	}
	return Math.ceil(width / block) * Math.ceil(height / block) * 16;
}

/**
 * Counts blocks containing texels from distinct cuts. Identical aliases share one cut.
 */
export function sharedAstcBlocks(
	width: number,
	height: number,
	block: AstcBlock,
	cuts: readonly { x: number; y: number; w: number; h: number }[],
): number {
	const owners = new Uint8Array(astcBytes(width, height, block) / 16);
	const stride = Math.ceil(width / block);
	const seen = new Set<string>();
	let count = 0;
	for (const { x, y, w, h } of cuts) {
		if (
			![x, y, w, h].every(Number.isSafeInteger) ||
			x < 0 ||
			y < 0 ||
			w <= 0 ||
			h <= 0 ||
			x + w > width ||
			y + h > height
		) {
			throw new RangeError('Cut outside GPU page');
		}
		const key = [x, y, w, h].join('/');
		if (seen.has(key)) {
			continue;
		}
		seen.add(key);
		for (let row = Math.floor(y / block); row < Math.ceil((y + h) / block); row++) {
			for (let col = Math.floor(x / block); col < Math.ceil((x + w) / block); col++) {
				const i = row * stride + col;
				if (owners[i] === 1) {
					count++;
				}
				owners[i] = owners[i] === 0 ? 1 : 2;
			}
		}
	}
	return count;
}
