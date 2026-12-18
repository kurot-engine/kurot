import { FrameWindow, type FrameStats } from './frame-stats.js';
import { Event } from '../events/Event.js';
import { Stage } from '../display/Stage.js';
import { DigitCache } from '../text/DigitCache.js';
import { DisplayObject } from '../display/DisplayObject.js';
import { DisplayObjectContainer } from '../display/DisplayObjectContainer.js';
import { Matrix } from '../geom/Matrix.js';
import { CanvasBuffer, CanvasRenderer } from './canvas/index.js';
import { ticker, type Renderable } from './SystemTicker.js';
import { WebGLRenderContext, WebGLRenderBuffer, WebGLRenderer } from './webgl/index.js';

/**
 * The Player ties together a Stage and a renderer.
 * Automatically uses WebGL if available, falls back to Canvas 2D.
 */
export class Player implements Renderable {
	// ── Instance fields ───────────────────────────────────────────────────────
	public readonly stage: Stage;
	public readonly perf = {
		frameCount: 0,
		lastFrameTime: 0,
		fps: 0,
		avgFps: 0,
		minFps: 0,
		maxFps: 0,
		drawCalls: 0,
		avgDrawCalls: 0,
		renderTimeMs: 0,
		avgRenderTimeMs: 0,
		maxRenderTimeMs: 0,
		totalRenderTimeMs: 0,
	};

	private readonly _canvas: HTMLCanvasElement;
	private _window?: FrameWindow;
	private _isPlaying = false;
	private _destroyed = false;
	private _root?: DisplayObject;
	private _canvas2dBuffer?: CanvasBuffer;
	private _canvas2dRenderer?: CanvasRenderer;
	private _webglBuffer?: WebGLRenderBuffer;
	private _webglRenderer?: WebGLRenderer;
	private _webglContext?: WebGLRenderContext;
	private readonly _renderMatrix = new Matrix();
	private _unregisterCallbacks: Array<() => void> = [];
	private _fpsFrames = 0;
	private _fpsLastTime = performance.now();

	// ── Constructor ───────────────────────────────────────────────────────────
	public constructor(canvas: HTMLCanvasElement, stage?: Stage) {
		this._canvas = canvas;
		this.stage = stage ?? new Stage();

		try {
			this._webglContext = new WebGLRenderContext(canvas);
			this._webglBuffer = new WebGLRenderBuffer(this._webglContext, canvas.width || 1, canvas.height || 1, true);
			this._webglRenderer = new WebGLRenderer();

			const renderer = this._webglRenderer;
			DisplayObject.$onStructureChange = () => renderer.markStructureDirty();
			DisplayObjectContainer.$onContainerStructureChange = owner => renderer.markStructureDirty(owner);
			DisplayObject.$onRenderableDirty = obj => renderer.markRenderableDirty(obj);
			this._unregisterCallbacks.push(
				this._webglContext.addContextRestoredListener(() => renderer.markStructureDirty()),
			);

			this.stage.$digitCache = new DigitCache(this._webglContext.maxTextureSize);
			return;
		} catch {
			this._webglContext?.dispose();
			this._webglContext = undefined;
			this._webglBuffer = undefined;
		}

		const ctx = canvas.getContext('2d');
		if (!ctx) throw new Error('Failed to get Canvas 2D context');
		this._canvas2dBuffer = new CanvasBuffer();
		(this._canvas2dBuffer as { surface: HTMLCanvasElement }).surface = canvas;
		(this._canvas2dBuffer as { context: CanvasRenderingContext2D }).context = ctx;
		this._canvas2dRenderer = new CanvasRenderer();
	}

	/**
	 * Upload target for optional GPU texture loaders. Canvas players have no target.
	 */
	public get textureContext(): WebGLRenderContext | undefined {
		return this._webglContext;
	}

	public get isWebGL(): boolean {
		return !!this._webglRenderer;
	}

	/** Number of reusable framebuffers currently retained by the blur pipeline. */
	public get framebufferPoolSize(): number {
		return this._webglContext?.blurFramebufferPoolSize ?? 0;
	}

	/** Estimated GPU bytes retained by the reusable blur framebuffer pool. */
	public get framebufferPoolBytes(): number {
		return this._webglContext?.blurFramebufferPoolBytes ?? 0;
	}

	/**
	 * Conservative square backing limit for device policies. Canvas 2D has no
	 * portable query and returns undefined. Supply an application pixel budget.
	 */
	public get maxRenderDimension(): number | undefined {
		return this._webglContext?.maxRenderDimension;
	}

	/**
	 * Starts a fresh rolling interval window (1–3600 samples). Pass zero to
	 * disable it. Sampling is off by default. Explicit pause and stage
	 * deactivation skip the gap before the next render.
	 */
	public setFrameStatsWindow(samples: number): void {
		this._window = samples === 0 ? undefined : new FrameWindow(samples);
		this.stage.removeEventListener(Event.DEACTIVATE, this.interruptStats);
		this.stage.removeEventListener(Event.ACTIVATE, this.interruptStats);
		if (this._window) {
			this.stage.addEventListener(Event.DEACTIVATE, this.interruptStats);
			this.stage.addEventListener(Event.ACTIVATE, this.interruptStats);
		}
	}

	/**
	 * Returns a snapshot or undefined when disabled. Percentiles are computed
	 * on demand, so query at HUD cadence. Intervals include browser scheduling
	 * and game work. They do not measure GPU completion or video drops.
	 */
	public getFrameStats(): FrameStats | undefined {
		return this._window?.snapshot(
			this._canvas.width,
			this._canvas.height,
			this._webglContext?.textureUploads ?? 0,
			this._webglContext?.mipmapBuilds ?? 0,
		);
	}

	public start(root?: DisplayObject): void {
		if (this._destroyed) {
			throw new Error('Cannot start a destroyed Player.');
		}
		if (this._isPlaying) return;
		this._isPlaying = true;
		if (root && !this._root) {
			this._root = root;
			this.stage.addChild(root);
		}
		ticker.addPlayer(this);
		ticker.start();
	}

	public stop(): void {
		this.pause();
	}

	public pause(): void {
		if (!this._isPlaying) return;
		this._isPlaying = false;
		this.interruptStats();
		ticker.removePlayer(this);
	}

	/**
	 * Destroy the player and release all resources.
	 */
	public destroy(): void {
		if (this._destroyed) {
			return;
		}
		this._destroyed = true;
		this.setFrameStatsWindow(0);
		this.pause();
		this.stage.$digitCache?.dispose();
		this.stage.$digitCache = undefined;
		this._webglContext?.dispose();
		this._canvas2dRenderer?.releaseBackdropResources();
		for (const fn of this._unregisterCallbacks) fn();
		this._unregisterCallbacks = [];
		this._webglBuffer?.rootRenderTarget.dispose();
		this._webglBuffer = undefined;
		this._webglRenderer = undefined;
		this._webglContext = undefined;
		DisplayObject.$onStructureChange = undefined;
		DisplayObject.$onRenderableDirty = undefined;
		DisplayObjectContainer.$onContainerStructureChange = undefined;
	}

	/**
	 * Updates the backing buffer and stage transform before dispatching RESIZE.
	 * Physical dimensions round up to whole pixels, with a minimum of one.
	 */
	public updateStageSize(
		width: number,
		height: number,
		renderWidth: number = width,
		renderHeight: number = height,
	): void {
		renderWidth = Number.isFinite(renderWidth) ? Math.max(1, Math.ceil(renderWidth)) : 1;
		renderHeight = Number.isFinite(renderHeight) ? Math.max(1, Math.ceil(renderHeight)) : 1;
		const scaleX = width > 0 && Number.isFinite(width) ? renderWidth / width : 1;
		const scaleY = height > 0 && Number.isFinite(height) ? renderHeight / height : 1;
		const transformChanged = this._renderMatrix.a !== scaleX || this._renderMatrix.d !== scaleY;
		this._renderMatrix.setTo(scaleX, 0, 0, scaleY, 0, 0);

		if (this._webglBuffer && this._webglContext) {
			this._webglContext.resolution = Math.max(scaleX, scaleY);
			this._webglBuffer.resolution = this._webglContext.resolution;
			this._webglBuffer.resize(renderWidth, renderHeight);
			if (transformChanged && this._webglRenderer) {
				this._webglRenderer.markStructureDirty();
			}
		} else {
			this._canvas2dBuffer?.resize(renderWidth, renderHeight);
		}
		// A listener can synchronously change resolution. Do not overwrite its fit on return.
		this.stage.resize(width, height, scaleX, scaleY);
	}

	// ── Public methods (Renderable) ───────────────────────────────────────────

	public render(_triggerByFrame: boolean, _costTicker: number): void {
		const t0 = performance.now();
		this._window?.record(t0);

		if (this._webglBuffer && this._webglRenderer) {
			this._webglBuffer.clear();
			this.perf.drawCalls = this._webglRenderer.render(this.stage, this._webglBuffer, this._renderMatrix);
		} else if (this._canvas2dBuffer && this._canvas2dRenderer) {
			this._canvas2dBuffer.clear();
			this.perf.drawCalls = this._canvas2dRenderer.render(this.stage, this._canvas2dBuffer, this._renderMatrix);
		}

		const renderTime = performance.now() - t0;
		this.perf.renderTimeMs = renderTime;
		this.perf.totalRenderTimeMs += renderTime;
		if (renderTime > this.perf.maxRenderTimeMs) this.perf.maxRenderTimeMs = renderTime;

		this.perf.frameCount++;
		this._fpsFrames++;

		const now = performance.now();
		const elapsed = now - this._fpsLastTime;
		if (elapsed >= 1000) {
			const fps = (this._fpsFrames / elapsed) * 1000;
			this.perf.fps = fps;
			if (fps < this.perf.minFps) this.perf.minFps = fps;
			if (fps > this.perf.maxFps) this.perf.maxFps = fps;
			this.perf.avgFps =
				this.perf.frameCount /
					(this.perf.totalRenderTimeMs / 1000 + (now - this._fpsLastTime + elapsed) / 1000) || fps;
			this._fpsFrames = 0;
			this._fpsLastTime = now;
		}

		this.perf.avgDrawCalls = this.perf.drawCalls;
		this.perf.avgRenderTimeMs = this.perf.totalRenderTimeMs / this.perf.frameCount;
	}

	private readonly interruptStats = (): void => {
		this._window?.interrupt();
	};
}
