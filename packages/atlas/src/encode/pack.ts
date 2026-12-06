import { AtlasError } from '../AtlasError.js';
import type { AtlasData, AtlasOptions, AtlasSource } from '../AtlasTypes.js';
import { candidates } from '../pack-atlas.js';
import { encodePNG, type PNGEncodeOptions } from './encode.js';

export type OptimizationGoal = 'area' | 'balanced' | 'file';

const trialLimits = { fast: 2, standard: 3, best: 6 } as const;

export interface EncodedOptions extends AtlasOptions, PNGEncodeOptions {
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
	const { goal, quality = 'standard' } = options;
	if (goal !== undefined && !['area', 'balanced', 'file'].includes(goal)) {
		throw new AtlasError('invalid-options', 'Unknown optimization goal.');
	}
	const compare = goal === 'balanced' || goal === 'file';
	const limit = compare ? trialLimits[quality] : 1;
	let best: EncodedAtlas | undefined;
	let minimum: bigint | undefined;
	let trials = 0;
	for (const { image, data } of candidates(sources, options, limit, goal === undefined)) {
		const { width, height } = image;
		const png = encodePNG(image, options);
		trials++;
		const score = BigInt(goal === 'balanced' ? width * height : 1) * BigInt(png.length);
		if (minimum === undefined || score < minimum) {
			minimum = score;
			best = { width, height, png, data, trials };
		}
	}
	if (!best) {
		throw new AtlasError('atlas-overflow', 'No feasible layout.');
	}
	best.trials = trials;
	return best;
}
