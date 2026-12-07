import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { basename, extname, resolve, sep } from 'node:path';
import { chromium } from 'playwright';

const release = (await readdir('bin-release/web')).sort().at(-1);
const types = {
	'.html': 'text/html',
	'.js': 'application/javascript',
	'.json': 'application/json',
	'.png': 'image/png',
	'.ktx2': 'image/ktx2',
};
const browser = await chromium.launch({
	args: process.platform === 'darwin' ? ['--use-angle=metal', '--ignore-gpu-blocklist'] : [],
});

try {
	for (const dir of ['bin-debug', 'bin-release/web/' + release]) {
		await checkBuild(resolve(dir));
	}
} finally {
	await browser.close();
}

async function checkBuild(root) {
	// Serve below a prefix to catch accidental site-root URLs.
	const server = createServer(async (req, res) => {
		try {
			const url = new URL(req.url, 'http://localhost');
			const file = resolve(root, url.pathname.slice('/demo/'.length) || 'index.html');
			if (!url.pathname.startsWith('/demo/') || !file.startsWith(root + sep)) {
				throw new Error('Outside example');
			}
			const bytes = await readFile(file);
			res.writeHead(200, { 'Content-Type': types[extname(file)] });
			res.end(bytes);
		} catch {
			res.writeHead(404).end();
		}
	});
	await new Promise(done => server.listen(0, '127.0.0.1', done));
	try {
		const url = 'http://127.0.0.1:' + server.address().port + '/demo/';
		const version = root.endsWith('bin-debug') ? null : basename(root);
		const original = await checkPage(url, 'png', version);
		assert.ok(new Set(original).size > 16, 'The reference frame must contain the logo');
		for (const mode of ['unsupported', 'astc', 'corrupt', 'blocked-worker']) {
			const rendered = await checkPage(url, mode, version);
			const difference =
				original.reduce((sum, value, i) => sum + Math.abs(value - rendered[i]), 0) / original.length;
			assert.ok(difference <= (mode === 'astc' ? 6 : 0), mode + ' image error ' + difference);
		}
	} finally {
		server.close();
	}
}

async function checkPage(url, mode, version) {
	const page = await browser.newPage({ viewport: { width: 320, height: 320 } });
	const requests = [];
	const errors = [];
	page.on('request', request => requests.push(new URL(request.url())));
	page.on('pageerror', error => errors.push(String(error)));
	await page.addInitScript(disabled => {
		for (const gl of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype]) {
			const extension = gl.getExtension;
			const upload = gl.compressedTexImage2D;
			gl.getExtension = function (name) {
				return disabled && name === 'WEBGL_compressed_texture_astc' ? null : extension.call(this, name);
			};
			gl.compressedTexImage2D = function (...args) {
				window.uploads = (window.uploads ?? 0) + 1;
				return upload.apply(this, args);
			};
		}
	}, mode === 'unsupported');
	if (mode === 'blocked-worker') {
		await page.route('**/worker.js', route => route.abort());
	}
	if (mode === 'corrupt') {
		await page.route(/logo\.ktx2/, async route => {
			const response = await route.fetch();
			const body = await response.body();
			body[body.length - 1] ^= 1;
			await route.fulfill({ response, body });
		});
	}
	try {
		await page.goto(url + (mode === 'png' ? '?png' : ''));
		await page.waitForFunction(
			() => ['PNG', 'ASTC'].includes(document.querySelector('output')?.textContent),
			undefined,
			{ timeout: 10000 },
		);
		const astc = mode === 'astc';
		const count = suffix => requests.filter(u => u.pathname.endsWith(suffix)).length;
		assert.equal(await page.locator('output').innerText(), astc ? 'ASTC' : 'PNG');
		assert.equal(await page.evaluate(() => window.uploads ?? 0), Number(astc));
		assert.equal(count('/worker.js'), Number(astc || mode === 'blocked-worker'));
		assert.equal(count('/logo.ktx2'), Number(astc || mode === 'corrupt' || mode === 'blocked-worker'));
		assert.equal(count('/logo.png'), Number(!astc));
		assert.equal(
			await page.evaluate(() => document.querySelector('meta[name="kurot-resource-version"]')?.content ?? null),
			version,
		);
		for (const request of requests.filter(u => u.pathname.includes('/resource/'))) {
			assert.equal(request.searchParams.get('v'), version);
		}
		assert.deepEqual(errors, []);
		// Compare the composited frame after the player has drawn it. WebGL
		// may discard its back buffer before a later readPixels call.
		await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
		const image = await page.screenshot({ clip: { x: 32, y: 32, width: 256, height: 256 } });
		console.log(version ?? 'development', mode, 'OK');
		return await page.evaluate(async base64 => {
			const img = new Image();
			img.src = 'data:image/png;base64,' + base64;
			await img.decode();
			const canvas = document.createElement('canvas');
			canvas.width = canvas.height = 64;
			const context = canvas.getContext('2d');
			context.drawImage(img, 0, 0, 64, 64);
			return Array.from(context.getImageData(0, 0, 64, 64).data);
		}, image.toString('base64'));
	} finally {
		await page.close();
	}
}
