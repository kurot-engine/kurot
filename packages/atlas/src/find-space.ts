import { AtlasError } from './AtlasError.js';

/**
 * Find the first empty rectangle in row-major order without moving existing pixels.
 * The mask holds one byte per pixel, with nonzero bytes reserved. Include any required
 * padding and extrusion in both the mask and request. The caller owns reservations.
 */
export function findAtlasSpace(
	mask: Uint8Array,
	stride: number,
	width: number,
	height: number,
): { x: number; y: number } | undefined {
	if (
		!(mask instanceof Uint8Array) ||
		mask.length === 0 ||
		mask.length > 67_108_864 ||
		![stride, width, height].every(n => Number.isInteger(n) && n > 0 && n <= 16_384) ||
		mask.length % stride !== 0 ||
		mask.length / stride > 16_384
	) {
		throw new AtlasError('invalid-input', 'Invalid atlas occupancy mask or rectangle dimensions');
	}
	if (width > stride || height > mask.length / stride) {
		return undefined;
	}

	// Consecutive clear rows per column let us check every possible placement in one pass.
	const columns = new Uint16Array(stride);
	for (let row = 0; row < mask.length; row += stride) {
		let run = 0;
		for (let x = 0; x < stride; x++) {
			const clear = mask[row + x] ? 0 : columns[x]! + 1;
			columns[x] = clear;
			run = clear >= height ? run + 1 : 0;
			if (run === width) {
				return { x: x + 1 - width, y: row / stride + 1 - height };
			}
		}
	}
	return undefined;
}
