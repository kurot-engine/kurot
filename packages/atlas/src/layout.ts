import { AtlasError } from './AtlasError.js';
import { placeRectangles } from './max-rects.js';
import type { PackingHeuristic, PackingItem, Placement } from './max-rects.js';
import type { PackingOptions } from './options.js';
import type { PreparedSource } from './trim.js';

interface Size {
	width: number;
	height: number;
}

export interface AtlasLayout extends Size {
	placements: Placement[];
}

const heuristics: PackingHeuristic[] = ['short-side', 'area', 'long-side'];
const area = (r: Size): number => r.width * r.height;
const longest = (r: Size): number => Math.max(r.width, r.height);

function roundAxis(value: number, mode: PackingOptions['sizeMode']): number {
	if (mode === 'power-of-two') {
		return 2 ** Math.ceil(Math.log2(value));
	}
	return mode === 'multiple-of-four' ? Math.ceil(value / 4) * 4 : value;
}

function axisLimit(limit: number, mode: PackingOptions['sizeMode']): number {
	if (mode === 'power-of-two') {
		return 2 ** Math.floor(Math.log2(limit));
	}
	return mode === 'multiple-of-four' ? Math.floor(limit / 4) * 4 : limit;
}

// Allow a small area premium to avoid very long strips. The cap keeps unusual
// source shapes packable when no balanced layout exists.
function cost(size: Size): number {
	const aspect = longest(size) / Math.min(size.width, size.height);
	const penalty = Math.min(0.08, Math.max(0, aspect - 4) * 0.02);
	return area(size) * (1 + penalty);
}

function powers(min: number, max: number): number[] {
	const result: number[] = [];
	for (let n = 1; n <= max; n *= 2) {
		if (n >= min) {
			result.push(n);
		}
	}
	return result;
}

function orders(items: PackingItem[]): PackingItem[][] {
	const sorted = items.sort(
		(a, b) => area(b) - area(a) || longest(b) - longest(a) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
	);
	const result = [sorted];
	if (items.length <= 256) {
		for (const score of [(r: Size) => r.width, (r: Size) => r.height, longest]) {
			const next = sorted.slice().sort((a, b) => score(b) - score(a));
			if (!result.some(order => order.every((item, i) => item === next[i]))) {
				result.push(next);
			}
		}
	}
	return result;
}

// Limit trials by item count, never by wall time. The same sources must pack
// identically on a slow laptop and a fast build machine.
function trialWidths(items: PackingItem[], min: number, max: number, total: number): number[] {
	const widths = new Set([min, max, ...powers(min, max)]);
	const steps = items.length <= 96 ? 8 : items.length <= 256 ? 2 : 1;
	for (let i = -2 * steps; i <= 2 * steps; i++) {
		widths.add(Math.ceil(Math.sqrt(total) * 2 ** (i / steps)));
	}
	if (items.length <= 96) {
		let row = 0;
		for (const item of items) {
			row += item.width;
			widths.add(row);
		}
	}
	return [...widths].filter(w => w >= min && w <= max);
}

export function createLayout(sources: readonly PreparedSource[], options: PackingOptions): AtlasLayout {
	const gap = options.extrude * 2 + options.shapePadding;
	const items = sources.map(item => ({
		name: item.source.name,
		width: item.width + gap,
		height: item.height + gap,
	}));
	const margin = options.borderPadding * 2;
	const minW = Math.max(...items.map(item => item.width));
	const minH = Math.max(...items.map(item => item.height));
	const maxW = axisLimit(options.maxWidth, options.sizeMode) - margin;
	const maxH = axisLimit(options.maxHeight, options.sizeMode) - margin;
	const total = items.reduce((sum, item) => sum + area(item), 0);
	const candidates: AtlasLayout[] = [];
	let minimum = Infinity;
	let baselineArea = Infinity;

	function consider(placements: Placement[]): void {
		let right = 0;
		let bottom = 0;
		for (const rect of placements) {
			right = Math.max(right, rect.x + rect.width);
			bottom = Math.max(bottom, rect.y + rect.height);
		}
		const width = roundAxis(right + margin, options.sizeMode);
		const height = roundAxis(bottom + margin, options.sizeMode);
		const pixels = width * height;
		if (
			width > options.maxWidth ||
			height > options.maxHeight ||
			pixels > options.maxPixels ||
			pixels > baselineArea ||
			pixels > minimum * 1.02
		) {
			return;
		}
		minimum = Math.min(minimum, cost({ width, height }));
		candidates.push({ width, height, placements });
	}

	// Keep the previous bounded POT search as a fallback. A finite height can
	// change MaxRects scores, even when the same width is tried below.
	const variants = orders(items);
	const boxes = powers(minW + margin, options.maxWidth)
		.flatMap(width => powers(minH + margin, options.maxHeight).map(height => ({ width, height })))
		.filter(r => (r.width - margin) * (r.height - margin) >= total && area(r) <= options.maxPixels)
		.sort((a, b) => area(a) - area(b) || longest(a) - longest(b) || a.width - b.width);
	baseline: for (const box of boxes) {
		for (const rule of heuristics) {
			const placed = placeRectangles(items, box.width - margin, box.height - margin, rule);
			if (placed) {
				baselineArea = roundAxis(box.width, options.sizeMode) * roundAxis(box.height, options.sizeMode);
				consider(placed);
				break baseline;
			}
		}
	}

	if (minH <= maxH && total <= options.maxPixels) {
		const widths = trialWidths(items, Math.max(minW, Math.ceil(total / maxH)), maxW, total);
		for (const order of variants) {
			for (const width of widths) {
				for (const rule of items.length > 256 ? heuristics.slice(0, 1) : heuristics) {
					const placed = placeRectangles(order, width, maxH, rule);
					if (placed) {
						consider(placed);
					}
				}
			}
		}
	}

	// Compare against the global minimum, so successive near-ties cannot
	// accumulate a large area penalty. Prefer shorter textures within 2% of the best score.
	const best = candidates
		.filter(r => cost(r) <= minimum * 1.02)
		.sort((a, b) => longest(a) - longest(b) || area(a) - area(b) || a.width - b.width)[0];
	if (!best) {
		throw new AtlasError(
			'atlas-overflow',
			`Images do not fit a single atlas within ${options.maxWidth}×${options.maxHeight} and maxPixels.`,
		);
	}
	for (const rect of best.placements) {
		rect.x += options.borderPadding;
		rect.y += options.borderPadding;
	}
	return best;
}
