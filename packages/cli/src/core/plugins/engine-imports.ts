import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { Plugin } from 'esbuild';
import { BuildError } from '../errors.js';
import type { BuildContext } from '../pipeline.js';
import { bundleEngine } from './compile-engine.js';
import { writeStageHtml } from './generate-html.js';
import { CORE, GPU, usesGpu } from './gpu-engine.js';

/**
 * Discover runtime imports before publishing watched application files.
 * A failed edit must leave the last working page and import map available.
 */
export function engineImportsPlugin(ctx: BuildContext): Plugin {
	return {
		name: 'kurot-engine-imports',
		setup(build): void {
			build.onEnd(async result => {
				if (result.errors.length || !result.metafile) {
					return;
				}
				const enabled = usesGpu(result.metafile);
				if (enabled && !ctx.project.enginePackages.includes(CORE)) {
					throw new BuildError('Declare @kurot/core >= 3.7.0 in dependencies to use @kurot/core/gpu.');
				}
				if (ctx.outputs.engine[CORE] && enabled !== ctx.outputs.usesGpu) {
					await switchCore(ctx, enabled);
				}
				ctx.outputs.usesGpu = enabled;
			});
		},
	};
}

async function switchCore(ctx: BuildContext, enabled: boolean): Promise<void> {
	const { project, outputs } = ctx;
	const previous = outputs.engine;
	const stale = [previous[CORE], previous[GPU], ...(outputs.engineAssets ?? [])];
	const { entries, assets } = await bundleEngine(project, [CORE], enabled);

	outputs.engine = { ...previous, ...entries };
	if (!enabled) {
		delete outputs.engine[GPU];
	}
	try {
		if (outputs.htmlStage) {
			await writeStageHtml(ctx, outputs.htmlStage);
		}
	} catch (error) {
		outputs.engine = previous;
		throw error;
	}
	outputs.engineAssets = assets;

	// Remove only files produced by this context, after switching the page.
	const retained = new Set([...Object.values(outputs.engine), ...assets]);
	for (const file of stale) {
		if (file && !retained.has(file)) {
			await fs.rm(path.join(project.outputDir, file), { force: true });
		}
	}
}
