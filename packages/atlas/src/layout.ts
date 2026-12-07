import { AtlasError } from './AtlasError.js';
import { placeRectangles } from './max-rects.js';
import type { PackingHeuristic, PackingItem, Placement } from './max-rects.js';
import type { PackingOptions } from './options.js';
import { area, longest, rankLayouts, signature, byArea, type AtlasLayout, type Size } from './ranking.js';
import type { PreparedSource } from './trim.js';

const heuristics: PackingHeuristic[] = ['short-side', 'area', 'long-side', 'bottom-left', 'contact'];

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
function trialWidths(
	items: PackingItem[],
	min: number,
	max: number,
	total: number,
	quality: PackingOptions['quality'],
): number[] {
	const widths = new Set([min, max, ...powers(min, max)]);
	const standardSteps = items.length <= 96 ? 8 : items.length <= 256 ? 2 : 1;
	const steps = quality === 'fast' ? 1 : quality === 'best' ? 2 * standardSteps : standardSteps;
	for (let i = -2 * steps; i <= 2 * steps; i++) {
		widths.add(Math.ceil(Math.sqrt(total) * 2 ** (i / steps)));
	}
	if (items.length <= 96 && quality !== 'fast') {
		let row = 0;
		for (const item of items) {
			row += item.width;
			widths.add(row);
		}
	}
	return [...widths].filter(w => w >= min && w <= max);
}

function search(
	sources: readonly PreparedSource[],
	options: PackingOptions,
	limit: number,
	preferShape: boolean,
): AtlasLayout[] {
	// Every placement starts at an existing rectangle edge. Rounding the
	// occupied footprint and page inset keeps neighboring cuts in disjoint blocks.
	const align = (n: number): number => Math.ceil(n / options.blockAlignment) * options.blockAlignment;
	const inset = align(options.borderPadding);
	const gap = options.extrude * 2 + options.shapePadding;
	const items = sources.map(item => ({
		name: item.source.name,
		width: align(item.width + gap),
		height: align(item.height + gap),
	}));
	const margin = inset + options.borderPadding;
	const minW = Math.max(...items.map(item => item.width));
	const minH = Math.max(...items.map(item => item.height));
	const maxWidth = options.fixedSize?.width ?? options.maxWidth;
	const maxHeight = options.fixedSize?.height ?? options.maxHeight;
	const side = Math.min(maxWidth, maxHeight, Math.floor(Math.sqrt(options.maxPixels)));
	const maxW = axisLimit(options.square ? side : maxWidth, options.sizeMode) - margin;
	const maxH = axisLimit(options.square ? side : maxHeight, options.sizeMode) - margin;
	const total = items.reduce((sum, item) => sum + area(item), 0);
	const capacity = Math.min(maxW * maxH, options.maxArea, options.maxPixels);
	if (minW > maxW || minH > maxH) {
		throw new AtlasError(
			'atlas-overflow',
			'Images do not fit. A single padded sprite exceeds the page dimensions.',
			{
				reason: 'oversized-source',
			},
		);
	}
	if (total > capacity) {
		throw new AtlasError(
			'atlas-overflow',
			'Images do not fit the dimensions or maxPixels budget. Padded sprites require ' +
				total +
				' pixels, exceeding the available ' +
				capacity +
				'.',
			{ reason: 'insufficient-area' },
		);
	}
	const constrained = options.maxAspectRatio !== Number.MAX_VALUE;
	const ranking = rankLayouts(limit, preferShape, constrained);
	let ceiling = Infinity;

	function consider(placements: Placement[]): void {
		let right = 0;
		let bottom = 0;
		for (const rect of placements) {
			right = Math.max(right, rect.x + rect.width);
			bottom = Math.max(bottom, rect.y + rect.height);
		}
		const w = roundAxis(right + margin, options.sizeMode);
		const h = roundAxis(bottom + margin, options.sizeMode);
		// Round after padding the short axis. Rounding can make that axis the
		// longer one, so check the final ratio as well.
		const ratio = options.square ? 1 : options.maxAspectRatio;
		const width = options.fixedSize?.width ?? roundAxis(Math.max(w, Math.ceil(h / ratio)), options.sizeMode);
		const height = options.fixedSize?.height ?? roundAxis(Math.max(h, Math.ceil(w / ratio)), options.sizeMode);
		const layout = { width, height, placements };
		if (
			w > width ||
			h > height ||
			width > maxWidth ||
			height > maxHeight ||
			Math.max(width, height) / Math.min(width, height) > ratio ||
			area(layout) > Math.min(ceiling, options.maxPixels, options.maxArea)
		) {
			return;
		}
		ranking.add(layout);
	}

	const fast = options.quality === 'fast';
	const best = options.quality === 'best';
	const variants = orders(items);
	if (best && items.length <= 256) {
		variants.push(items.slice().sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)));
		variants.push(items.slice().sort((a, b) => b.width + b.height - a.width - a.height));
	}
	// Contact scoring scans existing placements. Bound it for large batches.
	const standardRules = items.length > 256 ? 1 : items.length > 96 ? 4 : 5;
	const deepRules = items.length > 256 ? 3 : 5;
	const rules = heuristics.slice(0, fast ? 1 : best ? deepRules : standardRules);

	const boxes = powers(minW + margin, maxW + margin)
		.flatMap(width => powers(minH + margin, maxH + margin).map(height => ({ width, height })))
		.filter(r => (r.width - margin) * (r.height - margin) >= total && area(r) <= options.maxPixels)
		.sort((a, b) => area(a) - area(b) || longest(a) - longest(b) || a.width - b.width);
	baseline: for (const box of boxes) {
		for (const rule of heuristics.slice(0, fast ? 1 : 3)) {
			const placed = placeRectangles(items, box.width - margin, box.height - margin, rule);
			if (placed) {
				// Preserve the original POT ceiling for the default shape preference.
				if (!constrained && preferShape && !options.square && !options.fixedSize) {
					ceiling = area(box);
				}
				consider(placed);
				break baseline;
			}
		}
	}
	if (minH <= maxH && total <= maxW * maxH) {
		const widths = trialWidths(items, Math.max(minW, Math.ceil(total / maxH)), maxW, total, options.quality);
		for (const order of fast ? variants.slice(0, 1) : variants) {
			for (const width of widths) {
				for (const rule of rules) {
					const placed = placeRectangles(order, width, maxH, rule);
					if (placed) {
						consider(placed);
					}
				}
			}
		}
	}
	const candidates = ranking.results();
	for (const candidate of candidates) {
		for (const rect of candidate.placements) {
			rect.x += inset;
			rect.y += inset;
		}
	}
	return candidates;
}

// A deeper search can displace a highly compressible layout from the area
// shortlist. Keep the standard finalists so an equal compression setting
// cannot lose its previous best score when the search budget increases.
export function layouts(
	sources: readonly PreparedSource[],
	options: PackingOptions,
	limit: number,
	preferShape: boolean,
): AtlasLayout[] {
	const found = search(sources, options, limit, preferShape);
	if (!found.length) {
		const width = options.fixedSize?.width ?? options.maxWidth;
		const height = options.fixedSize?.height ?? options.maxHeight;
		throw new AtlasError(
			'atlas-overflow',
			`Images do not fit a single atlas within ${width}×${height} and maxPixels.`,
			{ reason: 'search-exhausted' },
		);
	}
	if (options.quality !== 'best' || limit <= 1) {
		return found;
	}
	const standard = search(sources, { ...options, quality: 'standard' }, 3, false);
	const seen = new Set(standard.map(signature));
	const additional = found.filter(layout => !seen.has(signature(layout)));
	return [...standard, ...additional.slice(0, limit - standard.length)].sort(byArea);
}
