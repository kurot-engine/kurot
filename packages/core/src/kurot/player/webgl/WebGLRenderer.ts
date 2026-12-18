import { DisplayObject, RenderMode, RenderObjectType } from '../../display/DisplayObject.js';
import { DisplayObjectContainer } from '../../display/DisplayObjectContainer.js';
import { Bitmap } from '../../display/Bitmap.js';
import { Shape } from '../../display/Shape.js';
import { Sprite } from '../../display/Sprite.js';
import { Mesh } from '../../display/Mesh.js';
import { Matrix } from '../../geom/Matrix.js';
import { Rectangle } from '../../geom/Rectangle.js';
import { CanvasRenderer } from '../canvas/CanvasRenderer.js';
import { InstructionSet } from '../InstructionSet.js';
import { BitmapPipe, type BitmapInstruction } from '../pipes/BitmapPipe.js';
import { GraphicsPipe, type GraphicsInstruction } from '../pipes/GraphicsPipe.js';
import { MeshPipe, type MeshInstruction } from '../pipes/MeshPipe.js';
import { FilterPipe, type FilterPushInstruction, type FilterPopInstruction } from '../pipes/FilterPipe.js';
import { MaskPipe, type MaskPushInstruction, type MaskPopInstruction } from '../pipes/MaskPipe.js';
import { TextPipe, type TextInstruction } from '../pipes/TextPipe.js';
import { ParticlePipe, type ParticleInstruction } from '../pipes/ParticlePipe.js';
import { BitmapTextPipe } from '../pipes/BitmapTextPipe.js';
import type { BitmapTextInstruction } from '../pipes/BitmapTextPipe.js';
import type { BitmapText } from '../../text/BitmapText.js';
import { TextField } from '../../text/TextField.js';
import { WebGLRenderBuffer } from './WebGLRenderBuffer.js';
import { WebGLCache } from './WebGLCache.js';
import { getRenderContentBounds } from '../render-bounds.js';
import type { BackdropBlur } from '../../display/BackdropBlur.js';
import { assertBackdropCache } from '../backdrop.js';

// ── Transform context ─────────────────────────────────────────────────────────

interface TransformState {
	a: number;
	b: number;
	c: number;
	d: number;
	tx: number;
	ty: number;
	offsetX: number;
	offsetY: number;
	alpha: number;
	tint: number;
}

interface InstructionBuildOptions {
	readonly isStage?: boolean;
	readonly inlineRenderGroups?: boolean;
}

const STAGE_BUILD_OPTIONS: InstructionBuildOptions = { isStage: true };
const MASK_BUILD_OPTIONS: InstructionBuildOptions = { inlineRenderGroups: true };
const CACHE_BUILD_OPTIONS: InstructionBuildOptions = { isStage: true, inlineRenderGroups: true };

// ── Augmented instruction types ───────────────────────────────────────────────

type BaseLeafInstruction =
	BitmapInstruction | GraphicsInstruction | MeshInstruction | TextInstruction | ParticleInstruction | BitmapTextInstruction |
	{ renderPipeId: 'backdropBlur'; renderable: BackdropBlur; offsetX: number; offsetY: number };

type LeafInstruction = BaseLeafInstruction & {
	transform: TransformState;
};

type EffectPushInstruction = (FilterPushInstruction | MaskPushInstruction) & {
	transform: TransformState;
};

interface DisplayListCacheInstruction {
	renderPipeId: 'displayListCache';
	renderable: DisplayObject;
	transform: TransformState;
}

interface RenderGroupInstruction {
	renderPipeId: 'renderGroup';
	renderable: DisplayObject;
	set: InstructionSet;
	offsetX: number;
	offsetY: number;
	transform: TransformState;
}

type AnyInstruction =
	| LeafInstruction
	| EffectPushInstruction
	| FilterPopInstruction
	| MaskPopInstruction
	| DisplayListCacheInstruction
	| RenderGroupInstruction;

// ── WebGLRenderer ─────────────────────────────────────────────────────────────

/**
 * Builds reusable instruction sets and executes them through render pipes.
 */
export class WebGLRenderer {
	// ── Pipes ─────────────────────────────────────────────────────────────────
	private readonly _canvasRenderer = new CanvasRenderer();
	private readonly _bitmapPipe: BitmapPipe;
	private readonly _graphicsPipe: GraphicsPipe;
	private readonly _meshPipe: MeshPipe;
	private readonly _textPipe: TextPipe;
	private readonly _filterPipe = new FilterPipe();
	private readonly _maskPipe: MaskPipe;
	private readonly _particlePipe = new ParticlePipe();
	private readonly _bitmapTextPipe = new BitmapTextPipe();

	// ── Instruction set ───────────────────────────────────────────────────────
	private readonly _instructionSet = new InstructionSet();
	private readonly _maskInstructionSets: InstructionSet[] = [];
	private _maskInstructionDepth = 0;
	private readonly _cacheInstructionSets: InstructionSet[] = [];
	private _cacheInstructionDepth = 0;
	private readonly _updatedCaches: WebGLCache[] = [];

	private readonly _renderGroupSets = new WeakMap<DisplayObjectContainer, InstructionSet>();
	private readonly _renderGroupSetList: Array<WeakRef<DisplayObjectContainer>> = [];

	// Logical-stage to physical-render-target transform for the current pass.
	private readonly _rootTransform = new Matrix();
	private _nestLevel = 0;

	public constructor() {
		this._bitmapPipe = new BitmapPipe();
		this._graphicsPipe = new GraphicsPipe(this._canvasRenderer);
		this._meshPipe = new MeshPipe();
		this._textPipe = new TextPipe(this._canvasRenderer);
		this._maskPipe = new MaskPipe((obj, buffer, offsetX, offsetY) => {
			this._renderMaskObject(obj, buffer, offsetX, offsetY);
		});
	}

	// ── Instruction lifecycle ────────────────────────────────────────────────

	private _releaseInstructions(set: InstructionSet): void {
		for (let i = 0; i < set.instructionSize; i++) {
			const inst = set.instructions[i];
			switch (inst.renderPipeId) {
				case 'filterPush':
					FilterPipe.releasePush(inst as FilterPushInstruction);
					break;
				case 'filterPop':
					FilterPipe.releasePop(inst as FilterPopInstruction);
					break;
				case 'maskPush':
					MaskPipe.releasePush(inst as MaskPushInstruction);
					break;
				case 'maskPop':
					MaskPipe.releasePop(inst as MaskPopInstruction);
					break;
			}
		}
	}

	/**
	 * Render `displayObject` into `buffer` and return the number of draw calls
	 * issued. Rebuilds the instruction set when the scene structure is dirty,
	 * otherwise patches dirty renderables in place, then executes.
	 * The outermost pass cycles a scratch buffer after execution to restore the
	 * root projection following any offscreen activation.
	 */
	public render(displayObject: DisplayObject, buffer: WebGLRenderBuffer, matrix: Matrix): number {
		this._nestLevel++;
		const ctx = buffer.context;
		const initialDrawCalls = ctx.$drawCalls;
		ctx.videoFrameId++;
		ctx.pushBuffer(buffer);

		try {
			this._rootTransform.copyFrom(matrix);
			buffer.setTransform(matrix.a, matrix.b, matrix.c, matrix.d, 0, 0);

			const set = this._instructionSet;

			// ── Phase A: build instructions if scene structure changed ────────────
			if (set.structureDirty) {
				this._releaseInstructions(set);
				set.reset();
				buffer.globalAlpha = 1;
				buffer.globalTintColor = 0xffffff;
				this._buildInstructions(displayObject, set, buffer, matrix.tx, matrix.ty, STAGE_BUILD_OPTIONS);
				set.structureDirty = false;
			} else {
				// ── Partial update: patch GPU data for dirty renderables ──────────
				this._updateDirtyRenderables(set);
				this._prepareRenderGroups(set, buffer);
			}

			// ── Phase B: execute ──────────────────────────────────────────────────
			this._executeInstructions(set, buffer);

			ctx.flush();
			const drawCalls = ctx.$drawCalls - initialDrawCalls;
			buffer.onRenderFinish();
			displayObject.$renderDirty = false;
			return drawCalls;
		} catch (error) {
			ctx.$abortFrame(buffer);
			for (const cache of this._updatedCaches) {
				cache.valid = false;
			}
			this.markStructureDirty();
			throw error;
		} finally {
			ctx.popBuffer();
			buffer.setTransform(1, 0, 0, 1, 0, 0);
			this._nestLevel--;
			if (this._nestLevel === 0) {
				this._updatedCaches.length = 0;
				// Nonzero dimensions also queue root reactivation on the first allocation.
				WebGLRenderBuffer.release(WebGLRenderBuffer.create(buffer.context, 1, 1));
			}
		}
	}

	// ── Phase A: build ────────────────────────────────────────────────────────

	private _buildInstructions(
		displayObject: DisplayObject,
		set: InstructionSet,
		buffer: WebGLRenderBuffer,
		offsetX: number,
		offsetY: number,
		options?: InstructionBuildOptions,
	): void {
		const $displayList = displayObject.$displayList;
		if ($displayList && !options?.isStage) {
			assertBackdropCache(displayObject);
			const inst = this._makeCacheInstruction(displayObject, offsetX, offsetY, buffer);
			if (inst) set.addLeaf(inst);
			return;
		}
		// A consumed ordinary container must allow later descendant invalidations
		// to propagate to its cached ancestor again.
		displayObject.$cacheDirty = false;
		const childOptions = options?.isStage ? (options.inlineRenderGroups ? MASK_BUILD_OPTIONS : undefined) : options;

		this._buildLeaf(displayObject, set, buffer, offsetX, offsetY);

		const $children = displayObject.$children;
		if (!$children || $children.length === 0) return;

		for (const child of $children) {
			if (child.$renderMode === RenderMode.NONE) continue;

			let ox: number, oy: number;
			let savedMatrix: Matrix | undefined;

			if (child.$useTranslate) {
				const m = child.$getMatrix();
				ox = offsetX + m.tx;
				oy = offsetY + m.ty;
				savedMatrix = Matrix.create();
				savedMatrix.copyFrom(buffer.globalMatrix);
				buffer.transform(m.a, m.b, m.c, m.d, ox, oy);
				ox = -child.$anchorOffsetX;
				oy = -child.$anchorOffsetY;
			} else {
				ox = offsetX + child.$x - child.$anchorOffsetX;
				oy = offsetY + child.$y - child.$anchorOffsetY;
			}

			const prevAlpha = buffer.globalAlpha;
			if (child.$alpha !== 1) buffer.globalAlpha *= child.$alpha;

			const prevTint = buffer.globalTintColor;
			if (child.$tintRGB !== 0xffffff) buffer.globalTintColor = child.$tintRGB;

			if (!childOptions?.inlineRenderGroups && child instanceof DisplayObjectContainer && child.isRenderGroup) {
				this._buildRenderGroup(child, set, buffer, ox, oy);
			} else {
				switch (child.$renderMode) {
					case RenderMode.FILTER:
						this._buildFilter(child, set, buffer, ox, oy, childOptions);
						break;
					case RenderMode.CLIP:
						this._buildClip(child, set, buffer, ox, oy, childOptions);
						break;
					case RenderMode.SCROLLRECT:
						this._buildScrollRect(child, set, buffer, ox, oy, childOptions);
						break;
					default:
						this._buildInstructions(child, set, buffer, ox, oy, childOptions);
				}
			}
			buffer.globalAlpha = prevAlpha;
			buffer.globalTintColor = prevTint;

			if (savedMatrix) {
				buffer.globalMatrix.copyFrom(savedMatrix);
				Matrix.release(savedMatrix);
			}
		}
	}

	private _buildLeaf(
		obj: DisplayObject,
		set: InstructionSet,
		buffer: WebGLRenderBuffer,
		offsetX: number,
		offsetY: number,
	): void {
		const instruction = this._createLeafInstruction(obj, offsetX, offsetY);
		if (!instruction) return;
		const transform = this._snapshotTransform(buffer, offsetX, offsetY);
		set.addLeaf(Object.assign(instruction, { transform }) as LeafInstruction);
	}

	private _createLeafInstruction(
		obj: DisplayObject,
		offsetX: number,
		offsetY: number,
	): BaseLeafInstruction | undefined {
		switch (obj.$renderObjectType) {
			case RenderObjectType.BACKDROP_BLUR:
				return { renderPipeId: 'backdropBlur', renderable: obj as BackdropBlur, offsetX, offsetY };
			case RenderObjectType.MESH:
				return {
					renderPipeId: 'mesh',
					renderable: obj as Mesh,
					offsetX,
					offsetY,
				};
			case RenderObjectType.BITMAP:
				return {
					renderPipeId: 'bitmap',
					renderable: obj as Bitmap,
					offsetX,
					offsetY,
				};
			case RenderObjectType.SHAPE:
				return {
					renderPipeId: 'graphics',
					renderable: obj,
					graphics: (obj as Shape).graphics,
					offsetX,
					offsetY,
				};
			case RenderObjectType.BITMAP_TEXT:
				return { renderPipeId: 'bitmapText', renderable: obj as BitmapText, offsetX, offsetY };
			case RenderObjectType.TEXT:
				return {
					renderPipeId: 'text',
					renderable: obj as TextField,
					offsetX,
					offsetY,
				};
			case RenderObjectType.SPRITE: {
				const sprite = obj as Sprite;
				if (sprite.graphics.commands.length === 0) return undefined;
				return {
					renderPipeId: 'graphics',
					renderable: obj,
					graphics: sprite.graphics,
					offsetX,
					offsetY,
				};
			}
			case RenderObjectType.PARTICLE:
				return {
					renderPipeId: 'particle',
					renderable: obj,
					offsetX,
					offsetY,
				};
			default:
				return undefined;
		}
	}

	private _buildFilter(
		obj: DisplayObject,
		set: InstructionSet,
		buffer: WebGLRenderBuffer,
		offsetX: number,
		offsetY: number,
		options?: InstructionBuildOptions,
	): void {
		const filters = obj.$filters;
		if (!filters.length) {
			this._buildInstructions(obj, set, buffer, offsetX, offsetY, options);
			return;
		}
		let clip: MaskPushInstruction | undefined;
		if (obj.$mask || obj.$scrollRect || obj.$maskRect) {
			clip = Object.assign(MaskPipe.makePush(obj, offsetX, offsetY), {
				transform: this._snapshotTransform(buffer, offsetX, offsetY),
			});
			clip.isScrollRect = !obj.$mask;
			set.addIndexed(clip);
			if (clip.isScrollRect && obj.$scrollRect) {
				offsetX -= obj.$scrollRect.x;
				offsetY -= obj.$scrollRect.y;
			}
		}
		const transform = this._snapshotTransform(buffer, offsetX, offsetY);
		const push = Object.assign(FilterPipe.makePush(obj, filters, offsetX, offsetY), {
			transform,
		}) as EffectPushInstruction;
		set.addIndexed(push);
		this._buildInstructions(obj, set, buffer, offsetX, offsetY, options);
		set.add(FilterPipe.makePop(obj, push as FilterPushInstruction));
		if (clip) {
			set.add(MaskPipe.makePop(obj, clip));
		}
	}

	private _buildClip(
		obj: DisplayObject,
		set: InstructionSet,
		buffer: WebGLRenderBuffer,
		offsetX: number,
		offsetY: number,
		options?: InstructionBuildOptions,
	): void {
		const transform = this._snapshotTransform(buffer, offsetX, offsetY);
		const push = Object.assign(MaskPipe.makePush(obj, offsetX, offsetY), { transform }) as EffectPushInstruction;
		set.addIndexed(push);
		this._buildInstructions(obj, set, buffer, offsetX, offsetY, options);
		set.add(MaskPipe.makePop(obj, push as MaskPushInstruction));
	}

	private _buildScrollRect(
		obj: DisplayObject,
		set: InstructionSet,
		buffer: WebGLRenderBuffer,
		offsetX: number,
		offsetY: number,
		options?: InstructionBuildOptions,
	): void {
		const rect = obj.$scrollRect ?? obj.$maskRect;
		if (!rect || rect.isEmpty()) return;

		let ox = offsetX,
			oy = offsetY;
		if (obj.$scrollRect) {
			ox -= rect.x;
			oy -= rect.y;
		}

		const transform = this._snapshotTransform(buffer, offsetX, offsetY);
		const push = Object.assign(MaskPipe.makePush(obj, offsetX, offsetY), { transform }) as EffectPushInstruction;
		(push as MaskPushInstruction).isScrollRect = true;
		set.addIndexed(push);
		this._buildInstructions(obj, set, buffer, ox, oy, options);
		set.add(MaskPipe.makePop(obj, push as MaskPushInstruction));
	}

	private _buildRenderGroup(
		obj: DisplayObjectContainer,
		parentSet: InstructionSet,
		buffer: WebGLRenderBuffer,
		offsetX: number,
		offsetY: number,
	): void {
		let groupSet = this._renderGroupSets.get(obj);
		if (!groupSet) {
			groupSet = new InstructionSet();
			this._renderGroupSets.set(obj, groupSet);
			this._renderGroupSetList.push(new WeakRef(obj));
		}

		if (groupSet.structureDirty) {
			this._releaseInstructions(groupSet);
			groupSet.reset();
			this._buildRenderGroupContents(obj, groupSet, buffer, offsetX, offsetY);
			groupSet.structureDirty = false;
		} else {
			this._updateDirtyRenderables(groupSet);
		}

		const transform = this._snapshotTransform(buffer, offsetX, offsetY);
		parentSet.addIndexed({
			renderPipeId: 'renderGroup',
			renderable: obj,
			set: groupSet,
			offsetX,
			offsetY,
			transform,
		} as RenderGroupInstruction);
	}

	private _buildRenderGroupContents(
		obj: DisplayObject,
		set: InstructionSet,
		buffer: WebGLRenderBuffer,
		x: number,
		y: number,
	): void {
		// Render groups isolate instruction rebuilding, not compositing semantics.
		switch (obj.$renderMode) {
			case RenderMode.FILTER:
				this._buildFilter(obj, set, buffer, x, y);
				break;
			case RenderMode.CLIP:
				this._buildClip(obj, set, buffer, x, y);
				break;
			case RenderMode.SCROLLRECT:
				this._buildScrollRect(obj, set, buffer, x, y);
				break;
			default:
				this._buildInstructions(obj, set, buffer, x, y);
				break;
		}
	}

	private _makeCacheInstruction(
		obj: DisplayObject,
		offsetX: number,
		offsetY: number,
		buffer: WebGLRenderBuffer,
	): DisplayListCacheInstruction | undefined {
		const $displayList = obj.$displayList;
		if (!$displayList) return undefined;
		const transform = this._snapshotTransform(buffer, offsetX, offsetY);
		return {
			renderPipeId: 'displayListCache',
			renderable: obj,
			transform,
		};
	}

	// ── Phase A helpers ───────────────────────────────────────────────────────

	private _snapshotTransform(buffer: WebGLRenderBuffer, offsetX: number, offsetY: number): TransformState {
		const m = buffer.globalMatrix;
		return {
			a: m.a,
			b: m.b,
			c: m.c,
			d: m.d,
			tx: m.tx,
			ty: m.ty,
			offsetX,
			offsetY,
			alpha: buffer.globalAlpha,
			tint: buffer.globalTintColor,
		};
	}

	// ── Partial update ────────────────────────────────────────────────────────

	private _updateDirtyRenderables(set: InstructionSet): void {
		for (let i = 0; i < set.dirtyRenderableCount; i++) {
			const obj = set.dirtyRenderables[i];
			const indices = set.renderableIndex.get(obj);
			if (indices === undefined) {
				if (obj.$children && obj.$children.length > 0) {
					this._refreshDescendantTransforms(obj, set);
				} else if (this._hasGraphicsContent(obj)) {
					set.structureDirty = true;
				}
				continue;
			}
			let isRenderGroupBoundary = false;
			const count = typeof indices === 'number' ? 1 : indices.length;
			for (let index = 0; index < count; index++) {
				const idx = typeof indices === 'number' ? indices : indices[index];
				const inst = set.instructions[idx] as LeafInstruction | EffectPushInstruction | RenderGroupInstruction;
				if (!inst) continue;
				this._refreshInstructionTransform(obj, inst);
				if (inst.renderPipeId === 'renderGroup') isRenderGroupBoundary = true;
			}
			if (!isRenderGroupBoundary && obj.$children && obj.$children.length > 0) {
				this._refreshDescendantTransforms(obj, set);
			}
		}
		set.clearDirtyRenderables();
	}

	private _prepareRenderGroups(set: InstructionSet, buffer: WebGLRenderBuffer): void {
		for (let i = 0; i < set.instructionSize; i++) {
			const inst = set.instructions[i];
			if (inst.renderPipeId !== 'renderGroup') continue;
			const group = inst as RenderGroupInstruction;
			const groupSet = group.set;
			if (groupSet.structureDirty) {
				const savedMatrix = Matrix.create();
				savedMatrix.copyFrom(buffer.globalMatrix);
				const savedAlpha = buffer.globalAlpha;
				const savedTint = buffer.globalTintColor;
				try {
					this._applyTransform(buffer, group.transform);
					this._releaseInstructions(groupSet);
					groupSet.reset();
					this._buildRenderGroupContents(group.renderable, groupSet, buffer, 0, 0);
					groupSet.structureDirty = false;
				} finally {
					buffer.globalMatrix.copyFrom(savedMatrix);
					buffer.globalAlpha = savedAlpha;
					buffer.globalTintColor = savedTint;
					Matrix.release(savedMatrix);
				}
			} else {
				this._updateDirtyRenderables(groupSet);
			}
			this._prepareRenderGroups(groupSet, buffer);
		}
	}

	private _refreshDescendantTransforms(obj: DisplayObject, set: InstructionSet): void {
		const children = obj.$children;
		if (!children) return;
		for (const child of children) {
			child.$worldAlpha = obj.$worldAlpha * child.$alpha;
			child.$worldTint = child.$tintRGB !== 0xffffff ? child.$tintRGB : obj.$worldTint;
			const indices = set.renderableIndex.get(child);
			if (indices !== undefined) {
				const count = typeof indices === 'number' ? 1 : indices.length;
				for (let index = 0; index < count; index++) {
					const idx = typeof indices === 'number' ? indices : indices[index];
					const inst = set.instructions[idx] as
						LeafInstruction | EffectPushInstruction | RenderGroupInstruction;
					if (inst) this._refreshInstructionTransform(child, inst);
				}
			}
			if (child instanceof DisplayObjectContainer && child.isRenderGroup) {
				const groupSet = this._renderGroupSets.get(child);
				if (groupSet && !groupSet.structureDirty) groupSet.markRenderableDirty(child);
				continue;
			}
			if (child.$children && child.$children.length > 0) {
				this._refreshDescendantTransforms(child, set);
			}
		}
	}

	private _refreshInstructionTransform(
		obj: DisplayObject,
		inst: LeafInstruction | EffectPushInstruction | RenderGroupInstruction,
	): void {
		const cm = obj.$getConcatenatedMatrix();
		const root = this._rootTransform;
		const t = inst.transform;
		t.a = root.a * cm.a + root.c * cm.b;
		t.b = root.b * cm.a + root.d * cm.b;
		t.c = root.a * cm.c + root.c * cm.d;
		t.d = root.b * cm.c + root.d * cm.d;
		t.tx = root.a * cm.tx + root.c * cm.ty + root.tx;
		t.ty = root.b * cm.tx + root.d * cm.ty + root.ty;
		if (inst.renderPipeId === 'maskPush') {
			this._adjustMaskPushClipPosition(obj, inst, t);
		}
		t.offsetX = 0;
		t.offsetY = 0;
		t.alpha = obj.$worldAlpha;
		t.tint = obj.$worldTint;
	}

	private _adjustMaskPushClipPosition(
		obj: DisplayObject,
		inst: MaskPushInstruction,
		transform: TransformState,
	): void {
		if (!inst.isScrollRect || !obj.$scrollRect) return;
		// The content matrix includes the viewport's scroll offset; its clip does not.
		const rect = obj.$scrollRect;
		transform.tx += transform.a * rect.x + transform.c * rect.y;
		transform.ty += transform.b * rect.x + transform.d * rect.y;
	}

	private _hasGraphicsContent(obj: DisplayObject): boolean {
		const graphics = obj.graphics;
		return graphics != null && graphics.commands.length > 0;
	}

	// ── Phase B: execute ──────────────────────────────────────────────────────

	private _prepareCaches(set: InstructionSet, buffer: WebGLRenderBuffer, start: number): void {
		// Prepare independent cache attachments before compositing them, allowing
		// their final quads to batch. Effects own their resolution/clip scopes and
		// therefore prepare enclosed caches only after activating those scopes.
		let effectDepth = 0;
		for (let i = start; i < set.instructionSize; i++) {
			const inst = set.instructions[i];
			if (inst.renderPipeId === 'filterPush' || inst.renderPipeId === 'maskPush') {
				effectDepth++;
			} else if (inst.renderPipeId === 'filterPop' || inst.renderPipeId === 'maskPop') {
				if (effectDepth === 0) {
					break;
				}
				effectDepth--;
			} else if (effectDepth === 0 && inst.renderPipeId === 'displayListCache') {
				this._updateCacheSurface(inst.renderable, buffer);
			}
		}
	}

	private _executeInstructions(set: InstructionSet, buffer: WebGLRenderBuffer): void {
		this._prepareCaches(set, buffer, 0);
		const offscreenStack: (WebGLRenderBuffer | undefined)[] = [];
		const scissorStack: boolean[] = [];
		const parentBuffers: WebGLRenderBuffer[] = [];
		let activeBuffer = buffer;

		try {
			for (let i = 0; i < set.instructionSize; i++) {
				const inst = set.instructions[i] as AnyInstruction;

				switch (inst.renderPipeId) {
					case 'backdropBlur': {
						this._applyTransform(activeBuffer, inst.transform);
						activeBuffer.context.drawBackdropBlur(inst.renderable, activeBuffer);
						break;
					}
					// ── Leaf nodes ────────────────────────────────────────────────
					case 'bitmap':
					case 'mesh':
					case 'graphics':
					case 'text':
					case 'bitmapText':
					case 'particle': {
						const leaf = inst as LeafInstruction;
						this._applyTransform(activeBuffer, leaf.transform);
						this._executeLeafInstruction(leaf, activeBuffer);
						break;
					}

					// ── DisplayList cache ─────────────────────────────────────────
					case 'displayListCache': {
						const cacheInst = inst as DisplayListCacheInstruction;
						this._applyTransform(activeBuffer, cacheInst.transform);
						this._executeDisplayListCache(cacheInst.renderable, activeBuffer);
						break;
					}

					// ── RenderGroup ───────────────────────────────────────────────
					case 'renderGroup': {
						const rgInst = inst as RenderGroupInstruction;
						this._applyTransform(activeBuffer, rgInst.transform);
						this._executeInstructions(rgInst.set, activeBuffer);
						break;
					}

					// ── Filter push/pop ───────────────────────────────────────────
					case 'filterPush': {
						const push = inst as FilterPushInstruction;
						const pushT = (push as EffectPushInstruction).transform;
						this._applyTransform(activeBuffer, pushT);

						parentBuffers.push(activeBuffer);
						const offscreen = this._filterPipe.executePush(push, activeBuffer);
						offscreenStack.push(offscreen);
						if (offscreen) {
							this._configureOffscreenTransform(
								offscreen,
								offscreen.filterBounds ?? push.renderable.$getOriginalBounds(),
								pushT,
							);
							activeBuffer = offscreen;
						}
						this._prepareCaches(set, activeBuffer, i + 1);
						break;
					}
					case 'filterPop': {
						const pop = inst as FilterPopInstruction;
						const offscreen = offscreenStack.pop();

						activeBuffer = parentBuffers.pop() ?? buffer;
						this._applyTransform(activeBuffer, (pop.push as EffectPushInstruction).transform);
						this._filterPipe.executePop(pop, activeBuffer, offscreen);
						break;
					}

					// ── Mask / clip push/pop ──────────────────────────────────────
					case 'maskPush': {
						const push = inst as MaskPushInstruction;
						const pushT = (push as EffectPushInstruction).transform;
						this._applyTransform(activeBuffer, pushT);
						parentBuffers.push(activeBuffer);
						if (push.isScrollRect) {
							const usedScissor = this._maskPipe.executeScrollRectPush(push, activeBuffer);
							scissorStack.push(usedScissor);
							offscreenStack.push(undefined);
						} else {
							const displayBuffer = this._maskPipe.executeClipPush(push, activeBuffer);
							offscreenStack.push(displayBuffer);
							if (displayBuffer) {
								this._configureOffscreenTransform(
									displayBuffer,
									getRenderContentBounds(push.renderable),
									pushT,
								);
								activeBuffer = displayBuffer;
							}
						}
						this._prepareCaches(set, activeBuffer, i + 1);
						break;
					}
					case 'maskPop': {
						const pop = inst as MaskPopInstruction;
						const parentBuffer = parentBuffers.pop() ?? buffer;
						if (pop.push.isScrollRect) {
							const usedScissor = scissorStack.pop() ?? false;
							offscreenStack.pop();
							activeBuffer = parentBuffer;
							this._applyTransform(activeBuffer, (pop.push as EffectPushInstruction).transform);
							this._maskPipe.executeScrollRectPop(activeBuffer, usedScissor);
						} else {
							const displayBuffer = offscreenStack.pop();
							activeBuffer = parentBuffer;
							this._applyTransform(activeBuffer, (pop.push as EffectPushInstruction).transform);
							this._maskPipe.executeClipPop(pop, activeBuffer, displayBuffer);
						}
						break;
					}
				}
			}
		} catch (error) {
			buffer.context.$abortFrame(buffer);
			for (const offscreen of offscreenStack) {
				if (offscreen) {
					WebGLRenderBuffer.release(offscreen);
				}
			}
			throw error;
		}
	}

	private _executeLeafInstruction(instruction: BaseLeafInstruction, buffer: WebGLRenderBuffer): void {
		switch (instruction.renderPipeId) {
			case 'bitmap':
				this._bitmapPipe.execute(instruction, buffer);
				break;
			case 'mesh':
				this._meshPipe.execute(instruction, buffer);
				break;
			case 'graphics':
				this._graphicsPipe.execute(instruction, buffer);
				break;
			case 'bitmapText':
				this._bitmapTextPipe.execute(instruction, buffer);
				break;
			case 'text':
				this._textPipe.execute(instruction, buffer);
				break;
			case 'particle':
				this._particlePipe.execute(instruction, buffer);
				break;
		}
		if (this._cacheInstructionDepth > 0) {
			instruction.renderable.$renderDirty = false;
		}
	}

	private _applyTransform(buffer: WebGLRenderBuffer, t: TransformState): void {
		const m = buffer.globalMatrix;
		const tx = t.tx + t.a * t.offsetX + t.c * t.offsetY;
		const ty = t.ty + t.b * t.offsetX + t.d * t.offsetY;
		if (buffer.hasOffscreenTransform) {
			const inverse = buffer.offscreenInverseTransform;
			const resolution = buffer.resolution;
			m.a = (inverse.a * t.a + inverse.c * t.b) * resolution;
			m.b = (inverse.b * t.a + inverse.d * t.b) * resolution;
			m.c = (inverse.a * t.c + inverse.c * t.d) * resolution;
			m.d = (inverse.b * t.c + inverse.d * t.d) * resolution;
			m.tx = (inverse.a * tx + inverse.c * ty + inverse.tx + buffer.offscreenLocalX) * resolution;
			m.ty = (inverse.b * tx + inverse.d * ty + inverse.ty + buffer.offscreenLocalY) * resolution;
			buffer.globalAlpha = t.alpha;
			buffer.globalTintColor = t.tint;
			return;
		}
		m.a = t.a;
		m.b = t.b;
		m.c = t.c;
		m.d = t.d;
		m.tx = tx - buffer.offscreenOriginX;
		m.ty = ty - buffer.offscreenOriginY;
		buffer.globalAlpha = t.alpha;
		buffer.globalTintColor = t.tint;
	}

	private _configureOffscreenTransform(buf: WebGLRenderBuffer, bounds: Rectangle, t: TransformState): void {
		const padX = buf.filterPadX;
		const padY = buf.filterPadY;
		const det = t.a * t.d - t.b * t.c;
		if (Math.abs(det) <= 1e-12) {
			const tx = t.tx + t.a * t.offsetX + t.c * t.offsetY;
			const ty = t.ty + t.b * t.offsetX + t.d * t.offsetY;
			const worldBX = t.a * bounds.x + t.c * bounds.y + tx;
			const worldBY = t.b * bounds.x + t.d * bounds.y + ty;
			buf.offscreenOriginX = worldBX - padX;
			buf.offscreenOriginY = worldBY - padY;
			buf.hasOffscreenTransform = false;
			return;
		}
		const inverse = buf.offscreenInverseTransform;
		inverse.a = t.d / det;
		inverse.b = -t.b / det;
		inverse.c = -t.c / det;
		inverse.d = t.a / det;
		const tx = t.tx + t.a * t.offsetX + t.c * t.offsetY;
		const ty = t.ty + t.b * t.offsetX + t.d * t.offsetY;
		inverse.tx = (t.c * ty - t.d * tx) / det;
		inverse.ty = (t.b * tx - t.a * ty) / det;
		buf.offscreenLocalX = padX - bounds.x;
		buf.offscreenLocalY = padY - bounds.y;
		buf.hasOffscreenTransform = true;
	}

	private _updateCacheSurface(obj: DisplayObject, buffer: WebGLRenderBuffer): WebGLRenderBuffer | undefined {
		const displayList = obj.$displayList;
		if (!displayList) {
			return;
		}
		let cache = displayList.$gpuCache;
		if (!cache || cache.context !== buffer.context) {
			cache?.dispose();
			cache = displayList.$gpuCache = new WebGLCache(buffer.context);
		}
		const context = buffer.context;
		if (context.contextLost) {
			cache.valid = false;
			return;
		}
		const surface = cache.prepare(displayList, buffer.resolution);
		if (!surface) {
			return;
		}
		if (!cache.valid || obj.$cacheDirty || obj.$renderDirty) {
			cache.valid = false;
			const contextVersion = context.contextVersion;
			this._renderCacheContent(obj, surface, displayList.offsetX, displayList.offsetY);
			// Context loss can precede its DOM event and silently discard GL
			// commands. Do not commit that capture; restoration must regenerate it.
			if (context.contextLost || context.contextVersion !== contextVersion || context.gl.isContextLost()) {
				return;
			}
			cache.valid = true;
			this._updatedCaches.push(cache);
			displayList.$canvasDirty = true;
			obj.$cacheDirty = false;
			obj.$renderDirty = false;
		}
		return surface;
	}

	private _executeDisplayListCache(obj: DisplayObject, buffer: WebGLRenderBuffer): void {
		const surface = this._updateCacheSurface(obj, buffer);
		const displayList = obj.$displayList;
		if (!surface || !displayList) {
			return;
		}
		const width = surface.width;
		const height = surface.height;
		buffer.context.drawTexture(
			surface.rootRenderTarget.texture!, 0, 0, width, height,
			-displayList.offsetX, -displayList.offsetY,
			width / surface.resolution, height / surface.resolution, width, height,
			undefined, undefined, undefined, undefined, undefined,
			displayList.scaleMode === 'linear', true,
		);
	}

	private _renderCacheContent(obj: DisplayObject, buffer: WebGLRenderBuffer, x: number, y: number): void {
		const context = buffer.context;
		const filter = context.activeFilter;
		const blend = context.currentBlendMode;
		context.flush();
		context.activeFilter = undefined;
		context.setGlobalCompositeOperation('source-over');
		buffer.clear();
		context.pushBuffer(buffer);
		const depth = this._cacheInstructionDepth++;
		const set = this._cacheInstructionSets[depth] ??= new InstructionSet();
		try {
			buffer.setTransform(buffer.resolution, 0, 0, buffer.resolution, 0, 0);
			buffer.globalAlpha = 1;
			buffer.globalTintColor = 0xffffff;
			// Capture local content only. The owner's transform, alpha, masks and
			// filters are applied once by the enclosing instruction sequence.
			this._buildInstructions(obj, set, buffer, x, y, CACHE_BUILD_OPTIONS);
			this._executeInstructions(set, buffer);
			// Flush before sampling this attachment: batched samplers must not
			// contain the framebuffer texture while it is still being written.
			context.flush();
		} finally {
			context.popBuffer();
			context.activeFilter = filter;
			context.setGlobalCompositeOperation(blend);
			this._releaseInstructions(set);
			set.reset();
			this._cacheInstructionDepth--;
		}
	}

	private _renderMaskObject(obj: DisplayObject, buffer: WebGLRenderBuffer, offsetX: number, offsetY: number): void {
		const depth = this._maskInstructionDepth++;
		let set = this._maskInstructionSets[depth];
		if (!set) {
			set = new InstructionSet();
			this._maskInstructionSets[depth] = set;
		}

		try {
			set.reset();
			buffer.globalAlpha = 1;
			buffer.globalTintColor = 0xffffff;
			this._buildInstructions(obj, set, buffer, offsetX, offsetY, MASK_BUILD_OPTIONS);
			this._executeInstructions(set, buffer);
		} finally {
			this._releaseInstructions(set);
			set.reset();
			this._maskInstructionDepth--;
		}
	}

	// ── Structure dirty notification ──────────────────────────────────────────

	/**
	 * Call this when the scene graph structure changes (child added/removed,
	 * visibility toggled, filter added, etc.) to trigger a full rebuild next frame.
	 *
	 * If `owner` is provided and is a RenderGroup, only that group's set is
	 * marked dirty — the parent set is left untouched.
	 */
	public markStructureDirty(owner?: DisplayObjectContainer): void {
		if (owner?.isRenderGroup) {
			const groupSet = this._renderGroupSets.get(owner);
			if (groupSet) {
				groupSet.structureDirty = true;
				return;
			}
		}
		this._instructionSet.structureDirty = true;

		if (!owner) {
			for (let i = this._renderGroupSetList.length - 1; i >= 0; i--) {
				const container = this._renderGroupSetList[i].deref();
				if (!container) {
					this._renderGroupSetList.splice(i, 1);
					continue;
				}
				const groupSet = this._renderGroupSets.get(container);
				if (groupSet) groupSet.structureDirty = true;
			}
		}
	}

	public markRenderableDirty(obj: DisplayObject): void {
		if (obj instanceof DisplayObjectContainer && obj.isRenderGroup) {
			const groupSet = this._renderGroupSets.get(obj);
			if (groupSet && !groupSet.structureDirty) groupSet.markRenderableDirty(obj);
			this._findOwningSet(obj.$parent).markRenderableDirty(obj);
			return;
		}

		let p = obj.$parent;
		while (p) {
			if (p instanceof DisplayObjectContainer && p.isRenderGroup) {
				const groupSet = this._renderGroupSets.get(p);
				if (groupSet) {
					if (!groupSet.structureDirty) groupSet.markRenderableDirty(obj);
					return;
				}
			}
			p = p.$parent;
		}
		if (!this._instructionSet.structureDirty) this._instructionSet.markRenderableDirty(obj);
	}

	private _findOwningSet(parent: DisplayObjectContainer | undefined): InstructionSet {
		let current = parent;
		while (current) {
			if (current.isRenderGroup) {
				const groupSet = this._renderGroupSets.get(current);
				if (groupSet) return groupSet;
			}
			current = current.$parent;
		}
		return this._instructionSet;
	}
}
