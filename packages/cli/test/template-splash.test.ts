import { afterEach, describe, expect, it, vi } from 'vitest';
import { showSplash } from '../splash/index.js';
import { createRenderer, drawStatic } from '../splash/renderer.js';

vi.mock('../splash/particles.js', () => ({ makeCloud: () => new Float32Array() }));
vi.mock('../splash/renderer.js', () => ({
	createRenderer: vi.fn(),
	drawStatic: vi.fn(),
}));

afterEach(() => {
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	vi.clearAllMocks();
});

function setup(reduced = false, webgl = true) {
	const draw = vi.fn<(time: number, cycle: number) => void>();
	const resize = vi.fn();
	vi.mocked(createRenderer).mockReturnValue({ draw, resize });
	const loseContext = vi.fn();
	const gl = { isContextLost: () => false, getExtension: () => ({ loseContext }) };
	const element = Object.assign(new EventTarget(), {
		getContext: vi.fn(() => webgl ? gl : null),
		remove: vi.fn(),
	});
	const page = Object.assign(new EventTarget(), { hidden: false, createElement: () => element });
	const motion = Object.assign(new EventTarget(), { matches: reduced });
	vi.stubGlobal('window', new EventTarget());
	vi.stubGlobal('document', page);
	vi.stubGlobal('matchMedia', () => motion);

	let id = 0;
	const frames = new Map<number, FrameRequestCallback>();
	vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
		frames.set(++id, callback);
		return id;
	});
	vi.stubGlobal('cancelAnimationFrame', (key: number) => frames.delete(key));

	let now = 0;
	const advance = (ms: number): void => {
		const until = now + ms;
		while (now <= until) {
			for (const [key, callback] of [...frames]) {
				frames.delete(key);
				callback(now);
			}
			now += 20;
		}
	};

	const splash = showSplash(document.createElement('canvas'));
	return { splash, draw, resize, advance, frames, element, page, motion, loseContext };
}

describe('game template startup animation', () => {
	it('plays one full sequence even if the game is ready immediately', async () => {
		const { splash, advance, frames, draw, element, loseContext, resize } = setup();
		const finished = splash.finish();
		advance(2900);
		expect(frames.size).toBe(1);
		expect(draw.mock.lastCall?.[0]).toBeLessThan(6.4);
		advance(160);
		await finished;
		expect(draw.mock.lastCall?.[0]).toBe(6.4);
		expect(frames.size).toBe(0);
		splash.dispose();
		window.dispatchEvent(new Event('resize'));
		expect(resize).not.toHaveBeenCalled();
		expect(element.remove).toHaveBeenCalledOnce();
		expect(loseContext).toHaveBeenCalledOnce();
	});

	it('holds the assembled bird while the ambient clock continues, then exits once', async () => {
		const { splash, advance, draw, frames } = setup();
		advance(2400);
		const held = draw.mock.lastCall;
		advance(4800);
		expect(draw.mock.lastCall?.[0]).toBeCloseTo(6.4 * 2 / 3);
		expect(draw.mock.lastCall?.[0]).toBe(held?.[0]);
		expect(draw.mock.lastCall?.[1]).not.toBe(held?.[1]);
		const finished = splash.finish();
		advance(880);
		expect(frames.size).toBe(1);
		advance(180);
		await finished;
		expect(frames.size).toBe(0);
		splash.dispose();
	});

	it('pauses while hidden and cancels queued work if loading fails', () => {
		const { splash, advance, page, frames, draw, resize } = setup();
		advance(320);
		const last = draw.mock.lastCall;
		page.hidden = true;
		page.dispatchEvent(new Event('visibilitychange'));
		advance(5000);
		expect(draw.mock.lastCall).toEqual(last);
		page.hidden = false;
		page.dispatchEvent(new Event('visibilitychange'));
		window.dispatchEvent(new Event('resize'));
		expect(resize).toHaveBeenCalledOnce();
		expect(frames.size).toBe(1);
		advance(0);
		expect(draw.mock.lastCall).toEqual(last);
		splash.dispose();
		expect(frames.size).toBe(0);
	});

	it.each([
		{ reduced: true, webgl: true },
		{ reduced: false, webgl: false },
	])('uses a static logo with no timer for $reduced reduced motion and WebGL 2 $webgl', async ({ reduced, webgl }) => {
		const { splash, frames, element } = setup(reduced, webgl);
		expect(element.getContext).toHaveBeenCalledTimes(reduced ? 0 : 1);
		expect(drawStatic).toHaveBeenCalledOnce();
		expect(frames.size).toBe(0);
		await splash.finish();
		splash.dispose();
	});

	it('unblocks the pending exit if its WebGL context is lost', async () => {
		const { splash, frames, element } = setup();
		const finished = splash.finish();
		element.dispatchEvent(new Event('webglcontextlost'));
		await finished;
		expect(frames.size).toBe(0);
		splash.dispose();
	});

	it('does not trap startup when a draw fails', async () => {
		vi.spyOn(console, 'warn').mockImplementation(() => {});
		const { splash, frames, advance, draw } = setup();
		draw.mockImplementationOnce(() => {
			throw new Error('driver error');
		});
		advance(0);
		expect(frames.size).toBe(0);
		await splash.finish();
		splash.dispose();
	});
});
