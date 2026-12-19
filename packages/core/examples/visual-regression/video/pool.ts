import type {} from '../FilterHarness.js';

function check(value: boolean, name: string): void {
	if (!value) {
		throw new Error(name);
	}
}

async function until(predicate: () => boolean): Promise<void> {
	const start = performance.now();
	while (!predicate()) {
		if (performance.now() - start > 5000) {
			throw new Error('Video pool timed out');
		}
		await new Promise(resolve => requestAnimationFrame(resolve));
	}
}

export async function pooledPlayback(canvasMode: boolean): Promise<void> {
	const { app: original, kurot, gl } = window.filterHarness;
	const { Bitmap, VideoPool, VideoSource } = kurot;
	const canvas = document.createElement('canvas');
	let app = original;
	if (canvasMode) {
		original.destroy();
		canvas.getContext('2d');
		document.body.append(canvas);
		app = kurot.createPlayer({ canvas, contentWidth: 320, contentHeight: 160, resolution: 1 });
	}
	app.player.updateStageSize(320, 160);
	check(app.player.isWebGL !== canvasMode, 'wrong backend');
	const capture = (): string => {
		app.player.render(true, 0);
		if (canvasMode) {
			return canvas.getContext('2d')!.getImageData(0, 45, 134, 1).data.join(',');
		}
		const row = new Uint8Array(134 * 4);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.readPixels(0, 114, 134, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
		return row.join(',');
	};

	const options = { url: './video/lines-512.webm', loop: true, videoSampling: 'prefilter' } as const;
	const pool = new VideoPool({ maxIdle: 2, idleTimeout: 1600 });
	const leases = Array.from({ length: 30 }, () => pool.acquire('icon', options));
	const other = new VideoSource(options);
	try {
		check(await other.play(), 'independent playback');
		await until(() => leases.every(lease => lease.state === 'playing'));
		const page = leases[0].texture!;
		const data = page.bitmapData!;
		const video = data.source as HTMLVideoElement;
		check(leases.every(lease => lease.texture === page) && pool.stats.created === 1, 'shared page');
		check(other.texture!.bitmapData!.source !== video, 'distinct clocks');
		const views = leases.map(lease => {
			const view = new Bitmap(lease.texture);
			view.width = view.height = 134;
			app.stage.addChild(view);
			return view;
		});
		const first = data.contentVersion;
		await until(() => data.contentVersion >= first + 3);
		pool.pause();
		const before = app.player.textureContext?.textureUploads ?? 0;
		const image = capture();
		check(image === capture(), 'paused pixels changed');
		if (!canvasMode) {
			check(app.player.textureContext!.textureUploads === before + 1, 'expected one shared upload');
		}
		const paused = data.contentVersion;
		const moving = other.texture!.bitmapData!.contentVersion;
		await until(() => other.texture!.bitmapData!.contentVersion >= moving + 3);
		check(data.contentVersion === paused && video.paused, 'pause leaked across clocks');
		pool.resume();
		await until(() => data.contentVersion > paused + 2 && capture() !== image);
		for (let i = 0; i < views.length; i++) {
			app.stage.removeChild(views[i]);
			views[i].texture = undefined;
			leases[i].release();
			check(i === 29 || !video.paused, 'early release stopped another view');
		}
		check(video.paused && pool.stats.idle === 1, 'parked source');
		const next = pool.acquire('icon', options);
		await until(() => next.state === 'playing');
		check(next.texture === page && pool.stats.reused === 1, 'reuse changed texture');
		next.release();
		pool.clearIdle();
		check(!video.hasAttribute('src') && !data.webGLTexture && !data.source, 'decoder or upload retained');
		other.pause();
		const view = new Bitmap(other.texture);
		view.width = view.height = 134;
		app.stage.addChild(view);
		const seek = async (time: number): Promise<string> => {
			const revision = other.texture!.bitmapData!.contentVersion;
			other.position = time;
			await until(() => other.texture!.bitmapData!.contentVersion > revision);
			return capture();
		};
		const left = await seek(0.1);
		check(left !== await seek(0.7), 'paused seek failed to change pixels');
		check(left === await seek(0.1), 'paused seek did not restore pixels');
		app.stage.removeChild(view);
		view.texture = undefined;
	} finally {
		other.dispose();
		pool.dispose();
		app.destroy();
		canvas.remove();
	}
}
