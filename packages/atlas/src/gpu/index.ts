import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { astcBytes, type AstcBlock, type GpuPage } from '../gpu.js';

export interface GpuEncodeOptions {
	/**
	 * Path to the native encode example built from the bundled crate.
	 */
	encoder: string;
	/**
	 * Basename recorded in the runtime descriptor.
	 */
	file: string;
	block?: AstcBlock;
	preview?: boolean;
	signal?: AbortSignal;
}

export interface EncodedGpuPage {
	page: GpuPage;
	ktx: Uint8Array;
	residentBytes: number;
	/**
	 * Decoded premultiplied RGBA8 in original row order.
	 */
	preview?: Uint8Array;
}

/**
 * Node build adapter for the same offline encoder used by the desktop editor.
 * The caller owns publication of the returned bytes alongside the original PNG.
 */
export async function encodeGpuPage(png: Uint8Array, options: GpuEncodeOptions): Promise<EncodedGpuPage> {
	const { encoder, file, block = 4, signal } = options;
	if (!/^[^/\\?#%:\x00-\x1f]+\.ktx2$/u.test(file) || ![4, 5, 6].includes(block)) {
		throw new RangeError('Invalid GPU page filename or block size');
	}
	signal?.throwIfAborted();
	const dir = await mkdtemp(join(tmpdir(), 'kurot-astc-'));
	try {
		const input = join(dir, 'source.png');
		const output = join(dir, 'page.ktx2');
		const raw = join(dir, 'preview.rgba');
		await writeFile(input, png, { signal });
		const args = [input, String(block), output];
		if (options.preview) {
			args.push(raw);
		}
		await promisify(execFile)(encoder, args, { signal });
		const ktx = await readFile(output);
		const width = ktx.readUInt32LE(20);
		const height = ktx.readUInt32LE(24);
		const residentBytes = astcBytes(width, height, block);
		const sha256 = createHash('sha256').update(ktx).digest('hex');
		const preview = options.preview ? await readFile(raw) : undefined;
		if (ktx.readBigUInt64LE(96) !== BigInt(residentBytes) || (preview && preview.length !== width * height * 4)) {
			throw new Error('Unexpected native encoder output size');
		}
		return {
			page: { file, width, height, block, bytes: ktx.length, sha256 },
			ktx,
			residentBytes,
			...(preview ? { preview } : {}),
		};
	} finally {
		await rm(dir, { recursive: true, force: true });
	}
}
