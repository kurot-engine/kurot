import { makeCloud } from './particles.js';
import { createRenderer, drawStatic } from './renderer.js';

export interface Splash {
	finish(): Promise<void>;
	dispose(): void;
}

// The shader timeline spans 6.4 units. Hold the assembled mascot after two
// seconds, leaving one second for dispersal when the first game frame is ready.
const duration = 6.4;
const speed = duration / 3000;
const hold = 2000 * speed;

export function showSplash(canvas: HTMLCanvasElement): Splash {
	const listeners = new AbortController();
	const options = { signal: listeners.signal };
	let gl: WebGL2RenderingContext | null = null;
	let frame = 0;
	let ready = false;
	let done: () => void;
	const finished = new Promise<void>(resolve => {
		done = resolve;
	});

	function stop(): void {
		cancelAnimationFrame(frame);
		listeners.abort();
		done();
	}

	function dispose(): void {
		stop();
		canvas.remove();
		if (gl && !gl.isContextLost()) {
			gl.getExtension('WEBGL_lose_context')?.loseContext();
		}
	}

	function fail(error: unknown): void {
		console.warn('[Kurot] Splash unavailable', error);
		stop();
	}

	function start(): void {
		const motion = matchMedia('(prefers-reduced-motion: reduce)');
		const cloud = makeCloud();
		if (!motion.matches) {
			gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false });
		}
		if (!gl) {
			drawStatic(canvas, cloud);
			stop();
			return;
		}

		const renderer = createRenderer(canvas, gl, cloud);
		let last: number | undefined;
		let time = 0;
		let cycle = 0;
		function tick(now: number): void {
			const dt = last === undefined ? 0 : now - last;
			// Only the ambient animation continues while loading, at about 30 fps.
			if (!ready && time === hold && dt < 32) {
				frame = requestAnimationFrame(tick);
				return;
			}
			last = now;
			const delta = Math.max(0, Math.min(dt, 90)) * speed;
			cycle = (cycle + delta) % duration;
			time = Math.min(ready ? duration : hold, time + delta);
			try {
				renderer.draw(time, cycle);
			} catch (error) {
				fail(error);
				return;
			}
			if (time >= duration) {
				stop();
				return;
			}
			frame = requestAnimationFrame(tick);
		}

		function sync(): void {
			cancelAnimationFrame(frame);
			last = undefined;
			if (motion.matches) {
				stop();
			} else if (!document.hidden) {
				frame = requestAnimationFrame(tick);
			}
		}

		canvas.addEventListener('webglcontextlost', stop, options);
		window.addEventListener(
			'resize',
			() => {
				try {
					renderer.resize();
					sync();
				} catch (error) {
					fail(error);
				}
			},
			options,
		);
		document.addEventListener('visibilitychange', sync, options);
		motion.addEventListener('change', sync, options);
		sync();
	}

	try {
		start();
	} catch (error) {
		// An optional visual must never block the scene, including on driver failures.
		fail(error);
	}
	return {
		finish() {
			ready = true;
			return finished;
		},
		dispose,
	};
}
