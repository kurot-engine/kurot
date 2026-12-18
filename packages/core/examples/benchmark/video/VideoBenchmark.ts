import type { BitmapData, WebGLRenderContext } from '../../../src/index.js';
import type {} from '../../visual-regression/FilterHarness.js';

type Mode = 'linear' | 'prefilter' | 'mip-control';

interface Timer {
	TIME_ELAPSED_EXT: number;
	GPU_DISJOINT_EXT: number;
}

function distribution(times: number[]) {
	times.sort((a, b) => a - b);
	const rank = (p: number): number => times[Math.ceil(times.length * p) - 1];
	return times.length ? {
		samples: times.length, p50: rank(0.5), p95: rank(0.95), p99: rank(0.99),
		over50: times.filter(t => t > 50).length,
	} : undefined;
}

// A separate experiment with an exclusively owned, isolated POT frame.
// Never change the filter on a production video or any shared atlas.
export function mipControl(ctx: WebGLRenderContext, data: BitmapData): void {
	const v = data.source;
	if (!(v instanceof HTMLVideoElement) || v.videoWidth !== 512 || v.videoHeight !== 512) {
		throw new Error('Only the 512x512 standalone fixture can use the mip control');
	}
	const gl = ctx.gl;
	gl.bindTexture(gl.TEXTURE_2D, ctx.getWebGLTexture(data)!);
	gl.generateMipmap(gl.TEXTURE_2D);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
}

function quality(video: HTMLVideoElement) {
	const q = video.getVideoPlaybackQuality?.();
	return q && { total: q.totalVideoFrames, dropped: q.droppedVideoFrames };
}

function delta(video: HTMLVideoElement, start: ReturnType<typeof quality>) {
	const end = quality(video);
	if (!start || !end || start.total >= end.total || start.dropped > end.dropped) {
		return undefined;
	}
	const total = end.total - start.total;
	const dropped = end.dropped - start.dropped;
	return { total, dropped, ratio: dropped / total };
}

/**
 * Run in the WebGL 2 filter harness. Each invocation owns its players,
 * uploads and queries. GPU time covers the whole submission on update frames.
 */
export async function measure(
	mode: Mode, size: 512 | 256 | 128, independent = false, warmup = 10, seconds = 60, clientClip?: string,
): Promise<Record<string, unknown>> {
	const { app, kurot, root, gl, render } = window.filterHarness;
	const ctx = app.player.textureContext!;
	if (!(gl instanceof WebGL2RenderingContext) || (mode === 'mip-control' && clientClip)) {
		throw new Error('Requires WebGL 2 and an isolated test source');
	}
	app.player.updateStageSize(900, 750, 900, 750);
	const timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null;
	const pending: WebGLQuery[] = [];
	const gpu: number[] = [];
	const cpu: number[] = [];
	const idle: number[] = [];
	const intervals: number[] = [];
	const sources = Array.from({ length: independent ? 30 : 1 }, () => {
		const video = document.createElement('video');
		video.loop = video.muted = video.playsInline = true;
		video.src = clientClip ?? './video/lines-' + size + '.webm';
		const data = new kurot.BitmapData(video);
		data.width = data.height = size;
		data.videoSampling = mode === 'prefilter' ? mode : 'linear';
		const texture = new kurot.Texture();
		texture.setBitmapData(data);
		let callback = 0;
		const update = (): void => {
			kurot.BitmapData.invalidate(data);
			callback = video.requestVideoFrameCallback(update);
		};
		callback = video.requestVideoFrameCallback(update);
		return { video, data, texture, last: -1, close(): void {
			video.cancelVideoFrameCallback(callback);
			video.pause();
			texture.dispose();
			video.removeAttribute('src');
			video.load();
		} };
	});
	const tiles = Array.from({ length: 30 }, (_, i) => {
		const tile = new kurot.Bitmap(sources[i % sources.length].texture);
		tile.x = (i % 6) * 150 + 8;
		tile.width = tile.height = 134;
		root.addChild(tile);
		return tile;
	});
	const tick = (): Promise<number> => new Promise(resolve => requestAnimationFrame(resolve));
	let mipBuilds = 0;
	let updates = 0;
	let disjoint = 0;
	try {
		await Promise.all(sources.map(s => s.video.play()));
		const begin = await tick();
		let previous = 0;
		let start = begin;
		let uploads = 0;
		let passes = 0;
		let failures = 0;
		let before: ReturnType<typeof quality>[] = [];
		do {
			const time = await tick();
			const active = time - begin >= warmup * 1000;
			if (active && !previous) {
				start = time;
				uploads = ctx.textureUploads;
				passes = ctx.videoTextures?.passes ?? 0;
				failures = ctx.videoTextures?.failures ?? 0;
				before = sources.map(s => quality(s.video));
			}
			if (active && previous) {
				intervals.push(time - previous);
			}
			if (active) {
				previous = time;
			}
			if (timer && pending.length) {
				if (gl.getParameter(timer.GPU_DISJOINT_EXT)) {
					disjoint++;
					for (const q of pending.splice(0)) {
						gl.deleteQuery(q);
					}
				}
				while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
					const q = pending.shift()!;
					gpu.push(gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6);
					gl.deleteQuery(q);
				}
			}
			tiles.forEach((tile, i) => {
				tile.y = Math.floor(i / 6) * 150 + (Math.floor((time - begin) / 16.667) % 16);
			});
			const fresh = sources.some(s => s.last !== s.data.contentVersion);
			const query = timer && active && fresh && pending.length < 16 ? gl.createQuery() : undefined;
			if (query && timer) {
				gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
			}
			const t = performance.now();
			for (const s of sources) {
				if (s.last !== s.data.contentVersion) {
					s.last = s.data.contentVersion;
					if (mode === 'mip-control') {
						mipControl(ctx, s.data);
						mipBuilds += Number(active);
					}
					updates += Number(active);
				}
			}
			render();
			if (active) {
				(fresh ? cpu : idle).push(performance.now() - t);
			}
			if (query && timer) {
				gl.endQuery(timer.TIME_ELAPSED_EXT);
				pending.push(query);
			}
		} while (previous - start < seconds * 1000);
		return {
			mode, size, independent, warmup, seconds, clientClip, updates, mipBuilds, disjoint,
			uploads: ctx.textureUploads - uploads, passes: (ctx.videoTextures?.passes ?? 0) - passes,
			failures: (ctx.videoTextures?.failures ?? 0) - failures,
			frame: distribution(intervals), submit: distribution(cpu), repeated: distribution(idle), gpu: distribution(gpu),
			sources: sources.map((s, i) => delta(s.video, before[i])),
			backing: [gl.drawingBufferWidth, gl.drawingBufferHeight], dpr: devicePixelRatio,
		};
	} finally {
		for (const q of pending) {
			gl.deleteQuery(q);
		}
		root.removeChildren();
		for (const source of sources) {
			source.close();
		}
	}
}
