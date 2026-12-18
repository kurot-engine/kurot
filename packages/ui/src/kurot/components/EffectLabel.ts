import type { HorizontalAlign, VerticalAlign } from '@kurot/core';
import { TextField } from '@kurot/core';
import type { IDisplayText } from '../core/IDisplayText.js';
import { getUIContext } from '../core/UIContext.js';
import { PropertyEvent } from '../events/PropertyEvent.js';
import type { TextFitMode } from './Label.js';
import type { EffectLine } from '../text/effect-text.js';
import { fitEffectLine, limit } from '../text/effect-text.js';
import { checked, color, copyStops, createEffectStyle, sameStops } from '../text/effect-style.js';
import { EffectSurface } from '../text/effect-surface.js';
import { DigitRun } from '../text/DigitRun.js';
import { Component } from './Component.js';

/**
 * A position from 0 to 1 and a 24-bit RGB color. Equal offsets produce a hard edge.
 */
export interface EffectColorStop {
	/**
	 * Position from top (0) to bottom (1).
	 */
	offset: number;
	/**
	 * RGB value from 0x000000 to 0xffffff.
	 */
	color: number;
}

/**
 * Single-line game text with an independently cached fill, outline, depth and glow.
 */
export class EffectLabel extends Component implements IDisplayText {
	private readonly _style = createEffectStyle(TextField.default_size, TextField.default_textColor);
	private _text: string;
	private _family = getUIContext(this)?.options.fontFamily ?? TextField.default_fontFamily;
	private _familyExplicit = false;
	private _line?: EffectLine;
	private _layoutWidth = NaN;
	private _layoutHeight = NaN;
	private _stops?: EffectColorStop[];
	private _textFit: TextFitMode = 'none';
	private _textAlign: HorizontalAlign = 'left';
	private _verticalAlign: VerticalAlign = 'middle';
	private readonly _surface = new EffectSurface(this);
	private _digits?: DigitRun;

	public constructor(text = '') {
		super();
		this._text = text;
		this.touchChildren = false;
		this.addChild(this._surface);
	}

	/**
	 * Opt in to shared WebGL glyphs for frequently changing numbers.
	 * Defaults to false. Glow, overflow and unsupported text use the full surface.
	 */
	public get cacheDigits(): boolean { return !!this._digits; }
	public set cacheDigits(value: boolean) {
		if (this.cacheDigits === value) {
			return;
		}
		if (value) {
			this._digits = new DigitRun(this);
			this.addChild(this._digits);
		} else if (this._digits) {
			this.removeChild(this._digits);
			this._digits = undefined;
		}
		this.invalidateDisplayList();
	}

	/**
	 * Original text. Only the first line is drawn.
	 */
	public get text(): string { return this._text; }
	public set text(value: string) {
		if (this._text !== value) {
			this._text = value;
			this.invalidateSize();
			PropertyEvent.dispatchPropertyEvent(this, 'text');
		}
	}

	/**
	 * CSS font stack, defaulting to the UI context or Core font.
	 */
	public get fontFamily(): string { return this._family; }
	public set fontFamily(value: string) {
		this._familyExplicit = true;
		if (this._family !== value) {
			this._family = value;
			this.invalidateSize();
		}
	}

	/**
	 * Authored size in logical pixels.
	 */
	public get size(): number { return this._style.size; }
	public set size(value: number) { this._set('size', checked(value, 1), 'measure'); }

	/**
	 * CSS weight from 1 to 1000, default 400.
	 */
	public get fontWeight(): number { return this._style.fontWeight; }
	public set fontWeight(value: number) { this._set('fontWeight', checked(value, 1, 1000), 'measure'); }

	/**
	 * Tracking in logical pixels. Unsupported Canvas hosts ignore it for both measurement and drawing.
	 */
	public get letterSpacing(): number { return this._style.letterSpacing; }
	public set letterSpacing(value: number) { this._set('letterSpacing', checked(value, -Infinity), 'measure'); }

	/**
	 * Fit inside the available frame, including effects. Defaults to none.
	 */
	public get textFit(): TextFitMode { return this._textFit; }
	public set textFit(value: TextFitMode) {
		if (value !== 'none' && value !== 'shrink') {
			throw new RangeError('Expected none or shrink.');
		}
		if (this._textFit !== value) {
			this._textFit = value;
			this.invalidateSize();
		}
	}

	/**
	 * Minimum shrinking size in logical units, default 12.
	 */
	public get minFontSize(): number { return this._style.minFontSize; }
	public set minFontSize(value: number) { this._set('minFontSize', checked(value, 1), 'measure'); }

	/**
	 * Outline radius in logical pixels.
	 */
	public get stroke(): number { return this._style.stroke; }
	public set stroke(value: number) { this._set('stroke', checked(value), 'measure'); }

	/**
	 * Downward extrusion in logical pixels.
	 */
	public get depth(): number { return this._style.depth; }
	public set depth(value: number) { this._set('depth', checked(value), 'measure'); }

	/**
	 * Outer glow blur radius in logical pixels.
	 */
	public get glow(): number { return this._style.glow; }
	public set glow(value: number) { this._set('glow', checked(value), 'measure'); }

	/**
	 * Solid RGB fill when no gradient is set.
	 */
	public get textColor(): number { return this._style.textColor; }
	public set textColor(value: number) { this._set('textColor', color(value), 'paint'); }

	/**
	 * Outline RGB color.
	 */
	public get strokeColor(): number { return this._style.strokeColor; }
	public set strokeColor(value: number) { this._set('strokeColor', color(value), 'paint'); }

	/**
	 * Extrusion RGB color.
	 */
	public get depthColor(): number { return this._style.depthColor; }
	public set depthColor(value: number) { this._set('depthColor', color(value), 'paint'); }

	/**
	 * Outer glow RGB color.
	 */
	public get glowColor(): number { return this._style.glowColor; }
	public set glowColor(value: number) { this._set('glowColor', color(value), 'paint'); }

	/**
	 * Glow opacity from 0 to 1.
	 */
	public get glowAlpha(): number { return this._style.glowAlpha; }
	public set glowAlpha(value: number) { this._set('glowAlpha', checked(value, 0, 1), 'paint'); }

	/**
	 * Horizontal alignment inside the frame.
	 */
	public get textAlign(): HorizontalAlign { return this._textAlign; }
	public set textAlign(value: HorizontalAlign) {
		if (this._textAlign !== value) {
			this._textAlign = value;
			this.invalidateDisplayList();
		}
	}

	/**
	 * Vertical alignment inside the frame.
	 */
	public get verticalAlign(): VerticalAlign { return this._verticalAlign; }
	public set verticalAlign(value: VerticalAlign) {
		if (this._verticalAlign !== value) {
			this._verticalAlign = value;
			this.invalidateDisplayList();
		}
	}

	/**
	 * Vertical gradient. Assign undefined for solid text. Both directions copy the stops.
	 */
	public get gradientStops(): EffectColorStop[] | undefined {
		return this._stops?.map(stop => ({ ...stop }));
	}
	public set gradientStops(value: readonly EffectColorStop[] | undefined) {
		const stops = copyStops(value);
		if (sameStops(this._stops, stops)) {
			return;
		}
		this._stops = stops;
		this._surface.invalidatePaint();
	}

	/**
	 * Fitted font size after validation, without changing size.
	 */
	public get renderedSize(): number { return this._line?.size ?? this.size; }

	/**
	 * Whether the minimum size still overflows the available frame.
	 */
	public get textFitOverflow(): boolean { return this._line?.overflow ?? false; }

	public override get width(): number { return super.width; }
	public override set width(value: number) {
		if (!Object.is(value, this.$explicitWidth)) {
			super.width = value;
			this.invalidateSize();
		}
	}

	public override get height(): number { return super.height; }
	public override set height(value: number) {
		if (!Object.is(value, this.$explicitHeight)) {
			super.height = value;
			this.invalidateSize();
		}
	}

	/**
	 * Releases the private canvas and texture. Reattaching the label rebuilds them.
	 */
	public dispose(): void {
		this._digits?.release();
		this._surface.release();
	}

	public override invalidateSize(): void {
		this._line = undefined;
		super.invalidateSize();
		this.invalidateDisplayList();
	}

	public override setLayoutBoundsSize(width: number, height: number): void {
		super.setLayoutBoundsSize(width, height);
		const w = Number.isFinite(width) ? this.width : NaN;
		const h = Number.isFinite(height) ? this.height : NaN;
		if (!Object.is(this._layoutWidth, w) || !Object.is(this._layoutHeight, h)) {
			this._layoutWidth = w;
			this._layoutHeight = h;
			this.invalidateSize();
		}
	}

	/**
	 * Keep the preferred width independent of an allocation that can later be relaxed.
	 */
	public override measure(): void {
		// UIState can invalidate measurement directly when a max constraint changes.
		this._line = undefined;
		const line = this._fit();
		const preferred = Number.isFinite(this._layoutWidth) && this.textFit === 'shrink'
			? fitEffectLine(this._surface.context, this, limit(NaN, this.$explicitWidth, this.maxWidth),
				limit(this._layoutHeight, this.$explicitHeight, this.maxHeight))
			: line;
		this.setMeasuredSize(preferred.width, line.height);
		this.invalidateDisplayList();
	}

	public override createChildren(): void {
		super.createChildren();
		if (!this._familyExplicit) {
			this._family = getUIContext(this)?.options.fontFamily ?? this._family;
		}
		this.invalidateSize();
	}

	/**
	 * Paint inside the validated layout bounds, clipping remaining overflow.
	 */
	public override updateDisplayList(width: number, height: number): void {
		this._surface.draw(this._fit(), width, height, this._stops, this._digits);
	}

	private _set(key: keyof typeof this._style, value: number, update: 'measure' | 'paint'): void {
		if (this._style[key] === value) {
			return;
		}
		this._style[key] = value;
		if (update === 'measure') {
			this.invalidateSize();
		} else {
			this._surface.invalidatePaint();
		}
	}

	private _fit(): EffectLine {
		return this._line ??= fitEffectLine(this._surface.context, this,
			limit(this._layoutWidth, this.$explicitWidth, this.maxWidth),
			limit(this._layoutHeight, this.$explicitHeight, this.maxHeight));
	}
}
