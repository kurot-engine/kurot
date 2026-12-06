import { AtlasError } from '../AtlasError.js';
import type { AtlasImage } from '../AtlasTypes.js';
import { compress, type Compression } from './filter.js';
import { indexedRows, paletteFor, type Palette } from './palette.js';

export type PNGColorMode = 'auto' | 'indexed' | 'rgba';

export interface PNGEncodeOptions {
	/**
	 * By default auto compares complete files. Indexed rejects images with more than 256 exact RGBA values.
	 */
	readonly colorMode?: PNGColorMode;
	readonly compression?: Compression;
	/**
	 * In standard auto mode, allow a sampled size comparison on large images.
	 * Samples never change pixel values. Disable (default) to compare both complete files.
	 */
	readonly sampleColorMode?: boolean;
}

const crcTable = Uint32Array.from({ length: 256 }, (_, byte) => {
	let crc = byte;
	for (let bit = 0; bit < 8; bit++) {
		crc = (crc >>> 1) ^ (crc & 1 ? 0xedb88320 : 0);
	}
	return crc;
});

function png(image: AtlasImage, data: Uint8Array, palette?: Palette): Uint8Array {
	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, image.width);
	view.setUint32(4, image.height);
	header[8] = palette?.depth ?? 8;
	header[9] = palette ? 3 : 6;
	const chunks: [string, Uint8Array][] = [['IHDR', header]];
	if (palette) {
		chunks.push(['PLTE', palette.rgb]);
		if (palette.alpha.length) {
			chunks.push(['tRNS', palette.alpha]);
		}
	}
	chunks.push(['IDAT', data], ['IEND', new Uint8Array(0)]);

	const bytes = new Uint8Array(chunks.reduce((n, [, payload]) => n + 12 + payload.length, 8));
	bytes.set([137, 80, 78, 71, 13, 10, 26, 10]);
	const output = new DataView(bytes.buffer);
	let offset = 8;
	for (const [type, payload] of chunks) {
		output.setUint32(offset, payload.length);
		offset += 4;
		const start = offset;
		for (const char of type) {
			bytes[offset++] = char.charCodeAt(0);
		}
		bytes.set(payload, offset);
		offset += payload.length;
		let crc = 0xffffffff;
		for (let i = start; i < offset; i++) {
			crc = crcTable[(crc ^ bytes[i]!) & 255]! ^ (crc >>> 8);
		}
		output.setUint32(offset, crc ^ 0xffffffff);
		offset += 4;
	}
	return bytes;
}

function rgbaPNG(image: AtlasImage, compression: Compression): Uint8Array {
	const length = image.width * 4;
	const stride = length + 1;
	const rows = new Uint8Array(stride * image.height);
	for (let y = 0; y < image.height; y++) {
		rows.set(image.pixels.subarray(y * length, (y + 1) * length), y * stride + 1);
	}
	return png(image, compress(rows, stride, 4, compression));
}

/**
 * Compare four evenly spaced bands using the real row filters and Deflate.
 * The palette is paid once per file, so charge its exact overhead separately.
 * Require a clear margin. Sampling predicts size only, never palette eligibility.
 */
function preferIndexed(image: AtlasImage, rows: Uint8Array, stride: number, palette: Palette): boolean {
	const { width, height, pixels } = image;
	const bands = 4;
	const lines = Math.max(1, Math.floor(16384 / (bands * width)));
	const sampled = lines * bands;
	if (height < sampled * 8 || width > 8192) {
		return false;
	}

	const rgbaStride = width * 4 + 1;
	const rgba = new Uint8Array(sampled * rgbaStride);
	const indices = new Uint8Array(sampled * stride);
	for (let band = 0; band < bands; band++) {
		const first = Math.floor(((band + 0.5) * height) / bands - lines / 2);
		indices.set(rows.subarray(first * stride, (first + lines) * stride), band * lines * stride);
		for (let line = 0; line < lines; line++) {
			const start = (first + line) * width * 4;
			rgba.set(pixels.subarray(start, start + width * 4), (band * lines + line) * rgbaStride + 1);
		}
	}
	const indexedSize = compress(indices, stride, 1, 'standard').length;
	const rgbaSize = compress(rgba, rgbaStride, 4, 'standard').length;
	const overhead = 12 + palette.rgb.length + (palette.alpha.length ? 12 + palette.alpha.length : 0);
	// Sparse samples and near ties are poor predictors. Compare both complete files.
	return indexedSize >= 512 && (indexedSize + (overhead * sampled) / height) * 1.25 < rgbaSize;
}

/**
 * Portable, synchronous lossless encoding of straight-alpha RGBA8. No source
 * mutation, color reduction, metadata, Node APIs or canvas premultiplication.
 */
export function encodePNG(image: AtlasImage, options: PNGEncodeOptions = {}): Uint8Array {
	if (
		!Number.isSafeInteger(image.width) ||
		image.width < 1 ||
		!Number.isSafeInteger(image.height) ||
		image.height < 1 ||
		image.width * image.height > 67_108_864 ||
		!(image.pixels instanceof Uint8Array || image.pixels instanceof Uint8ClampedArray) ||
		image.pixels.length !== image.width * image.height * 4
	) {
		throw new AtlasError('invalid-input', 'Invalid RGBA image dimensions or pixels.');
	}
	const compression = options.compression ?? 'standard';
	if (!['fast', 'standard', 'best'].includes(compression)) {
		throw new AtlasError('invalid-options', 'Unknown compression level.');
	}
	if (options.sampleColorMode !== undefined && typeof options.sampleColorMode !== 'boolean') {
		throw new AtlasError('invalid-options', 'sampleColorMode must be a boolean.');
	}
	const mode = options.colorMode ?? 'auto';
	if (mode === 'rgba') {
		return rgbaPNG(image, compression);
	}
	if (mode !== 'auto' && mode !== 'indexed') {
		throw new AtlasError('invalid-options', 'Unknown PNG colorMode.');
	}
	const palette = paletteFor(image.pixels);
	if (!palette) {
		if (mode === 'indexed') {
			throw new AtlasError('palette-overflow', 'Lossless indexed PNG requires at most 256 distinct RGBA colors.');
		}
		return rgbaPNG(image, compression);
	}
	const stride = Math.ceil((image.width * palette.depth) / 8) + 1;
	const rows = indexedRows(image, palette, stride);
	// compress mutates its scratch rows, so sample before encoding the complete image.
	const indexedOnly =
		mode === 'indexed' ||
		(options.sampleColorMode && compression === 'standard' && preferIndexed(image, rows, stride, palette));
	const indexed = png(image, compress(rows, stride, 1, compression), palette);
	if (indexedOnly) {
		return indexed;
	}
	const rgba = rgbaPNG(image, compression);
	return indexed.length < rgba.length ? indexed : rgba;
}
