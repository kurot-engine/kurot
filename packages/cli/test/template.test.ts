import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseUIStyleSheet } from '@kurot/ui-document';
import { scaffoldProject, TEMPLATES } from '../src/core/template.js';
import type { TemplateName } from '../src/core/template.js';
import { compileKUI } from '../src/core/kui/index.js';

const originalCwd = process.cwd();
const temporaryDirs: string[] = [];
const standards = ['project.md', 'code-rules.md', 'ui-rules.md'];
const standardsUrl = 'https://raw.githubusercontent.com/kurot-engine/standards/main/';

afterEach(async () => {
	process.chdir(originalCwd);
	vi.unstubAllGlobals();
	vi.restoreAllMocks();
	await Promise.all(temporaryDirs.splice(0).map(dir => fs.rm(dir, { recursive: true, force: true })));
});

async function createProject(template: TemplateName): Promise<string> {
	const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kurot-template-'));
	temporaryDirs.push(root);
	const project = path.join(root, template);
	await scaffoldProject(project, template);
	return project;
}

async function expectBundledStandards(project: string): Promise<void> {
	for (const name of standards) {
		const file = `docs/standards/${name}`;
		const source = await fs.readFile(new URL(`../${file}`, import.meta.url), 'utf8');
		expect(await fs.readFile(path.join(project, file), 'utf8')).toBe(source);
	}
}

it.each(TEMPLATES)('fetches current standards for %s even when npm is offline', async template => {
	const requests: string[] = [];
	vi.stubGlobal('fetch', async (url: string) => {
		if (!url.startsWith(standardsUrl)) {
			throw new Error('npm offline');
		}
		requests.push(url);
		return new Response(`# Latest ${path.basename(url)}\n`);
	});

	const project = await createProject(template);
	expect(requests.sort()).toEqual(standards.map(name => standardsUrl + name).sort());
	const agents = await fs.readFile(path.join(project, 'AGENTS.md'), 'utf8');
	for (const name of standards) {
		const file = `docs/standards/${name}`;
		expect(await fs.readFile(path.join(project, file), 'utf8')).toBe(`# Latest ${name}\n`);
		expect(agents).toContain(`](${file})`);
	}
});

it.each(TEMPLATES)('uses the bundled standards in %s offline', async template => {
	vi.stubGlobal('fetch', async () => {
		throw new TypeError('Offline');
	});
	await expectBundledStandards(await createProject(template));
});

it.each([
	['missing file', new Response('Not found', { status: 404 })],
	['empty document', new Response('  \n')],
	['HTML error page', new Response('<!doctype html><html>Sign in</html>')],
	['HTML content type', new Response('Sign in', { headers: { 'Content-Type': 'text/html; charset=utf-8' } })],
] as const)('falls back as a set on %s and still resolves SDK versions', async (_reason, failure) => {
	vi.stubGlobal('fetch', async (url: string) => {
		if (url.startsWith(standardsUrl)) {
			return url.endsWith('/ui-rules.md') ? failure : new Response('# Updated');
		}
		return Response.json({ version: '3.10.0' });
	});
	const project = await createProject('empty');
	await expectBundledStandards(project);
	const pkg = JSON.parse(await fs.readFile(path.join(project, 'package.json'), 'utf8'));
	expect(pkg.dependencies['@kurot/core']).toBe('^3.10.0');
});

it('bounds all three standards requests with one timeout', async () => {
	const deadline = new AbortController();
	const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValueOnce(deadline.signal);
	const signals: AbortSignal[] = [];
	vi.stubGlobal('fetch', async (url: string, { signal }: { signal: AbortSignal }) => {
		if (!url.startsWith(standardsUrl)) {
			return Response.json({ version: '3.10.0' });
		}
		signals.push(signal);
		return new Promise<Response>((_resolve, reject) => {
			signal.addEventListener('abort', () => reject(signal.reason), { once: true });
			if (signals.length === standards.length) {
				deadline.abort();
			}
		});
	});
	await expectBundledStandards(await createProject('empty'));
	expect(timeout).toHaveBeenNthCalledWith(1, 3000);
	expect(signals).toHaveLength(standards.length);
	expect(new Set(signals).size).toBe(1);
	expect(signals[0].aborted).toBe(true);
});

describe('game template components', () => {
	it('creates empty component directories without a manual namespace barrel', async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kurot-template-'));
		temporaryDirs.push(root);
		process.chdir(root);
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({ ok: false })),
		);

		await scaffoldProject('my-game', 'game');

		const project = path.join(root, 'my-game');
		expect((await fs.stat(path.join(project, 'src/components'))).isDirectory()).toBe(true);
		expect((await fs.stat(path.join(project, 'resource/ui/components'))).isDirectory()).toBe(true);
		expect((await fs.stat(path.join(project, 'resource/ui/app'))).isDirectory()).toBe(true);
		expect((await fs.stat(path.join(project, 'resource/ui/skins/ButtonSkin.kui.xml'))).isFile()).toBe(true);
		expect((await fs.stat(path.join(project, 'resource/assets/ui/kui/kui.json'))).isFile()).toBe(true);
		expect((await fs.stat(path.join(project, 'resource/assets/ui/kui/kui.png'))).isFile()).toBe(true);
		await expect(fs.access(path.join(project, 'resource/assets/eui.json'))).rejects.toThrow();
		await expect(fs.access(path.join(project, 'resource/assets/eui.png'))).rejects.toThrow();
		await expect(fs.access(path.join(project, 'resource/ui/ButtonSkin.kui.xml'))).rejects.toThrow();
		await expect(fs.access(path.join(project, 'src/game-components.ts'))).rejects.toThrow();
		const resources = await fs.readFile(path.join(project, 'resource/default.res.json'), 'utf-8');
		expect(resources).toContain('"url": "assets/ui/kui/kui.json"');
		const config = await fs.readFile(path.join(project, 'kurot.config.ts'), 'utf-8');
		expect(config).toContain("sourceDir: 'src/components'");
		expect(config).toContain("sourceDir: 'resource/ui'");
		expect(config).toContain("skinDir: 'resource/ui/components'");
		const tsconfig = await fs.readFile(path.join(project, 'tsconfig.json'), 'utf-8');
		expect(tsconfig).toContain('".kurot/**/*.d.ts"');
		const gitignore = await fs.readFile(path.join(project, '.gitignore'), 'utf-8');
		expect(gitignore).toContain('.kurot/');
	});

	it('includes usable project fonts, English resources and shared disabled colors', async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kurot-template-'));
		temporaryDirs.push(root);
		process.chdir(root);
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({ ok: false })),
		);
		await scaffoldProject('my-game', 'game');
		const project = path.join(root, 'my-game');
		const resourceDir = path.join(project, 'resource');
		const stylesheet = parseUIStyleSheet(
			JSON.parse(await fs.readFile(path.join(resourceDir, 'config/style.json'), 'utf8')),
		);
		expect(stylesheet.colors['disabled-text']).toBe(0x7c8799);
		for (const family of Object.values(stylesheet.fonts.families)) {
			for (const face of family.faces) {
				const file = await fs.readFile(path.join(resourceDir, face.url));
				expect(file.subarray(0, 4)).toEqual(Buffer.from([0, 1, 0, 0]));
			}
		}
		expect(await fs.readFile(path.join(resourceDir, 'assets/fonts/OFL.txt'), 'utf8')).toContain(
			'SIL OPEN FONT LICENSE Version 1.1',
		);
		const locale = JSON.parse(await fs.readFile(path.join(resourceDir, 'config/locale.json'), 'utf8'));
		expect(locale).toEqual({ locale: [{ code: 'en_US', name: 'English' }], defaultLocale: 'en_US' });
		const manifest = JSON.parse(await fs.readFile(path.join(resourceDir, 'default.res.json'), 'utf8')) as {
			resources: Array<{ name: string; type: string; url: string }>;
			groups: Array<{ name: string; keys: string }>;
		};
		expect(manifest.resources).toEqual(
			expect.arrayContaining([
				{ name: 'locale_json', type: 'json', url: 'config/locale.json' },
				{ name: 'lang_en_US_properties', type: 'text', url: 'lang/lang_en_US.properties' },
			]),
		);
		const preload = manifest.groups.find(group => group.name === 'preload')?.keys.split(',');
		for (const entry of manifest.resources) {
			expect(preload).toContain(entry.name);
			await expect(fs.access(path.join(resourceDir, entry.url))).resolves.toBeUndefined();
		}
		const skinsDirectory = path.join(resourceDir, 'ui/skins');
		for (const filename of await fs.readdir(skinsDirectory)) {
			const source = await fs.readFile(path.join(skinsDirectory, filename), 'utf8');
			expect(source).not.toContain('fontFamily="Tahoma"');
			expect(() => compileKUI(source, undefined, { colors: stylesheet.colors })).not.toThrow();
		}
		const button = await fs.readFile(path.join(skinsDirectory, 'ButtonSkin.kui.xml'), 'utf8');
		expect(compileKUI(button, undefined, { colors: stylesheet.colors })).toContain('"textColor", 8161177');
		const pkg = JSON.parse(await fs.readFile(path.join(project, 'package.json'), 'utf8'));
		expect(pkg.dependencies['@kurot/ui-document']).toBe('latest');
	});

	it('keeps the empty template independent of UI, fonts and language resources', async () => {
		const root = await fs.mkdtemp(path.join(os.tmpdir(), 'kurot-template-'));
		temporaryDirs.push(root);
		process.chdir(root);
		vi.stubGlobal(
			'fetch',
			vi.fn(async () => ({ ok: false })),
		);
		await scaffoldProject('minimal', 'empty');
		const project = path.join(root, 'minimal');
		await expect(fs.access(path.join(project, 'resource/config/style.json'))).rejects.toThrow();
		const pkg = JSON.parse(await fs.readFile(path.join(project, 'package.json'), 'utf8'));
		expect(Object.keys(pkg.dependencies)).toEqual(['@kurot/core']);
	});
});
