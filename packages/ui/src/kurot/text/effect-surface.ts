import { Bitmap, BitmapData, BitmapFillMode, Event, Texture } from '@kurot/core';
import type { Stage } from '@kurot/core';
import type { EffectColorStop, EffectLabel } from '../components/EffectLabel.js';
import { applyFont } from './effect-text.js';
import type { EffectLine } from './effect-text.js';
import type { DigitRun } from './DigitRun.js';

function rgb(color: number): string {
	return '#' + color.toString(16).padStart(6, '0');
}

function offset(align: string, space: number): number {
	if (align === 'right' || align === 'bottom') {
		return space;
	}
	return align === 'center' || align === 'middle' ? space / 2 : 0;
}

/**
 * One mutable raster per label. The backing store grows in blocks. CLIP draws
 * only the used region, without scaling spare capacity into the component.
 */
export class EffectSurface extends Bitmap {
	private _context?: CanvasRenderingContext2D;
	private _ownerStage?: Stage;
	private _density = 1;
	private _painted?: EffectLine;
	private _cropX = 0;
	private _cropY = 0;
	private readonly _resize = (): void => {
		const stage = this._ownerStage;
		const scale = stage && 'renderScale' in stage && typeof stage.renderScale === 'number' ? stage.renderScale : 1;
		if (this._density !== scale) {
			this._density = scale;
			this._label.invalidateDisplayList();
		}
	};

	public constructor(private readonly _label: EffectLabel) {
		super();
		this.touchEnabled = false;
		this.fillMode = BitmapFillMode.CLIP;
		this.addEventListener(Event.ADDED_TO_STAGE, () => {
			this._ownerStage = this.stage;
			this._ownerStage?.addEventListener(Event.RESIZE, this._resize);
			this._resize();
		});
		this.addEventListener(Event.REMOVED_FROM_STAGE, () => {
			this._ownerStage?.removeEventListener(Event.RESIZE, this._resize);
			this._ownerStage = undefined;
			this.release();
		});
	}

	public get context(): CanvasRenderingContext2D {
		if (!this._context) {
			const ctx = document.createElement('canvas').getContext('2d');
			if (!ctx) {
				throw new Error('EffectLabel requires Canvas 2D.');
			}
			this._context = ctx;
		}
		return this._context;
	}

	public invalidatePaint(): void {
		this._painted = undefined;
		this._label.invalidateDisplayList();
	}

	public release(): void {
		this._releaseRaster();
		this._context = undefined;
	}

	public draw(
		line: EffectLine, width: number, height: number, stops?: readonly EffectColorStop[], digits?: DigitRun,
	): void {
		const w = Math.min(width, line.width);
		const h = Math.min(height, line.height);
		if (!(w > 0 && h > 0)) {
			this.visible = false;
			digits?.release();
			return;
		}
		const dx = offset(this._label.textAlign, width - line.width);
		const dy = offset(this._label.verticalAlign, height - line.height);
		this.x = Math.max(0, dx);
		this.y = Math.max(0, dy);
		const sameBounds = this.width === w && this.height === h;
		this.width = w;
		this.height = h;
		if (digits && dx >= 0 && dy >= 0 && w === line.width && h === line.height &&
			!this._label.glow && this._label.letterSpacing >= 0 && this._label.text === line.text &&
			this._drawDigits(digits, line, stops)) {
			this.visible = false;
			if (this.texture) {
				// Drop the backing store but keep the measurement context.
				this._releaseRaster();
			}
			return;
		}
		digits?.release();
		this.visible = true;
		// Limit pathological allocations for very long strings or extreme backing scales.
		const scale = Math.min(this._density, 4096 / w, 4096 / h, Math.sqrt(4194304 / (w * h)));
		const cropX = Math.min(0, dx);
		const cropY = Math.min(0, dy);
		if (sameBounds && this._painted === line && this.texture?.resolution === scale &&
			this._cropX === cropX && this._cropY === cropY) {
			return;
		}
		const ctx = this.context;
		const canvas = ctx.canvas;
		const pixelsW = Math.min(4096, Math.ceil(w * scale / 64) * 64);
		const pixelsH = Math.min(4096, Math.ceil(h * scale / 16) * 16);
		if (!this.texture || this.texture.resolution !== scale || canvas.width < pixelsW || canvas.height < pixelsH) {
			const previous = this.texture;
			// A wide and short allocation followed by a tall and narrow one
			// must not retain the maximum of both axes beyond the pixel budget.
			const nextW = Math.max(canvas.width, pixelsW);
			const nextH = Math.max(canvas.height, pixelsH);
			const grow = previous?.resolution === scale && nextW * nextH <= 4194304;
			canvas.width = grow ? nextW : pixelsW;
			canvas.height = grow ? nextH : pixelsH;
			const texture = new Texture(scale);
			texture.setBitmapData(new BitmapData(canvas));
			this.texture = texture;
			previous?.dispose();
		}
		ctx.setTransform(scale, 0, 0, scale, 0, 0);
		ctx.clearRect(0, 0, canvas.width / scale, canvas.height / scale);
		applyFont(ctx, this._label, line.size);
		this._paint(ctx, line, cropX, cropY, scale, stops);
		this._cropX = cropX;
		this._cropY = cropY;
		BitmapData.invalidate(this.texture.bitmapData);
		this._painted = line;
	}

	private _releaseRaster(): void {
		const texture = this.texture;
		this.texture = undefined;
		texture?.dispose();
		if (this._context) {
			this._context.canvas.width = 0;
			this._context.canvas.height = 0;
		}
		this._painted = undefined;
	}

	private _drawDigits(digits: DigitRun, line: EffectLine, stops?: readonly EffectColorStop[]): boolean {
		const label = this._label;
		applyFont(this.context, label, line.size);
		return digits.draw(line.text, line.advance, this.x, this.y, line.width, line.height, line.left, line.baseline, {
			font: this.context.font, letterSpacing: label.letterSpacing, stroke: label.stroke, depth: label.depth,
			paintKey: JSON.stringify(['effect', label.textColor, label.strokeColor, label.depthColor,
				line.frame, line.top - line.baseline, stops]),
			paint: (ctx, character, x, y) => {
				this._paint(ctx, { ...line, text: character }, x - line.left, y - line.baseline, this._density, stops);
			},
		});
	}

	private _paint(
		ctx: CanvasRenderingContext2D, line: EffectLine, dx: number, dy: number, scale: number,
		stops?: readonly EffectColorStop[],
	): void {
		const label = this._label;
		const x = line.left + dx;
		const y = line.baseline + dy;
		ctx.lineJoin = 'round';
		ctx.lineWidth = 2 * label.stroke;
		if (label.glow > 0 && label.glowAlpha > 0) {
			ctx.shadowBlur = label.glow * scale;
			ctx.shadowColor = rgb(label.glowColor) + Math.round(label.glowAlpha * 255).toString(16).padStart(2, '0');
			ctx.fillStyle = rgb(label.glowColor);
			ctx.fillText(line.text, x, y);
			ctx.shadowBlur = 0;
			ctx.shadowColor = 'transparent';
		}
		if (label.depth > 0) {
			ctx.fillStyle = ctx.strokeStyle = rgb(label.depthColor);
			const steps = Math.min(128, Math.ceil(label.depth));
			for (let i = steps; i > 0; i--) {
				const base = y + label.depth * i / steps;
				if (label.stroke) {
					ctx.strokeText(line.text, x, base);
				}
				ctx.fillText(line.text, x, base);
			}
		}
		if (label.stroke) {
			ctx.strokeStyle = rgb(label.strokeColor);
			ctx.strokeText(line.text, x, y);
		}
		if (stops) {
			const top = line.top + dy;
			const gradient = ctx.createLinearGradient(0, top, 0, top + line.frame);
			for (const stop of stops) {
				gradient.addColorStop(stop.offset, rgb(stop.color));
			}
			ctx.fillStyle = gradient;
		} else {
			ctx.fillStyle = rgb(label.textColor);
		}
		ctx.fillText(line.text, x, y);
	}
}
