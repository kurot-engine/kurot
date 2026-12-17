import type { Player } from '@kurot/core';

/**
 * Observe actual Canvas text passes and WebGL calls in the fixture only.
 * Count each cleared text canvas once, even when a depth layer paints several glyphs.
 */
export function observeEffects(player: Player, gl?: WebGLRenderingContext | WebGL2RenderingContext | null) {
	const counters = { rasters: 0, titles: 0, uploads: 0, allocations: 0, deletions: 0, canvases: 0 };
	const contexts = new WeakSet<CanvasRenderingContext2D>();
	let titleScale = 0;
	const proto = CanvasRenderingContext2D.prototype;
	const fill = proto.fillText;
	const clear = proto.clearRect;
	const getContext = HTMLCanvasElement.prototype.getContext;
	HTMLCanvasElement.prototype.getContext = new Proxy(getContext, {
		apply(target, self, args) {
			if (args[0] === '2d' && self instanceof HTMLCanvasElement && !self.isConnected) {
				counters.canvases++;
			}
			return Reflect.apply(target, self, args);
		},
	});
	proto.clearRect = function (...args) {
		contexts.delete(this);
		clear.apply(this, args);
	};
	proto.fillText = function (...args) {
		if (!contexts.has(this)) {
			contexts.add(this);
			counters.rasters++;
			if (args[0] === 'HEIST') {
				counters.titles++;
				titleScale = this.getTransform().a;
			}
		}
		fill.apply(this, args);
	};
	if (gl) {
		const create = gl.createTexture.bind(gl);
		const remove = gl.deleteTexture.bind(gl);
		gl.createTexture = () => {
			counters.allocations++;
			return create();
		};
		gl.deleteTexture = texture => {
			counters.deletions++;
			remove(texture);
		};
		for (const name of ['texImage2D', 'texSubImage2D'] as const) {
			Object.defineProperty(gl, name, {
				value: new Proxy(gl[name], {
					apply(target, self, args) {
						counters.uploads++;
						return Reflect.apply(target, self, args);
					},
				}),
			});
		}
	}
	return {
		get titleScale(): number {
			return titleScale;
		},
		reset() {
			titleScale = 0;
			counters.rasters = counters.titles = counters.uploads = counters.allocations = counters.deletions = counters.canvases = 0;
		},
		read() {
			return { ...counters, draws: player.perf.drawCalls };
		},
	};
}
