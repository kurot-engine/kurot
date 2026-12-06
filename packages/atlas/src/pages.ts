import { AtlasError } from './AtlasError.js';
import type { AtlasOptions, AtlasResult, AtlasSource } from './AtlasTypes.js';
import { aliases } from './deduplicate.js';
import { layouts } from './layout.js';
import { resolveOptions, validateSources } from './options.js';
import { packAtlas } from './pack-atlas.js';
import { prepareSource, type PreparedSource } from './trim.js';

type Group = { item: PreparedSource; sources: AtlasSource[] };

export function canSplit(error: unknown): boolean {
	return (
		error instanceof AtlasError &&
		error.code === 'atlas-overflow' &&
		(error.reason === 'insufficient-area' || error.reason === 'search-exhausted')
	);
}

// Compare contiguous runs (caller supplies playback order) with large-first runs.
// Probe geometry only. Rendering or encoding every trial would dominate export time.
export function partition(sources: readonly AtlasSource[], options: AtlasOptions): AtlasSource[][] {
	const settings = resolveOptions(options);
	validateSources(sources, settings);
	const prepared = sources.map(source => prepareSource(source, settings));
	const shared = settings.deduplicate ? aliases(prepared) : new Map<string, string>();
	const groups = new Map<string, Group>();
	for (const item of prepared) {
		const key = shared.get(item.source.name) ?? item.source.name;
		const group = groups.get(key);
		if (group) {
			group.sources.push(item.source);
		} else {
			groups.set(key, { item, sources: [item.source] });
		}
	}

	function divide(order: Group[]) {
		const pages: AtlasSource[][] = [];
		let pixels = 0;
		let start = 0;
		while (start < order.length) {
			// Exponential probing keeps small pages cheap even for thousands of inputs.
			let end = start;
			let upper = order.length + 1;
			let next = start + 1;
			let area = 0;
			while (next < upper && next > end) {
				const items = order.slice(start, next).map(group => group.item);
				try {
					const [layout] = layouts(items, settings, 1, false);
					area = layout!.width * layout!.height;
					end = next;
				} catch (error) {
					if (!canSplit(error) || next === start + 1) {
						throw error;
					}
					upper = next;
				}
				next =
					upper > order.length
						? Math.min(order.length, start + 2 * (end - start))
						: Math.floor((end + upper) / 2);
			}
			pages.push(order.slice(start, end).flatMap(group => group.sources));
			pixels += area;
			start = end;
		}
		return { pages, pixels };
	}

	const sequence = [...groups.values()];
	const area = ({ item }: Group) => item.width * item.height;
	const ordered = divide(sequence);
	const dense = divide(sequence.slice().sort((a, b) => area(b) - area(a)));
	if (
		dense.pages.length < ordered.pages.length ||
		(dense.pages.length === ordered.pages.length && dense.pixels < ordered.pixels * 0.99)
	) {
		return dense.pages;
	}
	return ordered.pages;
}

export function pageFile(file: string | undefined, index: number): string {
	return (file ?? 'atlas.png').replace(/\.png$/i, '_p' + index + '.png');
}

/** Keep the original single-page result whenever possible. Input order breaks paging ties. */
export function packAtlasPages(sources: readonly AtlasSource[], options: AtlasOptions = {}): AtlasResult[] {
	try {
		return [packAtlas(sources, options)];
	} catch (error) {
		if (!canSplit(error)) {
			throw error;
		}
	}
	return partition(sources, options).map((group, index) =>
		packAtlas(group, { ...options, file: pageFile(options.file, index) }),
	);
}
