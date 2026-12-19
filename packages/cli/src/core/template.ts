import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { fileURLToPath } from 'node:url';
import { copyDir, ensureDir, exists, writeFile } from '../utils/fs.js';
import { logger } from '../utils/logger.js';

interface PackageJson {
	name?: string;
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	[key: string]: unknown;
}

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TEMPLATES_DIR = path.resolve(__dirname, '../../templates');
const STANDARDS_DIR = path.resolve(__dirname, '../../docs/standards');
const STANDARDS_URL = 'https://raw.githubusercontent.com/kurot-engine/standards/main/';
const STANDARDS_FILES = ['project.md', 'code-rules.md', 'ui-rules.md'];
const REQUEST_TIMEOUT_MS = 3000;
const CLI_PKG = path.resolve(__dirname, '../../package.json');

/**
 * Project templates bundled with the CLI.
 */
export const TEMPLATES = ['game', 'empty'] as const;

/**
 * Name of a bundled project template.
 */
export type TemplateName = (typeof TEMPLATES)[number];

/**
 * Scaffolds a project with the current game standards and a fresh `package.json`.
 *
 * - `name` is set to the project name.
 * - `@kurot/cli` is pinned to the version of the CLI doing the scaffolding,
 *   so a project always uses the CLI that created it (never a stale template pin).
 * - `@kurot/*` engine packages are pinned to the registry's latest concrete
 *   version, with the `latest` tag retained only as an offline fallback.
 */
export async function scaffoldProject(name: string, template: TemplateName): Promise<void> {
	const templateDir = path.join(TEMPLATES_DIR, template);
	const destDir = path.resolve(name);

	if (!(await exists(templateDir))) {
		throw new Error(`Template "${template}" not found at ${templateDir}`);
	}
	if (await exists(destDir)) {
		throw new Error(`Directory "${name}" already exists`);
	}

	await copyDir(templateDir, destDir);

	if (template === 'game') {
		await Promise.all([
			ensureDir(path.join(destDir, 'src/components')),
			ensureDir(path.join(destDir, 'resource/ui/components')),
			ensureDir(path.join(destDir, 'resource/ui/app')),
		]);
	}

	await Promise.all([
		installStandards(path.join(destDir, 'docs/standards')),
		configurePackage(destDir),
	]);
}

async function fetchStandard(name: string, signal: AbortSignal): Promise<{ name: string; text: string }> {
	const response = await fetch(STANDARDS_URL + name, {
		signal,
		redirect: 'error',
		headers: { 'Cache-Control': 'no-cache' },
	});
	if (!response.ok) {
		throw new Error(`${name} returned HTTP ${response.status}`);
	}
	const text = await response.text();
	const html = response.headers.get('content-type')?.startsWith('text/html') || /^\s*<(?:!doctype\s+html|html)\b/i.test(text);
	if (!text.trim() || html) {
		throw new Error(`Invalid standards document ${name}`);
	}
	return { name, text };
}

async function installStandards(dest: string): Promise<void> {
	// Collect the entire set before writing. Local write errors must still fail creation.
	const controller = new AbortController();
	const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)]);
	const requests = STANDARDS_FILES.map(name => fetchStandard(name, signal));
	const documents = await Promise.all(requests).catch((error: unknown) => {
		controller.abort();
		const reason = error instanceof Error ? error.message : 'Remote standards unavailable';
		logger.step(`${reason}. Using bundled project standards`);
		return undefined;
	});
	if (!documents) {
		await copyDir(STANDARDS_DIR, dest);
		return;
	}
	await Promise.all(documents.map(({ name, text }) => writeFile(path.join(dest, name), text)));
	logger.step('Using project standards from kurot-engine/standards@main');
}

async function configurePackage(destDir: string): Promise<void> {
	const pkgPath = path.join(destDir, 'package.json');
	if (!(await exists(pkgPath))) {
		return;
	}
	const pkg = JSON.parse(await fs.readFile(pkgPath, 'utf-8')) as PackageJson;
	pkg.name = path.basename(destDir);
	const cliVersion = await readCliVersion();
	await pinKurotDeps(pkg.dependencies, cliVersion);
	await pinKurotDeps(pkg.devDependencies, cliVersion);
	await writeFile(pkgPath, JSON.stringify(pkg, null, '\t') + '\n');
}

/**
 * Rewrites `@kurot/*` ranges: the CLI to its own version, and each engine
 * package to the concrete latest version (`^x.y.z`) resolved from the registry.
 */
async function pinKurotDeps(deps: Record<string, string> | undefined, cliVersion: string): Promise<void> {
	if (!deps) {
		return;
	}
	await Promise.all(
		Object.keys(deps).map(async dep => {
			if (dep === '@kurot/cli') {
				deps[dep] = `^${cliVersion}`;
			} else if (dep.startsWith('@kurot/')) {
				deps[dep] = await resolveLatest(dep);
			}
		}),
	);
}

/**
 * Resolves a package's latest published version to a caret range (`^x.y.z`).
 * Falls back to the `latest` dist-tag when the registry is unreachable or the
 * package is unpublished, deferring resolution to install time.
 */
async function resolveLatest(pkg: string): Promise<string> {
	try {
		const url = `https://registry.npmjs.org/${pkg.replace('/', '%2F')}/latest`;
		const res = await fetch(url, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
		if (res.ok) {
			const data = (await res.json()) as { version?: string };
			if (data.version) {
				return `^${data.version}`;
			}
		}
	} catch {
		// npm can resolve the dist-tag at install time when the registry is reachable.
	}
	return 'latest';
}

/**
 * Reads this CLI's own version from its package.json.
 */
async function readCliVersion(): Promise<string> {
	const pkg = JSON.parse(await fs.readFile(CLI_PKG, 'utf-8')) as { version: string };
	return pkg.version;
}
