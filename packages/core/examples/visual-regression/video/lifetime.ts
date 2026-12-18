import { movie, seek } from './quality.js';
import type {} from '../FilterHarness.js';

function check(value: boolean, reason: string): void {
	if (!value) {
		throw new Error(reason);
	}
}

export async function lifetime(): Promise<void> {
	const { app, gl, root, kurot, render, pixel, errors } = window.filterHarness;
	const ctx = app.player.textureContext!;
	const { Bitmap, Texture, BitmapData, Sprite, Rectangle } = kurot;
	app.player.updateStageSize(900, 750, 900, 750);
	const video = await movie(512);
	await seek(video, 1);
	const data = new BitmapData(video);
	data.width = data.height = 512;
	data.videoSampling = 'prefilter';
	data.minification = 'trilinear';
	const texture = new Texture();
	texture.setBitmapData(data);
	const owner = new Sprite();
	root.addChild(owner);
	const mask = new kurot.Shape();
	mask.graphics.beginFill(0xffffff);
	mask.graphics.drawCircle(23, 9, 12);
	mask.graphics.endFill();
	root.addChild(mask);
	owner.mask = mask;
	const masked = new Bitmap(texture);
	masked.width = masked.height = 134;
	owner.addChild(masked);
	render();
	check(pixel(23, 9)[3] === 255 && pixel(48, 9)[3] === 0, 'first filtered draw in a new object mask');
	owner.mask = undefined;
	root.removeChild(mask);
	owner.x = 134;
	owner.scaleX = -1;
	render();
	check(pixel(110, 9)[0] === 255 && pixel(23, 9)[3] === 0, 'mirrored level keeps source orientation');
	owner.removeChild(masked);
	owner.x = 0;
	owner.scaleX = 1;
	data.$releaseTextureUpload();
	const initialPasses = ctx.videoTextures?.passes ?? 0;
	const tiles = Array.from({ length: 30 }, (_, i) => {
		const b = new Bitmap(texture);
		b.width = b.height = 134;
		b.x = (i % 6) * 150;
		b.y = Math.floor(i / 6) * 150;
		owner.addChild(b);
		return b;
	});
	const uploads = ctx.textureUploads;
	const passes = (): number => (ctx.videoTextures?.passes ?? 0) - initialPasses;
	render();
	const frame = (): string => {
		const bytes = new Uint8Array(134 * 4);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.readPixels(0, 750 - 45, 134, 1, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
		return bytes.join(',');
	};
	const first = frame();
	check(pixel(24, 8)[0] > 250 && Math.abs(pixel(150 + 42, 117)[3] - 32) <= 1, 'orientation and shared alpha');
	for (let i = 0; i < 12; i++) {
		render();
	}
	check(ctx.textureUploads === uploads + 1 && passes() === 1 && !ctx.mipmapBuilds, '30 tiles, one upload and one level');
	tiles[2].width = tiles[2].height = 64;
	tiles[3].width = tiles[3].height = 512;
	tiles[1].smoothing = false;
	render();
	check(passes() === 3 && ctx.textureUploads === uploads + 1, 'mixed levels only build missing children');
	check(frame() === first && pixel(450 + 42, 12)[0] > 250, 'large and small views retain independent detail');
	await seek(video, 6);
	BitmapData.invalidate(data);
	tiles[0].smoothing = false;
	tiles[1].smoothing = true;
	render();
	const nearest = frame();
	check(passes() === 6 && ctx.textureUploads === uploads + 2, 'refresh only the requested levels');
	tiles[0].smoothing = true;
	render();
	const filtered = frame();
	check(filtered !== first && filtered !== nearest, 'seek and nearest give distinct samples');
	tiles[0].smoothing = false;
	render();
	check(nearest === frame(), 'nearest is stable across switches');
	tiles[0].smoothing = true;
	await seek(video, 1);
	BitmapData.invalidate(data);
	render();
	check(first === frame(), 'seeking back restores visible pixels');

	owner.removeChildren();
	const clipped = new Bitmap(texture);
	clipped.width = clipped.height = 134;
	owner.addChild(clipped);
	owner.scrollRect = new Rectangle(0, 0, 44, 134);
	BitmapData.invalidate(data);
	render();
	check(pixel(24, 8)[0] > 250 && pixel(54, 8)[3] === 0, 'scissor restored');
	owner.scrollRect = undefined;
	owner.cacheAsBitmap = true;
	render();
	check(pixel(24, 8)[0] > 250, 'offscreen orientation');
	const cached = frame();
	await seek(video, 8);
	BitmapData.invalidate(data);
	render();
	check(frame() !== cached, 'cached parent follows frame revision');
	owner.cacheAsBitmap = false;
	owner.removeChildren();

	const part = new Texture();
	part.setBitmapData(data);
	part.initData(0, 0, 256, 256, 8, 16, 272, 288, 512, 512);
	const cropped = new Bitmap(part);
	cropped.width = 68;
	cropped.height = 72;
	cropped.anchorOffsetX = 4;
	cropped.x = 4;
	owner.addChild(cropped);
	const count = passes();
	owner.visible = false;
	const hiddenUploads = ctx.textureUploads;
	BitmapData.invalidate(data);
	render();
	check(ctx.textureUploads === hiddenUploads && passes() === count, 'hidden source stays idle');
	owner.visible = true;
	BitmapData.invalidate(data);
	render();
	check(passes() === count && pixel(15, 10)[0] > 250 && pixel(15, 2)[3] === 0, 'atlas, trim and anchor');
	owner.removeChildren();
	owner.addChild(clipped);
	app.player.updateStageSize(900, 750, 1800, 1500);
	render();
	check(passes() === count, 'backing pixels prevent unnecessary downsampling');
	app.player.updateStageSize(900, 750, 900, 750);
	owner.scaleX = owner.scaleY = 0.5;
	render();
	check(passes() === count + 2, 'local transform chooses two levels');
	owner.scaleX = owner.scaleY = 1;
	owner.addChild(tiles[1]);
	data.videoSampling = 'linear';
	render();
	const linear = frame();
	const allocate = gl.createFramebuffer.bind(gl);
	let attempts = 0;
	gl.createFramebuffer = () => {
		attempts++;
		throw new Error('Simulated framebuffer allocation failure');
	};
	data.videoSampling = 'prefilter';
	render();
	check(frame() === linear && attempts === 1 && ctx.videoTextures?.failures === 1, 'allocation fallback');
	gl.createFramebuffer = allocate;
	render();
	check(frame() !== linear && passes() === count + 3, 'retry on next render, even while paused');
	check(errors().length === 0, 'GL error before recovery');

	const recovered = frame();
	for (let i = 0; i < 10; i++) {
		const extension = gl.getExtension('WEBGL_lose_context')!;
		const canvas = gl.canvas as HTMLCanvasElement;
		const once = (event: string): Promise<unknown> =>
			new Promise(resolve => canvas.addEventListener(event, resolve, { once: true }));
		const lost = once('webglcontextlost');
		extension.loseContext();
		await lost;
		errors();
		await new Promise(resolve => setTimeout(resolve, 50));
		const restored = once('webglcontextrestored');
		extension.restoreContext();
		await restored;
		const base = [ctx.textureUploads, passes()];
		render();
		render();
		check(ctx.textureUploads === base[0] + 1 && passes() === base[1] + 1, 'one rebuild after restore');
		check(frame() === recovered && errors().length === 0, 'restored pixels and state');
	}
	let textures = 0;
	let targets = 0;
	const deleteTexture = gl.deleteTexture.bind(gl);
	const deleteTarget = gl.deleteFramebuffer.bind(gl);
	gl.deleteTexture = value => {
		textures++;
		deleteTexture(value);
	};
	gl.deleteFramebuffer = value => {
		targets++;
		deleteTarget(value);
	};
	for (let i = 0; i < 100; i++) {
		data.$releaseTextureUpload();
		data.$releaseTextureUpload();
		render();
	}
	check(textures === 200 && targets === 100 && frame() === recovered, '100 releases return to baseline');
	app.destroy();
	check(textures >= 202 && targets >= 101 && !data.webGLTexture && !!video.src, 'player leaves decoder intact');
	video.removeAttribute('src');
	video.load();
}
