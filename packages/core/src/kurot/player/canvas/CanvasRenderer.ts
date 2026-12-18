import { DisplayObject, RenderMode, RenderObjectType } from '../../display/DisplayObject.js';
import { Bitmap, setBitmapPixelHitTest } from '../../display/Bitmap.js';
import { BitmapFillMode } from '../../display/enums/BitmapFillMode.js';
import { Shape } from '../../display/Shape.js';
import { Sprite } from '../../display/Sprite.js';
import { Mesh } from '../../display/Mesh.js';
import { Graphics, setGraphicsHitTest } from '../../display/Graphics.js';
import { PathCommandType, type GraphicsCommand } from '../../display/GraphicsPath.js';
import { Texture, textureScaleFactor } from '../../display/texture/Texture.js';
import { Matrix } from '../../geom/Matrix.js';
import { Rectangle } from '../../geom/Rectangle.js';
import { BlurFilter } from '../../filters/BlurFilter.js';
import { ColorMatrixFilter } from '../../filters/ColorMatrixFilter.js';
import { GlowFilter } from '../../filters/GlowFilter.js';
import { DropShadowFilter } from '../../filters/DropShadowFilter.js';
import type { BitmapText } from '../../text/BitmapText.js';
import { TextField } from '../../text/TextField.js';
import { HorizontalAlign } from '../../text/enums/HorizontalAlign.js';
import { TextFieldType } from '../../text/enums/TextFieldType.js';
import { getFontString } from '../../text/TextMeasurer.js';
import { getTextRenderPadding } from '../../text/TextRenderBounds.js';
import { getTextVerticalOffset } from '../../text/TextVerticalLayout.js';
import { CanvasBuffer, hitTestBuffer } from './CanvasBuffer.js';
import { getRenderContentBounds } from '../render-bounds.js';
import { drawUnscaledBitmapFill } from '../bitmap-fill.js';
import type { BackdropBlur } from '../../display/BackdropBlur.js';
import { assertBackdropCache, containsBackdrop } from '../backdrop.js';
import { CanvasBackdropSystem } from './CanvasBackdropSystem.js';

const CAPS_MAP: Record<string, CanvasLineCap> = { none: 'butt', square: 'square', round: 'round' };
const CANVAS_BLUR_RADIUS_SCALE = 0.25;

interface TintedCanvasCache {
	buffer: CanvasBuffer;
	tint: number;
	contentVersion: number;
	sourceX: number;
	sourceY: number;
	sourceWidth: number;
	sourceHeight: number;
}

function colorToString(color: number): string {
	const r = (color >> 16) & 0xff;
	const g = (color >> 8) & 0xff;
	const b = color & 0xff;
	return `rgb(${r},${g},${b})`;
}

/**
 * Traverses a display-object tree and renders it with Canvas 2D.
 */
export class CanvasRenderer {
	// ── Instance fields ───────────────────────────────────────────────────────
	private _hasFill = false;
	private _hasStroke = false;
	private readonly _bitmapTintCache = new WeakMap<Bitmap, TintedCanvasCache>();
	private readonly _graphicsTintCache = new WeakMap<Graphics, TintedCanvasCache>();
	private _globalTint = 0xffffff;
	private readonly _fontGlyphBitmaps = new WeakMap<Texture, Bitmap>();
	private _resolution = 1;
	private readonly _backdrop = new CanvasBackdropSystem();

	// ── Public methods ────────────────────────────────────────────────────────

	/**
	 * Releases reusable backdrop working surfaces when this renderer is destroyed.
	 */
	public releaseBackdropResources(): void {
		this._backdrop.release();
	}

	/**
	 * Renders a display object tree into the given buffer.
	 */
	public render(displayObject: DisplayObject, buffer: CanvasBuffer, matrix?: Matrix): number {
		const ctx = buffer.context;
		this._globalTint = 0xffffff;
		const previousResolution = this._resolution;
		this._resolution = matrix ? Math.max(Math.hypot(matrix.a, matrix.b), Math.hypot(matrix.c, matrix.d)) : 1;
		if (matrix) {
			ctx.save();
			ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, matrix.tx, matrix.ty);
		}
		try {
			return this.drawDisplayObject(displayObject, ctx, 0, 0, true);
		} finally {
			if (matrix) ctx.restore();
			this._resolution = previousResolution;
		}
	}

	public renderToContext(
		displayObject: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
		resolution = 1,
	): void {
		const previousResolution = this._resolution;
		this._resolution = resolution;
		try {
			this.drawDisplayObject(displayObject, ctx, offsetX, offsetY, true);
		} finally {
			this._resolution = previousResolution;
		}
	}

	public renderGraphicsToContext(
		graphics: Graphics,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
		forHitTest = false,
		skipCache = false,
	): void {
		this.renderGraphics(graphics, ctx, offsetX, offsetY, forHitTest, skipCache);
	}

	public renderTextFieldToContext(
		tf: TextField,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): void {
		this.renderTextField(tf, ctx, offsetX, offsetY);
	}

	public renderBitmapToContext(
		bitmap: Bitmap,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): void {
		this.renderBitmap(bitmap, ctx, offsetX, offsetY);
	}
	// ── Private: tree traversal ───────────────────────────────────────────────

	private drawDisplayObject(
		displayObject: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
		_isStage = false,
	): number {
		let drawCalls = 0;

		const $displayList = displayObject.$displayList;
		if ($displayList?.$gpuCache && (displayObject.$cacheDirty || displayObject.$renderDirty)) {
			// A Canvas snapshot can consume dirty flags even when its root cache
			// is bypassed. Keep the GPU copy invalid until it is captured again.
			$displayList.$gpuCache.valid = false;
		}
		if ($displayList && !_isStage) {
			assertBackdropCache(displayObject);
			const previousWidth = $displayList.canvasBuffer.width;
			const previousHeight = $displayList.canvasBuffer.height;
			const previousResolution = $displayList.actualResolution;
			const hasSurface = $displayList.updateSurfaceSize(Number.POSITIVE_INFINITY, this._resolution);
			const surfaceChanged =
				previousWidth !== $displayList.canvasBuffer.width ||
				previousHeight !== $displayList.canvasBuffer.height ||
				previousResolution !== $displayList.actualResolution;

			if (displayObject.$cacheDirty || displayObject.$renderDirty || surfaceChanged || $displayList.$canvasDirty) {
				if ($displayList.$gpuCache) {
					$displayList.$gpuCache.valid = false;
				}
				if (hasSurface) {
					$displayList.canvasBuffer.clear();
					const resolution = $displayList.actualResolution;
					$displayList.canvasBuffer.context.setTransform(resolution, 0, 0, resolution, 0, 0);
					this.drawDisplayObject(
						displayObject,
						$displayList.canvasBuffer.context,
						$displayList.offsetX,
						$displayList.offsetY,
						true,
					);
					$displayList.updateBitmapData();
				}
				displayObject.$cacheDirty = false;
				displayObject.$renderDirty = false;
				$displayList.$canvasDirty = false;
			}
			if (hasSurface && $displayList.bitmapData?.source) {
				const resolution = $displayList.actualResolution;
				const previousSmoothing = ctx.imageSmoothingEnabled;
				ctx.imageSmoothingEnabled = $displayList.scaleMode === 'linear';
				ctx.drawImage(
					$displayList.bitmapData.$canvasSource as CanvasImageSource,
					offsetX - $displayList.offsetX,
					offsetY - $displayList.offsetY,
					$displayList.canvasBuffer.width / resolution,
					$displayList.canvasBuffer.height / resolution,
				);
				ctx.imageSmoothingEnabled = previousSmoothing;
				drawCalls++;
			}
			return drawCalls;
		}

		// This node has now been consumed by the current traversal. Clearing the
		// flag on every traversed node is required so a later descendant change
		// can propagate through ordinary containers to the cached ancestor.
		displayObject.$cacheDirty = false;
		drawCalls += this.renderSelf(displayObject, ctx, offsetX, offsetY);

		const $children = displayObject.$children;
		if (!$children) return drawCalls;

		for (let i = 0; i < $children.length; i++) {
			const child = $children[i];
			if (child.$renderMode === RenderMode.NONE) continue;
			const previousTint = this._globalTint;
			if (child.$tintRGB !== 0xffffff) {
				this._globalTint = child.tint;
			}

			let childOffsetX: number;
			let childOffsetY: number;

			if (child.$useTranslate) {
				const m = child.$getMatrix();
				childOffsetX = offsetX + m.tx;
				childOffsetY = offsetY + m.ty;
				ctx.save();
				ctx.transform(m.a, m.b, m.c, m.d, childOffsetX, childOffsetY);
				childOffsetX = -child.$anchorOffsetX;
				childOffsetY = -child.$anchorOffsetY;
			} else {
				childOffsetX = offsetX + child.$x - child.$anchorOffsetX;
				childOffsetY = offsetY + child.$y - child.$anchorOffsetY;
			}

			let prevAlpha: number | undefined;
			if (child.$alpha !== 1) {
				prevAlpha = ctx.globalAlpha;
				ctx.globalAlpha *= child.$alpha;
			}

			try {
				if (child.$renderMode === RenderMode.FILTER) {
					drawCalls += this.drawWithFilter(child, ctx, childOffsetX, childOffsetY);
				} else if (child.$renderMode === RenderMode.SCROLLRECT) {
					drawCalls += this.drawWithScrollRect(child, ctx, childOffsetX, childOffsetY);
				} else if (child.$renderMode === RenderMode.CLIP) {
					drawCalls += this.drawWithClip(child, ctx, childOffsetX, childOffsetY);
				} else {
					drawCalls += this.drawDisplayObject(child, ctx, childOffsetX, childOffsetY);
				}
			} finally {
				if (child.$useTranslate) {
					ctx.restore();
				} else if (prevAlpha !== undefined) {
					ctx.globalAlpha = prevAlpha;
				}
				this._globalTint = previousTint;
			}
		}

		return drawCalls;
	}

	private drawWithScrollRect(
		displayObject: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): number {
		const rect = displayObject.$scrollRect ?? displayObject.$maskRect;
		if (!rect || rect.isEmpty()) return 0;
		if (displayObject.$scrollRect) {
			offsetX -= rect.x;
			offsetY -= rect.y;
		}
		ctx.save();
		try {
			ctx.beginPath();
			ctx.rect(rect.x + offsetX, rect.y + offsetY, rect.width, rect.height);
			ctx.clip();
			return this.drawDisplayObject(displayObject, ctx, offsetX, offsetY);
		} finally {
			ctx.restore();
		}
	}

	private drawWithFilter(
		displayObject: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): number {
		const filters = displayObject.$filters;
		if (!filters.length) return this.drawDisplayObject(displayObject, ctx, offsetX, offsetY);

		const bounds = getRenderContentBounds(displayObject);
		if (bounds.width <= 0 || bounds.height <= 0) return 0;

		const cssFilters: string[] = [];
		let hasCpuFilter = false;

		for (const filter of filters) {
			if (filter instanceof BlurFilter) {
				const radius = ((filter.blurX + filter.blurY) / 2) * CANVAS_BLUR_RADIUS_SCALE;
				if (radius > 0) cssFilters.push(`blur(${radius}px)`);
			} else if (filter instanceof DropShadowFilter) {
				const angleRad = (filter.angle / 180) * Math.PI;
				const dx = Math.round(filter.distance * Math.cos(angleRad));
				const dy = Math.round(filter.distance * Math.sin(angleRad));
				const blur = (filter.blurX + filter.blurY) / 2;
				const r = (filter.color >> 16) & 0xff;
				const g = (filter.color >> 8) & 0xff;
				const b = filter.color & 0xff;
				const a = Math.round(filter.alpha * 255);
				cssFilters.push(`drop-shadow(${dx}px ${dy}px ${blur}px rgba(${r},${g},${b},${a / 255}))`);
			} else if (filter instanceof GlowFilter) {
				const blur = (filter.blurX + filter.blurY) / 2;
				const r = (filter.color >> 16) & 0xff;
				const g = (filter.color >> 8) & 0xff;
				const b = filter.color & 0xff;
				const a = Math.round(filter.alpha * filter.strength * 255);
				cssFilters.push(`drop-shadow(0px 0px ${blur}px rgba(${r},${g},${b},${a / 255}))`);
			} else if (filter instanceof ColorMatrixFilter) {
				hasCpuFilter = true;
			}
		}

		const hasBlendMode = displayObject.$blendMode !== 0;
		if (containsBackdrop(displayObject)) {
			return this.drawIsolatedBackdropGroup(displayObject, ctx, offsetX, offsetY, cssFilters, hasCpuFilter);
		}

		// ── Fast path: all filters expressible as CSS ─────────────────────────
		if (!hasCpuFilter && cssFilters.length > 0) {
			ctx.save();
			ctx.filter = cssFilters.join(' ');
			if (hasBlendMode) ctx.globalCompositeOperation = displayObject.blendMode as GlobalCompositeOperation;

			let drawCalls = 0;
			if (displayObject.$mask) {
				drawCalls += this.drawWithClip(displayObject, ctx, offsetX, offsetY);
			} else if (displayObject.$scrollRect || displayObject.$maskRect) {
				drawCalls += this.drawWithScrollRect(displayObject, ctx, offsetX, offsetY);
			} else {
				drawCalls += this.drawDisplayObject(displayObject, ctx, offsetX, offsetY);
			}

			ctx.restore();
			return drawCalls;
		}

		// ── CPU fallback: ColorMatrixFilter or mixed ──────────────────────────
		const bufferW = Math.ceil(bounds.width);
		const bufferH = Math.ceil(bounds.height);
		const offscreen = new CanvasBuffer(bufferW, bufferH);
		const offCtx = offscreen.context;

		if (cssFilters.length > 0) offCtx.filter = cssFilters.join(' ');

		let drawCalls = 0;
		if (displayObject.$mask) {
			drawCalls += this.drawWithClip(displayObject, offCtx, -bounds.x, -bounds.y);
		} else if (displayObject.$scrollRect || displayObject.$maskRect) {
			drawCalls += this.drawWithScrollRect(displayObject, offCtx, -bounds.x, -bounds.y);
		} else {
			drawCalls += this.drawDisplayObject(displayObject, offCtx, -bounds.x, -bounds.y);
		}

		if (drawCalls === 0) {
			offscreen.destroy();
			return 0;
		}

		offCtx.filter = 'none';

		const imageData = offCtx.getImageData(0, 0, offscreen.width, offscreen.height);
		const data = imageData.data;
		for (const filter of filters) {
			if (filter instanceof ColorMatrixFilter) {
				applyColorMatrix(data, filter.matrix);
			}
		}
		offCtx.putImageData(imageData, 0, 0);

		if (hasBlendMode) ctx.globalCompositeOperation = displayObject.blendMode as GlobalCompositeOperation;
		ctx.drawImage(offscreen.surface, offsetX + bounds.x, offsetY + bounds.y);
		if (hasBlendMode) ctx.globalCompositeOperation = 'source-over';

		offscreen.destroy();
		return drawCalls + 1;
	}

	private drawIsolatedBackdropGroup(
		node: DisplayObject,
		ctx: CanvasRenderingContext2D,
		x: number,
		y: number,
		cssFilters: string[],
		hasCpuFilter: boolean,
	): number {
		const bounds = getRenderContentBounds(node);
		let pad = 0;
		for (const filter of node.$filters) {
			const p = filter.getPadding();
			pad += Math.max(p.left, p.right, p.top, p.bottom);
		}
		const resolution = this._resolution;
		const buffer = new CanvasBuffer((bounds.width + pad * 2) * resolution, (bounds.height + pad * 2) * resolution);
		const off = buffer.context;
		off.setTransform(resolution, 0, 0, resolution, 0, 0);
		off.globalAlpha = ctx.globalAlpha;
		ctx.save();
		try {
			const ox = pad - bounds.x;
			const oy = pad - bounds.y;
			const calls = node.$mask ? this.drawWithClip(node, off, ox, oy)
				: node.$scrollRect || node.$maskRect ? this.drawWithScrollRect(node, off, ox, oy)
				: this.drawDisplayObject(node, off, ox, oy);
			if (hasCpuFilter) {
				const pixels = off.getImageData(0, 0, buffer.width, buffer.height);
				for (const filter of node.$filters) {
					if (filter instanceof ColorMatrixFilter) {
						applyColorMatrix(pixels.data, filter.matrix);
					}
				}
				off.putImageData(pixels, 0, 0);
			}
			ctx.globalAlpha = 1;
			ctx.filter = cssFilters.join(' ') || 'none';
			ctx.globalCompositeOperation = node.blendMode as GlobalCompositeOperation;
			ctx.drawImage(buffer.surface, x + bounds.x - pad, y + bounds.y - pad,
				buffer.width / resolution, buffer.height / resolution);
			return calls + 1;
		} finally {
			ctx.restore();
			buffer.destroy();
		}
	}

	private drawWithClip(
		displayObject: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): number {
		const scrollRect = displayObject.$scrollRect ?? displayObject.$maskRect;
		const mask = displayObject.$mask;
		let contentBuffer: CanvasBuffer | undefined;
		ctx.save();
		try {
			if (displayObject.$blendMode !== 0) {
				ctx.globalCompositeOperation = displayObject.blendMode as GlobalCompositeOperation;
			}
			if (scrollRect) {
				ctx.beginPath();
				ctx.rect(scrollRect.x + offsetX, scrollRect.y + offsetY, scrollRect.width, scrollRect.height);
				ctx.clip();
			}
			if (!mask) {
				return this.drawDisplayObject(displayObject, ctx, offsetX, offsetY);
			}
			const bounds = getRenderContentBounds(displayObject);
			if (bounds.width <= 0 || bounds.height <= 0) {
				return 0;
			}
			const resolution = this._resolution;
			const bx = bounds.x;
			const by = bounds.y;
			contentBuffer = new CanvasBuffer(bounds.width * resolution, bounds.height * resolution);
			const contentCtx = contentBuffer.context;
			contentCtx.setTransform(resolution, 0, 0, resolution, 0, 0);
			// Match GPU isolation: children and backdrop strength receive world
			// opacity once; the completed layer is composited at alpha 1.
			contentCtx.globalAlpha = ctx.globalAlpha;
			const drawCalls = this.drawDisplayObject(displayObject, contentCtx, -bx, -by);
			contentCtx.globalAlpha = 1;
			contentCtx.globalCompositeOperation = 'destination-in';
			const maskMatrix = mask.$getConcatenatedMatrix();
			const parentMatrix = displayObject.$getConcatenatedMatrix();
			contentCtx.save();
			try {
				const { a, b, c, d, tx, ty } = parentMatrix;
				const det = a * d - b * c;
				if (Math.abs(det) > 1e-6) {
					const ia = d / det, ib = -b / det, ic = -c / det, id = a / det;
					const itx = (c * ty - d * tx) / det;
					const ity = (b * tx - a * ty) / det;
					contentCtx.setTransform(
						(ia * maskMatrix.a + ic * maskMatrix.b) * resolution,
						(ib * maskMatrix.a + id * maskMatrix.b) * resolution,
						(ia * maskMatrix.c + ic * maskMatrix.d) * resolution,
						(ib * maskMatrix.c + id * maskMatrix.d) * resolution,
						(ia * maskMatrix.tx + ic * maskMatrix.ty + itx - bx) * resolution,
						(ib * maskMatrix.tx + id * maskMatrix.ty + ity - by) * resolution,
					);
				} else {
					contentCtx.translate(-bx, -by);
				}
				this.drawDisplayObject(mask, contentCtx, 0, 0);
			} finally {
				contentCtx.restore();
			}
			contentCtx.globalCompositeOperation = 'source-over';
			ctx.globalAlpha = 1;
			ctx.drawImage(contentBuffer.surface, offsetX + bx, offsetY + by,
				contentBuffer.width / resolution, contentBuffer.height / resolution);
			return drawCalls + 1;
		} finally {
			contentBuffer?.destroy();
			ctx.restore();
		}
	}

	// ── Private: render individual node types ─────────────────────────────────

	private renderSelf(
		displayObject: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): number {
		switch (displayObject.$renderObjectType) {
			case RenderObjectType.BACKDROP_BLUR:
				return this._backdrop.render(displayObject as BackdropBlur, ctx, offsetX, offsetY);
			case RenderObjectType.MESH:
				return this.renderMesh(displayObject as Mesh, ctx, offsetX, offsetY);
			case RenderObjectType.BITMAP:
				return this.renderBitmap(displayObject as Bitmap, ctx, offsetX, offsetY);
			case RenderObjectType.SHAPE:
				return this.renderGraphics((displayObject as Shape).graphics, ctx, offsetX, offsetY);
			case RenderObjectType.SPRITE:
				return this.renderGraphics((displayObject as Sprite).graphics, ctx, offsetX, offsetY);
			case RenderObjectType.BITMAP_TEXT:
				return this.renderBitmapText(displayObject as BitmapText, ctx, offsetX, offsetY);
			case RenderObjectType.TEXT:
				return this.renderTextField(displayObject as TextField, ctx, offsetX, offsetY);
			case RenderObjectType.PARTICLE:
				return this.renderParticleSystem(displayObject, ctx, offsetX, offsetY);
			default:
				return 0;
		}
	}

	private renderBitmapText(text: BitmapText, ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number): number {
		const font = text.font;
		if (!font) return 0;
		let count = 0;
		for (const glyph of text.getGlyphs()) {
			const texture = font.getTexture(glyph.character);
			if (!texture || texture.bitmapWidth === 0 || texture.bitmapHeight === 0) continue;
			let bitmap = this._fontGlyphBitmaps.get(texture);
			if (!bitmap) {
				bitmap = new Bitmap(texture);
				this._fontGlyphBitmaps.set(texture, bitmap);
			}
			bitmap.smoothing = text.smoothing;
			const data = texture.bitmapData;
			if (!data?.source) continue;
			ctx.imageSmoothingEnabled = text.smoothing;
			const x = offsetX + glyph.x + texture.offsetX;
			const y = offsetY + glyph.y + texture.offsetY;
			const width = texture.scaleBitmapWidth;
			const height = texture.scaleBitmapHeight;
			if (this._globalTint === 0xffffff) {
				ctx.drawImage(data.$canvasSource as CanvasImageSource, texture.bitmapX, texture.bitmapY, texture.bitmapWidth, texture.bitmapHeight, x, y, width, height);
			} else {
				ctx.drawImage(this.getTintedBitmapSource(bitmap, this._globalTint), x, y, width, height);
			}
			count++;
		}
		return count;
	}

	private renderMesh(mesh: Mesh, ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number): number {
		const bd = mesh.bitmapData;
		if (!bd?.source || mesh.vertices.length === 0 || mesh.uvs.length !== mesh.vertices.length) return 0;

		const tinted = this._globalTint !== 0xffffff;
		const source = tinted
			? this.getTintedBitmapSource(mesh, this._globalTint, mesh.texture?.rotated ?? false)
			: (bd.$canvasSource as CanvasImageSource);
		const sourceX = tinted ? 0 : mesh.bitmapX;
		const sourceY = tinted ? 0 : mesh.bitmapY;
		const sourceWidth = mesh.bitmapWidth;
		const sourceHeight = mesh.bitmapHeight;
		ctx.imageSmoothingEnabled = mesh.smoothing;

		for (let i = 0; i + 2 < mesh.indices.length; i += 3) {
			const i0 = mesh.indices[i];
			const i1 = mesh.indices[i + 1];
			const i2 = mesh.indices[i + 2];
			if (
				i0 < 0 ||
				i1 < 0 ||
				i2 < 0 ||
				i0 * 2 + 1 >= mesh.vertices.length ||
				i1 * 2 + 1 >= mesh.vertices.length ||
				i2 * 2 + 1 >= mesh.vertices.length
			) {
				continue;
			}
			this.drawTexturedTriangle(
				ctx,
				source,
				sourceX,
				sourceY,
				sourceWidth,
				sourceHeight,
				mesh.vertices,
				mesh.uvs,
				i0,
				i1,
				i2,
				offsetX,
				offsetY,
				mesh.texture?.rotated ?? false,
			);
		}
		return 1;
	}

	private renderBitmap(bitmap: Bitmap, ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number): number {
		const bd = bitmap.bitmapData;
		if (!bd?.source) return 0;

		const destW = !isNaN(bitmap.width) ? bitmap.width : bitmap.textureWidth;
		const destH = !isNaN(bitmap.height) ? bitmap.height : bitmap.textureHeight;
		if (destW <= 0 || destH <= 0 || bitmap.textureWidth <= 0 || bitmap.textureHeight <= 0) return 0;

		ctx.imageSmoothingEnabled = bitmap.smoothing;
		if (bitmap.fillMode !== BitmapFillMode.SCALE) {
			this._drawUnscaledBitmap(bitmap, ctx, offsetX, offsetY, destW, destH);
			return 1;
		}
		const grid = bitmap.scale9Grid;
		if (grid) {
			const tinted = this._globalTint !== 0xffffff;
			const source = tinted
				? this.getTintedBitmapSource(bitmap, this._globalTint)
				: bd.$canvasSource as CanvasImageSource;
			this.drawScale9Bitmap(
				bitmap, grid, ctx, source,
				tinted ? 0 : bitmap.bitmapX, tinted ? 0 : bitmap.bitmapY,
				offsetX, offsetY, destW, destH,
			);
			return 1;
		}

		// Scale trim offsets and content within the requested untrimmed canvas size.
		const scaleX = destW / bitmap.textureWidth;
		const scaleY = destH / bitmap.textureHeight;
		const drawX = offsetX + bitmap.bitmapOffsetX * scaleX;
		const drawY = offsetY + bitmap.bitmapOffsetY * scaleY;
		const pixelScale = bitmap.texture?.pixelScale ?? textureScaleFactor;
		const drawW = bitmap.bitmapWidth * pixelScale * scaleX;
		const drawH = bitmap.bitmapHeight * pixelScale * scaleY;
		if (this._globalTint === 0xffffff) {
			ctx.drawImage(
				bd.$canvasSource as CanvasImageSource,
				bitmap.bitmapX,
				bitmap.bitmapY,
				bitmap.bitmapWidth,
				bitmap.bitmapHeight,
				drawX,
				drawY,
				drawW,
				drawH,
			);
		} else {
			ctx.drawImage(this.getTintedBitmapSource(bitmap, this._globalTint), drawX, drawY, drawW, drawH);
		}
		return 1;
	}

	private _drawUnscaledBitmap(
		bitmap: Bitmap,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
		width: number,
		height: number,
	): void {
		const rotated = bitmap.texture?.rotated ?? false;
		const tinted = this._globalTint !== 0xffffff;
		const source = tinted
			? this.getTintedBitmapSource(bitmap, this._globalTint, rotated)
			: bitmap.bitmapData!.$canvasSource as CanvasImageSource;
		drawUnscaledBitmapFill(bitmap, width, height, (sx, sy, sw, sh, dx, dy, dw, dh) => {
			const sourceX = sx - (tinted ? bitmap.bitmapX : 0);
			const sourceY = sy - (tinted ? bitmap.bitmapY : 0);
			if (rotated) {
				ctx.save();
				ctx.translate(offsetX + dx, offsetY + dy + dh);
				ctx.rotate(-Math.PI / 2);
				ctx.drawImage(source, sourceX, sourceY, sh, sw, 0, 0, dh, dw);
				ctx.restore();
			} else {
				ctx.drawImage(source, sourceX, sourceY, sw, sh, offsetX + dx, offsetY + dy, dw, dh);
			}
		});
	}

	private drawScale9Bitmap(
		bitmap: Bitmap,
		grid: Rectangle,
		ctx: CanvasRenderingContext2D,
		source: CanvasImageSource,
		sourceX: number,
		sourceY: number,
		offsetX: number,
		offsetY: number,
		destW: number,
		destH: number,
	): void {
		const scale = bitmap.texture?.pixelScale ?? textureScaleFactor;
		const bw = bitmap.bitmapWidth;
		const bh = bitmap.bitmapHeight;
		const ox = bitmap.bitmapOffsetX;
		const oy = bitmap.bitmapOffsetY;
		destW -= bitmap.textureWidth - bw * scale;
		destH -= bitmap.textureHeight - bh * scale;
		if (destW <= 0 || destH <= 0) return;

		const srcW0 = (grid.x - ox) / scale;
		const srcH0 = (grid.y - oy) / scale;
		const srcW1 = grid.width / scale;
		const srcH1 = grid.height / scale;
		const srcW2 = bw - srcW0 - srcW1;
		const srcH2 = bh - srcH0 - srcH1;
		const tgtW0 = srcW0 * scale;
		const tgtH0 = srcH0 * scale;
		const tgtW2 = srcW2 * scale;
		const tgtH2 = srcH2 * scale;

		if (tgtW0 + tgtW2 > destW || tgtH0 + tgtH2 > destH) {
			ctx.drawImage(source, sourceX, sourceY, bw, bh, offsetX + ox, offsetY + oy, destW, destH);
			return;
		}

		const srcXs = [sourceX, sourceX + srcW0, sourceX + srcW0 + srcW1];
		const srcYs = [sourceY, sourceY + srcH0, sourceY + srcH0 + srcH1];
		const srcWs = [srcW0, srcW1, srcW2];
		const srcHs = [srcH0, srcH1, srcH2];
		const tgtXs = [offsetX + ox, offsetX + ox + tgtW0, offsetX + ox + destW - tgtW2];
		const tgtYs = [offsetY + oy, offsetY + oy + tgtH0, offsetY + oy + destH - tgtH2];
		const tgtWs = [tgtW0, destW - tgtW0 - tgtW2, tgtW2];
		const tgtHs = [tgtH0, destH - tgtH0 - tgtH2, tgtH2];
		for (let row = 0; row < 3; row++) {
			for (let col = 0; col < 3; col++) {
				if (srcWs[col] <= 0 || srcHs[row] <= 0 || tgtWs[col] <= 0 || tgtHs[row] <= 0) continue;
				ctx.drawImage(source, srcXs[col], srcYs[row], srcWs[col], srcHs[row], tgtXs[col], tgtYs[row], tgtWs[col], tgtHs[row]);
			}
		}
	}

	private getTintedBitmapSource(bitmap: Bitmap, tint: number, rotated = false): HTMLCanvasElement {
		const bitmapData = bitmap.bitmapData!;
		const width = rotated ? bitmap.bitmapHeight : bitmap.bitmapWidth;
		const height = rotated ? bitmap.bitmapWidth : bitmap.bitmapHeight;
		let cache = this._bitmapTintCache.get(bitmap);
		const needsUpdate =
			!cache ||
			cache.tint !== tint ||
			cache.contentVersion !== bitmapData.contentVersion ||
			cache.sourceX !== bitmap.bitmapX ||
			cache.sourceY !== bitmap.bitmapY ||
			cache.sourceWidth !== width ||
			cache.sourceHeight !== height;
		if (!cache) {
			cache = this.createTintedCanvasCache();
			this._bitmapTintCache.set(bitmap, cache);
		}
		if (needsUpdate) {
			this.updateTintedCanvas(
				cache,
				bitmapData.$canvasSource as CanvasImageSource,
				bitmap.bitmapX,
				bitmap.bitmapY,
				width,
				height,
				tint,
				bitmapData.contentVersion,
			);
		}
		return cache.buffer.surface;
	}

	private getTintedGraphicsSource(graphics: Graphics, tint: number, sourceChanged: boolean): HTMLCanvasElement {
		const source = graphics.offscreenCanvas!;
		let cache = this._graphicsTintCache.get(graphics);
		const needsUpdate =
			sourceChanged ||
			!cache ||
			cache.tint !== tint ||
			cache.sourceWidth !== source.width ||
			cache.sourceHeight !== source.height;
		if (!cache) {
			cache = this.createTintedCanvasCache();
			this._graphicsTintCache.set(graphics, cache);
		}
		if (needsUpdate) {
			this.updateTintedCanvas(cache, source, 0, 0, source.width, source.height, tint, cache.contentVersion + 1);
		}
		return cache.buffer.surface;
	}

	private createTintedCanvasCache(): TintedCanvasCache {
		return {
			buffer: new CanvasBuffer(),
			tint: 0xffffff,
			contentVersion: -1,
			sourceX: 0,
			sourceY: 0,
			sourceWidth: 0,
			sourceHeight: 0,
		};
	}

	private updateTintedCanvas(
		cache: TintedCanvasCache,
		source: CanvasImageSource,
		sourceX: number,
		sourceY: number,
		sourceWidth: number,
		sourceHeight: number,
		tint: number,
		contentVersion: number,
	): void {
		const width = Math.max(1, Math.ceil(sourceWidth));
		const height = Math.max(1, Math.ceil(sourceHeight));
		if (cache.buffer.width !== width || cache.buffer.height !== height) {
			cache.buffer.resize(width, height);
		} else {
			cache.buffer.clear();
		}
		const context = cache.buffer.context;
		context.drawImage(source, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
		context.globalCompositeOperation = 'multiply';
		context.fillStyle = colorToString(tint);
		context.fillRect(0, 0, width, height);
		context.globalCompositeOperation = 'destination-in';
		context.drawImage(source, sourceX, sourceY, sourceWidth, sourceHeight, 0, 0, width, height);
		context.globalCompositeOperation = 'source-over';
		cache.tint = tint;
		cache.contentVersion = contentVersion;
		cache.sourceX = sourceX;
		cache.sourceY = sourceY;
		cache.sourceWidth = sourceWidth;
		cache.sourceHeight = sourceHeight;
	}

	private drawTexturedTriangle(
		ctx: CanvasRenderingContext2D,
		source: CanvasImageSource,
		sourceX: number,
		sourceY: number,
		sourceWidth: number,
		sourceHeight: number,
		vertices: number[],
		uvs: number[],
		i0: number,
		i1: number,
		i2: number,
		offsetX: number,
		offsetY: number,
		rotated: boolean,
	): void {
		const sx0 = sourceX + (rotated ? (1 - uvs[i0 * 2 + 1]) * sourceHeight : uvs[i0 * 2] * sourceWidth);
		const sy0 = sourceY + (rotated ? uvs[i0 * 2] * sourceWidth : uvs[i0 * 2 + 1] * sourceHeight);
		const sx1 = sourceX + (rotated ? (1 - uvs[i1 * 2 + 1]) * sourceHeight : uvs[i1 * 2] * sourceWidth);
		const sy1 = sourceY + (rotated ? uvs[i1 * 2] * sourceWidth : uvs[i1 * 2 + 1] * sourceHeight);
		const sx2 = sourceX + (rotated ? (1 - uvs[i2 * 2 + 1]) * sourceHeight : uvs[i2 * 2] * sourceWidth);
		const sy2 = sourceY + (rotated ? uvs[i2 * 2] * sourceWidth : uvs[i2 * 2 + 1] * sourceHeight);
		const dx0 = offsetX + vertices[i0 * 2];
		const dy0 = offsetY + vertices[i0 * 2 + 1];
		const dx1 = offsetX + vertices[i1 * 2];
		const dy1 = offsetY + vertices[i1 * 2 + 1];
		const dx2 = offsetX + vertices[i2 * 2];
		const dy2 = offsetY + vertices[i2 * 2 + 1];
		const determinant = sx0 * (sy1 - sy2) + sx1 * (sy2 - sy0) + sx2 * (sy0 - sy1);
		if (Math.abs(determinant) <= Number.EPSILON) return;

		const a = (dx0 * (sy1 - sy2) + dx1 * (sy2 - sy0) + dx2 * (sy0 - sy1)) / determinant;
		const b = (dy0 * (sy1 - sy2) + dy1 * (sy2 - sy0) + dy2 * (sy0 - sy1)) / determinant;
		const c = (dx0 * (sx2 - sx1) + dx1 * (sx0 - sx2) + dx2 * (sx1 - sx0)) / determinant;
		const d = (dy0 * (sx2 - sx1) + dy1 * (sx0 - sx2) + dy2 * (sx1 - sx0)) / determinant;
		const e =
			(dx0 * (sx1 * sy2 - sx2 * sy1) + dx1 * (sx2 * sy0 - sx0 * sy2) + dx2 * (sx0 * sy1 - sx1 * sy0)) /
			determinant;
		const f =
			(dy0 * (sx1 * sy2 - sx2 * sy1) + dy1 * (sx2 * sy0 - sx0 * sy2) + dy2 * (sx0 * sy1 - sx1 * sy0)) /
			determinant;

		ctx.save();
		const centerX = (dx0 + dx1 + dx2) / 3;
		const centerY = (dy0 + dy1 + dy2) / 3;
		const vx0 = dx0 - centerX;
		const vy0 = dy0 - centerY;
		const vx1 = dx1 - centerX;
		const vy1 = dy1 - centerY;
		const vx2 = dx2 - centerX;
		const vy2 = dy2 - centerY;
		const length0 = Math.hypot(vx0, vy0);
		const length1 = Math.hypot(vx1, vy1);
		const length2 = Math.hypot(vx2, vy2);
		const scale0 = length0 > 0 ? 1 + 0.5 / length0 : 1;
		const scale1 = length1 > 0 ? 1 + 0.5 / length1 : 1;
		const scale2 = length2 > 0 ? 1 + 0.5 / length2 : 1;
		// Slightly overlapping clips prevent transparent antialiasing seams between adjacent triangles.
		const clipX0 = centerX + vx0 * scale0;
		const clipY0 = centerY + vy0 * scale0;
		const clipX1 = centerX + vx1 * scale1;
		const clipY1 = centerY + vy1 * scale1;
		const clipX2 = centerX + vx2 * scale2;
		const clipY2 = centerY + vy2 * scale2;
		ctx.beginPath();
		ctx.moveTo(clipX0, clipY0);
		ctx.lineTo(clipX1, clipY1);
		ctx.lineTo(clipX2, clipY2);
		ctx.closePath();
		ctx.clip();
		ctx.transform(a, b, c, d, e, f);
		ctx.drawImage(source, 0, 0);
		ctx.restore();
	}

	private renderGraphics(
		graphics: Graphics,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
		forHitTest = false,
		skipCache = false,
	): number {
		if (graphics.commands.length === 0) return 0;

		// ── Offscreen cache (skip for hit-test or when caller manages its own cache) ──
		if (!forHitTest && !skipCache) {
			let rebuilt = false;
			if (graphics.canvasCacheDirty || !graphics.offscreenCanvas) {
				rebuilt = true;
				const bounds = new Rectangle();
				graphics.$measureContentBounds(bounds);
				const cw = Math.ceil(bounds.width) || 1;
				const ch = Math.ceil(bounds.height) || 1;

				if (!graphics.offscreenCanvas) {
					graphics.offscreenCanvas = document.createElement('canvas');
					graphics.offscreenCtx = graphics.offscreenCanvas.getContext('2d', { willReadFrequently: true })!;
				}
				const oc = graphics.offscreenCanvas;
				if (oc.width !== cw || oc.height !== ch) {
					oc.width = cw;
					oc.height = ch;
				} else {
					graphics.offscreenCtx!.clearRect(0, 0, cw, ch);
				}
				const oc2d = graphics.offscreenCtx!;
				oc2d.save();
				oc2d.translate(-bounds.x, -bounds.y);
				this._hasFill = false;
				this._hasStroke = false;
				for (const cmd of graphics.commands) {
					this.executeGraphicsCommand(cmd, oc2d, false);
				}
				this.flushOpenPath(oc2d);
				oc2d.restore();

				graphics.offscreenBoundsX = bounds.x;
				graphics.offscreenBoundsY = bounds.y;
				graphics.canvasCacheDirty = false;
			}

			const source =
				this._globalTint === 0xffffff
					? graphics.offscreenCanvas!
					: this.getTintedGraphicsSource(graphics, this._globalTint, rebuilt);
			ctx.drawImage(source, offsetX + graphics.offscreenBoundsX!, offsetY + graphics.offscreenBoundsY!);
			return 1;
		}

		// ── Hit-test path: direct execution, no cache ─────────────────────────
		ctx.save();
		ctx.translate(offsetX, offsetY);
		this._hasFill = false;
		this._hasStroke = false;
		for (const cmd of graphics.commands) {
			this.executeGraphicsCommand(cmd, ctx, forHitTest);
		}
		this.flushOpenPath(ctx);
		ctx.restore();
		return 1;
	}

	private renderTextField(tf: TextField, ctx: CanvasRenderingContext2D, offsetX: number, offsetY: number): number {
		tf.getLinesArr();

		const width = !isNaN(tf.$explicitWidth) ? tf.$explicitWidth : tf.textWidth;
		const height = !isNaN(tf.$explicitHeight) ? tf.$explicitHeight : tf.textHeight;
		if (width <= 0 || height <= 0) return 0;

		ctx.save();
		ctx.translate(offsetX, offsetY);

		// ── Background ────────────────────────────────────────────────────────
		if (tf.background) {
			ctx.fillStyle = colorToString(tf.backgroundColor);
			ctx.fillRect(0, 0, width, height);
		}

		// ── Border ────────────────────────────────────────────────────────────
		if (tf.border) {
			ctx.strokeStyle = colorToString(tf.borderColor);
			ctx.lineWidth = 1;
			ctx.strokeRect(0, 0, width, height);
		}

		// Dynamic text retains edge strokes; input keeps its exact viewport.
		const padding = getTextRenderPadding(tf);
		ctx.beginPath();
		ctx.rect(0 - padding, 0 - padding, width + padding * 2, height + padding * 2);
		ctx.clip();

		const lines = tf.getLinesArr();
		const lineSpacing = tf.lineSpacing;
		const verticalOffset = getTextVerticalOffset(tf);

		// ── ScrollV offset ────────────────────────────────────────────────────
		const inputActive = tf.type === TextFieldType.INPUT && tf.isTyping;
		const scrollOffset = tf.type === TextFieldType.INPUT && tf.multiline ? tf.$inputScrollY : tf.getScrollYOffset();
		const inputScrollX = inputActive ? tf.$inputScrollX : 0;
		const selectionStart = Math.min(tf.selectionBeginIndex, tf.selectionEndIndex);
		const selectionEnd = Math.max(tf.selectionBeginIndex, tf.selectionEndIndex);
		const selectionVisible = inputActive && selectionStart !== selectionEnd;
		const compositionStart = tf.$compositionStart;
		const compositionEnd = tf.$compositionEnd;
		const compositionVisible = inputActive && compositionStart >= 0 && compositionStart !== compositionEnd;
		let characterIndex = 0;
		let caretX = 0;
		let caretTop = 0;
		let caretHeight = tf.size;
		let caretLocated = false;

		// ── Text lines ───────────────────────────────────────────────────────────
		let drawY = verticalOffset - scrollOffset;
		let drawCalls = 0;

		for (let i = 0; i < lines.length; i++) {
			const line = lines[i];
			const h = line.height;

			const hasInk = tf.type === TextFieldType.DYNAMIC && line.inkAscent + line.inkDescent > 0;
			const visibleTop = drawY + (hasInk ? line.baseline - line.inkAscent : 0);
			const visibleBottom = drawY + (hasInk ? line.baseline + line.inkDescent : h);
			if (visibleBottom <= 0 || visibleTop >= height) {
				characterIndex += line.charNum;
				drawY += h + lineSpacing;
				continue;
			}

			let lineX = 0;
			if (inputActive && line.width > width) {
				lineX = 0;
			} else if (tf.textAlign === HorizontalAlign.RIGHT) {
				lineX = width - line.width;
			} else if (tf.textAlign === HorizontalAlign.CENTER) {
				lineX = (width - line.width) / 2;
			}
			lineX -= inputScrollX;
			const lineStartX = lineX;
			const lineStartIndex = characterIndex;

			for (const el of line.elements) {
				const style = el.style;
				const fontSize = style?.size ?? tf.size;
				const fontFamily = style?.fontFamily ?? tf.fontFamily;
				const bold = style?.bold ?? tf.bold;
				const italic = style?.italic ?? tf.italic;
				const textColor = style?.textColor ?? tf.textColor;
				const strokeColor = style?.strokeColor ?? tf.strokeColor;
				const stroke = style?.stroke ?? tf.stroke;

				const fontStr = getFontString(fontSize, fontFamily, bold, italic);
				ctx.font = fontStr;
				ctx.textBaseline = 'alphabetic';
				ctx.textAlign = 'left';

				const textY = drawY + line.baseline;
				const elementStartIndex = characterIndex;
				const elementEndIndex = elementStartIndex + el.text.length;

				if (selectionVisible && selectionStart < elementEndIndex && selectionEnd > elementStartIndex) {
					const localStart = Math.max(selectionStart, elementStartIndex) - elementStartIndex;
					const localEnd = Math.min(selectionEnd, elementEndIndex) - elementStartIndex;
					const prefixWidth = ctx.measureText(el.text.substring(0, localStart)).width;
					const selectionWidth = ctx.measureText(el.text.substring(localStart, localEnd)).width;
					ctx.fillStyle = 'rgba(51, 144, 255, 0.55)';
					ctx.fillRect(lineX + prefixWidth, drawY, selectionWidth, h);
				}

				if (inputActive && !caretLocated && tf.caretIndex >= elementStartIndex && tf.caretIndex <= elementEndIndex) {
					const localCaret = tf.caretIndex - elementStartIndex;
					caretX = lineX + ctx.measureText(el.text.substring(0, localCaret)).width;
					caretTop = drawY;
					caretHeight = h;
					caretLocated = true;
				}

				if (stroke > 0) {
					ctx.strokeStyle = colorToString(strokeColor);
					ctx.lineWidth = stroke * 2;
					ctx.lineJoin = 'round';
					ctx.strokeText(el.text, lineX, textY);
					drawCalls++;
				}

				ctx.fillStyle = colorToString(textColor);
				ctx.fillText(el.text, lineX, textY);
				drawCalls++;

				if (compositionVisible && compositionStart < elementEndIndex && compositionEnd > elementStartIndex) {
					const localStart = Math.max(compositionStart, elementStartIndex) - elementStartIndex;
					const localEnd = Math.min(compositionEnd, elementEndIndex) - elementStartIndex;
					const prefixWidth = ctx.measureText(el.text.substring(0, localStart)).width;
					const compositionWidth = ctx.measureText(el.text.substring(localStart, localEnd)).width;
					ctx.fillStyle = colorToString(textColor);
					const underlineY = Math.min(drawY + h - 1, textY + Math.max(1, line.inkDescent));
					ctx.fillRect(lineX + prefixWidth, underlineY, compositionWidth, 1);
				}

				lineX += el.width;
				characterIndex = elementEndIndex;
			}

			if (inputActive && !caretLocated && tf.caretIndex === lineStartIndex && line.elements.length === 0) {
				caretX = lineStartX;
				caretTop = drawY;
				caretHeight = h;
				caretLocated = true;
			}
			if (inputActive && !caretLocated && tf.caretIndex >= characterIndex && tf.caretIndex < lineStartIndex + line.charNum) {
				caretX = lineX;
				caretTop = drawY;
				caretHeight = h;
				caretLocated = true;
			}
			// charNum includes unpainted wrap spaces and the complete hard separator.
			characterIndex = lineStartIndex + line.charNum;

			drawY += h + lineSpacing;
		}

		// ── INPUT cursor ──────────────────────────────────────────────────────
		if (inputActive && tf.$caretVisible && selectionStart === selectionEnd && caretLocated) {
			ctx.fillStyle = colorToString(tf.textColor);
			ctx.fillRect(caretX, caretTop, 1, caretHeight);
			drawCalls++;
		}

		ctx.restore();
		return drawCalls > 0 ? 1 : 0;
	}

	private renderParticleSystem(
		obj: DisplayObject,
		ctx: CanvasRenderingContext2D,
		offsetX: number,
		offsetY: number,
	): number {
		const ps = obj as unknown as {
			readonly particles: readonly {
				x: number;
				y: number;
				scale: number;
				rotation: number;
				alpha: number;
				blendMode: number;
				$getMatrix(regX: number, regY: number): Matrix;
			}[];
			texture: Texture;
			numParticles: number;
		};

		if (ps.numParticles === 0) return 0;

		const texture = ps.texture;
		const bd = texture.bitmapData;
		if (!bd?.source) return 0;

		const source = bd.$canvasSource as CanvasImageSource;
		const bitmapX = texture.bitmapX;
		const bitmapY = texture.bitmapY;
		const bitmapWidth = texture.bitmapWidth;
		const bitmapHeight = texture.bitmapHeight;
		const texW = texture.textureWidth;
		const texH = texture.textureHeight;
		const regX = texW / 2;
		const regY = texH / 2;

		for (let i = 0; i < ps.numParticles; i++) {
			const particle = ps.particles[i];
			const matrix = particle.$getMatrix(regX, regY);

			ctx.save();
			ctx.globalAlpha *= particle.alpha;
			ctx.transform(matrix.a, matrix.b, matrix.c, matrix.d, offsetX + matrix.tx, offsetY + matrix.ty);

			ctx.drawImage(source, bitmapX, bitmapY, bitmapWidth, bitmapHeight, 0, 0, texW, texH);

			ctx.restore();
		}

		return ps.numParticles;
	}

	private flushOpenPath(ctx: CanvasRenderingContext2D): void {
		if (this._hasFill) ctx.fill();
		if (this._hasStroke) ctx.stroke();
		this._hasFill = false;
		this._hasStroke = false;
	}

	private executeGraphicsCommand(cmd: GraphicsCommand, ctx: CanvasRenderingContext2D, forHitTest = false): void {
		switch (cmd.type) {
			case PathCommandType.BeginFill:
				ctx.fillStyle = forHitTest
					? '#000'
					: `rgba(${(cmd.color >> 16) & 0xff},${(cmd.color >> 8) & 0xff},${cmd.color & 0xff},${cmd.alpha})`;
				ctx.beginPath();
				this._hasFill = true;
				break;
			case PathCommandType.BeginGradientFill: {
				if (forHitTest) {
					ctx.fillStyle = '#000';
					ctx.beginPath();
					this._hasFill = true;
					break;
				}
				const GH = 819.2;
				let gradient: CanvasGradient;
				if (cmd.matrix) {
					const m = cmd.matrix;
					if (cmd.gradientType === 'radial') {
						const cx = m.tx;
						const cy = m.ty;
						const rx = Math.sqrt(m.a * m.a + m.b * m.b) * GH;
						const ry = Math.sqrt(m.c * m.c + m.d * m.d) * GH;
						gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry));
					} else {
						const x0 = m.a * -GH + m.tx;
						const y0 = m.b * -GH + m.ty;
						const x1 = m.a * GH + m.tx;
						const y1 = m.b * GH + m.ty;
						gradient = ctx.createLinearGradient(x0, y0, x1, y1);
					}
				} else {
					if (cmd.gradientType === 'radial') {
						gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, GH);
					} else {
						gradient = ctx.createLinearGradient(-GH, 0, GH, 0);
					}
				}
				for (let i = 0; i < cmd.colors.length; i++) {
					const c = cmd.colors[i];
					const a = cmd.alphas[i] ?? 1;
					const r = (cmd.ratios[i] ?? 0) / 255;
					gradient.addColorStop(r, `rgba(${(c >> 16) & 0xff},${(c >> 8) & 0xff},${c & 0xff},${a})`);
				}
				ctx.fillStyle = gradient;
				ctx.beginPath();
				this._hasFill = true;
				break;
			}
			case PathCommandType.EndFill:
				if (this._hasFill) ctx.fill();
				ctx.closePath();
				if (this._hasStroke) ctx.stroke();
				this._hasFill = false;
				break;
			case PathCommandType.LineStyle:
				ctx.lineWidth = cmd.thickness;
				ctx.strokeStyle = forHitTest
					? '#000'
					: `rgba(${(cmd.color >> 16) & 0xff},${(cmd.color >> 8) & 0xff},${cmd.color & 0xff},${cmd.alpha})`;
				ctx.lineCap = CAPS_MAP[cmd.caps ?? 'none'] ?? 'butt';
				ctx.lineJoin = (cmd.joints ?? 'round') as CanvasLineJoin;
				ctx.miterLimit = cmd.miterLimit;
				if (cmd.lineDash) ctx.setLineDash(cmd.lineDash);
				this._hasStroke = true;
				break;
			case PathCommandType.MoveTo:
				ctx.moveTo(cmd.x, cmd.y);
				break;
			case PathCommandType.LineTo:
				ctx.lineTo(cmd.x, cmd.y);
				break;
			case PathCommandType.CurveTo:
				ctx.quadraticCurveTo(cmd.cx, cmd.cy, cmd.ax, cmd.ay);
				break;
			case PathCommandType.CubicCurveTo:
				ctx.bezierCurveTo(cmd.cx1, cmd.cy1, cmd.cx2, cmd.cy2, cmd.ax, cmd.ay);
				break;
			case PathCommandType.DrawRect:
				ctx.beginPath();
				ctx.rect(cmd.x, cmd.y, cmd.w, cmd.h);
				if (this._hasFill) ctx.fill();
				if (this._hasStroke) ctx.stroke();
				break;
			case PathCommandType.DrawRoundRect: {
				const { x, y, w, h, ew, eh } = cmd;
				const rx = ew / 2,
					ry = eh / 2;
				ctx.beginPath();
				ctx.moveTo(x + rx, y);
				ctx.lineTo(x + w - rx, y);
				ctx.ellipse(x + w - rx, y + ry, rx, ry, 0, -Math.PI / 2, 0);
				ctx.lineTo(x + w, y + h - ry);
				ctx.ellipse(x + w - rx, y + h - ry, rx, ry, 0, 0, Math.PI / 2);
				ctx.lineTo(x + rx, y + h);
				ctx.ellipse(x + rx, y + h - ry, rx, ry, 0, Math.PI / 2, Math.PI);
				ctx.lineTo(x, y + ry);
				ctx.ellipse(x + rx, y + ry, rx, ry, 0, Math.PI, Math.PI * 1.5);
				ctx.closePath();
				if (this._hasFill) ctx.fill();
				if (this._hasStroke) ctx.stroke();
				break;
			}
			case PathCommandType.DrawCircle:
				ctx.beginPath();
				ctx.arc(cmd.x, cmd.y, cmd.r, 0, Math.PI * 2);
				if (this._hasFill) ctx.fill();
				if (this._hasStroke) ctx.stroke();
				break;
			case PathCommandType.DrawEllipse: {
				const cx = cmd.x + cmd.w / 2;
				const cy = cmd.y + cmd.h / 2;
				ctx.beginPath();
				ctx.ellipse(cx, cy, cmd.w / 2, cmd.h / 2, 0, 0, Math.PI * 2);
				if (this._hasFill) ctx.fill();
				if (this._hasStroke) ctx.stroke();
				break;
			}
			case PathCommandType.DrawArc:
				ctx.beginPath();
				ctx.arc(cmd.x, cmd.y, cmd.r, cmd.start, cmd.end, cmd.ccw);
				if (this._hasStroke) ctx.stroke();
				break;
			case PathCommandType.Clear:
				this._hasFill = false;
				this._hasStroke = false;
				break;
		}
	}
}

// ── Filter pixel manipulation helpers ─────────────────────────────────────────

function applyColorMatrix(data: Uint8ClampedArray, matrix: number[]): void {
	for (let i = 0; i < data.length; i += 4) {
		const r = data[i],
			g = data[i + 1],
			b = data[i + 2],
			a = data[i + 3];
		data[i] = Math.max(0, Math.min(255, r * matrix[0] + g * matrix[1] + b * matrix[2] + a * matrix[3] + matrix[4]));
		data[i + 1] = Math.max(
			0,
			Math.min(255, r * matrix[5] + g * matrix[6] + b * matrix[7] + a * matrix[8] + matrix[9]),
		);
		data[i + 2] = Math.max(
			0,
			Math.min(255, r * matrix[10] + g * matrix[11] + b * matrix[12] + a * matrix[13] + matrix[14]),
		);
		data[i + 3] = Math.max(
			0,
			Math.min(255, r * matrix[15] + g * matrix[16] + b * matrix[17] + a * matrix[18] + matrix[19]),
		);
	}
}

// ── Graphics pixel-perfect hit test ──────────────────────────────────────────

const _hitRenderer = new CanvasRenderer();

setGraphicsHitTest((graphics: Graphics, localX: number, localY: number): boolean => {
	const buf = hitTestBuffer();
	buf.clear();
	const ctx = buf.context;
	ctx.setTransform(1, 0, 0, 1, 1 - localX, 1 - localY);
	_hitRenderer.renderGraphicsToContext(graphics, ctx, 0, 0, true);
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	try {
		return buf.getPixels(1, 1)[3] !== 0;
	} catch {
		return false;
	}
});

// ── Bitmap pixel-perfect hit test ────────────────────────────────────────────

setBitmapPixelHitTest((bitmap: Bitmap, localX: number, localY: number): boolean => {
	const buf = hitTestBuffer();
	buf.clear();
	const ctx = buf.context;
	ctx.setTransform(1, 0, 0, 1, 1 - localX, 1 - localY);
	_hitRenderer.renderBitmapToContext(bitmap, ctx, 0, 0);
	ctx.setTransform(1, 0, 0, 1, 0, 0);
	try {
		return buf.getPixels(1, 1)[3] !== 0;
	} catch {
		return false;
	}
});
