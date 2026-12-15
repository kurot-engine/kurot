/**
 * Build the mascot and wordmark in 256-unit logo space. Each particle contains
 * position/material, intensity/size/depth and three stable random seeds.
 */
export function makeCloud(): Float32Array {
	// Rasterize semantic regions once. A single byte per sample selects the material.
	const source = document.createElement('canvas');
	source.width = source.height = 768;
	const c = source.getContext('2d');
	if (!c) {
		throw new Error('Canvas 2D unavailable');
	}
	c.scale(3, 3);
	const body = new Path2D(`M92 78 C101 65 121 51 138 50 C144 42 160 29 170 36 Q177 40 172 48
    Q193 51 182 66 Q193 79 195 96 Q211 90 236 66 C253 51 266 86 240 109
    C258 118 240 136 224 140 Q230 150 214 155 Q203 160 191 152 Q186 164 169 154
    C145 178 101 181 73 157 Q62 156 53 148 Q46 137 57 135 Q51 133 53 125
    Q17 129 13 106 Q12 100 18 97 C-4 79 -2 49 16 55 C3 20 28 -6 45 30 Q68 63 92 78Z`);
	const wings = new Path2D(`M16 55 Q38 84 62 87 Q60 98 71 116 Q85 131 100 123
    C117 111 109 98 92 78 M62 87 Q66 82 71 81 M18 97 Q39 109 64 105 M53 125
    Q62 123 71 116 M57 135 Q74 136 82 125 M67 135 Q69 147 82 163
    M195 96 Q199 128 169 154 M191 152 L182 141 M191 129 Q202 140 224 140
    M195 121 Q221 123 240 109 M138 50 Q162 49 182 66 M172 48 L167 55`);
	c.lineJoin = c.lineCap = 'round';
	// Red-channel codes distinguish body, outline, eyes, beak and wordmark.
	const paint = (path: Path2D, material: number, width = 0): void => {
		c.fillStyle = c.strokeStyle = `rgb(${48 * (material + 1)},0,0)`;
		if (width) {
			c.lineWidth = width;
			c.stroke(path);
		} else {
			c.fill(path);
		}
	};
	paint(body, 0);
	paint(body, 1, 2.8);
	paint(wings, 1, 1.4);
	paint(
		new Path2D(
			'M128 81C135 67 146 79 139 88C134 97 124 90 128 81M179 92C184 77 191 94 186 101C182 107 176 100 179 92',
		),
		2,
	);
	paint(new Path2D('M143 96Q155 78 172 94Q177 98 162 110Q158 114 152 109Q141 99 143 96'), 3);
	// Rounded strokes follow the lettering on the original badge.
	paint(
		new Path2D(
			'M65 197L66 215M79 196L66 206L80 213M92 195V206C92 217 108 217 108 205V194M120 213V194H128C138 194 138 206 128 206H121M128 206L136 213M156 194A9 9.5 0 1 1 155.99 194M176 196L192 198M184 197L182 215',
		),
		4,
		8,
	);
	const mask = c.getImageData(0, 0, 768, 768).data;
	function part(x: number, y: number): number {
		const p = 4 * (((y * 3) | 0) * 768 + ((x * 3) | 0));
		return mask[p + 3] > 100 ? Math.round(mask[p] / 48) - 1 : -1;
	}
	const palette: number[] = [];
	let state = 16736;
	const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
	const jitter = () => rand() - 0.5;
	function add(x: number, y: number, type: number, energy: number, size: number, depth: number): void {
		palette.push(x, y, type, energy, size, depth, rand(), rand(), rand());
	}
	for (let j = 0; j < 125; ++j) {
		for (let i = 0; i < 173; ++i) {
			const x = (i + (j % 2) * 0.5 + 0.22 * jitter()) * 1.48;
			const y = (j + 0.22 * jitter()) * 1.43;
			const kind = part(x, y);
			if (kind < 0) {
				continue;
			}
			const z = Math.sqrt(Math.max(0, 1 - ((x - 133) / 65) ** 2 - ((y - 111) / 62) ** 2));
			const band = x < 92 ? y - 0.78 * x : x > 193 ? y + 0.68 * x - 236 : y - 50;
			const e = [
				0.16 + 0.32 * Math.exp(-Math.abs(band) / 44) + 0.15 * z,
				0.54 + 0.57 * rand(),
				1,
				1.08 - (y - 86) * 0.019,
			][kind];
			const size = [0.56 + 0.51 * e, 1.1, 1.34, 1.29][kind];
			add(x, y, kind, kind === 0 ? e * (0.53 + 0.83 * rand()) : e, size * (0.9 + 0.2 * rand()), z);
		}
	}
	// Densify contours, then add the lettering, highlights and two rain layers.
	for (let i = 0; i < 32000; ++i) {
		const x = rand() * 256,
			y = rand() * 180;
		if (part(x, y) === 1) {
			add(x + jitter(), y + jitter(), 1, 0.26 + rand() * 0.6, 0.3 + rand() * 0.5, 0.23);
		}
	}
	for (let y = 189; y < 220; y += 0.96) {
		for (let x = 60; x < 196; x += 0.96) {
			if (part(x, y) === 4) {
				add(x + 0.06 * jitter(), y + 0.06 * jitter(), 4, 1 - (y - 189) * 0.009, 0.82, 0);
			}
		}
	}
	for (const [x, y] of [
		[21, 19],
		[52, 124],
		[120, 56],
		[195, 108],
		[218, 112],
		[249, 70],
		[92, 166],
		[130, 84],
		[49, 89],
		[167, 35],
		[146, 161],
		[216, 156],
	]) {
		add(x, y, 8, 1, 1, 0);
	}
	for (let i = 0; i < 1180; ++i) {
		const x = jitter() * 1350,
			speed = Math.floor(rand() * 6) + 1;
		add(x, rand(), 6, 0.05 + rand() ** 3 * 0.64, 0.4 + speed * 0.096, speed);
	}
	for (let i = 0; i < 366; ++i) {
		const x = Math.round(jitter() * jitter() * 102) * 6.4;
		add(x, rand(), 7, 0.08 + rand() ** 2 * 0.68, 0.42 + rand() * 0.76, Math.floor(rand() * 3) + 1);
	}
	return new Float32Array(palette);
}
