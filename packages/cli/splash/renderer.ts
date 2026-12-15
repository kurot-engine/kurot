import { fieldVertex, dotFragment, finishFragment } from './shaders.js';

const screenVertex = `#version 300 es
void main() {
	gl_Position = vec4(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0, 0., 1.);
}`;

export interface Renderer {
	resize(): void;
	draw(time: number, cycle: number): void;
}

export function drawStatic(canvas: HTMLCanvasElement, cloud: Float32Array): void {
	const ctx = canvas.getContext('2d');
	if (!ctx) {
		return;
	}
	canvas.width = canvas.height = 768;
	canvas.style.cssText = 'width:46vmin;height:46vmin;margin:auto';
	ctx.scale(3, 3);
	ctx.fillStyle = '#64cbff';
	for (let i = 0; i < cloud.length; i += 9) {
		if (cloud[i + 2] < 5) {
			ctx.globalAlpha = cloud[i + 3];
			ctx.fillRect(cloud[i], cloud[i + 1] + 12, 1, 1);
		}
	}
}

function program(gl: WebGL2RenderingContext, vertex: string, fragment: string) {
	const handle = gl.createProgram();
	for (const [type, code] of [
		[gl.VERTEX_SHADER, vertex],
		[gl.FRAGMENT_SHADER, fragment],
	] as const) {
		const shader = gl.createShader(type);
		if (!shader) {
			throw new Error('Shader unavailable');
		}
		gl.shaderSource(shader, code);
		gl.compileShader(shader);
		gl.attachShader(handle, shader);
		gl.deleteShader(shader);
	}
	gl.linkProgram(handle);
	if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
		throw new Error(gl.getProgramInfoLog(handle) ?? 'Could not link splash program');
	}
	const location = (name: string) => gl.getUniformLocation(handle, name);
	return {
		handle,
		screen: location('screen'),
		zoom: location('zoom'),
		time: location('time'),
		cycle: location('cycle'),
	};
}

/**
 * All objects belong to the short-lived splash context, independent of the Player.
 */
export function createRenderer(
	canvas: HTMLCanvasElement,
	gl: WebGL2RenderingContext,
	cloud: Float32Array,
): Renderer {
	const field = program(gl, fieldVertex, dotFragment);
	const post = program(gl, screenVertex, finishFragment);
	gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
	gl.bufferData(gl.ARRAY_BUFFER, cloud, gl.STATIC_DRAW);
	['pos', 'shape', 'rnd'].forEach((name, i) => {
		const index = gl.getAttribLocation(field.handle, name);
		gl.enableVertexAttribArray(index);
		gl.vertexAttribPointer(index, 3, gl.FLOAT, false, 36, i * 12);
	});
	const buffer = gl.createFramebuffer();
	gl.blendFunc(gl.ONE, gl.ONE);
	let texture: WebGLTexture | undefined;
	let zoom: number;

	function resize(): void {
		const scale = Math.min(Math.max(1.5, devicePixelRatio), 2, 1920 / Math.max(innerWidth, innerHeight));
		const width = (canvas.width = Math.max(1, Math.round(innerWidth * scale)));
		const height = (canvas.height = Math.max(1, Math.round(innerHeight * scale)));
		zoom = Math.min(width / 450, height / 556);
		gl.viewport(0, 0, width, height);
		if (texture) {
			gl.deleteTexture(texture);
		}
		texture = gl.createTexture();
		gl.bindTexture(gl.TEXTURE_2D, texture);
		const levels = Math.floor(Math.log2(Math.max(width, height))) + 1;
		gl.texStorage2D(gl.TEXTURE_2D, levels, gl.RGBA8, width, height);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
		gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
		gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
		if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
			throw new Error('Incomplete splash framebuffer');
		}
	}

	function use(pass: typeof field): void {
		gl.useProgram(pass.handle);
		gl.uniform2f(pass.screen, canvas.width, canvas.height);
		gl.uniform1f(pass.zoom, zoom);
	}

	function draw(time: number, cycle: number): void {
		use(field);
		gl.uniform1f(field.time, time);
		gl.uniform1f(field.cycle, cycle);
		gl.bindFramebuffer(gl.FRAMEBUFFER, buffer);
		gl.clear(gl.COLOR_BUFFER_BIT);
		gl.enable(gl.BLEND);
		gl.drawArrays(gl.POINTS, 0, cloud.length / 9);
		gl.disable(gl.BLEND);
		gl.bindFramebuffer(gl.FRAMEBUFFER, null);
		gl.generateMipmap(gl.TEXTURE_2D);
		use(post);
		gl.drawArrays(gl.TRIANGLES, 0, 3);
	}

	resize();
	return { draw, resize };
}
