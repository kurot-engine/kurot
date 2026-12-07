export interface GpuPage {
	file: string;
	width: number;
	height: number;
	block: 4 | 5 | 6;
	bytes: number;
	sha256: string;
}

export function astcFormat(page: GpuPage): number {
	const { width, height, block, bytes } = page;
	if (
		![4, 5, 6].includes(block) ||
		![width, height].every(n => Number.isInteger(n) && n > 0 && n <= 8192) ||
		width * height > 33554432 ||
		!Number.isInteger(bytes) ||
		bytes < 148 ||
		bytes > 64 * 1024 * 1024
	) {
		throw new Error('Invalid ASTC page descriptor');
	}
	return 0x93b0 + (block - 4) * 2;
}

/**
 * Only the single-level, premultiplied, linear UNORM profile written by Atlas is accepted.
 * Check sizes before passing any data to the Zstd allocator.
 */
export async function decodePage(buffer: ArrayBuffer, page: GpuPage): Promise<Uint8Array<ArrayBuffer>> {
	const { width, height, block } = page;
	const format = astcFormat(page);
	const bytes = new Uint8Array(buffer);
	const view = new DataView(buffer);
	const word = (at: number): number => view.getUint32(at, true);
	const size = (at: number): number => Number(view.getBigUint64(at, true));
	const offset = size(80);
	const length = size(88);
	const expected = Math.ceil(width / block) * Math.ceil(height / block) * 16;
	const header = [157 + (format - 0x93b0) * 2, 1, width, height, 0, 0, 1, 1, 2, 104, 44];
	if (
		buffer.byteLength !== page.bytes ||
		![171, 75, 84, 88, 32, 50, 48, 187, 13, 10, 26, 10].every((v, i) => bytes[i] === v) ||
		!header.every((v, i) => word(12 + i * 4) === v) ||
		size(64) !== 0 ||
		size(72) !== 0 ||
		offset < 148 ||
		offset + length !== bytes.length ||
		size(96) !== expected ||
		word(104) !== 44 ||
		word(108) !== 0 ||
		word(112) !== 0x00280002 ||
		word(116) !== 0x010101a2 ||
		word(120) !== (block - 1) * 257 ||
		word(124) !== 16 ||
		word(128) !== 0 ||
		word(132) !== 0x007f0000
	) {
		throw new Error('Unexpected KTX2 layout or alpha mode');
	}
	// A single frame with a bounded window and the exact declared output length.
	const flags = bytes[offset + 4];
	const single = !!(flags & 32);
	const field = flags >>> 6;
	const start = offset + (single ? 5 : 6);
	const declared =
		field === 3
			? size(start)
			: field === 2
				? word(start)
				: field === 1
					? view.getUint16(start, true) + 256
					: single
						? bytes[start]
						: 0;
	if (
		word(offset) !== 0xfd2fb528 ||
		(flags & 11) !== 0 ||
		declared !== expected ||
		(!single && bytes[offset + 5] > 120)
	) {
		throw new Error('Invalid Zstd frame size');
	}
	// Reject concatenated frames before the decoder can allocate another window.
	let pos = start + [1, 2, 4, 8][field];
	let last = false;
	while (!last && pos + 3 <= bytes.length) {
		const tag = bytes[pos] + 256 * bytes[pos + 1] + 65536 * bytes[pos + 2];
		last = !!(tag & 1);
		pos += 3 + ((tag & 6) === 2 ? 1 : tag >>> 3);
	}
	if (!last || pos + (flags & 4 ? 4 : 0) !== bytes.length) {
		throw new Error('Truncated or concatenated Zstd frame');
	}
	const { ZSTDDecoder } = await import('zstddec');
	const decoder = new ZSTDDecoder();
	await decoder.init();
	const out = decoder.decode(bytes.subarray(offset), expected);
	if (out.byteLength !== expected) {
		throw new Error('Incomplete ASTC blocks');
	}
	return out as Uint8Array<ArrayBuffer>;
}
