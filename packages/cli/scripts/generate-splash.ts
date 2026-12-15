import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';

const template = new URL('../templates/game/template/web/index.html', import.meta.url);
const start = '// Begin generated splash';
const end = '// End generated splash';
const html = await readFile(template, 'utf8');
const from = html.indexOf('\n', html.indexOf(start));
const to = html.indexOf(end);
if (!html.includes(start) || from < 0 || to < from) {
	throw new Error('Missing splash markers in the game template');
}

// Scope the renderer to the page module and let the game import start independently.
// A scaffold needs neither a separate network request nor a project build plugin.
const bundle = await build({
	entryPoints: [fileURLToPath(new URL('../splash/index.ts', import.meta.url))],
	bundle: true,
	platform: 'browser',
	target: 'es2022',
	format: 'iife',
	globalName: 'KurotSplash',
	minify: true,
	write: false,
});
const output = html.slice(0, from) + '\n\t\t' + bundle.outputFiles[0].text + '\t\t' + html.slice(to);
if (process.argv.includes('--check')) {
	if (html !== output) {
		throw new Error('Stale game splash. Run pnpm generate:splash in packages/cli.');
	}
} else {
	await writeFile(template, output);
}
