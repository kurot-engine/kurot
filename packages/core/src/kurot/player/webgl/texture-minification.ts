import type { BitmapData } from '../../display/texture/BitmapData.js';
import { SYM_SMOOTHING, type GL } from './WebGLUtils.js';

interface Chain {
	filter: number;
	valid: boolean;
}

// Sampling belongs to the physical page. A replacement handle after context
// restoration starts without a chain, even if its BitmapData version is unchanged.
const chains = new WeakMap<WebGLTexture, Chain>();

export function smoothMinFilter(gl: GL, texture: WebGLTexture): number {
	return chains.get(texture)?.filter ?? gl.LINEAR;
}

export function invalidateChain(texture: WebGLTexture): void {
	const chain = chains.get(texture);
	if (chain) {
		chain.valid = false;
	}
}

function powerOfTwo(value: number): boolean {
	return value > 0 && (value & (value - 1)) === 0;
}

// Returns true only when this call submitted a new mip chain.
export function prepareMinification(gl: GL, webgl2: boolean, texture: WebGLTexture, data: BitmapData): boolean {
	const old = chains.get(texture);
	if (data.minification === 'linear' && !old) {
		return false;
	}
	const source = data.source;
	const image = source && !(source instanceof ArrayBuffer) ? source : undefined;
	const width = image instanceof HTMLImageElement ? image.naturalWidth : (image?.width ?? 0);
	const height = image instanceof HTMLImageElement ? image.naturalHeight : (image?.height ?? 0);
	const supported =
		width > 0 &&
		height > 0 &&
		!(source instanceof HTMLVideoElement) &&
		(webgl2 || (powerOfTwo(width) && powerOfTwo(height)));
	const filter =
		!supported || data.minification === 'linear'
			? gl.LINEAR
			: data.minification === 'trilinear'
				? gl.LINEAR_MIPMAP_LINEAR
				: gl.LINEAR_MIPMAP_NEAREST;
	const build = filter !== gl.LINEAR && !old?.valid;
	if (!build && filter === (old?.filter ?? gl.LINEAR)) {
		return false;
	}
	gl.bindTexture(gl.TEXTURE_2D, texture);
	if (build) {
		gl.generateMipmap(gl.TEXTURE_2D);
	}
	chains.set(texture, { filter, valid: build || !!old?.valid });
	const smooth = (texture as Record<string, unknown>)[SYM_SMOOTHING] !== false;
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, smooth ? filter : gl.NEAREST);
	return build;
}
