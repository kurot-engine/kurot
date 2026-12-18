import type {} from '../FilterHarness.js';

/**
 * Compare paused and playing native Video instances on the actual backend.
 * A second copy on a different clock must not refresh the paused one.
 */
export async function playback(canvasMode: boolean, fallback: boolean): Promise<void> {
	const { kurot, app: original } = window.filterHarness;
	const { Video, Event } = kurot;
	let app = original;
	const canvas = document.createElement('canvas');
	if (canvasMode) {
		original.destroy();
		canvas.getContext('2d');
		document.body.append(canvas);
		app = kurot.createPlayer({ canvas, contentWidth: 320, contentHeight: 160, resolution: 1 });
	}
	const check = (value: boolean, name: string): void => {
		if (!value) {
			throw new Error(name);
		}
	};
	app.player.updateStageSize(320, 160);
	check(app.player.isWebGL !== canvasMode, 'backend selection');
	const make = async (x: number): Promise<InstanceType<typeof Video>> => {
		const view = new Video();
		view.fullscreen = false;
		view.videoSampling = 'prefilter';
		view.muted = true;
		view.x = x;
		view.width = view.height = 134;
		app.stage.addChild(view);
		await new Promise<void>((resolve, reject) => {
			view.once(Event.COMPLETE, () => resolve());
			view.once('ioError', () => reject(new Error('Video load failed')));
			view.load('./video/lines-512.webm');
		});
		return view;
	};
	const left = await make(0);
	const right = await make(150);
	const a = left.bitmapData!;
	const b = right.bitmapData!;
	const video = a.source as HTMLVideoElement;
	if (fallback) {
		Object.defineProperty(video, 'requestVideoFrameCallback', { value: undefined });
	}
	check(a.videoSampling === 'prefilter' && a !== b, 'sampling before load and independent storage');
	let buffered = 0;
	left.once(Event.COMPLETE, () => {
		buffered++;
	});
	video.dispatchEvent(new window.Event('canplaythrough'));
	check(buffered === 1 && left.bitmapData === a, 'rebuffer keeps its frame and dispatches completion');
	const tick = (): Promise<number> => new Promise(resolve => requestAnimationFrame(resolve));
	const until = async (test: () => boolean): Promise<void> => {
		const start = performance.now();
		while (!test()) {
			await tick();
			if (performance.now() - start > 5000) {
				throw new Error('Video stalled at ' + video.currentTime);
			}
		}
	};
	const capture = (): string => {
		app.player.render(true, 0);
		if (canvasMode) {
			return canvas.getContext('2d')!.getImageData(0, 45, 134, 1).data.join(',');
		}
		const gl = app.player.textureContext!.gl;
		const row = new Uint8Array(134 * 4);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.readPixels(0, 114, 134, 1, gl.RGBA, gl.UNSIGNED_BYTE, row);
		return row.join(',');
	};
	const seek = async (time: number): Promise<void> => {
		const done = new Promise(resolve => video.addEventListener('seeked', resolve, { once: true }));
		left.position = time;
		await done;
	};
	await seek(0.1);
	const first = capture();
	left.videoSampling = 'linear';
	const direct = capture();
	check((first === direct) === canvasMode, 'Canvas keeps the native sampler');
	left.videoSampling = 'prefilter';
	await seek(0.7);
	check(first !== capture(), 'paused seek updates pixels');
	await seek(0.1);
	check(first === capture(), 'seek back restores pixels');

	const paused = a.contentVersion;
	right.play(0, true);
	await until(() => b.contentVersion >= 4);
	right.pause();
	check(paused === a.contentVersion && first === capture(), 'independent clocks');
	left.play(0.8, true);
	await until(() => video.currentTime >= 0.8 && a.contentVersion > paused + 1);
	const beforeLoop = capture();
	await until(() => video.currentTime < 0.4);
	await until(() => video.currentTime >= 0.12);
	left.pause();
	check(capture() !== beforeLoop, 'loop displays new pixels');
	for (let i = 0; i < 20; i++) {
		const version = a.contentVersion;
		left.play(undefined, true);
		await until(() => a.contentVersion > version);
		left.pause();
		capture();
		const stable = a.contentVersion;
		await tick();
		await tick();
		check(stable === a.contentVersion, 'paused clock stays idle');
	}
	const count = a.contentVersion;
	await new Promise<void>((resolve, reject) => {
		left.once(Event.COMPLETE, () => resolve());
		left.once('ioError', () => reject(new Error('Video reload failed')));
		left.load('./video/lines-256.webm');
	});
	check(!a.webGLTexture && left.bitmapData !== a && left.bitmapData?.width === 256, 'reload retires old upload');
	check(left.bitmapData?.videoSampling === 'prefilter', 'sampling survives reload');
	capture();
	left.close();
	right.close();
	await tick();
	check(!a.webGLTexture && !b.webGLTexture && a.contentVersion === count, 'close releases resources');
	app.destroy();
	canvas.remove();
}
