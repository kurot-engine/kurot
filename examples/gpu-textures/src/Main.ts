import { createPlayer, resolveResourceUrl, resource, Sprite, Texture } from '@kurot/core';
import { GpuTextureLoader } from '@kurot/core/gpu';
import { MovieClip, MovieClipDataFactory, type EgretMovieClipDataSet } from '@kurot/game';

const canvas = document.querySelector('canvas');
if (!canvas) {
	throw new Error('Missing game canvas');
}
const app = createPlayer({ canvas });
const root = new Sprite();
const loader = new GpuTextureLoader(app.player.textureContext);
const controller = new AbortController();
const { signal } = controller;
const forcePng = new URLSearchParams(location.search).has('png');
let release: (() => void) | undefined;

const status = document.createElement('output');
status.style.cssText = 'position:fixed;top:12px;left:16px;color:white;font:15px system-ui';
status.textContent = 'Loading…';
document.body.append(status);
app.start(root);

async function read(file: string): Promise<ArrayBuffer> {
	const response = await fetch(resolveResourceUrl('resource/' + file), { signal });
	if (!response.ok) {
		throw new Error(`HTTP ${response.status} for ${file}`);
	}
	return response.arrayBuffer();
}

async function show(): Promise<void> {
	const data = await resource.loadSource<EgretMovieClipDataSet>('resource/logo.json', 'json');
	let format = 'PNG';
	const lease = await MovieClipDataFactory.loadAtlas(data, 'logo.png', {
		signal,
		png: file => resource.loadSource<Texture>('resource/' + file, 'image'),
		// This example owns its PNG cache entry exclusively.
		release: file => resource.destroy('resource/' + file),
		gpu: forcePng
			? undefined
			: async page => {
					const texture = await loader.load(page, read, signal);
					if (texture) {
						if (!Texture.prototype.isPrototypeOf(texture)) {
							texture.dispose();
							throw new Error('Duplicate Core runtime');
						}
						format = 'ASTC';
					}
					return texture;
				},
		onFallback: (file, error) => console.warn('Using PNG', file, error),
	});
	if (signal.aborted) {
		lease.dispose();
		return;
	}
	release = lease.dispose;
	const clip = new MovieClip(lease.factory.generateMovieClipData());
	clip.x = clip.y = 32;
	root.addChild(clip);
	clip.gotoAndStop(1);
	status.textContent = format;
}

window.addEventListener('pagehide', event => {
	if (event.persisted) {
		return;
	}
	controller.abort();
	root.removeChildren();
	release?.();
	loader.dispose();
	app.destroy();
});

void show().catch(error => {
	if (!signal.aborted) {
		status.textContent = String(error);
		console.error(error);
	}
});
