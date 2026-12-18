import { expect, it } from 'vitest';
import manifest from '../../../package.json' with { type: 'json' };
import { Capabilities } from '../../../src/index.js';
import { KurotBenchmarkAdapter } from '../KurotBenchmarkAdapter.js';

it('reports the Core package version in the runtime and benchmark results', () => {
	expect(Capabilities.engineVersion).toBe(manifest.version);
	expect(new KurotBenchmarkAdapter().version).toBe(manifest.version);
});
