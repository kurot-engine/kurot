import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const stage = new EventTarget();
const destroy = vi.fn();
const start = vi.fn();
const animate = vi.fn();
const clear = vi.fn();
const progress = vi.fn();
const remove = vi.fn();
const attach = vi.fn();
const translate = vi.fn();
const group = vi.fn<() => Promise<void>>();

vi.mock('@kurot/core', () => ({
	createPlayer: () => ({ stage, start, destroy }),
	Event: { ENTER_FRAME: 'frame', COMPLETE: 'complete' },
	IOErrorEvent: { IO_ERROR: 'error' },
	TextField: {},
	resolveResourceUrl: (url: URL) => url.href,
	resource: {
		loadConfig: async () => {},
		hasGroup: () => true,
		loadGroup: (_name: string, _priority: number, report: (loaded: number, total: number) => void) => {
			report(2, 3);
			return group();
		},
		get: () => undefined,
	},
}));

vi.mock('@kurot/ui', () => ({
	UILayer: class {
		addChild = attach;
	},
	Button: class {},
	Label: class {},
	Rect: class {},
	Theme: class {
		once(type: string, listener: () => void): void {
			if (type === 'complete') {
				queueMicrotask(listener);
			}
		}
		removeEventListener(): void {}
	},
}));
vi.mock('@kurot/game', () => ({
	Tween: { get: () => ({ to: animate, wait: vi.fn(), call: vi.fn() }) },
}));
vi.mock('@/LifecycleHandler', () => ({ LifecycleHandler: { init: vi.fn(), clear } }));
vi.mock('@/StyleManager', () => ({ StyleManager: { init: vi.fn(), fontFamily: 'test' } }));
vi.mock('@/LocaleManager', () => ({ LocaleManager: { init: translate, getString: (key: string) => key } }));
vi.mock('@/Preloader', () => ({
	Preloader: class {
		init = vi.fn();
		updateProgress = vi.fn();
		updateText = vi.fn();
		onProgress = progress;
		destroy = remove;
	},
}));

function deferred(): { promise: Promise<void>; resolve: () => void } {
	let resolve!: () => void;
	const promise = new Promise<void>(done => {
		resolve = done;
	});
	return { promise, resolve };
}

beforeEach(() => {
	class Canvas {}
	vi.stubGlobal('HTMLCanvasElement', Canvas);
	vi.stubGlobal('document', { baseURI: 'https://game.test/', getElementById: () => new Canvas() });
	vi.stubGlobal('window', { location: { search: '' } });
});

afterEach(() => {
	vi.unstubAllGlobals();
	vi.clearAllMocks();
});

describe('game template Preloader handoff', () => {
	it('reveals resource progress after the first Player frame while loading continues', async () => {
		const { prepareGame } = await import('../templates/game/src/Main.js');
		const resources = deferred();
		group.mockReturnValueOnce(resources.promise);
		const reveal = vi.fn(async () => {});
		const startup = prepareGame(reveal);
		await vi.waitFor(() => expect(progress).toHaveBeenCalledWith(2, 3));
		expect(attach).toHaveBeenCalledWith(expect.objectContaining({ onProgress: progress }));
		expect(start).toHaveBeenCalledOnce();
		expect(reveal).not.toHaveBeenCalled();
		stage.dispatchEvent(new Event('frame'));
		stage.dispatchEvent(new Event('frame'));
		await Promise.resolve();
		expect(reveal).toHaveBeenCalledOnce();
		expect(remove).not.toHaveBeenCalled();
		expect(animate).not.toHaveBeenCalled();
		resources.resolve();
		await startup;
		expect(translate).toHaveBeenCalledBefore(remove);
		expect(remove).toHaveBeenCalledOnce();
		expect(animate).toHaveBeenCalled();
	});

	it('removes the Preloader behind the splash and delays the tween on fast loads', async () => {
		const { prepareGame } = await import('../templates/game/src/Main.js');
		group.mockResolvedValueOnce();
		const exit = deferred();
		const reveal = vi.fn(() => exit.promise);
		const startup = prepareGame(reveal);
		await vi.waitFor(() => expect(remove).toHaveBeenCalledOnce());
		stage.dispatchEvent(new Event('frame'));
		await Promise.resolve();
		expect(reveal).toHaveBeenCalledOnce();
		expect(animate).not.toHaveBeenCalled();
		exit.resolve();
		await startup;
		expect(animate).toHaveBeenCalled();
	});

	it('cleans up on a load error before the first frame without revealing a dead Player', async () => {
		const { prepareGame } = await import('../templates/game/src/Main.js');
		group.mockRejectedValueOnce(new Error('preload failed'));
		const reveal = vi.fn(async () => {});
		await expect(prepareGame(reveal)).rejects.toThrow('preload failed');
		stage.dispatchEvent(new Event('frame'));
		await Promise.resolve();
		expect(reveal).not.toHaveBeenCalled();
		expect(remove).toHaveBeenCalledOnce();
		expect(destroy).toHaveBeenCalledOnce();
		expect(clear).toHaveBeenCalledOnce();
		expect(animate).not.toHaveBeenCalled();
	});
});
