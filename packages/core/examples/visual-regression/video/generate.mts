// Run with Node 22 and ffmpeg + libvpx from this directory. No client assets.
import { spawnSync } from 'node:child_process';
import { master } from './master.ts';

for (const size of [512, 256, 128]) {
	const frames: Uint8Array[] = [];
	for (let i = 0; i < 30; i++) {
		frames.push(master(i, size));
	}
	const result = spawnSync('ffmpeg', [
		'-hide_banner', '-loglevel', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgba',
		'-s', size + 'x' + size, '-framerate', '30', '-i', 'pipe:0', '-pix_fmt', 'yuva420p',
		'-c:v', 'libvpx-vp9', '-lossless', '1', '-g', '10', '-threads', '2', '-auto-alt-ref', '0',
		'lines-' + size + '.webm',
	], { input: Buffer.concat(frames) });
	if (result.status !== 0) {
		throw new Error(String(result.stderr));
	}
}
