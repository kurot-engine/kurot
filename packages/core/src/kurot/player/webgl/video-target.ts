import type { WebGLRenderContext } from './WebGLRenderContext.js';

/**
 * Run a full-target video pass outside queued draws. Re-enqueue parent
 * activation for masks and filters that allocate before the next flush.
 */
export function withVideoTarget<T>(ctx: WebGLRenderContext, draw: () => T): T {
	const parent = ctx.activatedBuffer!;
	// Resolve queued nearest switches and masks before borrowing the target.
	// Returning to a cached level never interrupts batching.
	ctx.flush();
	const gl = ctx.gl;
	const blend = gl.isEnabled(gl.BLEND);
	const stencil = gl.isEnabled(gl.STENCIL_TEST);
	const scissor = gl.isEnabled(gl.SCISSOR_TEST);
	try {
		gl.disable(gl.BLEND);
		gl.disable(gl.STENCIL_TEST);
		gl.disable(gl.SCISSOR_TEST);
		return draw();
	} finally {
		parent.rootRenderTarget.activate();
		ctx.onResize(parent.width, parent.height);
		// A mask or filter can allocate and bind another FBO before the
		// queued bitmap is submitted. The flush consumed its activation.
		ctx.drawCmdManager.pushActivateBuffer(parent);
		if (blend) {
			gl.enable(gl.BLEND);
		}
		if (stencil) {
			gl.enable(gl.STENCIL_TEST);
		}
		if (scissor) {
			gl.enable(gl.SCISSOR_TEST);
		}
	}
}
