# GPU texture loading

This standalone example uses the repository CLI with the published Core 3.7.0
and Game 3.2.0 packages. It draws the same single-frame MovieClip through the
native ASTC loader or the PNG fallback. The label reports which path succeeded.
Append `?png` to force PNG. No custom worker URL or build plugin is needed.

From the repository root, use Node 22.12+ and pnpm with package-manager version
selection enabled.

```sh
cd packages/cli
pnpm install --frozen-lockfile
pnpm build
cd ../../examples/gpu-textures
pnpm install --frozen-lockfile
pnpm dev
```

Open the printed localhost URL. On a supported WebGL device the network panel
should show the descriptor, KTX2 and module worker. Unsupported devices load PNG.
See [CLI packaging](../../packages/cli/docs/gpu-textures.md).

## Browser regression

```sh
pnpm typecheck
pnpm build
pnpm release
pnpm exec playwright install chromium
pnpm test:browser
```

The full test requires Chromium with native ASTC support. On macOS it selects
ANGLE Metal. It serves both builds under a URL prefix, checks the versioned
resource requests, counts compressed uploads and compares rendered pixels.
It exercises forced PNG, missing ASTC support, actual ASTC, corrupted bytes
and a blocked worker. An unsupported test device fails the native upload case
so PNG fallback cannot silently pass it.

The fixture uses the existing demo logo. Its KTX2 sibling was encoded at 1×
with the native 4×4 encoder from `@kurot/atlas`. If regenerating it, also update
the byte count and SHA-256 in `resource/logo.json`. No encoder is needed to run
the example.
