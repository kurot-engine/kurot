import { SpriteSheet, Texture } from '@kurot/core';
import { MovieClipData } from './MovieClipData.js';
import { DefaultMovieClipTextureParser, type MovieClipTextureParser } from './MovieClipTextureParser.js';
import type {
	MovieClipAtlas,
	MovieClipGpuPage,
	MovieClipDefinition,
	LegacyMovieClipDataSet,
	MovieClipKeyframe,
	MovieClipRegion,
} from './types.js';

function _validateFinite(value: number, name: string): number {
	if (!Number.isFinite(value)) {
		throw new RangeError(`${name} must be a finite number.`);
	}
	return value;
}

function _validateFrameNumber(value: number, frameCount: number, name: string): number {
	if (!Number.isInteger(value) || value < 1 || value > frameCount) {
		throw new RangeError(`${name} is out of range.`);
	}
	return value;
}

function validateAtlas(atlas: MovieClipAtlas): void {
	if (
		atlas.format !== 'kurot.movieclip' ||
		atlas.version !== 1 ||
		!Array.isArray(atlas.pages) ||
		!atlas.pages.length
	) {
		throw new RangeError('Unsupported MovieClip atlas.');
	}
	const files = new Set<string>();
	for (const { file, width, height } of atlas.pages) {
		if (
			!file ||
			/[\\/?#%:]/.test(file) ||
			!file.endsWith('.png') ||
			files.has(file) ||
			![width, height].every(n => Number.isSafeInteger(n) && n > 0)
		) {
			throw new RangeError('Invalid MovieClip page: ' + file);
		}
		files.add(file);
	}
	for (const [name, { page, x, y, w, h }] of Object.entries(atlas.regions)) {
		const sheet = atlas.pages[page];
		if (
			![page, x, y, w, h].every(Number.isSafeInteger) ||
			!sheet ||
			x < 0 ||
			y < 0 ||
			w <= 0 ||
			h <= 0 ||
			x + w > sheet.width ||
			y + h > sheet.height
		) {
			throw new RangeError('Invalid MovieClip region: ' + name);
		}
	}
	for (const clip of Object.values(atlas.clips)) {
		for (const frame of clip.frames ?? []) {
			if (frame.res && !Object.hasOwn(atlas.regions, frame.res)) {
				throw new RangeError('Missing MovieClip region: ' + frame.res);
			}
		}
	}
}

/**
 * Creates runtime clips from a legacy sheet or a versioned Kurot atlas.
 */
export class MovieClipDataFactory {
	// ── Static methods ───────────────────────────────────────────────────────

	/**
	 * Borrow all page textures. The caller retains ownership for the lifetime of generated clips.
	 */
	public static fromPages(
		atlas: MovieClipAtlas,
		textures: readonly Texture[],
		parser?: MovieClipTextureParser,
	): MovieClipDataFactory {
		validateAtlas(atlas);
		if (textures.length !== atlas.pages.length) {
			throw new RangeError('MovieClip page count mismatch.');
		}
		const sheets = atlas.pages.map(({ file, width, height }, index) => {
			const texture = textures[index];
			if (!texture || texture.bitmapWidth !== width || texture.bitmapHeight !== height) {
				throw new RangeError('MovieClip page dimensions mismatch: ' + file);
			}
			return new SpriteSheet(texture);
		});
		const factory = new MovieClipDataFactory(undefined, undefined, parser);
		factory._atlas = atlas;
		factory._pageSheets = new Map(
			Object.entries(atlas.regions).map(([key, region]) => [key, sheets[region.page]!]),
		);
		return factory;
	}

	/**
	 * Load a legacy or paged descriptor. PNG handles follow the caller's cache
	 * ownership. GPU textures are owned by this lease and retained until disposal.
	 */
	public static async loadAtlas(
		data: MovieClipAtlas | LegacyMovieClipDataSet,
		singlePng: string,
		options: {
			png: (file: string) => Promise<Texture>;
			release: (file: string, texture: Texture) => void;
			gpu?: (page: MovieClipGpuPage) => Promise<Texture | undefined>;
			onFallback?: (file: string, error: unknown) => void;
			signal?: AbortSignal;
		},
	): Promise<{ factory: MovieClipDataFactory; dispose: () => void }> {
		const pages: { file: string; width?: number; height?: number }[] =
			'pages' in data ? data.pages : [{ file: singlePng }];
		if ('pages' in data) {
			validateAtlas(data);
		}
		const textures: Texture[] = [];
		const releases: (() => void)[] = [];
		const dispose = (): void => {
			const errors: unknown[] = [];
			for (const release of releases.splice(0)) {
				try {
					release();
				} catch (error) {
					errors.push(error);
				}
			}
			if (errors.length) {
				throw new AggregateError(errors, 'Failed to release MovieClip pages');
			}
		};
		try {
			// Limit peak memory to one in-flight page. Different animation sets
			// may still be scheduled concurrently by the owning resource pool.
			for (const [index, page] of pages.entries()) {
				options.signal?.throwIfAborted();
				const variant = data.gpuPages?.[index];
				let texture: Texture | undefined;
				if (options.gpu && variant) {
					try {
						if (
							!/^[^/\\?#%:]+\.ktx2$/u.test(variant.file) ||
							('width' in page && (page.width !== variant.width || page.height !== variant.height))
						) {
							throw new Error('Invalid GPU sibling or dimensions');
						}
						texture = await options.gpu(variant);
					} catch (error) {
						options.signal?.throwIfAborted();
						options.onFallback?.(page.file, error);
					}
				}
				if (texture) {
					const owned = texture;
					releases.push(() => owned.dispose());
				} else {
					options.signal?.throwIfAborted();
					const png = await options.png(page.file);
					releases.push(() => options.release(page.file, png));
					texture = png;
				}
				textures.push(texture);
				options.signal?.throwIfAborted();
			}
			const factory =
				'pages' in data
					? MovieClipDataFactory.fromPages(data, textures)
					: new MovieClipDataFactory(data, textures[0]);
			return { factory, dispose };
		} catch (error) {
			dispose();
			throw error;
		}
	}

	/**
	 * Load all sibling pages before playback. Release acquired handles on failure or explicit disposal.
	 */
	public static async loadPages(
		atlas: MovieClipAtlas,
		load: (file: string) => Promise<Texture>,
		release: (file: string, texture: Texture) => void,
		parser?: MovieClipTextureParser,
	): Promise<{ factory: MovieClipDataFactory; dispose: () => void }> {
		validateAtlas(atlas);
		const acquired = new Map<string, Texture>();
		const dispose = (): void => {
			for (const [file, texture] of acquired) {
				acquired.delete(file);
				release(file, texture);
			}
		};
		// Wait for late successes before rollback so a missing page cannot leak other pages.
		const results = await Promise.allSettled(
			atlas.pages.map(async ({ file }) => {
				const texture = await load(file);
				acquired.set(file, texture);
				return texture;
			}),
		);
		try {
			const textures = results.map(result => {
				if (result.status === 'rejected') {
					throw result.reason;
				}
				return result.value;
			});
			return { factory: MovieClipDataFactory.fromPages(atlas, textures, parser), dispose };
		} catch (error) {
			dispose();
			throw error;
		}
	}

	// ── Instance fields ───────────────────────────────────────────────────────

	/**
	 * Whether to reuse the same mutable MovieClipData instance for each clip name;
	 * defaults to true. Setting false bypasses caching without evicting older entries.
	 */
	public enableCache = true;

	private _atlas: MovieClipAtlas | undefined;
	private _mcDataSet: LegacyMovieClipDataSet | undefined;
	private _texture: Texture | undefined;
	private _spriteSheet: SpriteSheet | undefined;
	private _textureParser: MovieClipTextureParser;
	private _pageSheets: Map<string, SpriteSheet> | undefined;
	private _cache = new Map<string, MovieClipData>();

	// ── Constructor ───────────────────────────────────────────────────────────

	public constructor(
		mcDataSet?: LegacyMovieClipDataSet,
		texture?: Texture,
		textureParser: MovieClipTextureParser = new DefaultMovieClipTextureParser(),
	) {
		this._mcDataSet = mcDataSet;
		this._textureParser = textureParser;
		this._setTexture(texture);
	}

	// ── Getters / Setters ─────────────────────────────────────────────────────

	/**
	 * Native descriptor used by a paged factory. The caller retains ownership.
	 */
	public get atlas(): MovieClipAtlas | undefined {
		return this._atlas;
	}

	/**
	 * Legacy view, materialized lazily for callers that inspect mc/res.
	 */
	public get mcDataSet(): LegacyMovieClipDataSet | undefined {
		if (this._atlas) {
			this._mcDataSet ??= { mc: this._atlas.clips, res: this._atlas.regions };
		}
		return this._mcDataSet;
	}

	public set mcDataSet(value: LegacyMovieClipDataSet | undefined) {
		if (value === this.mcDataSet) {
			return;
		}
		if (this._pageSheets) {
			throw new Error('Create a new factory to replace a paged atlas.');
		}
		this._mcDataSet = value;
		this.clearCache();
	}

	/**
	 * Atlas texture used to create a core SpriteSheet for generated frame textures.
	 */
	public get texture(): Texture | undefined {
		return this._texture;
	}

	public set texture(value: Texture | undefined) {
		if (value === this._texture) {
			return;
		}
		if (this._pageSheets) {
			throw new Error('Create a new factory to replace a paged atlas.');
		}
		this._setTexture(value);
		this.clearCache();
	}

	/**
	 * SpriteSheet created from texture, or undefined when no atlas texture is set.
	 */
	public get spriteSheet(): SpriteSheet | undefined {
		return this._spriteSheet;
	}

	/**
	 * Strategy used to translate frame offsets and atlas regions.
	 */
	public get textureParser(): MovieClipTextureParser {
		return this._textureParser;
	}

	public set textureParser(value: MovieClipTextureParser) {
		if (value === this._textureParser) {
			return;
		}
		this._textureParser = value;
		this.clearCache();
	}

	// ── Public methods ────────────────────────────────────────────────────────

	/**
	 * Forget cached MovieClipData references. Existing clips/data remain usable;
	 * this does not dispose frame textures, the atlas or previously returned objects.
	 */
	public clearCache(): void {
		this._cache.clear();
	}

	/**
	 * Generate a named clip; an empty/omitted name selects the first clip. Returns
	 * undefined for missing data/name. Reuses the cached mutable data when enabled.
	 * Malformed frame, timing, label or atlas metadata can throw RangeError. The
	 * resource owner retains responsibility for the borrowed atlas and frame textures.
	 */
	public generateMovieClipData(movieClipName = ''): MovieClipData | undefined {
		const clips = this._atlas?.clips ?? this._mcDataSet?.mc;
		if (!clips) {
			return undefined;
		}

		const name = movieClipName || Object.keys(clips)[0];
		if (!name) {
			return undefined;
		}

		if (this.enableCache) {
			const cached = this._cache.get(name);
			if (cached) {
				return cached;
			}
		}

		const source = clips[name];
		if (!source) {
			return undefined;
		}

		const data = this._createMovieClipData(name, source);
		if (this.enableCache) {
			this._cache.set(name, data);
		}
		return data;
	}

	// ── Private methods ───────────────────────────────────────────────────────

	private _setTexture(value: Texture | undefined): void {
		this._texture = value;
		this._spriteSheet = value ? new SpriteSheet(value) : undefined;
	}

	private _createMovieClipData(name: string, source: MovieClipDefinition): MovieClipData {
		const frameRate = source.frameRate ?? 24;
		const data = new MovieClipData();
		data.frameRate = frameRate;

		const frameDuration = 1000 / frameRate;
		const frames = source.frames ?? [];
		for (let index = 0; index < frames.length; index++) {
			const frame = frames[index];
			const texture = this._createFrameTexture(name, index, frame);
			const repeat = this._getFrameRepeat(frame, index);
			for (let repeatIndex = 0; repeatIndex < repeat; repeatIndex++) {
				data.addFrame(texture, frameDuration);
			}
		}

		for (const label of source.labels ?? []) {
			const startFrame = _validateFrameNumber(label.frame, data.frameCount, 'MovieClip label frame') - 1;
			const endFrame =
				_validateFrameNumber(label.end ?? label.frame, data.frameCount, 'MovieClip label end frame') - 1;
			data.setFrameLabel(label.name, startFrame, endFrame);
		}

		for (const event of source.events ?? []) {
			const frameIndex = _validateFrameNumber(event.frame, data.frameCount, 'MovieClip event frame') - 1;
			data.setFrameEvent(frameIndex, event.name);
		}

		return data;
	}

	private _createFrameTexture(
		movieClipName: string,
		frameIndex: number,
		frame: MovieClipKeyframe,
	): Texture | undefined {
		if (!frame.res) {
			return undefined;
		}
		const sheet = this._pageSheets?.get(frame.res) ?? this._spriteSheet;
		if (!sheet) {
			return undefined;
		}

		const resource = this._atlas?.regions[frame.res] ?? this._mcDataSet?.res?.[frame.res];
		if (!resource) {
			return sheet.getTexture(frame.res);
		}

		const x = _validateFinite(frame.x ?? 0, 'MovieClip frame x offset');
		const y = _validateFinite(frame.y ?? 0, 'MovieClip frame y offset');
		const { x: bitmapX, y: bitmapY, w: bitmapWidth, h: bitmapHeight } = this._validateResource(resource, frame.res);
		return this._textureParser.createFrameTexture(sheet, {
			name: `${movieClipName}:${frameIndex}:${frame.res}`,
			bitmapX,
			bitmapY,
			bitmapWidth,
			bitmapHeight,
			offsetX: x,
			offsetY: y,
		});
	}

	private _getFrameRepeat(frame: MovieClipKeyframe, frameIndex: number): number {
		const duration = frame.duration ?? 1;
		if (!Number.isInteger(duration) || duration < 1) {
			throw new RangeError(`MovieClip frame duration at index ${frameIndex} must be a positive integer.`);
		}
		return duration;
	}

	private _validateResource(resource: MovieClipRegion, name: string): MovieClipRegion {
		const x = _validateFinite(resource.x, `MovieClip resource ${name} x`);
		const y = _validateFinite(resource.y, `MovieClip resource ${name} y`);
		const w = _validateFinite(resource.w, `MovieClip resource ${name} width`);
		const h = _validateFinite(resource.h, `MovieClip resource ${name} height`);
		if (w <= 0 || h <= 0) {
			throw new RangeError(`MovieClip resource ${name} dimensions must be positive.`);
		}
		return { x, y, w, h };
	}
}
