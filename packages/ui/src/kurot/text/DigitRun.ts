import { BitmapText, Event, Rectangle } from '@kurot/core';
import type { BitmapFont, Stage, TextField } from '@kurot/core';
import type { Component } from '../components/Component.js';

interface DigitStyle {
	font: string;
	letterSpacing: number;
	stroke: number;
	depth: number;
	paintKey: string;
	paint(ctx: CanvasRenderingContext2D, character: string, x: number, baseline: number): void;
}

interface Page {
	readonly font: BitmapFont;
	release(): void;
}

// Older Core peers keep native painting. Only WebGL players supply this service.
type DigitStage = Stage & {
	readonly renderScale: number;
	readonly $digitCache?: {
		acquire(style: DigitStyle, scale: number, previous?: Page): Page | undefined;
	};
};

function offset(align: string, space: number): number {
	if (align === 'right' || align === 'bottom') {
		return space;
	}
	return align === 'center' || align === 'middle' ? space / 2 : 0;
}

/**
 * The original label owns measurement and hit geometry. BitmapText only
 * replaces the paint pass, with the font origin on the measured baseline.
 */
export class DigitRun extends BitmapText {
	private _page?: Page;
	private _lastStyle?: string;
	private _stage?: Stage;
	private readonly _frame = new Rectangle();
	private readonly _resize = (): void => this._owner.invalidateDisplayList();

	public constructor(private readonly _owner: Component, fallback?: TextField) {
		super();
		this.multiline = false;
		this.visible = false;
		this.touchEnabled = false;
		this.addEventListener(Event.ADDED_TO_STAGE, () => {
			this._stage = this.stage;
			this._stage?.addEventListener(Event.RESIZE, this._resize);
			this._owner.invalidateDisplayList();
		});
		this.addEventListener(Event.REMOVED_FROM_STAGE, () => {
			this._stage?.removeEventListener(Event.RESIZE, this._resize);
			this._stage = undefined;
			this._lastStyle = undefined;
			this.release();
			if (fallback) {
				fallback.visible = true;
			}
		});
	}

	public drawField(field: TextField): boolean {
		const lines = field.getLinesArr();
		const line = lines[0];
		if (field.type !== 'dynamic' || field.displayAsPassword || field.textFlow || field.italic ||
			lines.length !== 1 || !line || line.width > field.width || line.height > field.height ||
			!Number.isFinite(field.size) || field.size <= 0 || field.stroke < 0 || !Number.isFinite(field.stroke)) {
			return this.release();
		}
		const x = offset(field.textAlign, field.width - line.width);
		const y = offset(field.verticalAlign, field.height - line.height) + line.baseline;
		return this.draw(field.text, line.width, field.x, field.y, field.width, field.height, x, y, {
			font: field.fontString,
			stroke: field.stroke, letterSpacing: 0, depth: 0,
			paintKey: JSON.stringify(['plain', field.textColor, field.strokeColor]),
			paint(ctx, character, left, baseline) {
				if (field.stroke) {
					ctx.lineJoin = 'round';
					ctx.lineWidth = field.stroke * 2;
					ctx.strokeStyle = '#' + (field.strokeColor & 0xffffff).toString(16).padStart(6, '0');
					ctx.strokeText(character, left, baseline);
				}
				ctx.fillStyle = '#' + (field.textColor & 0xffffff).toString(16).padStart(6, '0');
				ctx.fillText(character, left, baseline);
			},
		});
	}

	public draw(
		text: string, advance: number, left: number, top: number, width: number, height: number,
		x: number, baseline: number, style: DigitStyle,
	): boolean {
		const stage = this.stage as DigitStage | undefined;
		if (!stage?.$digitCache || !text || text.length > 64 || !/\d/.test(text) || /[^0-9.,+x%\-]/.test(text) ||
			!Number.isFinite(advance) || !(width > 0 && height > 0)) {
			return this.release();
		}
		const scale = stage.renderScale;
		// A changing shrink size or animated paint would otherwise build a full
		// page on every tick. Wait for the new style to repeat before baking.
		const key = JSON.stringify([style.font, style.stroke, style.depth, style.letterSpacing, style.paintKey]);
		const changed = this._lastStyle !== undefined && key !== this._lastStyle;
		this._lastStyle = key;
		if (changed) {
			return this.release();
		}
		this._page = stage.$digitCache.acquire(style, scale, this._page);
		if (!this._page) {
			return this.release();
		}
		this.font = this._page.font;
		this.text = text;
		if (Math.abs(this.textWidth - advance * scale) > 0.5) {
			return this.release();
		}
		this._frame.setTo(-x * scale, -baseline * scale, width * scale, height * scale);
		this.$markDirty();
		this.scaleX = this.scaleY = 1 / scale;
		this.x = left + x;
		this.y = top + baseline;
		this.visible = true;
		return true;
	}

	public release(): false {
		this.visible = false;
		this.font = undefined;
		this._page?.release();
		this._page = undefined;
		return false;
	}

	public override $measureContentBounds(bounds: Rectangle): void {
		if (this.font) {
			bounds.copyFrom(this._frame);
		}
	}
}
