// Original lossless RGBA reference. One source pixel per line, fractional
// translation, asymmetric silhouette, separated grey and alpha steps.
export function master(frame: number, size = 512): Uint8Array {
	const rgba = new Uint8Array(size * size * 4);
	const step = 512 / size;
	const offset = frame * 0.75;
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			let a = 0;
			let p = 0;
			for (let j = 0; j < step; j++) {
				for (let i = 0; i < step; i++) {
					const u = x * step + i;
					const v = y * step + j;
					let alpha = 0;
					let grey = 255;
					if (v >= 400 && v < 496) {
						alpha = [0, 1, 32, 64, 128, 192, 254, 255][u >> 6];
						grey = 169;
					} else if (v < 76 && u >= 32 && u < 224) {
						alpha = 255;
						grey = u < 128 ? 255 : 87;
					} else if (v >= 88 && v < 384 && u >= 16 && u < 496) {
						const line = u - v * 0.625 - offset;
						const distance = Math.abs(line - 12 * Math.round(line / 12));
						alpha = 255 * Math.max(0, 1 - distance);
						const radius = Math.hypot(u - 332 - offset, v - 220);
						if (radius < 108) {
							alpha = radius < 106 ? 128 : 235;
							grey = radius < 106 ? 64 : 255;
						}
					}
					a += alpha;
					p += grey * alpha;
				}
			}
			const index = (y * size + x) * 4;
			rgba[index] = rgba[index + 1] = rgba[index + 2] = a ? Math.round(p / a) : 0;
			rgba[index + 3] = Math.round(a / (step * step));
		}
	}
	return rgba;
}
