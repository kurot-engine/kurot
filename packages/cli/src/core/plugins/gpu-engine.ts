import { createHash } from 'node:crypto';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as esbuild from 'esbuild';
import { BuildError } from '../errors.js';
import type { Project } from '../project.js';

export interface EngineBundle {
	entries: Record<string, string>;
	assets: string[];
}

export const CORE = '@kurot/core';
export const GPU = '@kurot/core/gpu';
const WORKER = '@kurot/core/gpu/worker';

/**
 * Inspect the emitted graph. Type imports, comments and eliminated branches
 * must not enable GPU output. Literal dynamic imports survive as external edges.
 */
export function usesGpu(meta: esbuild.Metafile): boolean {
	let used = false;
	for (const output of Object.values(meta.outputs)) {
		for (const edge of output.imports) {
			if (edge.external && edge.path === WORKER) {
				throw new BuildError(
					'The GPU worker runs in its own realm. Import GpuTextureLoader from @kurot/core/gpu instead.',
				);
			}
			if (edge.external && edge.path === GPU) {
				used = true;
			}
		}
	}
	return used;
}

/**
 * The published loader resolves ./worker.js relative to import.meta.url.
 * Version the containing directory so that even a worker-only change
 * invalidates the URL. Keep all split modules beside the worker.
 */
export async function bundleGpu(project: Project): Promise<EngineBundle> {
	const release = project.mode === 'release';
	const common = {
		absWorkingDir: project.root,
		bundle: true,
		write: false,
		format: 'esm',
		platform: 'browser',
		target: 'es2022',
		minify: release,
		logLevel: 'silent',
	} as const;
	// Workers do not inherit the document import map. Bundle the decoder
	// and its dependencies into one independent browser module.
	const worker = await esbuild.build({ ...common, entryPoints: [WORKER] }).catch(bundleError);
	const bytes = worker.outputFiles[0].contents;
	const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 16);
	const dir = release ? `js/gpu-${hash}` : 'js/gpu';
	const outdir = path.join(project.outputDir, dir);

	// Both entries must come from one graph. WebGL checks the identity of
	// CompressedTextureData and consumers share Texture and BitmapData.
	const result = await esbuild
		.build({
			...common,
			entryPoints: { 'kurot.core': CORE, 'kurot.core.gpu': GPU },
			outdir,
			entryNames: release ? '[name].min_[hash]' : '[name]',
			chunkNames: 'shared-[hash]',
			splitting: true,
			keepNames: true,
			external: project.enginePackages.filter(pkg => pkg !== CORE),
		})
		.catch(bundleError);
	const entries: Record<string, string> = {};
	const assets = [dir + '/worker.js'];
	await fs.mkdir(outdir, { recursive: true });
	for (const file of result.outputFiles) {
		const name = path.basename(file.path);
		const url = dir + '/' + name;
		if (/^kurot\.core(?:\.min_\w+)?\.js$/.test(name)) {
			entries[CORE] = url;
		} else if (/^kurot\.core\.gpu(?:\.min_\w+)?\.js$/.test(name)) {
			entries[GPU] = url;
		} else {
			assets.push(url);
		}
		await fs.writeFile(file.path, file.contents);
	}
	if (!entries[CORE] || !entries[GPU]) {
		throw new BuildError('Missing Core or GPU entry in the shared build.');
	}
	await fs.writeFile(path.join(outdir, 'worker.js'), bytes);
	return { entries, assets };
}

function bundleError(error: unknown): never {
	throw new BuildError(
		`Cannot bundle @kurot/core/gpu. Install @kurot/core >= 3.7.0 with its GPU worker. ${String(error)}`,
		error instanceof Error ? error : undefined,
	);
}
