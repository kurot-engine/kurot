import { AtlasError } from './AtlasError.js';
import type { AtlasOptions, AtlasResult, AtlasSource } from './AtlasTypes.js';
import { aliases } from './deduplicate.js';
import { layouts } from './layout.js';
import { resolveOptions, validateSources } from './options.js';
import { renderAtlas } from './render.js';
import { prepareSource } from './trim.js';

// Render lazily so comparing candidates does not hold several full RGBA pages.
export function planLayouts(
	sources: readonly AtlasSource[],
	options: AtlasOptions,
	limit: number,
	preferShape: boolean,
): () => Generator<AtlasResult, void> {
	const settings = resolveOptions(options);
	validateSources(sources, settings);
	const prepared = sources
		.map(source => prepareSource(source, settings))
		.sort((a, b) => (a.source.name < b.source.name ? -1 : a.source.name > b.source.name ? 1 : 0));
	const shared = settings.deduplicate ? aliases(prepared) : new Map<string, string>();
	const unique = prepared.filter(item => !shared.has(item.source.name));
	const plans = layouts(unique, settings, limit, preferShape);
	return function* render(): Generator<AtlasResult, void> {
		for (const layout of plans) {
			yield renderAtlas(prepared, layout, settings, shared);
		}
	};
}

/**
 * Packs one nonrotated atlas. Deterministic for the same named pixels and options,
 * independent of input order. Performs no I/O and never mutates source buffers.
 */
export function packAtlas(sources: readonly AtlasSource[], options: AtlasOptions = {}): AtlasResult {
	const first = planLayouts(sources, options, 1, true)().next();
	if (first.done) {
		throw new AtlasError('atlas-overflow', 'No feasible layout.');
	}
	return first.value;
}
