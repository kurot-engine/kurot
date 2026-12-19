import * as fs from 'node:fs/promises';
import * as http from 'node:http';
import * as path from 'node:path';
import { pipeline } from 'node:stream/promises';
import { logger } from '../utils/logger.js';
import type { DevServerOptions } from './dev-server.js';
import type { Project } from './project.js';

const MIME_TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'application/javascript',
	'.mjs': 'application/javascript',
	'.map': 'application/json',
	'.css': 'text/css',
	'.json': 'application/json',
	'.png': 'image/png',
	'.ktx2': 'image/ktx2',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.gif': 'image/gif',
	'.svg': 'image/svg+xml',
	'.webp': 'image/webp',
	'.mp3': 'audio/mpeg',
	'.ogg': 'audio/ogg',
	'.wav': 'audio/wav',
	'.mp4': 'video/mp4',
	'.webm': 'video/webm',
	'.woff': 'font/woff',
	'.woff2': 'font/woff2',
	'.ttf': 'font/ttf',
};

/**
 * Serves static files from the project output directory.
 */
export async function startHttpServer(project: Project, options: DevServerOptions): Promise<http.Server> {
	const root = await fs.realpath(project.outputDir);
	const server = http.createServer(async (req, res) => {
		try {
			const pathname = decodeURIComponent((req.url ?? '/').split('?')[0]);
			if (!pathname.startsWith('/') || pathname.startsWith('//') || pathname.includes('\\') ||
				pathname.split('/').includes('..')) {
				res.writeHead(404);
				res.end('Not found');
				return;
			}
			const filePath = await fs.realpath(path.join(root, pathname === '/' ? 'index.html' : pathname));
			const relative = path.relative(root, filePath);
			if (relative === '..' || relative.startsWith('..' + path.sep) || path.isAbsolute(relative)) {
				res.writeHead(404);
				res.end('Not found');
				return;
			}
			await sendFile(req, res, filePath);
		} catch {
			// Seeking can cancel a transfer after the response has started.
			if (res.destroyed || res.headersSent) {
				res.destroy();
				return;
			}
			res.writeHead(404);
			res.end('Not found');
		}
	});

	server.listen(options.port, '127.0.0.1', () => {
		const url = `http://localhost:${options.port}`;

		logger.success(`Dev server running at ${url}`);
		logger.info('Watching for changes (refresh the browser to reload)...');
		options.onEvent?.({ type: 'server-ready', url });
	});

	return server;
}

async function sendFile(req: http.IncomingMessage, res: http.ServerResponse, filePath: string): Promise<void> {
	// The watcher can replace an asset while the browser is seeking. Size and
	// body must refer to the same open file.
	const file = await fs.open(filePath, 'r');
	try {
		const stat = await file.stat();
		if (!stat.isFile()) {
			res.writeHead(404);
			res.end('Not found');
			return;
		}
		const size = stat.size;
		res.setHeader('Content-Type', mimeType(filePath));
		res.setHeader('Cache-Control', 'no-store');
		res.setHeader('Accept-Ranges', 'bytes');
		const range = req.method === 'GET' && !req.headers['if-range'] ? byteRange(req.headers.range, size) : undefined;
		if (range && range.start > range.end) {
			res.writeHead(416, { 'Content-Range': `bytes */${size}`, 'Content-Length': 0 });
			res.end();
			return;
		}
		const length = range ? range.end - range.start + 1 : size;
		if (range) {
			res.setHeader('Content-Range', `bytes ${range.start}-${range.end}/${size}`);
		}
		res.writeHead(range ? 206 : 200, { 'Content-Length': length });
		if (req.method === 'HEAD' || !length) {
			res.end();
			return;
		}
		await pipeline(file.createReadStream({ ...range, autoClose: false }), res);
	} finally {
		await file.close();
	}
}

// Ignore unsupported units, malformed syntax and multipart requests. A
// recognized interval with no bytes left after clipping is unsatisfiable.
function byteRange(header: string | undefined, size: number): { start: number; end: number } | undefined {
	const match = /^bytes=(\d*)-(\d*)$/i.exec(header ?? '');
	if (!match || (!match[1] && !match[2])) {
		return;
	}
	const start = match[1] ? Number(match[1]) : Math.max(0, size - Number(match[2]));
	const end = match[1] && match[2] ? Math.min(size - 1, Number(match[2])) : size - 1;
	return { start, end };
}

/**
 * Selects the response content type from the file extension.
 */
function mimeType(filePath: string): string {
	return MIME_TYPES[path.extname(filePath).toLowerCase()] ?? 'application/octet-stream';
}
