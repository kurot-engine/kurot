import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { beforeAll, expect, it } from 'vitest';
import { availablePort, createCliProject, startCli, stopCli, waitForJsonLine } from './cli-process-helpers.js';

let origin: string;

beforeAll(async () => {
	const root = await createCliProject();
	const port = await availablePort();
	origin = `http://127.0.0.1:${port}/resource/`;
	await fs.writeFile(path.join(root, 'resource/street.mp4'), '0123456789');
	await fs.writeFile(path.join(root, 'resource/icon.webm'), 'abcdefghij');
	await fs.writeFile(path.join(root, 'resource/empty.mp4'), '');
	await fs.writeFile(path.join(root, 'resource/long.mp4'), Buffer.alloc(1024 * 1024));
	const child = startCli(root, ['dev', '--port', String(port), '--diagnostics', 'jsonl']);
	const cleanup = async (): Promise<void> => {
		await stopCli(child);
		await fs.rm(root, { recursive: true, force: true });
	};
	try {
		await waitForJsonLine(child, event => event.type === 'server-ready');
		return cleanup;
	} catch (error) {
		await cleanup();
		throw error;
	}
}, 30_000);

it('answers a WebKit MP4 probe with exactly the requested two bytes', async () => {
	const response = await fetch(origin + 'street.mp4?v=42', { headers: { Range: 'bytes=0-1' } });
	expect(response.status).toBe(206);
	expect(response.headers.get('content-type')).toBe('video/mp4');
	expect(response.headers.get('accept-ranges')).toBe('bytes');
	expect(response.headers.get('content-range')).toBe('bytes 0-1/10');
	expect(response.headers.get('content-length')).toBe('2');
	expect(response.headers.get('cache-control')).toBe('no-store');
	expect(await response.text()).toBe('01');
});

it('reports the full WebM metadata on HEAD without a body, even with a Range header', async () => {
	const url = origin + 'icon.webm?v=release';
	const head = await fetch(url, { method: 'HEAD', headers: { Range: 'bytes=1-3' } });
	expect(head.status).toBe(200);
	expect(head.headers.get('content-type')).toBe('video/webm');
	expect(head.headers.get('content-length')).toBe('10');
	expect(head.headers.get('accept-ranges')).toBe('bytes');
	expect(head.headers.has('content-range')).toBe(false);
	expect(await head.text()).toBe('');
	const full = await fetch(url);
	expect(full.status).toBe(200);
	expect(full.headers.get('content-type')).toBe('video/webm');
	expect(await full.text()).toBe('abcdefghij');
});

it.each([
	['bytes=3-5', '3-5', 'def'],
	['bytes=7-', '7-9', 'hij'],
	['bytes=-3', '7-9', 'hij'],
	['bytes=6-100', '6-9', 'ghij'],
	['bytes=-99', '0-9', 'abcdefghij'],
	['Bytes=0-0', '0-0', 'a'],
])('streams the inclusive range %s', async (range, interval, body) => {
	const response = await fetch(origin + 'icon.webm', { headers: { Range: range } });
	expect(response.status).toBe(206);
	expect(response.headers.get('content-type')).toBe('video/webm');
	expect(response.headers.get('content-range')).toBe(`bytes ${interval}/10`);
	expect(response.headers.get('content-length')).toBe(String(body.length));
	expect(await response.text()).toBe(body);
});

it.each(['bytes=10-', 'bytes=999999999999999999999-', 'bytes=-0', 'bytes=7-3'])('rejects %s without a body', async range => {
	const response = await fetch(origin + 'street.mp4', { headers: { Range: range } });
	expect(response.status).toBe(416);
	expect(response.headers.get('content-range')).toBe('bytes */10');
	expect(await response.text()).toBe('');
});

it('distinguishes an empty file from a missing one', async () => {
	const url = origin + 'empty.mp4';
	const response = await fetch(url);
	expect(response.status).toBe(200);
	expect(response.headers.get('content-length')).toBe('0');
	expect(await response.text()).toBe('');
	const range = await fetch(url, { headers: { Range: 'bytes=0-' } });
	expect(range.status).toBe(416);
	expect(range.headers.get('content-range')).toBe('bytes */0');
	expect(await range.text()).toBe('');
	expect((await fetch(origin + 'missing.mp4', { method: 'HEAD' })).status).toBe(404);
});

it.each(['items=2-5', 'bytes=-', 'bytes=xyz', 'bytes=0-1,5-8'])('ignores unsupported Range %s', async range => {
	const response = await fetch(origin + 'street.mp4', { headers: { Range: range } });
	expect(response.status).toBe(200);
	expect(response.headers.has('content-range')).toBe(false);
	expect(await response.text()).toBe('0123456789');
});

it('can seek again after the browser cancels an open stream', async () => {
	const url = origin + 'long.mp4';
	const playing = await fetch(url, { headers: { Range: 'bytes=0-' } });
	await playing.body?.cancel();
	const seek = await fetch(url, { headers: { Range: 'bytes=-2' } });
	expect(seek.headers.get('content-range')).toBe('bytes 1048574-1048575/1048576');
	expect(new Uint8Array(await seek.arrayBuffer())).toEqual(new Uint8Array(2));
});
