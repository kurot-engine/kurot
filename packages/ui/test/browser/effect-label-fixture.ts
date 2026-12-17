import { observeEffects } from './effect-label-metrics.js';
import { Capabilities, Player, Rectangle, Sprite } from '@kurot/core';
import { EffectLabel } from '../../dist/index.js';

export type Backend = 'canvas' | 'webgl1' | 'webgl2';

function mountEffect(backend: Backend) {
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
	const resize = (scale: number): void => player.updateStageSize(560, 140, 560 * scale, 140 * scale);
	resize(1);
	const counters = observeEffects(player, gl);
	const clip = new Sprite();
	player.stage.addChild(clip);
	const title = new EffectLabel('HEIST');
	const amount = new EffectLabel('0.30');
	for (const label of [title, amount]) {
		label.size = 60;
		label.fontWeight = 1000;
		label.letterSpacing = 2;
		label.stroke = 1;
		label.strokeColor = 0x77460a;
		label.depth = 3;
		label.depthColor = 0x77460a;
		label.textColor = 0xeaf6ff;
		label.width = 280;
		label.height = 140;
		label.textAlign = 'center';
		clip.addChild(label);
	}
	title.gradientStops = [
		{ offset: 0, color: 0xfff4ae },
		{ offset: 0.68, color: 0xffbd30 },
		{ offset: 1, color: 0xe89715 },
	];
	amount.x = 280;

	function render(): void {
		title.validateNow();
		amount.validateNow();
		player.render(false, 0);
	}
	function readPixels() {
		render();
		const { width, height } = canvas;
		const rgba = ctx ? ctx.getImageData(0, 0, width, height).data : new Uint8Array(width * height * 4);
		if (gl) {
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
		}
		return { rgba, width, height };
	}
	function pixels() {
		const { rgba, width, height } = readPixels();
		const scale = width / player.stage.stageWidth;
		function region(start: number) {
			let light = 0, dark = 0, white = 0, brown = 0, count = 0;
			let left = width, right = 0, top = height, bottom = 0, hash = 2166136261;
			for (let y = 0; y < height; y++) {
				for (let x = start; x < start + width / 2; x++) {
					const i = 4 * ((gl ? height - y - 1 : y) * width + x);
					const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2], a = rgba[i + 3];
					if (a < 4) {
						continue;
					}
					count++;
					hash = Math.imul(hash ^ (r + g * 256 + b * 65536 + a * 16777216 + i), 16777619);
					top = Math.min(top, y);
					bottom = Math.max(bottom, y);
					left = Math.min(left, x);
					right = Math.max(right, x);
					if (a >= 245 && r > 225 && b < 180) {
						if (g > 205 && y < height / 2) {
							light++;
						}
						if (g <= 195 && y > height / 2) {
							dark++;
						}
					}
					if (r > 225 && g > 236 && b > 246 && a > 245) {
						white++;
					}
					if (r === 119 && g === 70 && b === 10 && a === 255) {
						brown++;
					}
				}
			}
			return { count, hash, light, dark, white, brown, left: left / scale, right: right / scale, top: top / scale, bottom: bottom / scale };
		}
		return { title: region(0), amount: region(width / 2), width, height };
	}
	function benchmark(mode: 'idle' | 'transform' | 'count', frames = 300) {
		amount.text = '100.00';
		render();
		const scratch = new Uint8Array(4);
		function flush(): void {
			if (gl) {
				gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, scratch);
			} else {
				ctx?.getImageData(0, 0, 1, 1);
			}
		}
		flush();
		counters.reset();
		const start = performance.now();
		for (let i = 0; i < frames; i++) {
			if (mode === 'transform') {
				amount.scaleX = amount.scaleY = 1 + 0.06 * Math.sin(i / 10);
				amount.alpha = 0.8 + 0.2 * Math.cos(i / 10);
				amount.x = 280 + (i % 10);
			} else if (mode === 'count') {
				amount.text = (100 + (i + 1) / 100).toFixed(2);
			}
			render();
		}
		flush();
		const ms = (performance.now() - start) / frames;
		const result = { mode, ms, ...counters.read() };
		amount.scaleX = amount.scaleY = amount.alpha = 1;
		amount.x = 280;
		return result;
	}
	return { title, amount, player, clip, Rectangle, render, resize, pixels, readPixels, benchmark, counters };
}

declare global {
	interface Window {
		mountEffect: typeof mountEffect;
		effect: ReturnType<typeof mountEffect>;
	}
}
window.mountEffect = mountEffect;
