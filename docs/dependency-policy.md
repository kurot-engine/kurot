# Dependencies and independent releases

Kurot packages have independent versions. A dependency release is a reason to
check affected consumers; it does not automatically require dependent releases.
The package manifest establishes compatibility and the consumer's own lock and
installation establish its actual baseline.

## Package graph

Arrows point from a consumer to its dependency. Solid arrows are ordinary
dependencies; dashed arrows are peer compatibility requirements.

```mermaid
flowchart LR
    core["@kurot/core"] --> font["@kurot/bitmap-font"]
    ui["@kurot/ui"] -. peer .-> core
    game["@kurot/game"] -. peer .-> core
    dragonbones["@kurot/dragonbones"] -. peer .-> core
    runtime["@kurot/ui-runtime"] -. peer .-> core
    runtime -. peer .-> ui
    runtime -. peer .-> document["@kurot/ui-document"]
    cli["@kurot/cli: build time"] --> document
    atlas["@kurot/atlas: independent build tool"]
```

The manifests are authoritative. Current Kurot package requirements are:

| Package     | Ordinary Kurot dependency | Kurot peers                                       | Purpose                                                         |
| ----------- | ------------------------- | ------------------------------------------------- | --------------------------------------------------------------- |
| core        | bitmap-font `^0.1.0`      | None                                              | Headless font parsing and layout used by native rendering.      |
| ui          | None                      | core `^3.2.1`                                     | Components and Backdrop use the application's Core objects.     |
| game        | None                      | core `^3.0.0`                                     | Game helpers use the application's Core objects and ticker.     |
| dragonbones | None                      | core `^3.0.0`                                     | Animation displays and meshes use the application's Core.       |
| ui-runtime  | None                      | core `^3.0.0`, ui `^5.4.0`, ui-document `^0.16.0` | Materializes a document into the application's Core/UI objects. |
| cli         | ui-document `^0.16.0`     | None                                              | Compiles KUI at build time.                                     |
| ui-document | None                      | None                                              | Headless authoring, validation and serialization.               |
| bitmap-font | None                      | None                                              | Headless font data, validation and layout.                      |
| atlas       | None                      | None                                              | Independent packing, portable encoding and Node PNG decoding.              |

Third-party tools are separate from this graph. Core's linebreak package is a
runtime dependency; Atlas uses fflate for portable PNG encoding and pngjs for Node decoding. SDK build compilers, Vitest,
test-only esbuild and browser tools are development dependencies. TypeScript is
an ordinary CLI dependency for semantic Skin-field checks. The CLI's
esbuild, jiti, parse5 and postcss-value-parser are dependencies of the build tool,
not game runtime dependencies.

CLI 5 requires Node.js 22.12.0 or newer. A project on CLI 4.x must upgrade
Node and explicitly select CLI 5 to adopt it. This changes the build tool's
requirements only; it does not raise the runtime peer ranges of any game SDK.

Consumers upgrading ui-runtime from 0.12.x to 0.13.x must select the new minor explicitly.
For authored IDs containing reserved path characters, use the runtime's qualified key helpers;
the ui-document schema and the runtime's Core/UI/document peer minima are unchanged.

UI requires Core ^3.2.1 for stable font-frame text layout, in addition to
Core 3.2's BackdropBlur API. Core 3.2.2 is recommended for the accompanying
ink-retention and mixed-size scrolling fixes; those compatible corrections do
not raise the supported peer minimum. Publication is recorded in CHANGELOG.md.
UI 5.2's default asset adapter uses Core 3.3's shared resource loading when
available. Complete on-demand frame and manifest URL resolution requires
Core >= 3.3.0 within 3.x; basic loading remains compatible with the ^3.2.1
peer minimum. New CLI game starters use this default adapter. Existing custom
adapters and application locks are adopted separately.

UI >= 5.3.0 provides opt-in RichLabel outline layout on its existing Core
^3.2.1 peer. Its word-first multiline Label fitting requires Core >= 3.6.0
within 3.x for `ILineElement.hasEmergencyBreak`; older accepted Core versions
retain the previous fitting policy. Adopt both packages for that correction.
Game and DragonBones need no release or peer increase for native text layout.
KUI `outlineLayout` authoring requires document >=0.15.0 with CLI >=5.2.0 or
runtime >=0.14.0, plus UI >=5.3.0.

[EffectLabel](../packages/ui/docs/effect-label.md) requires UI 5.4 or later.
Core 3.7.1 supplies stage pixel density. The native component draws at 1×
on earlier supported Core releases. CLI 5.5 depends on ui-document `^0.16.0`.
Only games using the new tag need the new UI for compiled skins.
Runtime 0.15 imports both the component and the document validator at module
load, so its UI `^5.4.0` and document `^0.16.0` peers apply to every document.
Its development ranges match those peers. Use one Core instance that also
satisfies UI's `^3.2.1` peer. Existing 0.x consumers select the new document
and runtime minors explicitly. CLI starters already select `latest`.

[Shared digit glyphs](../packages/ui/docs/digit-cache.md) require UI >= 5.5.0
within 5.x for `cacheDigits` and Core >= 3.10.0 within 3.x for WebGL acceleration.
The UI peer stays `^3.2.1` because earlier supported Core hosts keep whole-string
painting. Check the installed versions when opting in. No CLI, document or
runtime upgrade is required for this TypeScript option.

Projects opting into `backgroundPolicy: 'continue'` require Core >= 3.4.0
within 3.x. The default remains pause; unchanged SDK peers and application locks
need no update. Adoption connects independent project frame/second schedulers to
the engine clock and keeps server deadlines on real-world time. See
[background logic](../packages/core/docs/ticker.md#optional-background-logic).

This requirement does not raise the minima of unchanged Game, DragonBones or
ui-runtime. CLI/templates and application adoption are separate follow-ups.

WebGL GPU subtree caching requires Core >= 3.5.0 within 3.x. Existing
`cacheAsBitmap` / `cacheAsTexture` calls adopt it by updating the application's
Core installation; no UI, Game, DragonBones, ui-runtime or CLI release is needed.
Select Core >= 3.5.1 within 3.x for the sampler-state and first-frame clearing
corrections when rebuilding caches or transitioning from caches to object masks.
Keep their peer minima and accepted locks unchanged unless explicitly adopting
the new Core baseline. See [cache textures](../packages/core/docs/cache-textures.md).

Applications opting into [video prefiltering](../packages/core/docs/render-quality.md#downsample-a-standalone-video)
need Core >= 3.8.0 within 3.x for `Video.videoSampling` or `BitmapData.videoSampling`.
Applications using [packed video alpha](../packages/core/docs/render-quality.md#restore-packed-video-alpha)
need Core >= 3.9.0 within 3.x for `BitmapData.fromPackedVideo` and
`BitmapData.packedVideoStats`. Check the resolved version in the application's
lockfile. A range such as `^3.8.0` still permits an installation without these APIs.
Unchanged SDKs keep their peer and development ranges. Existing projects can
keep their current locks until they adopt the feature.

Core does not depend on UI, Game, ui-runtime, DragonBones or Atlas. UI does not
depend directly on bitmap-font. CLI-built skins do not require ui-runtime.
Editor can combine font and atlas editing while their headless packages remain
independent; a shared editor does not require a shared runtime package.

Keep Core/UI as peers where consumers exchange native objects. Verify that an
application resolves a compatible shared Core instance; a peer declaration
alone does not prove that its installed dependency tree has no duplicate engine.

## Three different version concerns

| Field or file                 | Meaning                                                            | When to change it                                                                                                  |
| ----------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `dependencies`                | Code or data contract consumed by the package.                     | When adopting an API or behavior that requires a newer minimum, or migrating to an incompatible line.              |
| `peerDependencies`            | Supported host versions, starting at the real minimum requirement. | When the consumer starts requiring a new API/contract, changes supported host lines, or corrects invalid metadata. |
| `devDependencies`             | Versions allowed for building and testing this checkout.           | When deliberately changing the development/test baseline.                                                          |
| `pnpm-lock.yaml` / `bun.lock` | Exact versions installed for this checkout/application.            | When deliberately adopting an update; keep frozen installs for reproduction.                                       |
| Package `version`             | Identity of a published artifact.                                  | When publishing changed shipped behavior, API, types, compatibility or other requested release content.            |

Use compatible ranges for SDK dependencies and peers, with a lower bound based
on what the package actually needs. Never copy the latest Core version into
every peer minimum. Development ranges can be newer than peer minima; their
lockfiles record the version actually tested. Keep the promised minimum in
compatibility validation when changing code that might depend on newer APIs.

Updating only development declarations or lockfiles does not require an SDK
version bump or an npm publication. A development update that changes generated
or bundled shipped output must be assessed as an artifact change instead.
Do not republish an existing name/version with different contents.

Applications own their upgrade schedule. Exact dependencies are acceptable for
desktop products; ranges plus committed lockfiles are acceptable for projects.
To deliver a dependency fix inside a bundled application, update its dependency
tree, rebuild and follow that application's version/release rules. This does not
require publishing new versions of unchanged SDK packages.

## Release impact rules

| Change                                                      | Release scope                                                                               | Consumer adoption                                                                                                                     |
| ----------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Compatible fix to an externally resolved dependency         | Release the package containing the fix.                                                     | Consumers whose ranges accept it may update their installations/lockfiles. Unchanged SDKs keep their versions and peer minima.        |
| New optional API or feature                                 | Release the package adding it.                                                              | Release only consumers that implement/adopt it, with accurate minimum requirements. Other consumers stay on their existing contracts. |
| Removed/changed API or incompatible data contract           | Release the breaking package on the appropriate incompatible version line.                  | Migrate and release affected consumers; expand support only after validating each claimed line.                                       |
| Incorrect peer metadata                                     | Release the package with corrected metadata.                                                | Verify compatibility rather than masking the conflict with a permanent override.                                                      |
| Development/test baseline refresh                           | No SDK release when shipped output and compatibility remain unchanged.                      | Update the chosen package's development installation and run its checks.                                                              |
| Compatible dependency update embedded in a published bundle | Rebuild the package or application that embeds it; version it if publishing changed output. | Treat each changed artifact separately; externally resolved consumers still need no blanket version bump.                             |

For a dependency change, classify each direct consumer as one of:

1. **Required migration to adopt the target:** its declared range excludes the
   target, or its code, generated output or data contract must change. A consumer
   can stay on a supported existing version when adoption is not required.
2. **Optional adoption:** the range accepts the target and the installed/locked
   version is older. Adopt the fix when useful; this is not a release obligation.
3. **Unaffected:** no relevant dependency or already using the required behavior.

Propagate the analysis to downstream consumers only when the direct consumer's
shipped behavior or compatibility changes. Do not turn the dependency graph into
an automatic sequence of package version bumps.


## Headless packages before 1.0

Caret ranges for 0.x stay within the current nonzero minor: `^0.11.0` accepts
0.11.x, not 0.12.x; `^0.1.0` accepts 0.1.x, not 0.2.x. An unchanged JSON format
version alone does not prove compatible exported types, defaults or validation.
Do not use an unrestricted 0.x range to hide that distinction.

Once a headless package's public contracts are stable, prepare a deliberate 1.0
release. Subsequent compatible additions can then use a 1.x minor release
without forcing consumers to adopt a new incompatible range. Such stabilization
is a separate release decision; this policy does not bump current packages.

## Targeted update workflow

When adopting a compatible dependency in a development checkout, preserve the
supported ranges and update only the selected dependency. For example:

```sh
pnpm --dir packages/ui update @kurot/core --no-save
pnpm --dir packages/ui build
pnpm --dir packages/ui test
git diff --check
```

Review the resulting manifest and lockfile diff, including transitive and peer
resolution. Do not use a repository-wide `--latest` update as a release step.
The repo still has no root pnpm workspace; applications using Bun keep their
own installation and release workflow. CLI templates' `latest` dependencies
select versions for newly created projects; existing projects keep their locks.

For a new release, build/test the changed package first. Run relevant direct
consumer checks when an API, type, data, resource or rendering contract changed.
Use packed/registry integration where object identity or generated/bundled code
is involved. Record the tested versions without raising unrelated peer minima.

References: [npm dependency fields](https://docs.npmjs.com/cli/v11/configuring-npm/package-json/),
[npm caret ranges](https://github.com/npm/node-semver#caret-ranges-123-025-004),
[targeted pnpm updates](https://pnpm.io/cli/update).
