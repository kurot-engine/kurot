import { zlibSync } from 'fflate';

function paeth(left: number, up: number, corner: number): number {
	const a = Math.abs(up - corner);
	const b = Math.abs(left - corner);
	const c = Math.abs(left + up - 2 * corner);
	return a <= b && a <= c ? left : b <= c ? up : corner;
}

function magnitude(delta: number): number {
	// Interpret the low byte as signed before taking its magnitude.
	return Math.abs((delta << 24) >> 24);
}

// Each row starts with a filter byte. Work upwards so the previous row still
// contains original samples, and write right to left to preserve the left byte.
function filterRows(rows: Uint8Array, stride: number, step: number): boolean {
	let changed = false;
	for (let row = rows.length - stride; row >= 0; row -= stride) {
		let none = 0;
		let sub = 0;
		let up = 0;
		let average = 0;
		let diagonal = 0;
		for (let i = row + 1; i < row + stride; i++) {
			const value = rows[i]!;
			const left = i > row + step ? rows[i - step]! : 0;
			const above = row ? rows[i - stride]! : 0;
			const corner = row && i > row + step ? rows[i - stride - step]! : 0;
			if ((value | left | above | corner) === 0) {
				continue;
			}
			none += magnitude(value);
			sub += magnitude(value - left);
			up += magnitude(value - above);
			average += magnitude(value - ((left + above) >>> 1));
			diagonal += magnitude(value - paeth(left, above, corner));
		}
		const best = Math.min(none, sub, up, average, diagonal);
		if (best === none) {
			continue;
		}
		const filter = best === sub ? 1 : best === up ? 2 : best === average ? 3 : 4;
		rows[row] = filter;
		changed = true;
		for (let i = row + stride - 1; i > row; i--) {
			const left = i > row + step ? rows[i - step]! : 0;
			const above = row ? rows[i - stride]! : 0;
			const corner = row && i > row + step ? rows[i - stride - step]! : 0;
			let prediction = left;
			if (filter === 2) {
				prediction = above;
			} else if (filter === 3) {
				prediction = (left + above) >>> 1;
			} else if (filter === 4) {
				prediction = paeth(left, above, corner);
			}
			rows[i] = rows[i]! - prediction;
		}
	}
	return changed;
}

export type Compression = 'fast' | 'standard' | 'best';

function smaller(a: Uint8Array, b: Uint8Array): Uint8Array {
	return b.length < a.length ? b : a;
}

// Rows are private scratch buffers. Keep the standard streams in the best
// search because increasing the Deflate level can sometimes grow the file.
export function compress(rows: Uint8Array, stride: number, step: number, quality: Compression): Uint8Array {
	if (quality === 'fast') {
		return zlibSync(rows, { level: 1 });
	}
	let result: Uint8Array = zlibSync(rows, { level: 6 });
	if (quality === 'best') {
		result = smaller(result, zlibSync(rows, { level: 9 }));
		// A fixed Up predictor preserves runs across adjacent rows on flat artwork.
		const up = rows.slice();
		for (let row = up.length - stride; row >= 0; row -= stride) {
			up[row] = 2;
			if (row > 0) {
				for (let i = row + 1; i < row + stride; i++) {
					up[i] = up[i]! - up[i - stride]!;
				}
			}
		}
		result = smaller(result, zlibSync(up, { level: 9 }));
	}
	if (filterRows(rows, stride, step)) {
		result = smaller(result, zlibSync(rows, { level: 6 }));
		if (quality === 'best') {
			result = smaller(result, zlibSync(rows, { level: 9 }));
		}
	}
	return result;
}
