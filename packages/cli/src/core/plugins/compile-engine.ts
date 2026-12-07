import * as esbuild from 'esbuild';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { bundleGpu, CORE, GPU, type EngineBundle } from './gpu-engine.js';
import { ensureDir } from '../../utils/fs.js';
import { logger } from '../../utils/logger.js';
import type { BuildContext, BuildPlugin } from '../pipeline.js';
import type { Project } from '../project.js';

/**
 * Engine packages normally have one entry. The optional GPU entry shares a
 * split graph with Core so both exports use the same runtime constructors.
 */
export function compileEngine(): BuildPlugin {
	return {
		name: 'compile engine',
		async apply(ctx: BuildContext): Promise<void> {
			const { project, outputs } = ctx;
			const { entries, assets } = await bundleEngine(project, project.enginePackages, !!outputs.usesGpu);
			// Application namespace barrels were discovered during source compilation.
			const namespaces = { ...outputs.engine };
			for (const pkg of [...project.enginePackages, GPU]) {
				delete namespaces[pkg];
			}
			outputs.engine = { ...entries, ...namespaces };
			outputs.engineAssets = assets;
			logger.step(`bundled ${Object.keys(entries).length} engine entry point(s) → js/`);
		},
	};
}

/**
 * Watch mode can rebuild just Core when a source edit changes the GPU imports.
 */
export async function bundleEngine(project: Project, packages: string[], gpuEnabled: boolean): Promise<EngineBundle> {
	const entries: Record<string, string> = {};
	let assets: string[] = [];
	if (!packages.length) {
		return { entries, assets };
	}

	const jsDir = path.join(project.outputDir, 'js');
	await ensureDir(jsDir);
	// Resolve ordinary package barrels from the consuming project's installation.
	const stubDir = await fs.mkdtemp(path.join(project.root, 'node_modules', '.kurot-engine-'));
	try {
		for (const pkg of packages) {
			if (pkg === CORE && gpuEnabled) {
				const gpu = await bundleGpu(project);
				Object.assign(entries, gpu.entries);
				assets = gpu.assets;
				continue;
			}
			const chunk = await bundlePackage(project, pkg, stubDir, jsDir, project.mode === 'release');
			entries[pkg] = `js/${chunk}`;
		}
	} finally {
		await fs.rm(stubDir, { recursive: true, force: true });
	}
	return { entries, assets };
}

/**
 * Bundles a single engine package, returning its output filename.
 */
async function bundlePackage(
	project: Project,
	pkg: string,
	stubDir: string,
	jsDir: string,
	minify: boolean,
): Promise<string> {
	const base = chunkBaseName(pkg);
	const stub = path.join(stubDir, `${base}.ts`);

	await fs.writeFile(stub, `export * from '${pkg}';\n`);

	const result = await esbuild.build({
		absWorkingDir: project.root,
		entryPoints: [stub],
		outdir: jsDir,
		entryNames: minify ? '[name].min_[hash]' : '[name]',
		bundle: true,
		format: 'esm',
		platform: 'browser',
		target: 'es2022',
		minify,
		// Theme lookup also needs original names when development bundling
		// renames a self-referencing class expression.
		keepNames: true,
		metafile: true,
		logLevel: 'warning',
		external: project.enginePackages.filter(p => p !== pkg),
	});

	const output = Object.keys(result.metafile!.outputs).find(f => f.endsWith('.js'));

	return path.basename(output ?? `${base}.js`);
}

/**
 * `@kurot/core` → `kurot.core`.
 */
export function chunkBaseName(pkg: string): string {
	return pkg.replace(/^@/, '').replace(/\//g, '.');
}
