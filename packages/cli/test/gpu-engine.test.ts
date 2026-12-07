import { access, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { createContext, disposeContext, runPipeline, type BuildContext } from '../src/core/pipeline.js';
import { compileEngine, compileSource, generateHtml, writeManifest } from '../src/core/plugins/index.js';
import { writeStageHtml } from '../src/core/plugins/generate-html.js';
import type { Project } from '../src/core/project.js';

const contexts: BuildContext[] = [];
const gpu = '@kurot/core/gpu';
const source = "export const load = () => import('@kurot/core/gpu');";
const ordinary = "import type { Page } from '@kurot/core/gpu'; export const name = '@kurot/core/gpu';";

afterEach(async () => {
	for (const ctx of contexts.splice(0)) {
		await disposeContext(ctx);
		await rm(ctx.project.root, { recursive: true, force: true });
	}
});

async function fixture(mode: Project['mode'], main: string, watch = false): Promise<BuildContext> {
	const root = await mkdtemp(join(tmpdir(), 'kurot-gpu-'));
	const srcDir = join(root, 'src');
	const entry = join(srcDir, 'Main.ts');
	const sdk = join(root, 'node_modules/@kurot/core');
	const ctx = createContext(
		{
			root,
			mode,
			srcDir,
			entry,
			resourceDir: join(root, 'resource'),
			outputDir: join(root, 'out'),
			enginePackages: ['@kurot/core'],
			customNamespaces: [],
			components: [],
			config: {
				target: 'html5',
				entry: 'src/Main.ts',
				output: { dir: 'out' },
				stage: { width: 320, height: 320, scaleMode: 'showAll', orientation: 'auto', frameRate: 30 },
			},
		},
		{ watch },
	);
	contexts.push(ctx);
	await mkdir(srcDir);
	await mkdir(sdk, { recursive: true });
	await writeFile(join(root, 'package.json'), '{"type":"module"}');
	await writeFile(entry, main);
	await writeFile(
		join(sdk, 'package.json'),
		JSON.stringify({
			type: 'module',
			exports: { '.': './core.js', './gpu': './gpu.js', './gpu/worker': './worker.js' },
		}),
	);
	await writeFile(join(sdk, 'core.js'), 'export class Texture {}');
	await writeFile(
		join(sdk, 'gpu.js'),
		`
		import { Texture } from './core.js';
		export const texture = new Texture();
		export const worker = new URL('./worker.js', import.meta.url);
	`,
	);
	await writeFile(join(sdk, 'worker.js'), 'self.postMessage(1)');
	return ctx;
}

async function build(ctx: BuildContext): Promise<void> {
	await runPipeline(ctx, [compileSource(), compileEngine(), generateHtml(), writeManifest()]);
}

function html(ctx: BuildContext): Promise<string> {
	return readFile(join(ctx.project.outputDir, 'index.html'), 'utf8');
}

describe('optional GPU module', () => {
	it.each(['development', 'release'] as const)(
		'shares Core identity and resolves a sibling worker in %s',
		async mode => {
			const ctx = await fixture(mode, source);
			await build(ctx);
			const { engine } = ctx.outputs;
			const url = (name: string): string => pathToFileURL(join(ctx.project.outputDir, engine[name])).href;
			const core = await import(url('@kurot/core'));
			const variant = await import(url(gpu));
			expect(variant.texture).toBeInstanceOf(core.Texture);
			expect(await readFile(variant.worker, 'utf8')).toContain('postMessage');
			expect(await html(ctx)).toContain(`"@kurot/core/gpu": "./${engine[gpu]}"`);
			if (mode === 'release') {
				expect(engine[gpu]).toMatch(/^js\/gpu-[a-f0-9]{16}\/kurot\.core\.gpu\.min_\w+\.js$/);
				const manifest = JSON.parse(await readFile(join(ctx.project.outputDir, 'manifest.json'), 'utf8'));
				expect(manifest.initial).toEqual(Object.values(engine));
				expect(manifest.assets).toContain(dirname(engine[gpu]) + '/worker.js');
				for (const file of manifest.assets) {
					await access(join(ctx.project.outputDir, file));
				}
				const original = engine[gpu];
				await writeFile(join(ctx.project.root, 'node_modules/@kurot/core/worker.js'), 'self.postMessage(2)');
				await compileEngine().apply(ctx);
				expect(dirname(ctx.outputs.engine[gpu])).not.toBe(dirname(original));
			}
		},
	);

	it('does not resolve GPU exports for type-only consumers or older SDKs', async () => {
		const ctx = await fixture('release', ordinary);
		await rm(join(ctx.project.root, 'node_modules/@kurot/core/worker.js'));
		await build(ctx);
		expect(Object.keys(ctx.outputs.engine)).toEqual(['@kurot/core']);
		expect(ctx.outputs.engine['@kurot/core']).toMatch(/^js\/kurot\.core\.min_/);
		expect(await readFile(join(ctx.project.outputDir, 'manifest.json'), 'utf8')).not.toContain('"assets"');
		await expect(access(join(ctx.project.outputDir, 'js/gpu'))).rejects.toThrow();
	});

	it('ignores a GPU tool outside the release graph', async () => {
		const ctx = await fixture('release', ordinary);
		await writeFile(join(ctx.project.srcDir, 'Inspect.ts'), source);
		await build(ctx);
		expect(await html(ctx)).not.toContain(gpu);
	});

	it('discovers GPU imports in namespace barrels and keeps their import map', async () => {
		const ctx = await fixture('release', ordinary);
		const entry = join(ctx.project.srcDir, 'Views.ts');
		await writeFile(entry, source);
		ctx.project.customNamespaces.push({ prefix: 'views', specifier: '#ns/views', entry });
		await build(ctx);
		expect(await html(ctx)).toContain(gpu);
		expect(await html(ctx)).toContain('#ns/views');
	});

	it('reports a missing SDK worker during the build', async () => {
		const ctx = await fixture('development', source);
		await rm(join(ctx.project.root, 'node_modules/@kurot/core/worker.js'));
		await expect(build(ctx)).rejects.toThrow(/@kurot\/core >= 3.7.0/);
	});

	it('keeps the working watch output when the new GPU dependency is unavailable', async () => {
		const ctx = await fixture('development', ordinary, true);
		await build(ctx);
		const before = await html(ctx);
		const entry = join(ctx.project.outputDir, ctx.outputs.entryScript!);
		const original = await readFile(entry, 'utf8');
		const worker = join(ctx.project.root, 'node_modules/@kurot/core/worker.js');
		await rm(worker);
		await writeFile(ctx.project.entry, source);
		await expect(ctx.outputs.sourceRebuilder!()).rejects.toThrow(/GPU worker/);
		expect(await html(ctx)).toBe(before);
		expect(await readFile(entry, 'utf8')).toBe(original);
		await writeFile(worker, 'self.postMessage(1)');
		await ctx.outputs.sourceRebuilder!();
		expect(await html(ctx)).toContain(gpu);
	});

	it('rejects a direct worker import into the page', async () => {
		const ctx = await fixture('release', "import '@kurot/core/gpu/worker';");
		await expect(build(ctx)).rejects.toThrow(/own realm/);
	});

	it('updates live imports in both directions and preserves edited stage settings', async () => {
		const ctx = await fixture('development', ordinary, true);
		await build(ctx);
		await writeStageHtml(ctx, { ...ctx.project.config.stage, width: 777 });
		await writeFile(ctx.project.entry, "import { texture } from '@kurot/core/gpu'; console.log(texture);");
		await ctx.outputs.sourceRebuilder!();
		expect(await html(ctx)).toContain(gpu);
		expect(await html(ctx)).toContain('data-content-width="777"');
		const files = [ctx.outputs.engine[gpu], ...ctx.outputs.engineAssets!];
		await writeFile(ctx.project.entry, ordinary);
		await ctx.outputs.sourceRebuilder!();
		expect(await html(ctx)).not.toContain(gpu);
		expect(await html(ctx)).toContain('data-content-width="777"');
		for (const file of files) {
			await expect(access(join(ctx.project.outputDir, file))).rejects.toThrow();
		}
	});
});
