import { packedCard } from '../../benchmark/video/packed.js';
import type {} from '../FilterHarness.js';

export async function packedPlayback(): Promise<void> {
	const { app, gl, root, kurot, render, errors, pixel } = window.filterHarness;
	const ctx = app.player.textureContext!;
	const { BitmapData, Bitmap, Texture, SpriteSheet } = kurot;
	const card = packedCard();
	const stream = card.captureStream(0);
	const video = document.createElement('video');
	video.muted = true;
	video.srcObject = stream;
	const playing = video.play();
	card.getContext('2d')!.drawImage(card, 0, 0);
	(stream.getVideoTracks()[0] as CanvasCaptureMediaStreamTrack).requestFrame();
	await playing;
	video.pause();
	try {
		const data = BitmapData.fromPackedVideo(video);
		const texture = new Texture();
		texture.setBitmapData(data);
		data.videoSampling = 'prefilter';
		app.player.updateStageSize(768, 480, 768, 480);
		for (let i = 0; i < 30; i++) {
			const view = new Bitmap(texture);
			view.x = i % 6 * 128;
			view.y = Math.floor(i / 6) * 96;
			root.addChild(view);
		}
		const original = ctx.textureUploads;
		const verify = (count: number): void => {
			render();
			render();
			const stats = data.packedVideoStats!;
			if (ctx.textureUploads - original !== count || stats.composites !== count ||
				stats.uploads !== count || stats.cpuFrames || ctx.mipmapBuilds || errors().length) {
				throw new Error('Unexpected packed passes: ' + JSON.stringify(stats));
			}
		};
		verify(1);
		// A view requested late in a spin must reuse the paused source, too.
		new SpriteSheet(texture).createTexture('late', 32, 16, 32, 32);
		verify(1);
		const actual = new Uint8Array(128 * 96 * 4);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.readPixels(0, 480 - 96, 128, 96, gl.RGBA, gl.UNSIGNED_BYTE, actual);
		const cpu = BitmapData.fromPackedVideo(video, 'cpu');
		const ref = (cpu.$canvasSource as HTMLCanvasElement).getContext('2d')!.getImageData(0, 0, 128, 96).data;
		if (ref[(48 * 128 + 8) * 4 + 3] > 5 || ref[(48 * 128 + 120) * 4 + 3] < 250) {
			throw new Error('The test stream did not preserve the alpha staircase');
		}
		if (cpu.$canvasSource !== cpu.$canvasSource || cpu.packedVideoStats?.cpuFrames !== 1) {
			throw new Error('Canvas did not share the decoded revision');
		}
		for (let y = 0; y < 96; y++) {
			for (let x = 0; x < 128; x++) {
				const i = (y * 128 + x) * 4;
				const j = ((95 - y) * 128 + x) * 4;
				for (let c = 0; c < 4; c++) {
					const expected = c === 3 ? ref[i + 3] : Math.round(ref[i + c] * ref[i + 3] / 255);
					if (Math.abs(expected - actual[j + c]) > 2) {
						throw new Error('Packed pixel mismatch at ' + [x, y, c, expected, actual[j + c]]);
					}
				}
			}
		}
		BitmapData.invalidate(data);
		verify(2);
		data.$releaseTextureUpload();
		verify(3);
		const canvas = gl.canvas as HTMLCanvasElement;
		const once = (type: string): Promise<Event> => new Promise(resolve => canvas.addEventListener(type, resolve, { once: true }));
		for (let i = 0; i < 10; i++) {
			const ext = gl.getExtension('WEBGL_lose_context')!;
			const lost = once('webglcontextlost');
			ext.loseContext();
			await lost;
			errors();
			await new Promise(resolve => setTimeout(resolve, 50));
			const restored = once('webglcontextrestored');
			ext.restoreContext();
			await restored;
			verify(4 + i);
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
			verify(14 + i);
		}
		if (textures !== 200 || targets !== 100) {
			throw new Error('Expected 200 texture and 100 target releases');
		}
		root.removeChildren();
		const owner = new kurot.Sprite();
		root.addChild(owner);
		owner.addChild(new Bitmap(texture));
		owner.scrollRect = new kurot.Rectangle(0, 0, 90, 96);
		BitmapData.invalidate(data);
		render();
		if (pixel(72, 48)[3] < 100 || pixel(120, 48)[3] !== 0) {
			throw new Error('Parent scissor lost during composition');
		}
		owner.scrollRect = undefined;
		owner.cacheAsBitmap = true;
		BitmapData.invalidate(data);
		render();
		if (pixel(120, 48)[3] < 250 || pixel(8, 48)[3] > 5 || errors().length) {
			throw new Error('Cached parent did not restore the packed frame');
		}
		if (texture.hitTestAlpha(8, 48) || !texture.hitTestAlpha(120, 48) || data.packedVideoStats?.cpuFrames !== 1) {
			throw new Error('Explicit alpha tests must share one CPU frame');
		}
	} finally {
		app.destroy();
		stream.getTracks().forEach(track => track.stop());
	}
}
