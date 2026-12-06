import type { PreparedSource } from './trim.js';

// Match exactly the pixels written by renderAtlas. Invisible RGB is cleared there.
function pixel(item: PreparedSource, x: number, y: number): number {
	if (item.empty) {
		return 0;
	}
	const { pixels, width } = item.source;
	const i = ((item.y + y) * width + item.x + x) * 4;
	const alpha = pixels[i + 3]!;
	return alpha ? pixels[i]! | (pixels[i + 1]! << 8) | (pixels[i + 2]! << 16) | (alpha << 24) : 0;
}

function hash(item: PreparedSource): string {
	let value = 2166136261;
	for (let y = 0; y < item.height; y++) {
		for (let x = 0; x < item.width; x++) {
			value = Math.imul(value ^ pixel(item, x, y), 16777619);
		}
	}
	return item.width + 'x' + item.height + ':' + value;
}

function equal(a: PreparedSource, b: PreparedSource): boolean {
	for (let y = 0; y < a.height; y++) {
		for (let x = 0; x < a.width; x++) {
			if (pixel(a, x, y) !== pixel(b, x, y)) {
				return false;
			}
		}
	}
	return true;
}

// A hash only selects candidates. A collision must never merge different sprites.
export function aliases(items: PreparedSource[]): Map<string, string> {
	const buckets = new Map<string, PreparedSource[]>();
	const names = new Map<string, string>();
	for (const item of items) {
		const key = hash(item);
		const bucket = buckets.get(key) ?? [];
		const original = bucket.find(other => equal(item, other));
		if (original) {
			names.set(item.source.name, original.source.name);
		} else {
			bucket.push(item);
			buckets.set(key, bucket);
		}
	}
	return names;
}
