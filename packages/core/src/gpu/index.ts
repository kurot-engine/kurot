import { BitmapData, CompressedTextureData } from '../kurot/display/texture/BitmapData.js';
import { Texture } from '../kurot/display/texture/Texture.js';
import type { WebGLRenderContext } from '../kurot/player/webgl/WebGLRenderContext.js';
import { astcFormat, decodePage, type GpuPage } from './ktx.js';

export type { GpuPage } from './ktx.js';
export { decodePage } from './ktx.js';

/**
 * One queue per player bounds in-flight downloads and decoded blocks. Call dispose
 * on shutdown. Returned textures own their blocks for context restoration.
 */
export class GpuTextureLoader {
	private worker?: Worker;
	private rejectPending?: (error: Error) => void;
	private tail: Promise<void> = Promise.resolve();
	private closed = false;

	public constructor(
		private readonly context: WebGLRenderContext | undefined,
		private readonly makeWorker: (() => Worker) | false = () =>
			new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }),
	) {}

	public supports(page: GpuPage): boolean {
		const context = this.context;
		return (
			!!context &&
			!context.contextLost &&
			!!context.gl.getExtension('WEBGL_compressed_texture_astc') &&
			Math.max(page.width, page.height) <= context.maxTextureSize &&
			Array.from(context.gl.getParameter(context.gl.COMPRESSED_TEXTURE_FORMATS) as Uint32Array).includes(
				astcFormat(page),
			)
		);
	}

	/**
	 * Unsupported devices skip the download. Callers can fall back to the PNG on
	 * rejection, including an upload failure detected during eager registration.
	 */
	public load(
		page: GpuPage,
		read: (file: string) => Promise<ArrayBuffer>,
		signal?: AbortSignal,
	): Promise<Texture | undefined> {
		const run = this.tail.then(async () => {
			signal?.throwIfAborted();
			if (this.closed || !this.supports(page)) {
				return undefined;
			}
			const buffer = await read(page.file);
			signal?.throwIfAborted();
			if (buffer.byteLength !== page.bytes) {
				throw new Error('GPU page size mismatch');
			}
			const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', buffer));
			if (Array.from(hash, v => v.toString(16).padStart(2, '0')).join('') !== page.sha256) {
				throw new Error('GPU page digest mismatch');
			}
			if (this.closed) {
				return undefined;
			}
			const blocks = await this.decode(buffer, page);
			signal?.throwIfAborted();
			if (this.closed || !this.context) {
				return undefined;
			}
			const data = new BitmapData(blocks.buffer);
			data.width = page.width;
			data.height = page.height;
			data.premultipliedAlpha = true;
			const level = new CompressedTextureData();
			level.width = data.width;
			level.height = data.height;
			level.glInternalFormat = astcFormat(page);
			level.byteArray = blocks;
			data.setCompressed2dTextureData([level]);
			try {
				if (!this.context.getWebGLTexture(data)) {
					throw new Error('GPU page upload failed');
				}
				const texture = new Texture();
				texture.setBitmapData(data);
				return texture;
			} catch (error) {
				data.dispose();
				throw error;
			}
		});
		this.tail = run.then(
			() => undefined,
			() => undefined,
		);
		return run;
	}

	public dispose(): void {
		this.closed = true;
		this.rejectPending?.(new Error('GPU loader disposed'));
		this.worker?.terminate();
		this.worker = undefined;
	}

	private async decode(buffer: ArrayBuffer, page: GpuPage): Promise<Uint8Array<ArrayBuffer>> {
		if (!this.makeWorker) {
			return decodePage(buffer, page);
		}
		const worker = (this.worker ??= this.makeWorker());
		try {
			return await new Promise<Uint8Array<ArrayBuffer>>((resolve, reject) => {
				this.rejectPending = reject;
				worker.onmessage = ({ data }): void => {
					if (data instanceof Uint8Array) {
						resolve(data as Uint8Array<ArrayBuffer>);
					} else {
						reject(new Error(String(data)));
					}
				};
				worker.onerror = event => reject(new Error(event.message));
				worker.onmessageerror = () => reject(new Error('Invalid GPU worker response'));
				worker.postMessage({ buffer, page }, [buffer]);
			});
		} catch (error) {
			worker.terminate();
			this.worker = undefined;
			throw error;
		} finally {
			this.rejectPending = undefined;
			worker.onmessage = worker.onerror = worker.onmessageerror = null;
		}
	}
}
