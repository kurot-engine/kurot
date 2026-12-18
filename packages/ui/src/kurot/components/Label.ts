import { Component } from './Component.js';
import { TextField, TextFieldType } from '@kurot/core';
import { fitLabelText } from '../text/fit-label-text.js';
import { DigitRun } from '../text/DigitRun.js';
import { getLabelOutlineInsets } from '../text/label-text-bounds.js';
import type { HorizontalAlign, VerticalAlign } from '@kurot/core';
import type { IDisplayText } from '../core/IDisplayText.js';
import { PropertyEvent } from '../events/PropertyEvent.js';
import { getUIContext } from '../core/UIContext.js';

/**
 * Optional font fitting policy, independent of line generation.
 */
export type TextFitMode = 'none' | 'shrink';

/**
 * Label component for displaying text.
 * Wraps a TextField and integrates it with the UI component lifecycle.
 *
 * States: none (non-interactive visual element).
 */
export class Label extends Component implements IDisplayText {
	// ── Instance fields ───────────────────────────────────────────────────

	protected _textField: TextField;

	private _layoutWidth = NaN;
	private _layoutHeight = NaN;
	private _measureLayout = false;
	private _measuredWidthConstraint = NaN;
	private _measuredHeightConstraint = NaN;
	private _preferredWidth = 0;
	private _baseSize: number;
	private _textFit: TextFitMode = 'none';
	private _minFontSize = 12;
	private _textFitOverflow = false;
	private _fitKey?: string;
	private _fontFamilyExplicit = false;
	private _digits?: DigitRun;

	// ── Constructor ───────────────────────────────────────────────────────

	public constructor(text?: string) {
		super();
		this._textField = new TextField();
		const family = getUIContext(this)?.options.fontFamily;
		if (family) {
			this._textField.fontFamily = family;
		}
		this._baseSize = this._textField.size;
		this.touchChildren = false;
		if (text) this.text = text;
	}

	// ── Getters / Setters ─────────────────────────────────────────────────

	/**
	 * Opt in to shared WebGL digit glyphs for frequently changing numbers.
	 * Defaults to false. Unsupported text, inputs and Canvas use ordinary text.
	 */
	public get cacheDigits(): boolean {
		return !!this._digits;
	}

	public set cacheDigits(value: boolean) {
		if (value === this.cacheDigits || this._textField.type === TextFieldType.INPUT) {
			return;
		}
		if (value) {
			this._digits = new DigitRun(this, this._textField);
			this.addChild(this._digits);
		} else if (this._digits) {
			this.removeChild(this._digits);
			this._digits = undefined;
			this._textField.visible = true;
		}
		this.invalidateDisplayList();
	}

	public override get width(): number {
		return super.width;
	}

	public override set width(value: number) {
		if (Object.is(this.$explicitWidth, value)) return;
		super.width = value;
		this.invalidateSize();
	}

	public override get height(): number {
		return super.height;
	}

	public override set height(value: number) {
		if (Object.is(this.$explicitHeight, value)) return;
		super.height = value;
		this.invalidateSize();
	}

	/**
	 * Plain text, initially empty. Assignment invalidates size/layout and notifies
	 * text bindings. Use RichLabel for styled runs; Label has no public textFlow.
	 */
	public get text(): string {
		return this._textField.text;
	}

	public set text(value: string) {
		if (this._textField.text === value) return;
		this._textField.text = value;
		PropertyEvent.dispatchPropertyEvent(this, 'text');
		this.invalidateSize();
		this.invalidateDisplayList();
	}

	/**
	 * CSS font family copied from TextField defaults (initially Arial). Assignment
	 * does not load a font. After asynchronous font readiness, invalidateSize() to
	 * refresh metrics and fitting.
	 */
	public get fontFamily(): string {
		return this._textField.fontFamily;
	}

	public set fontFamily(value: string) {
		this._fontFamilyExplicit = true;
		if (this._textField.fontFamily !== value) {
			this._textField.fontFamily = value;
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Authored font size in logical pixels, initially 30 unless the Core default
	 * was changed before construction. Shrink fitting changes renderedSize, not this
	 * value. This setter does not enforce a finite positive size.
	 */
	public get size(): number {
		return this._baseSize;
	}

	public set size(value: number) {
		if (this._baseSize !== value) {
			this._baseSize = value;
			this._textField.size = value;
			this._fitKey = undefined;
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Font fitting mode, defaulting to none. shrink reduces laid-out text within
	 * finite width/height bounds without changing multiline or the authored size.
	 * Automatic axes do not constrain fitting. Invalid modes and shrink on
	 * EditableText throw RangeError.
	 */
	public get textFit(): TextFitMode {
		return this._textFit;
	}

	public set textFit(value: TextFitMode) {
		if (value === 'shrink' && this._textField.type === TextFieldType.INPUT) {
			throw new RangeError('Editable text does not support font shrinking.');
		}
		if (value !== 'none' && value !== 'shrink') {
			throw new RangeError('Label.textFit must be none or shrink.');
		}
		if (this._textFit === value) return;
		this._textFit = value;
		this._fitKey = undefined;
		this.invalidateSize();
		this.invalidateDisplayList();
	}

	/**
	 * Lower shrink-fitting limit in logical pixels; defaults to 12. Must be finite
	 * and at least 1 or throws RangeError. A limit above size does not enlarge text.
	 */
	public get minFontSize(): number {
		return this._minFontSize;
	}

	public set minFontSize(value: number) {
		if (!Number.isFinite(value) || value < 1) {
			throw new RangeError('Label.minFontSize must be finite and at least one.');
		}
		if (this._minFontSize === value) return;
		this._minFontSize = value;
		this.invalidateSize();
		this.invalidateDisplayList();
	}

	/**
	 * Derived drawing size after layout validation; size remains the authored value.
	 */
	public get renderedSize(): number {
		return this._textField.size;
	}

	/**
	 * True after validation when enabled fitting cannot fit even at minFontSize.
	 * Text is then clipped normally; the project decides how to handle overflow.
	 */
	public get textFitOverflow(): boolean {
		return this._textFitOverflow;
	}

	/**
	 * Whether the text uses bold weight; defaults to false.
	 */
	public get bold(): boolean {
		return this._textField.bold;
	}

	public set bold(value: boolean) {
		if (this._textField.bold !== value) {
			this._textField.bold = value;
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Whether the text uses italic style; defaults to false.
	 */
	public get italic(): boolean {
		return this._textField.italic;
	}

	public set italic(value: boolean) {
		if (this._textField.italic !== value) {
			this._textField.italic = value;
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Text color as an RGB integer (0xRRGGBB), initially white (0xffffff) unless
	 * TextField.default_textColor was changed before construction.
	 */
	public get textColor(): number {
		return this._textField.textColor;
	}

	public set textColor(value: number) {
		const previous = this._textField.textColor;
		this._textField.textColor = value;
		if (this._digits && previous !== this._textField.textColor) {
			this.invalidateDisplayList();
		}
	}

	/**
	 * Outline color as an RGB integer; defaults to black (0x000000).
	 */
	public get strokeColor(): number {
		return this._textField.strokeColor;
	}

	public set strokeColor(value: number) {
		const previous = this._textField.strokeColor;
		this._textField.strokeColor = value;
		if (this._digits && previous !== this._textField.strokeColor) {
			this.invalidateDisplayList();
		}
	}

	/**
	 * Outline width in logical pixels; defaults to 0. UI 3.6 reserves outline-safe
	 * measurement/layout space. Assignment does not validate the numeric range.
	 */
	public get stroke(): number {
		return this._textField.stroke;
	}

	public set stroke(value: number) {
		if (this._textField.stroke === value) return;
		this._textField.stroke = value;
		this.invalidateSize();
		this.invalidateDisplayList();
	}

	/**
	 * Horizontal text alignment; defaults to left. Use left, center or right.
	 */
	public get textAlign(): string {
		return this._textField.textAlign;
	}

	public set textAlign(value: string) {
		if (this._textField.textAlign !== value) {
			this._textField.textAlign = value as HorizontalAlign;
			this.invalidateDisplayList();
		}
	}

	/**
	 * Text-block alignment: top, middle or bottom. Inherits the installed Core
	 * default (middle on Core 2.5.3+, top on 2.5.2). Set explicitly when positioning
	 * dialogue progressively in a taller box.
	 */
	public get verticalAlign(): string {
		return this._textField.verticalAlign;
	}

	public set verticalAlign(value: string) {
		if (this._textField.verticalAlign !== value) {
			this._textField.verticalAlign = value as VerticalAlign;
			this.invalidateDisplayList();
		}
	}

	/**
	 * Defaults to true. False renders only the first hard-separated line,
	 * without automatic wrapping, regardless of the label height.
	 */
	public get multiline(): boolean {
		return this._textField.multiline;
	}

	public set multiline(value: boolean) {
		const changed = this._textField.multiline !== value;
		this._textField.multiline = value;
		if (changed) {
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Whether to use Unicode line-break opportunities; defaults to false (grapheme
	 * wrapping). Requires multiline; this flag alone does not force single-line text.
	 */
	public get wordWrap(): boolean {
		return this._textField.wordWrap;
	}

	public set wordWrap(value: boolean) {
		if (this._textField.wordWrap !== value) {
			this._textField.wordWrap = value;
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Extra space between rows in logical pixels; defaults to 0. Values are passed
	 * to TextField without finite/nonnegative validation.
	 */
	public get lineSpacing(): number {
		return this._textField.lineSpacing;
	}

	public set lineSpacing(value: number) {
		if (this._textField.lineSpacing !== value) {
			this._textField.lineSpacing = value;
			this.invalidateSize();
			this.invalidateDisplayList();
		}
	}

	/**
	 * Editable-input length limit in UTF-16 code units; defaults to 0 (unlimited).
	 * Ordinary dynamic Label rendering and programmatic text assignment are not truncated.
	 */
	public get maxChars(): number {
		return this._textField.maxChars;
	}

	public set maxChars(value: number) {
		this._textField.maxChars = value;
	}

	/**
	 * Whether to mask displayed characters; defaults to false. Does not encrypt
	 * or change the text property and should not be used to protect stored data.
	 */
	public get displayAsPassword(): boolean {
		return this._textField.displayAsPassword;
	}

	public set displayAsPassword(value: boolean) {
		if (this._textField.displayAsPassword === value) return;
		this._textField.displayAsPassword = value;
		this.invalidateSize();
		this.invalidateDisplayList();
	}

	// ── Override methods ──────────────────────────────────────────────────

	public override invalidateSize(): void {
		// Content/font changes start a new preferred-size measurement. A previous
		// allocation may itself have come from this label's old preferred size.
		this._measureLayout = false;
		// Font readiness can invalidate metrics without changing the family name.
		this._fitKey = undefined;
		this._textField?.invalidateTextMetrics();
		super.invalidateSize();
		if (this.textFit === 'shrink' || this._digits) {
			this.invalidateDisplayList();
		}
	}

	public override createChildren(): void {
		super.createChildren();
		const family = getUIContext(this)?.options.fontFamily;
		if (family && !this._fontFamilyExplicit) {
			this.fontFamily = family;
		}
		this.addChild(this._textField);
	}

	public override measure(): void {
		const tf = this._textField;
		const oldWidth = tf.$explicitWidth;
		const reflow = this._measureLayout;
		const availableWidth = this._getMeasureWidth(reflow ? this._layoutWidth : NaN);
		const availableHeight = this._getMeasureHeight(reflow ? this._layoutHeight : NaN);
		this._measureLayout = false;
		this._measuredWidthConstraint = availableWidth;
		this._measuredHeightConstraint = availableHeight;
		try {
			const inset = getLabelOutlineInsets(tf, this.size);
			if (
				reflow && Number.isFinite(this._layoutWidth) &&
				Number.isFinite(availableHeight) && this.textFit === 'shrink'
			) {
				// Height is an independent fitting limit. Preserve its effect on
				// automatic width without recycling the allocated width as a cap.
				const preferredWidth = this._getMeasureWidth(NaN);
				this._applyTextFit(preferredWidth, availableHeight);
				tf.width = this._getTextContentWidth(preferredWidth);
				this._preferredWidth = tf.textWidth + inset.x * 2;
			}
			this._applyTextFit(availableWidth, availableHeight);
			tf.width = this._getTextContentWidth(availableWidth);
			// Width reflow must not overwrite the preferred width that lets an
			// automatic parent expand again when its own constraints are relaxed.
			if (!reflow || !Number.isFinite(this._layoutWidth)) {
				this._preferredWidth = tf.textWidth + inset.x * 2;
			}
			this.setMeasuredSize(this._preferredWidth, tf.textHeight + inset.y * 2);
		} finally {
			tf.width = oldWidth;
		}
		if (!reflow && (Number.isFinite(this._layoutWidth) || Number.isFinite(this._layoutHeight))) {
			// Equal natural dimensions can still have different line breaks under
			// the parent's allocation (for example an emoji versus plain letters).
			this.ui.$invalidateParentLayout();
		}
	}

	public override setLayoutBoundsSize(layoutWidth: number, layoutHeight: number): void {
		super.setLayoutBoundsSize(layoutWidth, layoutHeight);
		// Parent layout bounds may be transformed or clamped by min/max limits.
		// Fitting uses the resolved local size, never the parent's raw dimensions.
		const width = Number.isFinite(layoutWidth) ? this.width : NaN;
		const height = Number.isFinite(layoutHeight) ? this.height : NaN;
		this._layoutWidth = width;
		this._layoutHeight = height;
		const measureWidth = this._getMeasureWidth(width);
		const measureHeight = this._getMeasureHeight(height);
		// Compare against the measurement, not just the previous allocation:
		// new content still needs reflow when a fixed parent assigns the same width.
		if (
			(this.multiline || this.textFit === 'shrink') &&
			(!Object.is(this._measuredWidthConstraint, measureWidth) ||
				(this.textFit === 'shrink' && !Object.is(this._measuredHeightConstraint, measureHeight)))
		) {
			this._invalidateLayoutMeasurement();
		}
	}

	public override updateDisplayList(unscaledWidth: number, unscaledHeight: number): void {
		super.updateDisplayList(unscaledWidth, unscaledHeight);
		// Automatic axes must not feed their own measured size back into fitting.
		const fitWidth =
			Number.isFinite(this._layoutWidth) || Number.isFinite(this.$explicitWidth)
				? unscaledWidth
				: this.maxWidth !== 100000
					? this.maxWidth
					: NaN;
		const fitHeight =
			Number.isFinite(this._layoutHeight) || Number.isFinite(this.$explicitHeight)
				? unscaledHeight
				: this.maxHeight !== 100000
					? this.maxHeight
					: NaN;
		const previousSize = this.renderedSize;
		this._applyTextFit(fitWidth, fitHeight);
		if (previousSize !== this.renderedSize && (isNaN(this.$explicitWidth) || isNaN(this.$explicitHeight))) {
			this._invalidateLayoutMeasurement();
		}
		// Measure, wrap, fit and paint reserve the same space exactly once. Core
		// alignment remains authored and operates inside this inset text region.
		const inset = getLabelOutlineInsets(this._textField, this.size);
		this._textField.x = inset.x;
		this._textField.y = inset.y;
		this._textField.width = Math.max(0, unscaledWidth - inset.x * 2);
		this._textField.height = Math.max(0, unscaledHeight - inset.y * 2);
		if (this._digits) {
			this._textField.visible = !this._digits.drawField(this._textField);
		}
	}

	// ── Private methods ────────────────────────────────────────────────────

	private _getMeasureWidth(layoutWidth: number): number {
		return Number.isFinite(layoutWidth)
			? layoutWidth
			: Number.isFinite(this.$explicitWidth)
				? this.$explicitWidth
				: this.maxWidth !== 100000 ? this.maxWidth : NaN;
	}

	private _getMeasureHeight(layoutHeight: number): number {
		return Number.isFinite(layoutHeight)
			? layoutHeight
			: Number.isFinite(this.$explicitHeight)
				? this.$explicitHeight
				: this.maxHeight !== 100000 ? this.maxHeight : NaN;
	}

	private _invalidateLayoutMeasurement(): void {
		// Consume the allocation only for this reflow; retain it separately for
		// painting and fitting until the parent assigns new bounds.
		this._measureLayout = true;
		super.invalidateSize();
		this.invalidateDisplayList();
	}

	private _applyTextFit(width: number, height: number): void {
		const tf = this._textField;
		if (this.textFit !== 'shrink' || tf.type === TextFieldType.INPUT) {
			tf.size = this._baseSize;
			this._textFitOverflow = false;
			this._fitKey = undefined;
			return;
		}
		const text = tf.displayAsPassword
			? '*'.repeat(this.text.length)
			: this.multiline
				? this.text
				: this.text.split(/\r\n|[\n\r\v\f\u0085\u2028\u2029]/, 1)[0];
		const key = JSON.stringify([
			text,
			tf.fontFamily,
			this.size,
			this.minFontSize,
			tf.bold,
			tf.italic,
			tf.stroke,
			tf.multiline,
			tf.wordWrap,
			tf.lineSpacing,
			width,
			height,
		]);
		if (key === this._fitKey) return;
		const fitted = fitLabelText({
			text,
			fontFamily: tf.fontFamily,
			size: this.size,
			minimum: this.minFontSize,
			bold: tf.bold,
			italic: tf.italic,
			stroke: tf.stroke,
			multiline: tf.multiline,
			wordWrap: tf.wordWrap,
			lineSpacing: tf.lineSpacing,
			width,
			height,
		});
		tf.size = fitted.size;
		this._textFitOverflow = fitted.overflow;
		this._fitKey = key;
	}

	private _getTextContentWidth(width: number): number {
		const outline = getLabelOutlineInsets(this._textField, this.size).x * 2;
		return Number.isFinite(width) ? Math.max(0, width - outline) : NaN;
	}
}
