// ── Core ──────────────────────────────────────────────────────────────────────
export { Player } from './Player.js';
export { createPlayer, type KurotApp } from './createPlayer.js';
export type { KurotOptions } from './KurotOptions.js';

export type { ResolutionPolicy } from './resolution-policy.js';
export type { FrameStats } from './frame-stats.js';

// ── Ticker ────────────────────────────────────────────────────────────────────
export {
	SystemTicker,
	ticker,
	getTimer,
	setupLifecycle,
	START_TIME,
	invalidateRenderFlag,
	setInvalidateRenderFlag,
	requestRenderingFlag,
	setRequestRenderingFlag,
	type Renderable,
	type BackgroundPolicy,
	type LifecycleOptions,
} from './SystemTicker.js';

// ── Rendering ─────────────────────────────────────────────────────────────────
export { InstructionSet, type Instruction } from './InstructionSet.js';
export type { RenderPipe } from './RenderPipe.js';
export { CanvasBuffer, hitTestBuffer, CanvasRenderer, DisplayList } from './canvas/index.js';

// ── Input & Layout ────────────────────────────────────────────────────────────
export { TouchHandler } from './TouchHandler.js';
export { ScreenAdapter, type StageDisplaySize } from './ScreenAdapter.js';

// ── WebGL ─────────────────────────────────────────────────────────────────────
export {
	WebGLRenderer,
	WebGLRenderContext,
	WebGLRenderBuffer,
	WebGLRenderTarget,
	WebGLVertexArrayObject,
	WebGLDrawCmdManager,
	WebGLProgram,
	ShaderLib,
	checkWebGLSupport,
	MultiTextureBatcher,
} from './webgl/index.js';
