import { canSplit, pageFile, partition } from '../pages.js';
import { AtlasError } from '../AtlasError.js';
import type { AtlasData, AtlasOptions, AtlasSource } from '../AtlasTypes.js';
import { planLayouts } from '../pack-atlas.js';
import { encodePNG, type PNGEncodeOptions } from './encode.js';

export type OptimizationGoal = 'area' | 'balanced' | 'file';

const trialLimits = { fast: 2, standard: 3, best: 6 } as const;

export interface EncodingBudget extends PNGEncodeOptions {
	/**
	 * Reject shortlisted PNGs larger than this many bytes.
	 */
	readonly maxBytes?: number;
}

export interface EncodedOptions extends AtlasOptions, EncodingBudget {
	/**
	 * Omit to use the same shape preference as packAtlas. Explicit goals compare
	 * texture area, area times encoded bytes, or encoded bytes respectively.
	 */
	readonly goal?: OptimizationGoal;
}

export interface EncodedAtlas {
	png: Uint8Array;
	data: AtlasData;
	width: number;
	height: number;
	trials: number;
}

/**
 * Compare actual lossless PNGs for a bounded shortlist. The first candidate
 * wins ties because explicit goals visit candidates in ascending area order.
 */
export function packEncodedAtlas(sources: readonly AtlasSource[], options: EncodedOptions = {}): EncodedAtlas {
	return prepareEncodedAtlas(sources, options)();
}

/**
 * Reuse geometry across compression changes. Keep source buffers immutable until the plan is discarded.
 */
export function prepareEncodedAtlas(
	sources: readonly AtlasSource[],
	options: EncodedOptions = {},
): (budget?: EncodingBudget) => EncodedAtlas {
	const { goal, quality = 'standard' } = options;
	if (goal !== undefined && !['area', 'balanced', 'file'].includes(goal)) {
		throw new AtlasError('invalid-options', 'Unknown optimization goal.');
	}
	const compare = goal === 'balanced' || goal === 'file';
	const limit = compare ? trialLimits[quality] : 1;
	const render = planLayouts(sources, options, limit, goal === undefined);
	return (overrides = {}) => {
		const budget = { ...options, ...overrides };
		const cap = budget.maxBytes ?? Number.MAX_SAFE_INTEGER;
		if (!Number.isSafeInteger(cap) || cap < 0) {
			throw new AtlasError('invalid-options', 'maxBytes must be a nonnegative safe integer.');
		}
		let best: EncodedAtlas | undefined;
		let minimum: bigint | undefined;
		let trials = 0;
		for (const { image, data } of render()) {
			const { width, height } = image;
			const png = encodePNG(image, budget);
			trials++;
			if (png.length > cap) {
				continue;
			}
			const score = BigInt(goal === 'balanced' ? width * height : 1) * BigInt(png.length);
			if (minimum === undefined || score < minimum) {
				minimum = score;
				best = { width, height, png, data, trials };
			}
		}
		if (!best) {
			throw new AtlasError('atlas-overflow', 'No shortlisted PNG fits the byte limit.', { reason: 'byte-limit' });
		}
		best.trials = trials;
		return best;
	};
}

/** maxBytes applies to all PNGs combined. Only geometric overflow permits splitting. */
export function packEncodedAtlasPages(sources: readonly AtlasSource[], options: EncodedOptions = {}): EncodedAtlas[] {
	try {
		return [packEncodedAtlas(sources, options)];
	} catch (error) {
		if (!canSplit(error)) {
			throw error;
		}
	}
	const pages = partition(sources, options).map((group, index) =>
		packEncodedAtlas(group, { ...options, file: pageFile(options.file, index) }),
	);
	if (pages.reduce((sum, page) => sum + page.png.length, 0) > (options.maxBytes ?? Infinity)) {
		throw new AtlasError('atlas-overflow', 'Combined PNGs exceed the byte limit.', { reason: 'byte-limit' });
	}
	return pages;
}
