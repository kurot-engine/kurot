import { Capabilities, Player } from '@kurot/core';
import { EffectLabel, Label } from '../../dist/index.js';
import { observeEffects } from './effect-label-metrics.js';

type Backend = 'canvas' | 'webgl1' | 'webgl2';

function mountDigits(backend: Backend, effect: boolean) {
	const canvas = document.querySelector('canvas')!;
	const ctx = backend === 'canvas' ? canvas.getContext('2d') : undefined;
	const options: WebGLContextAttributes = { preserveDrawingBuffer: true, antialias: false };
	const gl = backend === 'webgl1' ? canvas.getContext('webgl', options)
		: backend === 'webgl2' ? canvas.getContext('webgl2', options) : undefined;
	if (!ctx && !gl) {
		throw new Error('Missing ' + backend);
	}
	Capabilities._init();
	const player = new Player(canvas);
	if (player.isWebGL !== Boolean(gl) || (backend === 'webgl2') !== (gl instanceof WebGL2RenderingContext)) {
		throw new Error('Unexpected renderer');
	}
	const resize = (scale: number): void => player.updateStageSize(320, 160, 320 * scale, 160 * scale);
	resize(2);
	const counters = observeEffects(player, gl);
	function create() {
		const label = effect ? new EffectLabel('12345.67') : new Label('12345.67');
		label.width = 320;
		label.height = 80;
		label.textAlign = 'center';
		label.size = 40;
		label.stroke = 1;
		label.fontFamily = 'Arial';
		if (label instanceof EffectLabel) {
			label.gradientStops = [{ offset: 0, color: 0xffcc33 }, { offset: 1, color: 0xffffff }];
			label.depth = 3;
			label.fontWeight = 700;
			label.letterSpacing = 1;
		} else {
			label.bold = true;
			label.multiline = false;
		}
		player.stage.addChild(label);
		return label;
	}
	const first = create();
	const second = create();
	second.y = 80;
	function draw() {
		first.validateNow();
		second.validateNow();
		player.render(false, 0);
	}
	function compare() {
		draw();
		const { width, height } = canvas;
		const bytes = ctx ? ctx.getImageData(0, 0, width, height).data : new Uint8Array(width * height * 4);
		if (gl) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
		}
		const offset = bytes.length / 2;
		const boxes = [[width, height, -1, -1], [width, height, -1, -1]];
		let error = 0;
		let ink = 0;
		let color = 0;
		for (let p = 0; p < offset; p += 4) {
			const x = (p / 4) % width;
			const y = Math.floor(p / 4 / width);
			for (const [i, box] of boxes.entries()) {
				if (bytes[p + i * offset + 3] >= 32) {
					box[0] = Math.min(box[0], x);
					box[1] = Math.min(box[1], y);
					box[2] = Math.max(box[2], x);
					box[3] = Math.max(box[3], y);
				}
			}
			ink += bytes[p + 3];
			error += Math.abs(bytes[p + 3] - bytes[p + 3 + offset]);
			for (let c = 0; c < 3; c++) {
				color += Math.abs(bytes[p + c] - bytes[p + c + offset]);
			}
		}
		const delta = Math.max(...boxes[0].map((v, i) => Math.abs(v - boxes[1][i])));
		return { delta, ink, error: error / ink, color: color / ink / 3,
			sizes: [first.renderedSize, second.renderedSize], overflow: [first.textFitOverflow, second.textFitOverflow] };
	}
	return { player, first, second, create, counters, draw, resize, canvas, ctx, gl, compare };
}

declare global {
	interface Window {
		mountDigits: typeof mountDigits;
		digits: ReturnType<typeof mountDigits>;
	}
}

window.mountDigits = mountDigits;
