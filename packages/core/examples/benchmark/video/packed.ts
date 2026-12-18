import type {} from '../../visual-regression/FilterHarness.js';

// Experiment only. RGB is straight in the top half, opacity in the
// red channel below. gl_FragCoord is already at output texel centers.
function shader() {
	const body = `uniform sampler2D uSampler;
		uniform vec2 dimensions;
		void main() {
			vec2 uv = gl_FragCoord.xy / dimensions;
			vec3 rgb = SAMPLE(uSampler, uv).rgb;
			float a = SAMPLE(uSampler, uv + vec2(0.0, 0.5)).r;
			OUTPUT = vec4(rgb * a, a);
		}`;
	return window.filterHarness.kurot.CustomFilter.from({
		webgl1: { fragment: 'precision highp float;\n' + body.replaceAll('SAMPLE', 'texture2D').replace('OUTPUT', 'gl_FragColor') },
		webgl2: { fragment: '#version 300 es\nprecision highp float; out vec4 color;\n' +
			body.replaceAll('SAMPLE', 'texture').replace('OUTPUT', 'color') },
	});
}

function canvas(width: number, height: number): CanvasRenderingContext2D {
	const target = document.createElement('canvas');
	target.width = width;
	target.height = height;
	return target.getContext('2d', { willReadFrequently: true })!;
}

function stats(values: number[]) {
	values.sort((a, b) => a - b);
	const rank = (p: number): number => values[Math.ceil(p * values.length) - 1];
	return { count: values.length, p50: rank(0.5), p95: rank(0.95), p99: rank(0.99) };
}

/**
 * Optional local MP4 or a diagnostic card. A CPU reference and one isolated
 * engine pass share the exact decoded frame. No packed input reaches the
 * public prefilter, and the input wrapper never owns the borrowed GL handle.
 */
export async function packed(source: HTMLVideoElement | HTMLCanvasElement, samples = 0): Promise<Record<string, number>> {
	const { app, kurot, gl, errors } = window.filterHarness;
	const ctx = app.player.textureContext!;
	const w = source instanceof HTMLVideoElement ? source.videoWidth : source.width;
	const h = (source instanceof HTMLVideoElement ? source.videoHeight : source.height) / 2;
	if (!Number.isInteger(h) || !w || !h || Math.max(w, h * 2) > ctx.maxTextureSize ||
		!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision) {
		throw new Error('Unsupported dimensions or fragment precision');
	}
	app.player.updateStageSize(900, 750);
	const parent = ctx.activatedBuffer!;
	const filter = shader();
	filter.setUniform('dimensions', [w, h * 2]);
	const video = new kurot.BitmapData(source);
	const wrapper = new kurot.WebGLRenderTarget(gl, w, h * 2);
	const result = new kurot.WebGLRenderTarget(gl, w, h);
	const ref = canvas(w, h * 2);
	const decoded = canvas(w, h);
	const cpuData = new kurot.BitmapData(decoded.canvas);
	const submit = (texture: WebGLTexture): void => {
		ctx.clear();
		for (let i = 0; i < 30; i++) {
			const cell = i % 12;
			ctx.drawTexture(texture, (cell % 4) * w / 4, Math.floor(cell / 4) * h / 3, w / 4, h / 3,
				(i % 6) * 150, Math.floor(i / 6) * 150, 134, 134, w, h);
		}
		ctx.flush();
	};
	const cpu = (): void => {
		ref.drawImage(source, 0, 0);
		const frame = ref.getImageData(0, 0, w, h * 2);
		const pixels = frame.data;
		const offset = w * h * 4;
		for (let i = 0; i < offset; i += 4) {
			pixels[i + 3] = pixels[i + offset];
		}
		decoded.putImageData(frame, 0, 0, 0, 0, w, h);
		kurot.BitmapData.invalidate(cpuData);
		submit(ctx.getWebGLTexture(cpuData)!);
	};
	const restore = (): void => {
		parent.rootRenderTarget.activate();
		ctx.onResize(parent.width, parent.height);
		gl.enable(gl.BLEND);
		parent.restoreScissor();
		parent.restoreStencil();
	};
	const gpu = (): void => {
		kurot.BitmapData.invalidate(video);
		wrapper.texture = ctx.getWebGLTexture(video);
		try {
			gl.disable(gl.BLEND);
			gl.disable(gl.STENCIL_TEST);
			gl.disable(gl.SCISSOR_TEST);
			ctx.$drawFilterPass(filter, wrapper, result, 1);
		} finally {
			restore();
		}
		submit(result.texture!);
	};
	try {
		ctx.flush();
		result.initFrameBuffer();
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
			throw new Error('Packed test target unavailable');
		}
		restore();
		cpu();
		gpu();
		// Only the offline verification pass reads GPU pixels.
		const bytes = new Uint8Array(w * h * 4);
		result.activate();
		gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
		restore();
		const expected = decoded.getImageData(0, 0, w, h).data;
		let alpha = 0;
		let rgb = 0;
		let nonPMA = 0;
		let seamMax = 0;
		for (let i = 0; i < bytes.length; i += 4) {
			const a = expected[i + 3];
			const error = Math.abs(a - bytes[i + 3]);
			alpha += error;
			if (i < w * 4 || i >= bytes.length - w * 4) {
				seamMax = Math.max(error, seamMax);
			}
			for (let j = 0; j < 3; j++) {
				rgb += Math.abs(Math.round(expected[i + j] * a / 255) - bytes[i + j]);
				if (bytes[i + j] > bytes[i + 3]) {
					nonPMA++;
				}
			}
		}
		const cpuMs: number[] = [];
		const gpuMs: number[] = [];
		if (source instanceof HTMLVideoElement && samples) {
			for (let i = 0; i < samples + 20; i++) {
				await new Promise<void>(resolve => {
					source.onseeked = () => resolve();
					source.currentTime = ((i % 100) + 0.25) / 30;
				});
				for (const run of (i % 2 ? [cpu, gpu] : [gpu, cpu])) {
					const start = performance.now();
					run();
					if (i >= 20) {
						(run === cpu ? cpuMs : gpuMs).push(performance.now() - start);
					}
				}
			}
		}
		const report = {
			alphaMAE: alpha / (w * h), rgbMAE: rgb / (3 * w * h), seamMax, nonPMA,
			glErrors: errors().length, viewportWidth: gl.getParameter(gl.VIEWPORT)[2],
			restored: Number(gl.isEnabled(gl.BLEND) && !gl.getParameter(gl.FRAMEBUFFER_BINDING)),
		};
		if (!cpuMs.length) {
			return report;
		}
		const cpuTimes = stats(cpuMs);
		const gpuTimes = stats(gpuMs);
		return {
			...report, cpuP50: cpuTimes.p50, cpuP95: cpuTimes.p95, cpuP99: cpuTimes.p99,
			gpuSubmitP50: gpuTimes.p50, gpuSubmitP95: gpuTimes.p95, gpuSubmitP99: gpuTimes.p99,
		};
	} finally {
		restore();
		result.dispose();
		wrapper.texture = undefined;
		video.$releaseTextureUpload();
		cpuData.dispose();
	}
}

export function packedCard(): HTMLCanvasElement {
	const card = canvas(128, 192);
	for (let i = 0; i < 8; i++) {
		card.fillStyle = ['red', 'lime', 'white', 'black'][i % 4];
		card.fillRect(16 * i, 0, 16, 96);
		const a = [0, 1, 64, 127, 128, 192, 254, 255][i];
		card.fillStyle = 'rgb(' + a + ',0,0)';
		card.fillRect(16 * i, 96, 16, 96);
	}
	card.fillStyle = 'white';
	card.fillRect(0, 96, 128, 1);
	card.fillStyle = 'black';
	card.fillRect(0, 191, 128, 1);
	return card.canvas;
}
