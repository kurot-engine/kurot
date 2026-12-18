import { createDigitAtlas, DIGIT_CHARACTERS } from './digit-atlas.js';
import type { DigitAtlas, DigitStyle } from './digit-atlas.js';
import type { BitmapFont } from './BitmapFont.js';

// Limit total live page area per Player to 16 MiB of RGBA, plus GPU storage.
const MAX_PIXELS = 4 * 1024 * 1024;
const MAX_PAGES = 32;

interface Page extends DigitAtlas {
	users: number;
}

export interface DigitLease {
	readonly font: BitmapFont;
	release(): void;
}

/**
 * Renderer-owned page pool. Only mounted users retain a page. No text,
 * control or paint callbacks are retained in this cache.
 */
export class DigitCache {
	private readonly _pages = new Map<string, Page>();
	private _pixels = 0;
	private _disposed = false;
	private _fontRevision = 0;
	private _fonts?: FontFaceSet;
	private readonly _onFontsChanged = (): void => {
		this._fontRevision++;
	};

	public constructor(private readonly _maxSide: number) {}

	public acquire(style: DigitStyle, scale: number, previous?: DigitLease): DigitLease | undefined {
		if (this._disposed || typeof document === 'undefined') {
			previous?.release();
			return undefined;
		}
		if (!this._fonts && document.fonts) {
			this._fonts = document.fonts;
			this._fonts.addEventListener('loadingdone', this._onFontsChanged);
			this._fonts.addEventListener('loadingerror', this._onFontsChanged);
		}
		const key = JSON.stringify([style.font, style.letterSpacing, style.stroke, style.depth, style.paintKey,
			scale, this._fontRevision, this._fonts?.size]);
		let page = this._pages.get(key);
		if (page && previous?.font === page.font) {
			return previous;
		}
		previous?.release();
		if (!page) {
			if (this._pages.size >= MAX_PAGES || !this._fontReady(style.font)) {
				return undefined;
			}
			const atlas = createDigitAtlas(style, scale, this._maxSide, MAX_PIXELS - this._pixels);
			if (!atlas) {
				return undefined;
			}
			page = { ...atlas, users: 0 };
			this._pixels += page.pixels;
			this._pages.set(key, page);
		}
		const owned = page;
		owned.users++;
		let active = true;
		return {
			font: owned.font,
			release: () => {
				if (active && --owned.users === 0 && !this._disposed) {
					this._pages.delete(key);
					this._pixels -= owned.pixels;
					this._destroy(owned);
				}
				active = false;
			},
		};
	}

	public dispose(): void {
		this._disposed = true;
		this._fonts?.removeEventListener('loadingdone', this._onFontsChanged);
		this._fonts?.removeEventListener('loadingerror', this._onFontsChanged);
		for (const page of this._pages.values()) {
			this._destroy(page);
		}
		this._pages.clear();
		this._pixels = 0;
	}

	private _fontReady(font: string): boolean {
		try {
			return !this._fonts || this._fonts.check(font, DIGIT_CHARACTERS);
		} catch {
			// Canvas ignores malformed font shorthand, but FontFaceSet.check throws.
			return false;
		}
	}

	private _destroy(page: Page): void {
		page.font.dispose();
		page.canvas.width = page.canvas.height = 0;
	}
}
