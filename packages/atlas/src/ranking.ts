import type { Placement } from './max-rects.js';

export interface Size {
	width: number;
	height: number;
}

export interface AtlasLayout extends Size {
	placements: Placement[];
}

export function area(r: Size): number {
	return r.width * r.height;
}

export function longest(r: Size): number {
	return Math.max(r.width, r.height);
}

// Allow a small area premium to avoid very long strips. The cap keeps unusual
// source shapes packable when no balanced layout exists.
function cost(size: Size): number {
	const aspect = longest(size) / Math.min(size.width, size.height);
	const penalty = Math.min(0.08, Math.max(0, aspect - 4) * 0.02);
	return area(size) * (1 + penalty);
}

export function byArea(a: AtlasLayout, b: AtlasLayout): number {
	return area(a) - area(b) || longest(a) - longest(b) || a.width - b.width;
}

// Retain only a small shortlist. Repeated trials often produce identical pixels.
export function signature(layout: AtlasLayout): string {
	return layout.placements
		.map(p => p.name + '@' + p.x + ',' + p.y)
		.sort()
		.join('|');
}

// Default packing chooses one shape. Explicit goals keep the smallest
// distinct layouts in stable order so the encoder can break ties by area.
export function rankLayouts(
	limit: number,
	preferShape: boolean,
): {
	add(layout: AtlasLayout): void;
	results(): AtlasLayout[];
} {
	const candidates: AtlasLayout[] = [];
	const seen = new Set<string>();
	// Preserve the compact packer's aspect-ratio preference within 2% of the
	// global minimum. Only the cheapest layout per longest edge can win.
	const shapes = new Map<number, AtlasLayout>();
	let minimum = Infinity;

	function add(layout: AtlasLayout): void {
		if (preferShape) {
			const score = cost(layout);
			minimum = Math.min(minimum, score);
			const previous = shapes.get(longest(layout));
			if (
				score <= minimum * 1.02 &&
				(!previous || score < cost(previous) || (score === cost(previous) && byArea(layout, previous) < 0))
			) {
				shapes.set(longest(layout), layout);
			}
			return;
		}
		const last = candidates[limit - 1];
		if (last && byArea(layout, last) >= 0) {
			return;
		}
		if (limit > 1) {
			const key = signature(layout);
			if (seen.has(key)) {
				return;
			}
			seen.add(key);
		}
		candidates.push(layout);
		candidates.sort(byArea);
		if (candidates.length > limit) {
			const dropped = candidates.pop()!;
			if (limit > 1) {
				seen.delete(signature(dropped));
			}
		}
	}

	function results(): AtlasLayout[] {
		if (!preferShape) {
			return candidates;
		}
		const winner = [...shapes.values()]
			.filter(r => cost(r) <= minimum * 1.02)
			.sort((a, b) => longest(a) - longest(b) || byArea(a, b))[0];

		return winner ? [winner] : [];
	}
	return { add, results };
}
