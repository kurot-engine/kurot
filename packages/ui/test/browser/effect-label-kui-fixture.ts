import { Button, EffectLabel, Skin } from '../../dist/index.js';
import { Capabilities, Player } from '@kurot/core';
import {
	createUIAppearanceReference, createUIDocument, createUINode, parseUIDocument,
	parseUIStyleSheet, resolveUILabelStyles, resolveUIStyleColors, UIAssetRegistry,
} from '@kurot/ui-document';
import { createKurotUI } from '@kurot/ui-runtime';
import { createScore } from './effect-label-skin.js';
import type { Backend } from './effect-label-fixture.js';

declare const KUI_XML: string;
declare const KUI_STYLE: unknown;

const style = parseUIStyleSheet(KUI_STYLE);
const authored = parseUIDocument(KUI_XML);
const appearance = resolveUIStyleColors(resolveUILabelStyles(authored, style), style.colors);

function createRuntimeHost() {
	const assets = new UIAssetRegistry();
	assets.registerAsset({ ...appearance, contract: { ...appearance.contract, targetType: 'kui.Button' } });
	const result = createKurotUI(createUIDocument({
		id: 'screen',
		root: createUINode({ id: 'host', type: 'kui.Button', appearance: createUIAppearanceReference('Score') }),
	}), { assets });
	if (!(result.root instanceof Button)) {
		throw new Error('Expected Button');
	}
	return { host: result.root, dispose: result.dispose };
}

function createReference(): Button {
	const host = new Button();
	const skin = new Skin();
	const title = new EffectLabel('HEIST');
	const amount = new EffectLabel('0.30');
	for (const label of [title, amount]) {
		label.width = 280;
		label.height = 140;
		label.fontFamily = '"kurot-ui", "Arial", sans-serif';
		label.fontWeight = 900;
		label.size = 60;
		label.textAlign = 'center';
	}
	title.letterSpacing = 2;
	title.depth = 3;
	title.stroke = 1;
	title.depthColor = title.strokeColor = 0x77460a;
	amount.textColor = 0xeaf6ff;
	amount.x = 280;
	amount.textFit = 'shrink';
	skin.elementsContent = [title, amount];
	skin.setPart('title', title);
	skin.setPart('amount', amount);
	host.skinName = skin;
	return host;
}

function changeReference(skin: Skin, state: string): void {
	const title = skin.getPart('title') as EffectLabel;
	const amount = skin.getPart('amount') as EffectLabel;
	title.glow = state === 'down' ? 6 : 0;
	title.glowColor = 0x428aff;
	title.textColor = 0xc0c0c0;
	title.gradientStops = state === 'disabled' ? undefined : state === 'down'
		? [{ offset: 0, color: 0xffffff }, { offset: 1, color: 0x26a8ff }]
		: [{ offset: 0, color: 0xfff4ae }, { offset: 0.68, color: 0xffbd30 }, { offset: 1, color: 0xe89715 }];
	amount.text = state === 'down' ? '123456.78' : '0.30';
}

function compareEffect(mode: Backend, density: number) {
	const canvas = document.createElement('canvas');
	const ctx = mode === 'canvas' ? canvas.getContext('2d') : undefined;
	const options: WebGLContextAttributes = { preserveDrawingBuffer: true, antialias: false };
	const gl = mode === 'webgl1' ? canvas.getContext('webgl', options)
		: mode === 'webgl2' ? canvas.getContext('webgl2', options) : undefined;
	Capabilities._init();
	const player = new Player(canvas);
	if ((!gl && !ctx) || player.isWebGL !== Boolean(gl) || (mode === 'webgl2') !== (gl instanceof WebGL2RenderingContext)) {
		throw new Error('Unexpected renderer');
	}
	player.updateStageSize(560, 140, 560 * density, 140 * density);
	const reference = createReference();
	const compiled = new Button();
	compiled.skinName = createScore();
	const { host: runtime, dispose } = createRuntimeHost();
	const hosts = [reference, compiled, runtime];
	for (const host of hosts) {
		player.stage.addChild(host);
		host.validateNow();
	}
	function render(host: Button, state: string) {
		for (const item of hosts) {
			item.visible = item === host;
		}
		if (host === reference) {
			changeReference(host.skin!, state);
		} else {
			host.skin!.currentState = state;
		}
		host.validateNow();
		player.render(false, 0);
		const { width, height } = canvas;
		if (ctx) {
			return ctx.getImageData(0, 0, width, height).data;
		}
		if (!gl) {
			throw new Error('Missing renderer');
		}
		const rgba = new Uint8Array(width * height * 4);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
		return rgba;
	}

	let initial: Uint8Array | Uint8ClampedArray | undefined;
	let restoredDiff = 0;
	const hashes: number[] = [];
	let minInk = Infinity;
	let maxDiff = 0;
	try {
		for (const state of ['up', 'down', 'disabled', 'up']) {
			const pixels = render(reference, state);
			if (!initial) {
				initial = pixels;
			} else if (state === 'up') {
				for (let i = 0; i < pixels.length; i++) {
					restoredDiff = Math.max(restoredDiff, Math.abs(pixels[i] - initial[i]));
				}
			}
			let ink = 0, hash = 0;
			for (let i = 0; i < pixels.length; i += 4) {
				if (pixels[i + 3] > 100) {
					ink++;
					hash = Math.imul(hash ^ (pixels[i] + 256 * pixels[i + 1] + i), 16777619);
				}
			}
			minInk = Math.min(minInk, ink);
			hashes.push(hash);
			for (const host of [compiled, runtime]) {
				const copy = render(host, state);
				for (let i = 0; i < pixels.length; i++) {
					maxDiff = Math.max(maxDiff, Math.abs(copy[i] - pixels[i]));
				}
			}
		}
		return { hashes, minInk, maxDiff, restoredDiff };
	} finally {
		dispose();
		player.destroy();
	}
}

declare global {
	interface Window {
		compareEffect: typeof compareEffect;
	}
}
window.compareEffect = compareEffect;
