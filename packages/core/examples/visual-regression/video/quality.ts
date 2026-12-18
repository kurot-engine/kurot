import { master } from './master.js';
import { mipControl } from '../../benchmark/video/VideoBenchmark.js';
import type {} from '../FilterHarness.js';

type Mode = 'linear' | 'prefilter' | 'mip-control';

export async function movie(size: number): Promise<HTMLVideoElement> {
	const video = document.createElement('video');
	video.muted = video.playsInline = true;
	video.preload = 'auto';
	await new Promise<void>((resolve, reject) => {
		video.onloadeddata = () => resolve();
		video.onerror = () => reject(new Error('Video fixture unavailable'));
		video.src = './video/lines-' + size + '.webm';
	});
	return video;
}

export async function seek(video: HTMLVideoElement, frame: number): Promise<void> {
	await new Promise<void>(resolve => {
		video.onseeked = () => resolve();
		video.currentTime = (frame + 0.15) / 30;
	});
}

// Reference integration is over the original straight RGBA master. Convert
// before integrating fractional texel coverage. The fixture is achromatic.
function reference(input: Uint8Array, scale: number, x: number, y: number): [number, number] {
	let a = 0;
	let p = 0;
	const endX = (x + 1) * scale;
	const endY = (y + 1) * scale;
	for (let v = Math.floor(y * scale); v < endY; v++) {
		const dy = Math.min(v + 1, endY) - Math.max(v, y * scale);
		for (let u = Math.floor(x * scale); u < endX; u++) {
			const dx = Math.min(u + 1, endX) - Math.max(u, x * scale);
			const i = (v * 512 + u) * 4;
			const weight = dx * dy * input[i + 3];
			a += weight;
			p += weight * input[i] / 255;
		}
	}
	return [a / (scale * scale), p / (scale * scale)];
}

function average(errors: number[]): number {
	return errors.reduce((sum, value) => sum + value, 0) / errors.length;
}

function metrics(size: number) {
	const alpha: number[] = [];
	const line: number[] = [];
	const motion: number[] = [];
	const black: number[] = [];
	const white: number[] = [];
	const edges: number[] = [];
	const previous = new Float32Array(size * size);
	const scale = 512 / size;
	return {
		add(bytes: Uint8Array, frame: number, first: boolean): void {
			const input = master(frame);
			for (let y = 0; y < size; y++) {
				for (let x = 0; x < size; x++) {
					const i = ((size - 1 - y) * size + x) * 4;
					const u = (x + 0.5) * scale;
					const v = (y + 0.5) * scale;
					const [a, p] = reference(input, scale, x, y);
					const residual = bytes[i + 3] - a;
					if (v > 410 && v < 486 && u % 64 > 10 && u % 64 < 54) {
						alpha.push(Math.abs(residual));
					}
					if (v > 100 && v < 375 && u > 24 && u < 210) {
						line.push(Math.abs(residual));
						if (!first) {
							motion.push(Math.abs(residual - previous[y * size + x]));
						}
						previous[y * size + x] = residual;
					}
					if (Math.abs(Math.hypot(u - 332 - frame * 0.75, v - 220) - 108) < 6) {
						edges.push(Math.abs(residual));
					}
					// Composite the same PMA capture on opaque black and white.
					for (let channel = 0; channel < 3; channel++) {
						const rgb = bytes[i + channel] - p;
						black.push(Math.abs(rgb));
						white.push(Math.abs(rgb - residual));
					}
				}
			}
		},
		result() {
			alpha.sort((a, b) => a - b);
			return {
				stepMAE: average(alpha), stepP95: alpha[Math.ceil(alpha.length * 0.95) - 1],
				lineMAE: average(line), motionMAE: average(motion), edgeMAE: average(edges),
				blackMAE: average(black), whiteMAE: average(white),
			};
		},
	};
}

/**
 * Same paused video timestamps for each mode. Readback is confined to tests.
 */
export async function compare(
	size: number, source = 512, frames = 8, screenshots = false,
): Promise<Record<string, ReturnType<ReturnType<typeof metrics>['result']> & { images: string[] }>> {
	const { app, root, kurot, gl, render } = window.filterHarness;
	const video = await movie(source);
	const modes: Mode[] = source === 512 ? ['linear', 'prefilter', 'mip-control'] : ['linear', 'prefilter'];
	const results: Awaited<ReturnType<typeof compare>> = {};
	app.player.updateStageSize(size, size, size, size);
	for (const mode of modes) {
		const data = new kurot.BitmapData(video);
		data.width = data.height = source;
		data.videoSampling = mode === 'prefilter' ? mode : 'linear';
		const texture = new kurot.Texture();
		texture.setBitmapData(data);
		const view = new kurot.Bitmap(texture);
		view.width = view.height = size;
		root.addChild(view);
		const stats = metrics(size);
		const bytes = new Uint8Array(size * size * 4);
		const images: string[] = [];
		for (let frame = 1; frame <= frames; frame++) {
			await seek(video, frame);
			kurot.BitmapData.invalidate(data);
			if (mode === 'mip-control') {
				mipControl(app.player.textureContext!, data);
			}
			render();
			gl.bindFramebuffer(gl.FRAMEBUFFER, null);
			gl.readPixels(0, 0, size, size, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
			if (screenshots) {
				images.push((gl.canvas as HTMLCanvasElement).toDataURL());
			}
			stats.add(bytes, frame, frame === 1);
		}
		results[mode] = { ...stats.result(), images };
		root.removeChild(view);
		data.$releaseTextureUpload();
	}
	video.removeAttribute('src');
	video.load();
	return results;
}
