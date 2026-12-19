# Changelog

Repository-wide documentation, publication and application-adoption records.
Observations below describe their recorded event. See the [package map](AGENTS.md#package-map)
for current versions and the [README](README.md) for usage. Each SDK records
its changes in its own CHANGELOG.md.

## 2026-12-19 — Verify CLI 5.5.1 on npm

npm `latest` resolves to [@kurot/cli 5.5.1](https://www.npmjs.com/package/@kurot/cli/v/5.5.1).
The archive contains 314 files in 316,008 bytes. SHA-512 and SHA-1 matched
the registry. The download matched the tested archive and a fresh build with
the frozen lockfile before this documentation update. The npm `gitHead` points
to [`237a268b3`](https://github.com/kurot-engine/kurot/commit/237a268b35a6519763bb0e74016097a3c356908c),
which still declares CLI 5.5.0.

Registry integrity is `sha512-aMrr+oyiCcMVbfDQ241Ub9jrJp2PqIv8iQKB1er7Im/skDISnzWr0wDHjzJDaIQT9mAsuCODnMmKVZApis+QnA==`.

- [CLI 5.5.1](packages/cli/CHANGELOG.md) streams local assets and supports
  [single byte ranges, HEAD and WebM](packages/cli/docs/dev-resource-watching.md#media-requests).
  Hackers played MP4 in WebKit and WebM in Chrome through the local server.
- Both starters fetch the game standards during creation and fall back to
  the bundled set if necessary. The packed CLI generated `^5.5.1` for both
  starters and passed development and release builds for each.
- All 292 CLI tests passed on Node.js 22.24.0. Node.js >= 22.12.0 and
  ui-document `^0.16.0` remain the requirements. Existing projects can
  adopt the patch without changing runtime SDKs.

## 2026-12-19 — Verify Core 3.10.0 and UI 5.5.0 on npm

Both versions resolved under npm `latest`. Each download passed SHA-512 and
SHA-1 verification. npm recorded `3f17c3748` as `gitHead` for both packages.
That commit contains Core 3.8.0 and UI 5.4.0. A clean checkout of
[`1116e1ec2`](https://github.com/kurot-engine/kurot/commit/1116e1ec26a3e344f2f64cf899592fd5aca6261e)
with frozen lockfiles reproduced both npm archives byte for byte.

| Package | Archive bytes | Files | npm integrity |
| --- | ---: | ---: | --- |
| [@kurot/core 3.10.0](https://www.npmjs.com/package/@kurot/core/v/3.10.0) | 775,997 | 3,416 | `sha512-I1u+X3O4V0FVnqoxTYzzN00IH2paimtzhVZt5WvE8rEavGlXfON3R1MrMcw1AUY/YYWJfyL661Nmh7+Hfd+xhQ==` |
| [@kurot/ui 5.5.0](https://www.npmjs.com/package/@kurot/ui/v/5.5.0) | 600,477 | 5,905 | `sha512-LrcSfEmMazTODLwPXHV1+DBVT0AeNqnVUhDaBaNfCJ5SHZt09G2TFZSIIBMjKl3toIj2uukRc09ptdvDYHtSrg==` |

- [Core 3.10.0](packages/core/CHANGELOG.md) shares bounded WebGL digit
  pages, reuses uploads when creating atlas views and restores source-over
  blending after context loss. The runtime reports 3.10.0.
- [UI 5.5.0](packages/ui/CHANGELOG.md) adds the TypeScript-only
  [`cacheDigits` option](packages/ui/docs/digit-cache.md) on Label and
  EffectLabel. It defaults to false. Install both versions for acceleration.
  Older supported Core releases and Canvas keep whole-string rendering.
- UI retains its Core `^3.2.1` peer. Existing SDK peer and development
  ranges accept the new versions. CLI starters use `latest`. Application
  adoption is separate and exact pins need explicit updates.
- On Node.js 22.24.0 both clean builds passed, along with 1,229 Core tests
  and 716 UI tests. All 23 API examples compiled against both built
  declarations and the matching source-free archives.
- A fresh npm installation with strict peer checks resolved a single Core
  instance. Version banners, API indexes, runtime defaults and TypeScript
  declarations matched. All 44 digit-cache browser tests passed against the
  registry packages on WebGL 1, WebGL 2 and Canvas.

## 2026-12-18 — Adopt Core 3.8.0 and CLI 5.5.0 in the four examples

- All four examples use Core 3.8.0 and CLI 5.5.0. Demo and Game keep caret
  ranges. GPU Textures and Star Catcher keep exact versions.
- Game uses UI 5.4.0 and shares ui-document 0.16.0 with the CLI. All four
  lockfiles preserve the existing third-party dependencies.
- Frozen installs, type checks and both strict builds passed. Chromium
  verified Demo, Game and the UI gallery in development WebGL 2 and release
  Canvas 2D, plus ten GPU texture cases across both builds.
- All four Star Catcher model tests passed. Browser checks exceeded the
  30-second test limit and were excluded from the final verification.

## 2026-12-18 — Verify Core 3.8.0 on npm

npm `latest` resolves to [@kurot/core 3.8.0](https://www.npmjs.com/package/@kurot/core/v/3.8.0).
The downloaded archive contains 3,392 files in 758,589 bytes. Both SHA-512
and SHA-1 matched the registry. The npm `gitHead` points to the preceding
commit `1f420a8da`, which still contains Core 3.7.1. A clean build of
[`e51875842`](https://github.com/kurot-engine/kurot/commit/e518758425c8fb910dc709518ea215d3927eb598)
with the frozen lockfile reproduced the published archive byte for byte.

Registry integrity is `sha512-guOdiZpj4jJQW8FTqTQTGeOE0MzbAqvC2JvLzNUUAShUZ9X5fmVk+LEIiuerCu6JJkW/NL793Pg0KS3hItL8nA==`.

- [Core 3.8.0](packages/core/CHANGELOG.md) adds opt-in WebGL prefiltering
  through `Video.videoSampling` and `BitmapData.videoSampling`. Views sharing
  a source reuse uploads and reductions for the same frame in each context.
  The default remains `'linear'`. Existing media needs no conversion.
- Runtime and benchmark versions now match the package manifest. Existing
  SDK peer and development ranges accept 3.8.0. The CLI starters still use
  `latest`. Application manifests and lockfiles are unchanged.
- All 1,219 Core tests passed on Node 22.24.0. The JavaScript from the
  downloaded archive passed 10 Chromium video regressions across WebGL 1,
  WebGL 2 and Canvas 2D. Five benchmark smoke cases and device record export
  passed. No reference machine was configured for the performance threshold check.
- All 22 API examples compiled against built declarations and source-free
  packages. A fresh npm registry installation reported 3.8.0 in the runtime
  and API index. The README video example and shared `BitmapData` usage
  compiled against the installed types in strict mode.

## 2026-12-18 — Verify CLI 5.5.0 and ui-runtime 0.15.0 publications

Both packages are available under npm `latest`. Their registry `gitHead`
matches [the release commit](https://github.com/kurot-engine/kurot/commit/085d6a0dea3861d50508400e1698bbfa0b0e52fe).
Both downloads passed SHA-512 and SHA-1 checks. Clean builds of that commit
with frozen lockfiles reproduced both archives byte for byte.

| Package | Archive bytes | Files | npm integrity |
| --- | ---: | ---: | --- |
| [@kurot/cli 5.5.0](https://www.npmjs.com/package/@kurot/cli/v/5.5.0) | 309,085 | 314 | `sha512-zXjuddsmIo8bcZP8/dkqNIpGQ6JpqXQhNv3b76D65MCJlz1wwwip/CgqUfjOU65XxZe8LdM9JNJFGBfO4/pYCQ==` |
| [@kurot/ui-runtime 0.15.0](https://www.npmjs.com/package/@kurot/ui-runtime/v/0.15.0) | 57,392 | 171 | `sha512-O7THeZI34ehZql5RAUcZ3/BSq8COq7lSfsBJ70kxOW6ql3t9u7BX7B4WBAymAkaIx5n2brAoJSnUcL6yKrJPQg==` |

- On Node.js 22.24.0 the release source passed all 267 CLI tests and
  105 ui-runtime tests.
- A fresh registry installation passed strict peer checks with Core 3.7.1,
  UI 5.4.0 and ui-document 0.16.0. The published CLI created the `game` and
  `empty` starters. Each built in development and release modes.
- All nine Chromium comparisons matched across native EffectLabel, CLI skins
  and runtime appearances on Canvas 2D, WebGL 1 and WebGL 2 at 1×, 2× and 3×.
  Returning to the initial state differed by at most one channel level.

## 2026-12-18 — Verify Core, UI and ui-document for EffectLabel

- npm `latest` resolves to Core 3.7.1, UI 5.4.0 and ui-document 0.16.0.
  Each downloaded archive matched the registry SHA-512 and the package
  rebuilt from the release source byte for byte. All three npm records
  report `gitHead` `d135b314d`, the preceding roadmap commit. The matching
  release source is in `085d6a0de`.
- Core 3.7.1 also corrects high-refresh frame pacing and the order of stage
  fitting and resize notifications. All 1,207 Core tests passed.
- Before publication, the CLI and runtime locks matched the published
  UI and ui-document archives. The candidates passed 372 tests, both
  starter builds in development and release mode, and nine browser pixel
  comparisons with the three published SDKs.

## 2026-12-18 — Prepare EffectLabel across four SDKs

- UI 5.4.0 adds the native [EffectLabel](packages/ui/docs/effect-label.md).
  The Core peer stays at `^3.2.1`. Core 3.7.1 adds stage density for sharper
  text. Earlier supported hosts use a 1× raster.
- ui-document 0.16.0 adds [KUI color stops](packages/ui-document/docs/text-components.md#effectlabel),
  project references and whole-list state overrides in semantic format 2.
  CLI 5.5.0 depends on document `^0.16.0`. ui-runtime 0.15.0 uses UI `^5.4.0`
  and document `^0.16.0` as peers and development dependencies.
- Consumers with direct 0.x ranges must select the new minors explicitly.
  Existing application and Editor dependencies are unchanged.
- Node 22.24.0 passed four clean builds, 1,443 tests (713 UI, 358 document,
  267 CLI and 105 runtime), the runtime preview build and 15 EffectLabel
  browser tests. All four archives reproduced byte for byte. Frozen installs
  passed with strict peers and the candidates cached locally. API checks
  compiled 22 examples against declarations and again against packed SDKs.
- The packed CLI built game and empty starters in development and release
  modes with current and simulated post-release version lookups. All four
  candidates together produced matching native, compiled and materialized
  pixels on Canvas 2D, WebGL 1 and WebGL 2 at 1×, 2× and 3× with Core 3.2.1,
  3.6.0 and checkout 3.7.1. State restoration differed by at most one channel
  level after texture growth.

## 2026-12-18 — Update example runtime dependencies

- All four examples now resolve Core 3.7.0. Game and GPU Textures use
  Game 3.3.0. CLI stays at 5.4.0. Each project keeps its existing pin or
  caret convention and its own lockfile.
- Verified clean frozen installs, type checks and strict development and
  release builds. Chromium passed 12 Demo and Game startup checks including
  the UI gallery and Canvas fallback, six Star Catcher gameplay and lifecycle
  checks, and ten GPU texture cases. All four Star Catcher model tests passed.

## 2026-12-18 — Verify SDK publication records

- All nine SDK manifests match npm `latest`. The seven packages checked alongside
  [UI document and runtime](#2026-12-18--verify-ui-document-and-runtime-publications)
  are Core 3.7.0, UI 5.3.0, Game 3.3.0, CLI 5.4.0, Atlas 0.7.0,
  DragonBones 0.2.0 and bitmap-font 0.1.0.
- Verified registry SHA-512, package identities and dependency declarations
  for 64 current and historical archives. Clean builds reproduced the following
  npm archives byte for byte.

| Package | Versions | Source commits in version order |
| --- | --- | --- |
| Core | 3.4.0, 3.5.1, 3.5.2, 3.6.0 | `8471da356`, `3daa1d454`, `558802c6e`, `a6c488ba5` |
| UI | 5.1.3, 5.1.4, 5.2.1, 5.2.2, 5.3.0 | `cc469f259`, `d29324bc6`, `f3b44208c`, `697752949`, `a6c488ba5` |
| CLI | 5.2.0 | `3745afe3a` |

- Core 3.5.1 lists the earlier `f53b8dd28` in npm `gitHead`. Repacking
  `3daa1d454` reproduced the complete download. For bitmap-font 0.1.0,
  `gitHead` points to `efef7c9be`, before the package was added. Rebuilding
  `46e2bcccd` matched 33 of 35 files. Only README.md and docs/ai-context.md
  differed. All runtime files and declarations matched.
- The [Scroller fix](packages/ui/CHANGELOG.md#515--2026-11-09) prepared for
  UI 5.1.5 first shipped in UI 5.2.0. npm has no separate 5.1.5 release.
- Core, UI, Game, CLI and bitmap-font built on Node 22 and passed 2,277 tests.
  Both packed CLI starters built in development and release modes. All 22 API
  examples compiled against both built and packaged declarations. This update
  leaves published packages and Git tags unchanged.

## 2026-12-18 — Verify UI document and runtime publications

- [@kurot/ui-document 0.15.0](https://www.npmjs.com/package/@kurot/ui-document/v/0.15.0)
  and [@kurot/ui-runtime 0.14.0](https://www.npmjs.com/package/@kurot/ui-runtime/v/0.14.0)
  were published on 2026-11-11. Both remain npm `latest` and share registry
  `gitHead` `3745afe3ae3fd70a2c19f90b82e8c7be2f990a01`.
- Both downloads passed SHA-512 verification and matched clean builds from
  that commit byte for byte. All 341 document tests and 99 runtime tests
  passed on Node.js 22 with frozen lockfiles and strict peer checks.
- This update corrects the repository documentation. The published archives
  retain the original release preparation notes.

## 2026-12-17 — Publish @kurot/atlas 0.7.0

- Atlas adds `findAtlasSpace` for placing edits on fixed pages. Existing SDKs, templates, examples and tools may retain their current dependencies. The desktop editor can adopt the new minor without a runtime migration.
- All 60 tests passed on Node 22. A clean installation exercised all four entry points and the new placement API.
- npm `latest`, the registry `gitHead` and the annotated `@kurot/atlas@0.7.0` tag identify `b1517ae4cea28f7e11e6176d0a0eb0d6583434cf`. The [public archive](https://www.npmjs.com/package/@kurot/atlas/v/0.7.0) matches the tested candidate byte for byte. Integrity `sha512-w9CKiFz175b9nB0i7mzQgbR5Rz7DIaqSt3KgsXeObBsVlk8l6xG3QpU6p+sO8mzCJEhsrYzjHcq6tBJ37TuSkg==`.

## 2026-12-17 — Publish @kurot/game 3.3.0

- Game now reads native MovieClip clip and region tables directly. Existing single-sheet imports, parser names and the Core peer range remain supported.
- All 91 Game tests passed. All 22 SDK examples compiled against both the build and the packed declarations.
- npm `latest`, the registry `gitHead` and the annotated `@kurot/game@3.3.0` tag identify `278f15188422f7fd1b8782e7845c87a936834237`. The [public archive](https://www.npmjs.com/package/@kurot/game/v/3.3.0) matches the tested candidate byte for byte. Integrity `sha512-/+fBHh4mCpPkYmSwjjByyI0kARlGYxRWLVby84KlU1Zo13n/P7JrPIk32v3DVf6RekChCAUFkqZG+BEA9ZTisA==`.

## 2026-12-16 — Adopt CLI 5.4.0 in the examples

- All four examples install the published CLI 5.4.0. The GPU texture example now builds without a local CLI checkout. Runtime dependencies are unchanged.
- Verified frozen installs, type checks and both builds. Chromium passed six startup checks for Demo and Game, six Star Catcher checks and ten GPU texture cases. All four Star Catcher model tests passed.

## 2026-12-16 — Publish @kurot/cli 5.4.0

- npm `latest`, the registry `gitHead` and the annotated tag `@kurot/cli@5.4.0` identify `12769f9d24afda92c47171462b776a3a67e6e13c`. The [published archive](https://www.npmjs.com/package/@kurot/cli/v/5.4.0) matches the tested package byte for byte. Integrity `sha512-lDroDZsumtpEo9kdVbzVpE6Z4BTXMIkNn8+kKGSQPRRNx7ptaxi3qYFJRC2Pz1bIusUxnruew4bL2HYxwT78hw==`.
- Both starters include local project guidelines. The game starter hands off its inline particle animation to the first rendered frame. Existing projects keep their own startup files. Node.js >=22.12.0 and `@kurot/ui-document` ^0.15.0 remain unchanged. No SDK, example or application upgrade is required.
- All 250 CLI tests passed. The packed CLI created both starters and built development and release output for each. Chromium verified fast and delayed loading, reduced motion, Canvas fallback and a failed manifest request in a release build.

## 2026-12-07 — Publish @kurot/cli 5.3.0

- npm latest, registry gitHead and the annotated tag `@kurot/cli@5.3.0` identify `813a334c996d4701882e2951959e3a7dcea9b2f5`. The downloaded archive matches the locally tested package. Integrity `sha512-BVwKcektCyCulj0xoCfjnsQ9GDMAuNXp4O0mUWAxtL3tMi41RzAqhC9lXVkf7NBMsGN9XGqbaULPCF0f9Pfimw==`.
- All 238 CLI tests passed. An isolated installation built the GPU example and passed ten browser cases across development and release. The optional GPU entry requires Core 3.7 or later. Existing PNG consumers and pinned examples need no migration. Templates continue resolving latest.

## 2026-12-07 — Publish native ASTC support

Verified npm latest, registry gitHead and annotated tags against `e4aea41111b228ce801fbf1561db6b371ed5a685`. All three downloaded archives match the tested packages byte for byte.

- `@kurot/atlas@0.6.0` · `sha512-rV0TNOxuWLQwCfCk/v26am1CFycCFodws1GqS4+BaiXZcaCHT4/HuvcGLa4nuYdDsL5elPNJsAb55A6QXg9GBQ==`
- `@kurot/core@3.7.0` · `sha512-/DWe2d/egjt+I6lS2FACSlTmuZpiak1FPZDavpnPsbJXbaseKE3d7EnUkVXkYo3JbcXZTfXVpyzdgkectAr3qA==`
- `@kurot/game@3.2.0` · `sha512-fvwSE+ReoiBohDppiYsxTJLK/fZaEkwzHId4ahj3OfsFvpqUETW1zsiMNzJ7ksIFX7wb0gQSoX1jFCRRqVW9fA==`

Atlas passed 57 tests and the native encoder round trip. Core passed 1195 tests and Game passed 90. Verified 22 API examples against packed declarations. Game retains its Core ^3.0.0 peer for existing consumers. Native GPU loading requires Core 3.7.0 and the unified MovieClip loader requires Game 3.2.0. Existing PNG consumers, compatible example locks, templates and the private default UI atlas generator need no changes.

## 2026-12-07 — Publish multi-page Atlas and Game packages

- npm latest and annotated tag `@kurot/atlas@0.5.0` identify `cad054de18752eb69c8821fdbfa90b702e31e643`. The downloaded archive matches the tested package byte for byte. Integrity `sha512-fbUcfNjzD1dd9rTYxyJ3PNHxAlfnhYgREa0sAQdMsTchQ0spgbnHSCVy5xDDlAzsQGVpXHeulTFXFQT/OCAc3A==`.
- npm latest and annotated tag `@kurot/game@3.1.0` identify `cad054de18752eb69c8821fdbfa90b702e31e643`. The downloaded archive matches the tested package byte for byte. Integrity `sha512-P4t64yKk2y6662qslmL9g6Nrz/qv5u4zZKU2uiD5+USSsG3/LSUrOklv1SdaeFBcq7p9Q9lCg7W0y9718nuV/A==`.
- Atlas passed 54 tests and Game passed 88. Verified generated API docs and cross-page loading with the packaged SDKs. Game retains its Core ^3.0.0 peer. Existing single-sheet consumers, the pinned default UI generator and compatible example locks can stay unchanged. New game templates resolve latest. Paged consumers need the new loader.

## 2026-12-07 — Publish @kurot/atlas 0.4.0

- npm latest is 0.4.0. The downloaded archive matches the tested archive byte for byte. Registry gitHead and annotated tag `@kurot/atlas@0.4.0` identify `38fbee5fdf611e0fd89c53f341b64433275ab28b`.
- Verified integrity `sha512-4J5sWQr05m3rV3w3yZAKDLxC99A1Jwi3mBFexpUwqncAoKV4ZzjfmnhrFRAPb0G0o+kSvzyikk5lh88Aq4++hQ==`.
- Constrained exports can reuse layout plans and opt into sampled lossless PNG selection. No SDK peer migration is required. The private default UI asset tool keeps its existing 0.1.0 dependency.

## 2026-12-07 — Publish @kurot/atlas 0.3.0

- npm latest is 0.3.0. The downloaded archive matches the tested archive byte for byte. Registry gitHead and annotated tag `@kurot/atlas@0.3.0` identify `27a3e5eb94fcd1ac1e713f8727e2a47c32a69fc7`.
- Verified integrity `sha512-GU0h1+LPdXRkxq7lbpNf5I6FVhFj/+UP4gwUOTRdB5uq1h5dML1M19Nd23OxsaI5irCM8j5RZg6w+SyWe4bl1g==`.
- Added selectable layout goals, exact sprite sharing and independent search and lossless PNG compression budgets. Rebuild PNG and JSON together when repacking.
- Clean Node 22 build, 46 tests, installed entry points and TypeScript consumer checks passed. For 25 sampled SAO sheets, area and byte counts matched the development build across six configurations.
- No runtime SDK, peer, template or example migration is required. The default UI asset generator keeps its existing pin.

## 2026-12-05 — Publish @kurot/atlas 0.2.0

- npm latest is 0.2.0. The downloaded archive matches the tested archive byte for byte. Registry gitHead and the annotated tag `@kurot/atlas@0.2.0` identify `87b73faa8351cae4864adbd25a029456fb446040`.
- Verified integrity `sha512-p/nNbIzBmcMf2YqBTyEw0mS734FqG9VtM78AI8+dno3uXJb8Xa9Xi0VyL0ALaLvVwoB3ey+sg35K573MUmBTaA==`.
- Compact packing and automatic lossless PNG selection are now the defaults. See the [migration notes](packages/atlas/README.md). No runtime SDK, peer, example or template upgrade is required. The independent default UI asset generator retains its 0.1.0 pin.

## 2026-12-04 — Prepare Core 3.7.0 locally

- Add opt-in device density limits, shared WebGL page minification and rolling
  frame diagnostics. See the [Core changelog](packages/core/CHANGELOG.md) and
  [render quality guide](packages/core/docs/render-quality.md). Existing defaults
  remain compatible. Video atlas decoding and GPU alpha reconstruction are
  outside this release.
- Game, DragonBones, UI, UI Runtime and the separately maintained Spine 4.0–4.3
  packages accept 3.7.0 under their existing Core peer ranges. Keep compatible
  development baselines and lockfiles. Consumers using the new APIs need an
  installed Core >= 3.7.0. Demo and game allow a lock refresh, star-catcher
  requires an explicit pin change, and CLI templates resolve latest on install.
- Verify a clean build, 1,193 unit tests, 193 browser regressions, stage and
  background checks, API documentation, packaged examples and benchmark smoke.
  The smoke run had no machine-specific performance threshold. Repeat packing
  produced identical bytes. Physical phone performance remains unverified.
- Exercise the local archive in an isolated Hackers copy. Leave existing
  applications, templates and SDK versions unchanged. Core 3.7.0 shipped on
  [December 7](#2026-12-07--publish-native-astc-support).

## 2026-11-11 — Examples and Templates adopt Core 3.6.0 / UI 5.3.0 / CLI 5.2.0

- Verify npm latest and adopt Core 3.6.0 and CLI 5.2.0 in demo, game and
  star-catcher plus Card Booster, MilfMaster, Runaway, Skydive and Tentax.
  Select UI 5.3.0 and ui-document 0.15.0 wherever already used. Preserve each
  project's exact/caret styles, other tools and Node 22 requirements; update
  selected registry locks and current dependency documentation.
- Native UI/Game/DragonBones/Spine peers share each application's Core instance;
  CLI and applications share document 0.15.0. Locked SDK integrities match npm.
  Skydive's existing release-age exceptions add only the selected published
  versions. No SDK version bump or application/KUI source change is included.
- Adopt word-first multiline Label shrinking. RichLabel outline layout is
  available through the matching UI/document/compiler versions, while existing
  skins retain their omitted defaults and startup settings.
- All eight strict-peer offline frozen installations, strict development/release
  builds and full declaration checks pass on Node 22.23.4. All 818 application
  unit tests and provided architecture/resource checks pass.
- Demo/Game pass twelve development/release WebGL/Canvas checks with Core 3.6.0.
  All five Templates pass development WebGL fixtures for native controls,
  startup, gameplay and teardown. MilfMaster also passes minified Canvas text
  raster/viewport/scroll-tail checks and development WebGL Slot KUI geometry,
  constructor identity, spin modes, skin replacement and disposal checks.
  These fixtures do not use production accounts.
- Star Catcher passes all six development/release gameplay and lifecycle checks
  when run without other browser suites. An initial concurrent release test hit
  its 30-second budget while advancing ten seconds of virtual time (23.3 seconds
  for that call); the unchanged input case passes alone in 15.6 seconds and the
  complete serial rerun passes. No source or test-timeout changes were needed.
  All temporary test pages and servers close after verification.

## 2026-11-11 — Document 0.15.0 / CLI 5.2.0 / Runtime 0.14.0 release preparation

- Expose RichLabel `outlineLayout` as an optional component-level KUI enum:
  `render-only` or `reserve-space`. Preserve omission, constructor policies,
  sparse Span styles, base/state restoration, serialization and ordinary
  transaction history. No default padding or automatic skin migration.
- CLI 5.2.0 consumes document ^0.15.0 and emits ordinary assignments and native
  SetProperty overrides. Runtime 0.14.0 consumes the same document range and
  delegates layout to UI's setter; explicit base/state settings on older hosts
  fail with the UI >=5.3.0 requirement. Semantic format remains 2.
- Runtime retains Core ^3.0.0 / UI ^5.0.0 peers. Its development ranges now use
  Core ^3.2.1 / UI ^5.3.0, locked to registry Core 3.6.0 / UI 5.3.0. A packed
  runtime on actual Core 3.0.0 / UI 5.0.0 preserves old skins and rejects explicit
  outline settings without creating inert properties.
- CLI and runtime require the new document minor. Direct document ^0.14.x and
  runtime ^0.13.x consumers must explicitly adopt the new ranges when selecting
  this feature; existing supported installations can stay unchanged. Caret CLI
  ^5.1.2 consumers accept 5.2.0 as optional lock adoption; exact pins and Skia's
  ~5.0.0 line require explicit selection. Studio's older major baseline remains
  separate migration work. Game/empty starters already select public latest;
  examples, Templates, SAO, Skia and Studio declarations/locks are unchanged.
- Release preparation left the Editor's dependency pins and lockfile unchanged.
  Browser integration used an isolated copy with the packed candidates and
  published Core 3.6.0 / UI 5.3.0.
  Core, UI, Game, DragonBones, Atlas and bitmap-font need no new release.
- Node 22.23.4 builds and all 669 tests pass: document 341, CLI 229, runtime 99.
  Frozen strict-peer installations pass; locks contain normal registry identities
  and the tested document archive integrity, without local URLs or file overrides.
  The packed CLI builds game and empty starters in development and release modes.
  Eleven Chromium checks cover Editor save/state/history/native preview and
  compiled-game/runtime/Editor parity: 54 state drawings match in Canvas and
  WebGL 1/2 at 1x/2x. Editor type checking and repository diff checks pass.
- npm published ui-document 0.15.0 first, followed by CLI 5.2.0 and
  ui-runtime 0.14.0. See the [CLI release notes](packages/cli/CHANGELOG.md#520--2026-11-11)
  and [document and runtime verification](#2026-12-18--verify-ui-document-and-runtime-publications).

## 2026-11-11 — Core 3.6.0 / UI 5.3.0 release preparation

- Prepare Core's optional emergency-word-break metadata and UI's word-first
  multiline `wordWrap + shrink` fitting. Normal Unicode opportunities are
  preferred throughout font-size search; the original emergency fallback is
  accepted at the effective minimum, preserving overflow and clipping. The
  actual SAOUI French reproduction retains complete words at 14.7px instead
  of fragmented words at 15.7px, with the same 56×32 content box.
- Add optional RichLabel outline-safe layout, selected at startup, by a
  construction UIContext or per instance. The render-only default, existing
  instances, local rich styles, Label's outline/shrink behavior and EditableText
  input geometry remain compatible. No SAO or other application source changes.
- Update both manifests, Core's runtime engineVersion, READMEs, current
  contracts, architecture/context versions, package map and generated APIs.
  UI's Core peer remains `^3.2.1`: RichLabel's new policy works at that minimum;
  word-first fitting requires Core >= 3.6.0 within 3.x. Older accepted Core
  installations retain the previous fitting policy.
- Game, DragonBones, ui-runtime and Spine's existing peer ranges accept the
  releases and require no SDK bump. CLI templates select public `latest`.
  Caret-based examples and Templates can optionally update their locks; exact
  pins in SAO, Editor, Star Catcher, Card Booster and Skydive need explicit
  adoption. Skia's tilde ranges and Studio's older major versions remain
  separate migration work. Dependency declarations and consumer locks are unchanged.
- All nine SDK builds and 2,704 unit tests pass on Node 22.23.4. All 61 UI
  browser cases and six additional SAOUI-font cases pass across Canvas and
  WebGL 1/2, including unchanged default geometry, mixed styles, wrapping,
  clipping and stable layout. Strict new-test compilation, API coverage and
  22 API examples pass. The actual packed CLI builds both templates in
  development and release modes against public SDK dependencies.
- Core 3.6.0 and UI 5.3.0 shipped in that order on November 11.
  [Archive verification](#2026-12-18--verify-sdk-publication-records) confirmed both builds.

## 2026-11-11 — Examples and Templates adopt Core 3.5.2 / UI 5.2.3

- Verify npm latest and adopt Core 3.5.2 in demo, game and star-catcher plus
  Card Booster, MilfMaster, Runaway, Skydive and Tentax. Adopt UI 5.2.3 wherever
  already used. Preserve exact/caret styles, CLI 5.1.2, other tools and Node 22
  requirements; synchronize selected locks and current dependency documentation.
- Include text-raster reuse and bounded ProgressBar animations/default labels.
  Application source, KUI skins and startup configuration remain unchanged.
  Installed UI, Game, DragonBones and Spine peers share each application's
  registry Core instance. Lock integrities match npm. Skydive's existing release
  age exceptions add only the selected Core/UI patch versions.
- All eight strict-peer offline frozen installations, strict development/release
  builds and full declaration checks pass on Node 22.23.4. All 818 application
  unit tests and the provided architecture/resource checks pass.
- Demo/Game pass twelve development/release WebGL/Canvas checks with runtime
  Core 3.5.2, including native UI controls and selection. Star Catcher passes
  six development/release gameplay, restart and teardown tests.
- All five Templates pass development WebGL fixtures for startup and their
  existing controls/gameplay. MilfMaster additionally passes minified Canvas
  text-raster, viewport-edge and scroll-tail checks, plus development WebGL Slot
  KUI geometry, constructor identity, spin modes, skin replacement and teardown.
  These fixtures do not use production accounts. Temporary test pages and
  servers close after verification.

## 2026-11-11 — UI 5.2.3 published and verified

- Verify [npm @kurot/ui@5.2.3](https://www.npmjs.com/package/@kurot/ui/v/5.2.3)
  and its `latest` tag. The downloaded archive passes registry SHA-512 integrity
  and SHA-1 shasum checks; all 5,722 files match the tested local package byte
  for byte, including ProgressBar JavaScript, declarations and API documentation.
- Registry integrity:
  `sha512-hqxVIWUs2Ov4J4RtkRt9H6JfA89b+cgffxINh6Me9ZLq53m3SgeEqswSbm06wcoG3fSWSncyYn9cZINkHwyIMg==`.
  SHA-1: `767dd9063d9f8ef8d0030fe1b8bfdbe20f92d1ce`.
- npm `gitHead` is `558802c6e8dac2a0f9d335f1835d798abcb3c287`, the preceding
  Core commit, and does not include the then-uncommitted UI release changes.
  The complete archive comparison establishes the matching implementation;
  the following source/documentation commit records those changes without
  altering the published archive or its metadata.
- Mark the UI README and package CHANGELOG as published. The matching code
  passed the UI build, 668 unit tests, 52 Chromium cases across Canvas and
  WebGL 1/2, and 22 API examples against built and packed declarations. Core
  peer remains `^3.2.1`; other SDK versions and consumer dependencies stay
  unchanged. Publication-status documentation is updated only in the repository.

## 2026-11-11 — UI 5.2.3 release preparation

- Prepare only `@kurot/ui` for bounded ProgressBar animation targets/displays,
  exact fractional completion and default label precision. Repeated assignments,
  range changes, zero spans and immediate updates retain valid progress; public
  value reads, custom formatters, skin parts and change-event rules are preserved.
- Update the UI manifest, README, context/architecture versions, package map and
  generated API references. Core peer `^3.2.1` remains unchanged. ui-runtime's
  `^5.0.0` ranges accept the patch and need no release; CLI starters use `latest`.
  Existing examples and applications with compatible ranges can update their
  locks. Exact pins need an explicit update.
- The implementation passes all 668 UI unit tests and 52 Chromium cases,
  including skin-bound ProgressBar pixel checks in Canvas and WebGL 1/2.
  See the [published artifact checks](#2026-11-11--ui-523-published-and-verified).

## 2026-11-10 — Examples and Templates adopt Core 3.5.1

- Verify npm latest and adopt Core 3.5.1 in demo, game and star-catcher plus
  Card Booster, MilfMaster, Runaway, Skydive and Tentax. Synchronize selected
  locks and current dependency documentation, preserving exact/caret styles.
- UI stays at 5.2.2 and CLI at 5.1.2; other tools and Node 22 floors are
  unchanged. The patch corrects WebGL sampler mapping, interrupted captures
  and first-frame clearing. Applications retain their existing source and KUI.
- All eight strict-peer offline frozen installations, strict development/release
  builds and full declaration checks pass on Node 22.12.0/22.18.0. All 818
  application unit tests and provided architecture/resource checks pass.
  Installed native SDKs resolve the application's shared Core instance.
- The twelve demo/game development/release WebGL/Canvas cases pass with
  runtime Core 3.5.1; Star Catcher passes six gameplay/lifecycle cases.
- The five Templates pass development WebGL fixtures. MilfMaster also passes
  WebGL and minified Canvas outline, clearing/retyping, English/Japanese wrapping
  and scroll-tail checks, plus minified Canvas Slot KUI spin/skin/disposal checks.
  These use deterministic fixtures; temporary browser sessions and servers close.

## 2026-11-11 — Core 3.5.2 release preparation

- Prepare only `@kurot/core` for independent text-raster version tracking. Static
  TextFields reuse their Canvas pixels and GPU uploads across ordinary frames;
  Canvas snapshots cannot consume a pending GPU text update. Parent cache
  invalidation, dimensions, resolution, context recovery and upload retry retain
  their behavior. Native Label/RichLabel require no code migration.
- Update the manifest, runtime engineVersion, README, current package documents,
  version table and generated API references. Existing UI, Game, DragonBones,
  ui-runtime and Spine peers accept this patch; development-lock adoption is
  optional, with no dependent SDK release. CLI templates select `latest`.
  Caret-based applications can update their locks; exact 3.5.1 pins in SAO,
  Editor, Star Catcher, Card Booster and Skydive require explicit adoption.
  Skia's ~3.2.3 and Studio's Core 2.x baselines remain separate compatibility
  work. Consumer manifests and locks are unchanged by this release.
- WebGL1/2 static-text raster/upload counts change from [1,1,1] to [1,0,0],
  retaining one draw per frame. Ten targeted browser cases cover content/style,
  movement/alpha, bounds/density, nested caches, text masks, Canvas snapshots,
  upload failures and restoration. Label/RichLabel and shrink layout checks
  assert zero text uploads during unchanged repeated layout.
- In three M1 Max hardware trials, uncached scrolling rows reduce source
  uploads from 1,060 to 8 over 120 frames, with CPU render mean 0.890 → 0.588 ms
  and unchanged draws. FPS remains near 120. These fixture measurements do not
  establish the complete SAO page's performance.
- The isolated release source passes Core build and all 1,185 tests, UI build
  and its 641 baseline tests, 187 Core browser checks and 49 UI browser checks.
  Two Core cases require an external MP3 fixture and remain skipped. Strict
  fixture checks, API completeness and all 22 built-declaration examples pass;
  unrelated in-progress UI changes are excluded from this release source.
- [Core 3.5.2](packages/core/CHANGELOG.md#352--2026-11-11) shipped on November 11.

## 2026-11-10 — Core 3.5.1 release preparation

- Prepare only `@kurot/core` for complete multi-texture sampler mappings, explicit
  queued-clear targets and interrupted GPU cache capture protection. Consecutive
  cache updates retain their pixels, and disabling a cache before creating an
  object mask no longer leaves the previous frame visible. Existing cache APIs,
  Canvas fallback, input rules and clocks retain their contracts.
- Update the source/runtime version, README, architecture header, package map
  and generated API references. UI, Game, DragonBones, ui-runtime and Spine peers
  already accept this patch; their development-lock adoption is optional. CLI
  templates use `latest` and require no template or CLI release. Caret-based
  applications may update their locks; exact pins in SAO, Editor, Star Catcher,
  Card Booster and Skydive require explicit adoption. Skia's ~3.2.3 and Studio's
  Core 2.x baselines require separate compatibility work. Consumer code and
  dependencies are not changed by this preparation.
- Fix validation passed 1,185 Core and 641 UI tests, 177 browser checks (two
  external MP3 cases skipped), and 15 hardware-browser comparisons using the
  original independent probes against Core 3.4.0, npm 3.5.0 and the fixed code.
  WebGL1/2 cover alternating batch sizes, nested caches, filters, masks, changed
  and stable pixels, interrupted captures and context restoration.
- M1 Max list measurements retain about 120 FPS and identical draws/uploads.
  Three-trial median cached render means are 0.348 → 0.334 ms for scrolling and
  0.641 → 0.671 ms for continuous updates; no Canvas subtree redraws are added.
  These are fixture measurements, not the complete SAO Shop page.
- After the patch bump, Core build and all 1,185 tests pass again. The actual
  3.5.1 archive passes 30 GPU cache/sampler browser cases; all 22 API examples
  compile against built and packed declarations. Packed metadata, runtime
  engineVersion and 2,636 shipped API files agree on Core 3.5.1.
- [Core 3.5.1](packages/core/CHANGELOG.md#351--2026-11-10) shipped on November 10.
  See the [source comparison](#2026-12-18--verify-sdk-publication-records) for the registry commit discrepancy.

## 2026-11-10 — Examples and Templates adopt Core 3.5.0 / UI 5.2.2

- Verify npm latest and adopt Core 3.5.0 in demo, game and star-catcher plus
  Card Booster, MilfMaster, Runaway, Skydive and Tentax. Adopt UI 5.2.2 where
  already used, retaining exact/caret declarations and selected project locks.
- Synchronize current dependency docs. CLI remains 5.1.2; Game 3.0.1, animation
  adapters, ui-document 0.14.0 and unrelated tools retain their existing versions.
  Native SDKs resolve the application's shared Core. Authored KUI, application
  source, resource adapters and clock/background-policy settings are unchanged.
- All eight strict-peer offline frozen installations, strict development/release
  builds and full declaration checks pass on the existing Node 22.12.0/22.18.0
  floors. All 818 application unit tests and provided architecture/resource
  checks pass.
- All twelve demo/game development/release WebGL/Canvas cases pass with
  runtime Core 3.5.0, including native controls, selection and drag cancellation.
  Star Catcher passes all six gameplay/lifecycle browser cases.
- The five Templates pass development WebGL fixtures. MilfMaster additionally
  passes development WebGL and minified-release Canvas text checks for outline
  pixels, all viewport edges, clearing/retyping, English/Japanese wrapping and
  scroll tails. Minified Canvas Slot KUI passes constructor identity, three spin
  modes, skin replacement and teardown. Fixtures are deterministic; temporary
  browser sessions and servers close afterward.

## 2026-11-10 — Core 3.5.0 published and verified

- [npm @kurot/core@3.5.0](https://www.npmjs.com/package/@kurot/core/v/3.5.0)
  is published and marked `latest`. The downloaded archive is byte-identical to
  the tested clean-checkout candidate: 692,209 bytes, 3,331 files. Both the
  registry SHA-512 integrity and SHA-1 shasum match the downloaded bytes.
- npm `gitHead` and the annotated tag `@kurot/core@3.5.0` identify the same
  [release source](https://github.com/kurot-engine/kurot/commit/d6a2f18769ab2d3065752d450a70e74bf566cb18).
  Publication documentation is committed afterward and does not change the
  immutable published archive.
- The matching candidate passed the clean Core build and all 1,185 tests,
  20 GPU cache checks against the actual archive, and all 22 API examples against
  built and packed declarations. The feature also passed UI's 641 tests, 167
  visual checks and 20 GPU checks on M1 Max Metal hardware. The two skipped
  visual cases require an external MP3 fixture; existing golden images remain
  unchanged. No consumer dependencies or application code are changed here.
- Verified integrity:
  `sha512-fdMjvJw3v0G93WCWJPSsA7+I7Xz78iZTuyz0GVq28EQZfSfzwO3TQlmRMnyuB8G6T0ph92iKZx8uwBRTVN83yw==`.

## 2026-11-10 — Core 3.5.0 release preparation

- Prepare only `@kurot/core` for WebGL GPU subtree caching. Existing
  `cacheAsBitmap` / `cacheAsTexture` configuration captures directly into reusable
  GPU framebuffer textures; Canvas keeps its bitmap fallback. Nested effects,
  invalidation, resolution changes, teardown and context restoration are covered.
  Player Draw Calls now include offscreen cache/effect submissions.
- Update the manifest, runtime engineVersion, README, architecture header,
  package map and generated API references to 3.5.0. Game/UI inherited API pages
  describe the corresponding Core behavior; their runtime code is unchanged.
- UI, Game, DragonBones, ui-runtime and Spine peers already accept 3.5.0;
  development locks may adopt it separately without dependent SDK releases.
  CLI templates use latest; demo/game and caret-based Templates can adopt by
  updating their locks. SAO 3.4.0, Star Catcher, Card Booster, Skydive and Editor
  pins require explicit adoption. Skia and its demo's ~3.2.3 ranges exclude this
  minor; Studio remains on Core 2.x. Consumer manifests and locks are unchanged.
- Feature validation passed Core's 1,185 tests and UI's 641 tests, 167 visual
  checks (two external MP3 fixtures skipped), and 20 WebGL cache checks on M1 Max
  Metal hardware. Existing visual goldens were retained. In the native scrolling
  List fixture, frequently updated caches reduced CPU render mean from 0.661 to
  0.541 ms and source uploads from 1,060 to 8 over 120 frames; FPS stayed near
  120. Stable caches added about 0.09 ms, and rebuilding every row was not faster.
  These measurements do not establish performance of the complete SAO Shop page.
- After the 3.5.0 bump, a clean Core build and all 1,185 tests passed again.
  API completeness and all 22 examples passed against both built declarations
  and extracted packages; the Core archive includes 2,636 generated API files.
- See the [published artifact and tag](#2026-11-10--core-350-published-and-verified).

## 2026-11-10 — Core 3.4.0 release preparation

- Prepare only `@kurot/core` for optional background logic and recovery. The
  public setting is `backgroundPolicy: 'pause' | 'continue'`, defaulting to
  pause. Continue shares one fixed-frame logical clock across frame callbacks,
  Tween and Timer, skips hidden drawing and replays debt in separate bounded
  tasks. Visibility cannot release a business pause; stop/destroy cancels work.
- Update the manifest, runtime engineVersion, README, package map and generated
  API references to 3.4.0. Projects enabling continue must select Core >= 3.4.0
  and connect separate frame/second schedulers to it; server time stays on the
  real-world clock. SAO adoption was tested in an isolated installation; its
  business logic, PureMVC and installed dependency lock are not part of this
  engine release commit.
- UI, Game, DragonBones, ui-runtime and Spine peers already accept Core 3.4.0;
  their development-lock adoption is optional and requires no SDK release.
  CLI templates use latest, while demo/game and caret-based Templates can adopt
  via lock updates. Star Catcher, SAO, Card Booster, Skydive and Editor pins
  need explicit adoption. Skia and its demo's ~3.2.3 range need a separate
  compatibility update; Studio's Core 2.x baseline remains a separate migration.
  Consumer manifests, peer minima and locks are unchanged here.
- All nine SDK builds and 2,635 unit tests passed for this feature. After final
  naming/version changes, Core's build and all 1,184 tests passed again. The
  3.4.0 archive passed SAO build/typecheck and all 432 tests: two real reports at
  0.25/1/2 speed preserve steps, animation frames and notifications through
  recovery with both frame-source configurations. The background probe advances
  60 frames and two second callbacks over two seconds, with zero hidden draws.
- Chromium checks pass with controlled visibility and host callback suspension,
  including recovery, business pause and destruction. This does not certify
  actual mobile OS freezing or notification delivery. API completeness and all
  22 built/packed examples pass. Both packed CLI templates already passed their
  development/release builds for this feature; git diff whitespace checks pass.
- [Core 3.4.0](packages/core/CHANGELOG.md#340--2026-11-10) shipped on November 10.

## 2026-11-10 — UI 5.2.2 release preparation

- Prepare only `@kurot/ui` for the [Label and RichLabel width recovery fix](packages/ui/CHANGELOG.md#522--2026-11-10).
  Preserve preferred width across layout reflow so automatic Groups can grow
  after shorter text or relaxed constraints. maxWidth plus shrink expands before
  reducing renderedSize; current parent width/height bounds, wrapping, outline
  insets and minimum-size overflow keep their existing contracts.
- Core stays at the `^3.2.1` peer minimum. ui-runtime accepts this patch through
  its `^5.0.0` peer/development range and needs no release. The CLI game template
  uses `latest`; the game example and caret-based Templates can adopt through
  installation/lock updates. Fixed pins in SAO, Card Booster, Skydive and Editor
  require explicit adoption. Skia and its demo's `~5.1.2` range require a separate
  5.2 compatibility update; Studio's UI 3.x baseline remains a separate migration.
  No consumer manifests or locks are changed in this release preparation.
- All nine SDK builds and 2,626 unit tests pass, including 641 UI cases. All 49
  UI Chromium cases pass across Canvas and WebGL 1/2, including identical pixels
  after text round trips and stable repeated validation. The original reproduction
  passes against built UI with Core 3.3.0 without a diagnostic reset.
- ui-runtime's 91 tests pass with both its accepted dependency lock and local
  Core/UI source. Both packed CLI templates build in development/release modes;
  all 22 API examples compile against built and packed declarations. API references
  and current package documentation identify UI 5.2.2.
- [UI 5.2.2](packages/ui/CHANGELOG.md#522--2026-11-10) shipped on November 10.

## 2026-11-09 — Game example and Templates adopt UI 5.2.1

- Verify npm latest and adopt UI 5.2.1 in the game example, Card Booster,
  MilfMaster, Runaway, Skydive and Tentax. Synchronize current dependency docs
  and locks while retaining version-range styles. Other examples and SDKs are
  already current; Core stays at 3.3.0 and CLI at 5.1.2.
- Retain application source and authored KUI; sparse ItemRenderer skins receive
  the published Skin fallback-state fix through the dependency update.
- All six strict-peer offline frozen installations, strict development/release
  builds and full declaration checks pass on Node 22.12.0/22.18.0. The five
  Templates pass all 814 existing unit tests and provided architecture/resource
  checks. Installed native SDKs share the application's Core instance.
- The existing demo/game browser runner passes all twelve development/release
  WebGL/Canvas cases, including row press/selection, retargeting, radio states
  and drag cancellation. All five Templates pass their development WebGL
  fixtures; MilfMaster also passes minified-release Canvas Slot KUI. Checks use
  deterministic fixtures and close their temporary servers/browser sessions.

## 2026-11-09 — UI 5.2.1 release preparation

- Prepare only `@kurot/ui` for the [Skin state fallback fix](packages/ui/CHANGELOG.md#521--2026-11-09).
  Resolve unknown nonempty requests to the first declared state before undoing
  overrides. An unchanged effective state retains mounted content and its hit
  target. Empty-state reset, declared states and scrolling cancellation retain
  their existing contracts. Core touch rules and application skins are unchanged.
- The Core peer stays at `^3.2.1`. ui-runtime accepts the patch through its
  `^5.0.0` peer/development range and needs no release: its changes only make
  test fixtures explicit about the base state and complete Canvas text metrics.
  CLI's game template uses `latest`; caret-based examples/Templates may adopt
  through a lock update. Exact pins such as SAO's 5.2.0 need an explicit update.
  Skia's `~5.1.2` range still needs separate 5.2 compatibility adoption.
- On Node 22.23.4, the UI build, all 622 unit tests and 46 Chromium cases pass.
  Native mouse checks in Canvas/WebGL 1/2 retain both content pixels through
  repeated presses, with no detach/reattach and one core tap plus one item tap
  per valid click. The original reproduction passes with compiled and packed
  UI, without the test's simulated fallback.
- All 91 ui-runtime tests pass with both its accepted Core/UI 3.0.0/5.0.0 lock
  and the local Core/UI source. Regression fixtures pass strict TypeScript;
  all six API tooling tests and 22 built/packed API example checks pass.
- [UI 5.2.1](packages/ui/CHANGELOG.md#521--2026-11-09) shipped on November 9.

## 2026-11-09 — Examples and Templates adopt Core 3.3.0 / UI 5.2.0 / CLI 5.1.2

- Adopt published Core 3.3.0 and CLI 5.1.2 in demo, game and star-catcher
  plus Card Booster, MilfMaster, Runaway, Skydive and Tentax; adopt UI 5.2.0
  where already installed. Synchronize current dependency documentation and
  each selected lock, retaining version-range styles and unrelated tools.
- Keep Game 3.0.1, animation adapters, ui-document 0.14.0 and Node 22 floors.
  All installed native SDKs resolve the same Core instance. Existing project
  image adapters and authored KUI remain unchanged; adopting CLI's revised
  starter does not rewrite existing application startup.
- All eight strict-peer offline frozen installations, strict development/
  release builds and full declaration checks pass on the existing Node
  22.12.0/22.18.0 project floors. All 818 existing application unit tests and
  provided architecture/resource checks pass.
- Twelve demo/game development/release browser cases pass with WebGL/Canvas,
  including native resource loading, radio states, row retargeting and Scroller
  drag cancellation. Star Catcher passes all six gameplay/lifecycle browser cases.
- All five Templates pass their existing development WebGL fixtures. MilfMaster
  also passes minified-release Canvas Slot KUI, constructor identity, three spin
  modes, skin replacement and teardown. Browser checks use deterministic fixtures;
  their temporary servers and browser sessions close afterward.

## 2026-11-09 — Core 3.3.0, UI 5.2.0 and CLI 5.1.2 published and verified

- All three downloaded npm archives are byte-identical to their tested clean-checkout
  candidates. Their SHA-512 integrity, SHA-1 shasum, package versions and `latest`
  tags match the release records. Publication times below are UTC.

| Package | Published at | Archive bytes |
| --- | --- | --- |
| [@kurot/core@3.3.0](https://www.npmjs.com/package/@kurot/core/v/3.3.0) | 12:15:47 | 675,240 |
| [@kurot/ui@5.2.0](https://www.npmjs.com/package/@kurot/ui/v/5.2.0) | 12:27:08 | 555,541 |
| [@kurot/cli@5.1.2](https://www.npmjs.com/package/@kurot/cli/v/5.1.2) | 12:35:45 | 370,971 |

- Each registry `gitHead` is [`6fd498a0`](https://github.com/kurot-engine/kurot/commit/6fd498a084023ac1b78f8b0a79564ea735325fed).
  The annotated tags `@kurot/core@3.3.0`, `@kurot/ui@5.2.0` and
  `@kurot/cli@5.1.2` identify that release source. Publication documentation is
  committed afterward; it does not change the immutable package contents.
- UI retains Core peer `^3.2.1`; complete resource sharing requires Core 3.3.0.
  CLI retains Node >=22.12.0 and ui-document `^0.14.0`. Applications retain
  their existing locks and custom adapters until explicitly upgraded.
- A fresh registry install on Node 22.23.4 creates both `game` and `empty`
  starters with CLI 5.1.2 and Core 3.3.0 (plus UI 5.2.0 for `game`). Both
  pass strict-peer installation, strict TypeScript checking and development/
  release builds. Game and UI resolve the same Core instance. The byte-identical
  artifacts retain the candidate's 2,597 SDK unit tests, 43 UI browser tests and
  22 built/packed API example checks.

Verified registry SHA-512 integrity:

- `@kurot/core@3.3.0`: `sha512-xugN6kC+j8EyVNzZqEqfTFwRGBRsSqU77fGouNsrMM2TISznzoDkmJLnTYRUJJ2hYcCGclvgfcDAvGMlg1zSMQ==`.
- `@kurot/ui@5.2.0`: `sha512-Gol9V5RUSTAPVzWvaes/vR/Fcm35VSIpp27M+WybfOro90svZx/akFyVBbLtY6VVbT4PS8lqGJKZ1el0K+CF5w==`.
- `@kurot/cli@5.1.2`: `sha512-QpdNOME9l+fVlVEKGt2Pk1uP3OpHq1pigYhhjVARN7ZJZZU7f7jlgjuTFdn+I9mu7hrX8M7+s8ngSJB5O0jg1Q==`.

## 2026-11-09 — Core 3.3.0, UI 5.2.0 and CLI 5.1.2 release preparation

- Prepare Core's shared resource loading, UI's resource-aware DefaultAssetAdapter
  and the CLI game template's adoption of that adapter. See the package release
  notes for [Core](packages/core/CHANGELOG.md#330--2026-11-09),
  [UI](packages/ui/CHANGELOG.md#520--2026-11-09) and
  [CLI](packages/cli/CHANGELOG.md#512--2026-11-09). The packages
  [shipped in that order](#2026-11-09--core-330-ui-520-and-cli-512-published-and-verified)
  so new scaffolds resolve the complete runtime capability.
- UI keeps its Core peer at `^3.2.1` and its accepted development lock. Complete
  cold frame, manifest URL and pending group sharing requires Core 3.3.0 plus
  UI 5.2.0; basic named/URL loading remains compatible with older supported Core.
  Applications own cached textures and can retain their explicit adapters.
- Game, DragonBones and ui-runtime accept the new Core/UI versions through their
  existing peer/development ranges and need no release. CLI's ui-document
  dependency is unchanged. CLI templates use `latest`; caret-based examples and
  external Templates may adopt through a lock update. Exact pins in Star Catcher,
  SAO, Editor and some Templates need explicit version updates to adopt. Skia's
  `~3.2.3`/`~5.1.2` peers exclude these new minors and need separate compatibility
  validation before adoption. No consumer projects are upgraded in this change.
- On Node 22.23.4, Core/UI/CLI builds and all nine SDK unit suites pass
  (2,597 tests), along with all 43 UI Chromium tests. Both packed CLI starters
  pass strict-peer installation and development/release builds. API verification
  passes six tooling tests and compiles all 22 examples against both built and
  source-free packed declarations, with no missing public symbols or members.
- Packed Core/UI browser verification confirms one versioned image request and
  immediate texture identity/pixel reuse after rebuilding a native List.
  Registry Core 3.2.1 also passes compiled UI's named/URL cache and concurrency
  checks. SAO's manifest conversion, aliases, analyzers and version settings
  remain project-owned.

## 2026-11-09 — UI 5.1.5 release preparation

- Prepare only `@kurot/ui` for the [Scroller fix](packages/ui/CHANGELOG.md#515--2026-11-09).
  The original touch end reaches outer gesture listeners once, while scrolling
  cancels item and button activation. Core's global tap rules are unchanged.
- The Scroller fix first shipped in [UI 5.2.0](packages/ui/CHANGELOG.md#520--2026-11-09).
  npm has no separate 5.1.5 release. The Core peer remains `^3.2.1`.
  The ui-runtime range `^5.0.0` and game example range `^5.1.4` accept 5.2.0.
  SAO's exact 5.1.4 pin and Kurot-Skia's `~5.1.2` range require explicit
  dependency and lock updates to receive the fix.
- UI builds on Node 22; all 607 unit and 42 Chromium tests pass. The ten
  Scroller regression cases cover original event identity and coordinates,
  successive drags, cancellation, multiple fingers, nesting and rebound.
  All 22 shared API examples compile against both built and packed declarations.

## 2026-11-09 — Examples and Templates adopt UI 5.1.4 / CLI 5.1.1

- Verify npm availability and adopt CLI 5.1.1 in demo, game and star-catcher
  plus Card Booster, MilfMaster, Runaway, Skydive and Tentax; adopt UI 5.1.4
  where already used. Preserve exact/caret declarations, Node 22 floors,
  Core 3.2.3, Game 3.0.1, document 0.14.0 and other tool versions/integrity.
- Pick up List pressed-renderer tracking and skin-state fixes, RadioButton
  appearance reset, unified application/namespace constructor identity and
  successful dev export refresh. Rebuild ordinary project outputs without
  changing application source or authored KUI. Update current documentation
  and the module-graph contract behind canonical component imports.
- All eight strict-peer offline frozen installs, strict development/release
  builds and full declaration checks pass on the existing Node 22.12.0/22.18.0
  project floors. All 818 application tests pass, with existing architecture,
  resource and tool checks. Each project's native SDKs resolve the same Core.
- Twelve demo/game development/release WebGL/Canvas browser cases pass. The
  gallery additionally verifies radio press/deselection/clear states, exactly
  one itemTap when the pressed hit child is replaced, taps on the selected row
  and Scroller drag cancellation. Core touchTap remains suppressed during
  child retargeting while List still selects the original data item.
- Star Catcher passes three gameplay/lifecycle browser cases per build. All
  five Templates pass their existing development WebGL fixtures; MilfMaster
  also passes minified-release Canvas Slot KUI, constructor identity, three
  spin modes, Skin replacement and teardown. All eight CLI dev commands serve
  the generated HTML, import maps and scripts; temporary servers stop afterward.
  Browser verification uses deterministic fixtures.

## 2026-11-09 — UI 5.1.4 release preparation

- Prepare only `@kurot/ui` for the [List and ItemRenderer fixes](packages/ui/CHANGELOG.md#514--2026-11-09).
  A tap can begin and end on different children of the same data row; scrolling
  and recycling still cancel the tap. Selected rows keep their `down` appearance
  when the skin omits `downAndSelected`.
- The Core peer stays at `^3.2.1`. The ui-runtime peer and development ranges
  (`^5.0.0`), CLI game template (`latest`) and game example (`^5.1.2`)
  accept this patch. Applications pinned to an earlier patch, including SAO
  at 5.1.3, must update their declaration and lock to adopt 5.1.4.
- The UI build, all 599 unit tests and all 42 Chromium tests passed on Node 22.
  All 22 shared API examples compile against both built and packed declarations.

## 2026-11-09 — UI 5.1.3 release preparation

- Prepare `@kurot/ui` for the [RadioButton skin fix](packages/ui/CHANGELOG.md#513--2026-11-09).
  Selecting another radio or clearing the group now restores the old radio's
  idle skin. No changes to public APIs, KUI skins or the Core `^3.2.1` peer.
- Only UI shipped this patch. The ui-runtime peer and development range
  (`^5.0.0`), the CLI game template (`latest`) and the game example
  (`^5.1.2`) accept the patch. Applications pinned to 5.1.2, including SAO,
  must update their dependency and lock to receive the fix in 5.1.3.
- The UI build, all 594 unit tests and 42 browser tests passed on Node 22.
  The generated reference has no missing exports or members; all 22 shared API
  examples compile against both built and packed declarations.

## 2026-11-08 — CLI 5.1.1 published and verified

- [npm](https://www.npmjs.com/package/@kurot/cli/v/5.1.1) published CLI 5.1.1 at 15:30 UTC and marked it `latest`. The [downloaded archive](https://registry.npmjs.org/@kurot/cli/-/cli-5.1.1.tgz) is byte-identical to the tested candidate (370,784 bytes, 304 files). Its verified registry integrity is `sha512-wqqR3pd94dDWYdPszZOQVGcb3H38DU5SZmYjUVyG3ecMB6cAtnGb71heK4RE2yQN5nYtH7pXFx7CUoSLLak5cQ==`.
- npm's `gitHead` and the annotated tag `@kurot/cli@5.1.1` point to the same [release source](https://github.com/kurot-engine/kurot/commit/de42bd67109a3f6a8223b071d2e1cd1c691fc2f0). All 11 [CI jobs](https://github.com/kurot-engine/kurot/actions/runs/42494389284) passed on that commit.
- Only the CLI was released. During `kurot dev`, adding a reusable component now refreshes its namespace even when another source build is in flight. See the [CLI changelog](packages/cli/CHANGELOG.md#511--2026-11-08).
- SDK dependencies, Node requirements and consumer locks are unchanged. Projects on `^5.0.0` or `~5.1.0` can update their lock. Projects pinned to 5.1.0 or on `~5.0.0` must change their CLI declaration to adopt the fix.
- All 224 CLI tests passed. The packed CLI built both starters in development and release on Node 22.12.0 and 22.23.4. A running `kurot dev` served the new component export after its first successful refresh; the generated module loaded and the component could be instantiated without restarting the server.
- A fresh npm registry install on Node 22.12.0 also reported version 5.1.1, served and instantiated a newly added component without restarting `kurot dev`, and built the project for release.

## 2026-11-08 — CLI 5.1.0 published and verified

- [npm](https://www.npmjs.com/package/@kurot/cli/v/5.1.0) published CLI 5.1.0 at 15:02 UTC and marked it `latest`. The [downloaded archive](https://registry.npmjs.org/@kurot/cli/-/cli-5.1.0.tgz) is byte-identical to the tested candidate and matches the registry integrity: `sha512-hVVzMKLUzuP+9TSzGF7pDF4wh0yUL+q/4IlLSfd0NPbqjKxd3dyl4/tKGkl+nHcck32S16gArizmmGyvs5UiZw==`.
- The registry's `gitHead` is the previous commit (`c47dbf69`). The annotated tag `@kurot/cli@5.1.0` points to the [matching source](https://github.com/kurot-engine/kurot/commit/15c95783ec1fef35c00703588c156c020804262c). A clean build of that commit reproduced all 300 file paths and contents. The only file permission difference was `templates/game/template/web/logo.png` (`0600` on npm, `0644` in the clean repack).
- CLI 5.1.0 shares project modules between the game and custom KUI namespaces and compiles state-dependent children with `includeIn`. Node, ui-document and engine runtime requirements are unchanged. See the [CLI changelog](packages/cli/CHANGELOG.md#510--2026-11-08).
- Only the CLI was released. Projects on `^5.0.0` can update their lock to adopt 5.1.0; exact 5.0.0 and `~5.0.0` consumers must update their declarations. SAO can now replace its 5.0.0 patch with the published version. This release record does not change any consumer locks.
- All 222 CLI tests passed. The packed CLI scaffolded both `game` and `empty` and built each in development and release on Node 22.12.0 and 22.23.4. All 59 shipped JavaScript files match the patched CLI used for SAO's regression checks byte for byte.
- A fresh registry install of 5.1.0 on Node 22.12.0 also created both starters. Each resolved the published CLI, installed with strict peer checks and built for development and release.
- During post-publication verification on macOS, two parallel test runs each timed out waiting for one filesystem watcher event: the stage config test in one run and the resource manifest test in the other. Both tests passed in the other run.

## 2026-11-08 — Examples and Templates adopt CLI 5 and Node 22

- Update demo, game and star-catcher plus Card Booster, MilfMaster, Runaway,
  Skydive and Tentax to registry Core 3.2.3 and CLI 5.0.0. Adopt Game 3.0.1
  and Atlas 0.1.1 where already used. Preserve exact/caret policies, UI 5.1.2,
  document 0.14.0, animation adapters and unrelated tool versions/integrity.
  CLI adds its required jiti dependency and associated optional peer contexts.
- Add .nvmrc selecting Node 22 to all eight projects. Examples declare
  Node >=22.12.0; the five games declare >=22.18.0 for existing native TypeScript
  tools and synchronous test hooks. Star Catcher's CLI commands use the CLI's
  config loader directly; tsx remains for its browser runner. SDK peer minima,
  KUI files and application source are unchanged.
- All eight strict-peer offline frozen installs, strict development/release
  builds and complete declaration checks pass. The examples also pass on exact
  Node 22.12.0; all five games pass on exact Node 22.18.0, including all 818
  existing application tests and their architecture/resource/tool checks.
- All eight CLI 5 dev commands serve valid generated HTML, import maps and
  scripts on those respective Node floors. Temporary servers are stopped after
  each check. Atlas 0.1.1 decodes and repacks both games' existing business PNGs
  without mutating inputs or writing resources. Native SDKs resolve one shared
  Core 3.2.3 per application. Synchronize current project docs and adoption logs.
- Browser checks pass on the respective Node floors: 12 demo/game development/
  release WebGL/Canvas startup cases and six Star Catcher gameplay/lifecycle
  cases. Templates pass their existing development WebGL fixtures; MilfMaster
  additionally passes minified-release Canvas Slot KUI, three spin modes, input,
  Skin replacement and teardown. No live backend or application-source change
  is included in this dependency adoption.

## 2026-11-08 — CLI 5.0.0 published and verified

- [npm](https://www.npmjs.com/package/@kurot/cli/v/5.0.0) published `@kurot/cli@5.0.0` at 11:16 UTC and marked it `latest`. Its `gitHead` and the annotated tag `@kurot/cli@5.0.0` point to the [tested source](https://github.com/kurot-engine/kurot/commit/5c3841abfee3c6a252bda04787ef0b5358840569). All 11 [CI jobs](https://github.com/kurot-engine/kurot/actions/runs/42473679020) passed on that commit.
- The [npm archive](https://registry.npmjs.org/@kurot/cli/-/cli-5.0.0.tgz) matches its registry integrity: `sha512-y6dT0JciLkUYrVafZ/2QmT2rc3Gqv1qNz6ypERvJYXgelP88k2DEqDoe12ntjaK5qHi1rqhCx9RrU5lkpSWYTw==`. All 299 file paths and contents match the tested archive. The archives themselves are not byte-identical: the tar entry for `templates/game/template/web/logo.png` changed from `0644` to `0600`; no file contents changed.
- Installed the published version on Node 22.12.0, created both `game` and `empty`, installed their dependencies with strict peer checks, and ran `pnpm build` and `pnpm release` in both. All four builds passed. Fresh npm and pnpm installs both produced a `0644` logo in the installed CLI and in the generated game; the development and release builds preserved the image contents.

## 2026-11-08 — Verified SDK publication and CLI 5.0.0 preparation

- Downloaded and verified the registry SHA-512 for CLI 4.1.3, Atlas 0.1.1, Core 3.2.3, Game 3.0.1 and ui-runtime 0.13.0. Clean builds of the release source reproduced all five npm archives byte for byte.
- The npm metadata records the earlier `gitHead` (`433a376a`). Use the annotated tags `@kurot/cli@4.1.3`, `@kurot/atlas@0.1.1`, `@kurot/core@3.2.3`, `@kurot/game@3.0.1` and `@kurot/ui-runtime@0.13.0` at `57e3f50a` for the matching source. Repository publication markers are updated separately from immutable package contents.
- Prepare CLI 5.0.0 only. Its Node minimum moves from 20 to 22.12.0. CLI and generated projects declare this requirement, and the repository and templates select Node 22 via `.nvmrc`. A CLI 4.x range or exact lock does not adopt 5.x automatically. Configs, KUI and browser SDK contracts are unchanged; application adoption is separate.
- CI builds and tests all nine packages on the Node 22 line, exercises the packed CLI on both the current 22.x and 22.12.0, and checks Core/UI in Chromium. See the [CLI 5.0.0 publication](#2026-11-08--cli-500-published-and-verified).

## 2026-11-08 — SDK review fixes prepared for publication

- Prepare CLI 4.1.3 and Atlas 0.1.1 for filesystem and PNG input boundaries; Core 3.2.3 and Game 3.0.1 for cancellation, player and sound ownership; ui-runtime 0.13.0 for collision-free instance keys and lookup helpers.
- Core 3.2.3 also fixes a one-sample overrun at the end of finite Web Audio loops, reproduced with a template MP3 and a deterministic PCM fixture.
- Keep existing dependency and peer minima. UI changes only the multiline browser test. No UI, ui-document, DragonBones or bitmap-font release is needed. Existing application installations and locks are unchanged. In particular, Editor/Studio must explicitly select ui-runtime 0.13.0 and audit special-character ID lookups to adopt it.
- All nine packages build and pass 2,555 package tests. Core passes 148 browser tests (including real MP3 loops), UI passes 42, and all six Linux visual checks pass. Core/UI benchmark smoke passes without a reference-machine regression gate.
- With all five candidates installed under strict peer checks, Star Catcher
  passed three browser cases in both development and release builds. All 22
  API examples typechecked against built declarations and packed packages.
  See the [five published archives](#2026-11-08--verified-sdk-publication-and-cli-500-preparation).

## 2026-11-08 — Core 3.2.2 / UI 5.1.2 publication and application adoption

- Verify exact npm versions/latest tags, registry integrity records and UI's
  unchanged Core ^3.2.1 peer. Synchronize source publication markers; uploaded
  archives retain their original preparation documentation. No SDK is republished.
- Adopt Core 3.2.2 and UI 5.1.2 where used in demo, game, star-catcher,
  Card Booster, MilfMaster, Runaway, Skydive and Tentax. Preserve exact/caret
  declarations, CLI 4.1.2, Game 3.0.0 and other SDK/tool versions. All unrelated
  package records and integrity values remain unchanged; configured UI/Game/
  DragonBones/Spine packages resolve the same registry Core per application.
- Update current README/context references and per-game adoption records. Retain
  Skydive's release-age policy with explicit exemptions for the selected Core/UI
  patches. Editor, other SDK development locks and application code are unchanged.
- All eight strict-peer offline frozen installations, strict development/release
  builds and complete declaration checks pass. Existing unit suites pass all
  818 tests, plus architecture/resource/tool checks where provided.
- Demo/game pass 12 development/release WebGL/Canvas startup cases with runtime
  3.2.2, shared native UI identity, gallery button input and narrow-screen checks.
  Star Catcher passes all three gameplay/input/lifecycle browser cases against
  each build output, including repeated restarts and final listener cleanup.
- Templates pass development WebGL fixture checks for Card Booster interaction,
  Skydive component/lifecycle behavior, Runaway gameplay and Tentax navigation/
  disposal. MilfMaster's real-frame typing/wrapping/scroll regressions pass
  development WebGL and minified-release Canvas; native raster/outline comparisons
  pass development Canvas and minified-release WebGL. No application source or
  regression expectation changes are needed. Temporary browser servers close
  after verification; live backend integration is outside these fixture checks.

## 2026-11-08 — Core 3.2.2 / UI 5.1.2 preparation

- Prepare two patch releases: Core retains text overhang/italic/AA ink and
  restores mixed-height row-scroll access; UI reduces excess vertical outline
  space and shares horizontal italic protection across measurement, fitting and
  painting. Stable font frames, baselines and public signatures remain intact.
  Synchronize README/context/architecture indexes, runtime engineVersion and
  generated API references.
- Keep UI's Core ^3.2.1 peer, compatible ^3.2.0 development range and registry
  3.2.1 lock. Core 3.2.2 and UI 5.1.2
  [shipped together](#2026-11-08--core-322--ui-512-publication-and-application-adoption)
  to deliver both fixes.
- Game/DragonBones Core ^3.0.0 and ui-runtime Core ^3.0.0 / UI ^5.0.0 peers
  accept these patches. Their SDK versions and supported minima stay unchanged;
  development lock adoption is optional. CLI's latest starters need no change;
  ui-document, Atlas and bitmap-font are unaffected.
- Demo/game and MilfMaster/Runaway/Tentax ranges accept the new patches with
  explicit installation/lock updates. Star Catcher pins Core 3.2.1; Card Booster,
  Skydive and Editor pin Core 3.2.1 / UI 5.1.1, so adopting them requires a
  manifest update. Reskin's Core ^2.5.4 still requires a separate major migration.
  This preparation changes no application or template dependencies.
- Both package builds and all 1,173 Core / 586 UI unit tests pass. API generation
  and coverage checks pass with no missing public entries; six documentation
  tooling tests and all 22 strict examples pass against both built and
  source-free packed declarations. Packed manifests and API metadata agree on
  Core 3.2.2 / UI 5.1.2.

## 2026-11-07 — Mixed-height text row-scroll correction

- Fix dynamic TextField's terminal row becoming unreachable after a taller
  row. Calculate its actual visible height from candidate row starts and gaps,
  retaining the more-than-half-row threshold and nominal input calculation.
  Cover a fitting 32px title and 16px body as the primary reproduction.
- The fitting-title, gap and exact-half-row regressions fail before the fix.
  All 24 added unit cases pass, including ordinary equal-height rows, input,
  resize, overlapping rows and the original large-font boundary.
- Core build and strict fixtures pass; all 1,173 Core and 586 UI unit tests
  pass. All twelve real Chromium/WebKit scrolling cases pass on Canvas,
  WebGL 1/2 and 1x/2x targets, comparing scrolled text with standalone pixels.
- This correction shipped in [Core 3.2.2](#2026-11-08--core-322--ui-512-publication-and-application-adoption).
  The original fix left dependencies and application code unchanged.

## 2026-11-07 — Examples and Templates adopt the text-alignment patches

- Adopt registry Core 3.2.1 and UI 5.1.1 where already used in demo, game,
  star-catcher, Card Booster, MilfMaster, Runaway, Skydive and Tentax. Preserve
  exact/caret declarations, pnpm, other package versions and one shared Core
  per application. Current consumer documentation follows the installed patch.
- All eight strict-peer offline frozen installations, strict development/release
  builds and complete declaration checks pass. Existing unit suites pass all
  818 tests; architecture/resource/tool checks pass where provided.
- Demo/game ordinary and gallery routes pass 12 development/release startup
  cases across WebGL and Canvas, with runtime 3.2.1, native class identity,
  gallery button input, no browser/resource errors and a narrow-layout check.
  Star Catcher passes three browser cases for each output.
- Templates pass their existing development WebGL fixture suites: Card Booster,
  Runaway, Skydive lifecycle and Tentax navigation/disposal. MilfMaster's Drama
  typing regression passes development WebGL and minified-release Canvas;
  outline capture passes development Canvas and release WebGL. Its independent
  raster reference now uses stable font frames, retaining zero pixel tolerance.
- Template release builds/types pass; full gameplay, live-backend and complete
  renderer matrices are not repeated for this dependency-only adoption.
  No SDK bump, CLI starter edit or application publication is required. CLI
  starters already use latest. Editor is outside this adoption's final scope.

## 2026-11-07 — Core 3.2.1 / UI 5.1.1 publication

- Verify both exact npm versions/latest tags and the published UI Core ^3.2.1
  peer. Core was published before UI. Downloaded SHA-512/SHA-1 integrity and
  archive bytes match the tested preparation: all 3,295 Core and 5,720 UI files
  are identical. The same artifacts already passed the 84 text browser cases.
- Published UI's development range ^3.2.0 accepts Core 3.2.1 and is not a
  consumer runtime dependency. No metadata fix or repeat UI publication is
  needed. Refresh only the UI development installation/lock to registry Core
  3.2.1, preserve declared ranges/transitive versions and verify frozen offline
  installation. Published runtime/declaration output is unchanged.
- A fresh strict-peer registry consumer installs Core 3.2.1, UI 5.1.1, Game
  3.0.0, ui-runtime 0.12.0 and DragonBones 0.2.0 without conflicts. All resolve
  the same Core. ESM imports confirm engineVersion 3.2.1 and native Label /
  RichLabel object identity; all 22 API examples compile against registry types.
- UI build, all 578 unit tests and nine Canvas/WebGL Backdrop cases pass after
  adopting registry Core. Derive the browser version assertion from the installed
  manifest instead of a stale 3.2.0 literal. Synchronize source publication
  markers; immutable npm archives retain their preparation wording. No SDK
  version or application/template dependency is changed by this verification.

## 2026-11-07 — Core 3.2.1 / UI 5.1.1 preparation

- Prepare patch releases for stable dynamic font-frame alignment, consistent
  Label automatic sizing/textFit, preserved outline capture and RichLabel
  baseline/typewriter behavior. No public property or authored data format is
  removed. Tall fonts can measure higher or fit smaller inside fixed bounds.
- UI requires Core ^3.2.1 for the new measurement contract. Preparation used
  UI's compatible ^3.2.0 development declaration and published 3.2.0 lock for
  type compilation, with local and packed 3.2.1 for behavior checks. The
  [publication checks](#2026-11-07--core-321--ui-511-publication) covered
  the refreshed registry lock. Core shipped before UI.
- Game/DragonBones Core ^3.0.0 and ui-runtime Core ^3.0.0 / UI ^5.0.0 peers
  accept the patches. Their compatible development locks are optional adoption;
  no dependent SDK is bumped. ui-document/Atlas/bitmap-font are unaffected, and
  CLI's latest-based starters need no CLI or template change.
- Demo/game and MilfMaster ranges accept the patches after lock/install updates.
  Star Catcher may retain its exact Core 3.2.0, or deliberately adopt the patch.
  Editor's exact Core 3.2.0 / UI 5.1.0 require a separate application update to
  bundle this fix. Adopting UI 5.1.1 requires resolving Core >= 3.2.1 together.
  Reskin has no UI dependency and remains on Core ^2.5.4; Core 3 adoption is a
  separate migration. Application/template manifests and locks are untouched
  by this preparation; earlier adoption changes remain separate work.
- Synchronize package/root READMEs, context/architecture guides, agent version
  index, runtime engineVersion and generated API references. Keep original
  Backdrop API-introduction minima distinct from current package peer ranges.
- Clean Core/UI builds and all 1,146 / 578 unit tests pass. Source-free packed
  Core 3.2.1 / UI 5.1.1 pass 84 native browser cases across Chromium/WebKit,
  Canvas/WebGL 1/2 and 1x/2x. Coverage includes 31 languages, automatic/fixed
  frames, textFit, wrapping, Scroller edges, mixed rich runs and repeated typing.
  Guards verify one Core instance and runtime 3.2.1. All 22 strict API examples
  pass against built and packed declarations, with no implementation source or
  test/font fixtures shipped in the archives.

## 2026-11-07 — Examples and Templates adopt Core 3.2 / UI 5.1

- Update demo, game and star-catcher plus Card Booster, MilfMaster, Runaway,
  Skydive and Tentax to registry Core 3.2.0 and UI 5.1.0 where already used.
  Preserve exact/caret declarations, refresh pnpm locks and current SDK docs.
- Keep CLI 4.1.2, Game 3.0.0, document 0.14.0, DragonBones/Spine and other tool
  versions/integrity unchanged. All eight installations pass strict peers and
  offline frozen installation; native packages resolve one shared Core per app.
- All eight strict development/release builds and complete declaration checks
  pass. Existing architecture/tool checks and all 817 application tests pass.
- Demo and game's ordinary/gallery routes pass twelve development/release
  WebGL/Canvas startup, pixels, controls/list input and narrow-layout cases.
  Star Catcher passes its three browser cases for each output.
- Templates pass development WebGL browser checks: Card Booster and Runaway
  existing suites, MilfMaster's focused Slot KUI, Skydive's focused lifecycle
  and Tentax's existing component/navigation/disposal smoke. Template release
  validation covers strict builds/types; their full release/Canvas browser
  matrices are not repeated for this dependency-only adoption.

## 2026-11-07 — UI 5.1.0 publication

- Verify npm UI 5.1.0 exact/latest metadata, Core ^3.2.0 peer and downloaded
  SHA-512/SHA-1 integrity. All 5,720 archive files match the tested preparation
  byte-for-byte; synchronize repository publication markers. Immutable npm
  artifacts retain preparation wording. No runtime code changes follow publication.
- Downloaded UI 5.1.0 and Core 3.2.0 pass nine real Canvas/WebGL 1/WebGL 2
  Backdrop cases at 1×/2×/3× density, with 55 assertions per case and one
  source-free Core instance. All 22 strict API examples pass against those
  registry artifacts and the unchanged Game declarations.
- Include the completed Core/UI Backdrop implementation, tests, benchmarks,
  exports and release documentation in the engine commit. Application/template
  dependencies and other SDK manifests remain unchanged.

## 2026-11-07 — UI 5.1.0 preparation

- Bump UI to 5.1.0 for code-created Backdrop and its required Core ^3.2.0 API.
  Synchronize package/root READMEs, architecture/context guides, the Backdrop
  contract, agent version table and generated API references. The
  [published UI 5.1.0](#2026-11-07--ui-510-publication) includes the native UI wording cleanup.
- Existing ui-runtime ^5.0.0 peers accept this UI minor. Keep other SDK versions
  and development locks unchanged. Examples/applications remain optional
  adoption; CLI's UI latest starter needs no dependency or CLI release.
- Clean UI build and all 481 unit tests pass. Generated coverage and all
  22 API examples pass against built/source-free packed declarations. The
  prepared UI 5.1.0 archive passes nine real Canvas/WebGL 1/WebGL 2 Backdrop
  cases at 1×/2×/3× density, 55 assertions each, sharing one packed Core 3.2.0.

## 2026-11-07 — Core 3.2 publication and UI Backdrop

- Verify npm Core 3.2.0 exact/latest metadata and downloaded SHA-512/SHA-1
  integrity; all 3,299 archive files match the tested release preparation.
  Synchronize repository publication markers; the immutable npm archive
  retains preparation wording. Published runtime output is unchanged here.
- Add UI Backdrop for [UI 5.1.0](#2026-11-07--ui-510-publication) with standard layout, pass-through input and an
  owned Core effect node. Follow UILayer resizing without new subscriptions;
  bypass default Skins and intrinsic-size feedback. No KUI/CLI/runtime or SAO
  modification, application dependency adoption or UI version bump is included.
- Raise UI's Core peer/development minimum to ^3.2.0 and install the published
  dependency. Core owns all capture buffers and blur work. Other SDK versions,
  dependency minima and development locks stay unchanged.
- UI build, all 481 unit tests and all 30 browser cases pass against registry
  Core 3.2.0. New pixels cover all three backends at 1×/2×/3× density, ordered
  modals, transforms/clips, input, live updates, resizing and removal/recovery.
- Benchmark build, strict new fixtures and generated API coverage pass. All
  22 API examples compile against built and source-free packed SDK declarations.

## 2026-11-07 — Core 3.2.0 preparation

- Add a Core display-tree backdrop node with WebGL 1/2 GPU sampling, reuse of
  BlurFilter and pooled targets, plus a reusable Canvas approximation. Define
  ordered stacking, premultiplied alpha, transforms/clips, isolated parents and
  explicit cache restrictions. [Core 3.2.0](#2026-11-07--core-32-publication-and-ui-backdrop)
  shipped before UI Backdrop. This preparation left SAO and other applications unchanged.
- Add a live Core backdrop-blur example and the integration guide. Validate
  twelve real Chromium backdrop cases across backends/densities and single-sample
  capture, 50 related browser cases, 1,057 Core tests and strict builds.
- Optimize captures to the blur's working density and composite the actual
  transformed quad. Preserve canvas antialiasing and the native staging copies
  required by WebGL 1 / multisample defaults. Add a GPU timer-query benchmark
  and [M1 Max raw measurements](packages/core/examples/benchmark/backdrop/results/2026-11-07-m1-max.json).
  Full-resolution small-radius timings remain similar; large-radius intermediate
  idle storage falls substantially. Package CHANGELOG records conditions/results.
- Fix root resize command ordering, render-group effect wrapping and nonzero
  rectangle scissor origins encountered by the new pixel regressions.
- Release audit fixes nested Canvas sampling-failure state recovery and masked
  world-alpha/density parity. Preserve existing SDK peer minima; compatible
  development locks and selected applications remain unchanged.
- Validate all 21 API examples against built and packed declarations. The
  source-free Core 3.2.0 archive passes the same twelve backdrop browser cases
  and reports the matching runtime version. Core example/benchmark builds pass.

## 2026-11-06 — Examples and Templates adopt Core 3.1

- Update demo, game and star-catcher plus Card Booster, MilfMaster, Runaway,
  Skydive and Tentax to published Core 3.1.0. Preserve each project's exact/caret
  declarations; refresh registry installs, pnpm locks and active SDK documentation.
- Registry latest checks confirm the other adopted Kurot packages are current.
  Keep UI 5.0.0, Game 3.0.0, CLI 4.1.2, document 0.14.0, DragonBones 0.2.0,
  Spine 4.0 adapter 0.3.0 and Atlas 0.1.0 where already used. No SDK is bumped.
- All eight strict-peer registry installs and frozen offline installs pass.
  Strict development/release builds and complete declaration checks pass, with
  architecture/tool checks where provided and all 753 existing application tests.
- Dependency audits confirm one shared Core 3.1.0 per application and no changes
  to any other package version/integrity or unrelated manifest declarations.
- Expanded browser regression covers development/release on WebGL and Canvas
  for all eight projects. Demo covers startup/resize; Game covers both ordinary
  animated content and the KUI gallery; Star Catcher passes all twelve keyboard,
  touch, scoring, restart and disposal cases across the four configurations.
- All five Templates pass the full native browser workflows. Tentax now checks
  the actual compiled Main entry in both build modes, with shared Skin fields,
  component behaviors, betting/dialog flows and cleanup. Networking uses local
  protocol fixtures; production-service integration is outside these checks.
- Diagnose and fix a pre-existing MilfMaster BigWin browser test timing race:
  title screenshots could finish counting before a click assumed to skip it.
  Core 3.0/3.1 reproduce the same expected close. Separate title/manual cases,
  guard the manual tick pause with finally, assert automatic input delivery and
  use UI-condition waits; exact delay boundaries stay in controlled-clock unit
  tests. Add the focused --big-win-only runner. No production logic is changed.
- Release resource cache checks pass, including descriptor pages, fonts,
  cached resource responses and application JS reuse. Runaway's resource/asset
  provenance check passes. Complete results remain in local verification logs.

## 2026-11-06 — Core 3.1 publication verified

- Verify @kurot/core 3.1.0 and npm latest 3.1.0 against the official registry.
  Downloaded archive SHA-512 integrity passes; all 3,208 files and the compressed
  archive are byte-identical to the final tested release artifact.
- Confirm runtime engineVersion/API index 3.1.0, Texture.hitTestAlpha, removal
  of the base getPixel32 placeholder and preserved RenderTexture capture reads.
  The prepared build, 1,028 unit tests, 24 source/packed browser cases, 20 strict
  API examples and strict-peer consumer verification apply to the published code.
- Synchronize package/root READMEs, Core context/architecture and release status.
  The immutable npm archive retains its preparation-time publication wording.
  Other SDK versions, peers, development locks and application dependencies stay
  unchanged; no new package version is prepared here.

## 2026-11-06 — Core 3.1 release preparation

- Prepare Core 3.1.0 with Texture.hitTestAlpha for original trimmed-content
  alpha, atlas rotation/density handling, reusable Canvas sampling and exception
  recovery. The public instance method replaces the unreleased standalone helper.
- Remove the always-throwing base Texture.getPixel32 placeholder while preserving
  RenderTexture capture reads. Record the explicitly accepted minor-release type
  compatibility exception in Core's CHANGELOG; no compatibility shim is added.
- Synchronize runtime engineVersion, source manifest, current documentation,
  root package indexes and generated API references. Carry queued Core native
  capability wording into this release. See the [Core 3.1.0 verification](#2026-11-06--core-31-publication-verified).
- Core's bitmap-font dependency is unchanged. UI/Game/DragonBones/ui-runtime and
  Spine retain accepted Core ^3.0.0 peer/development ranges; no consumer uses the
  removed base method. CLI and headless packages need no change. SDK/app locks,
  examples, Templates and SAO are not upgraded; hitTestAlpha adopters need 3.1.0.
  CLI starters already select Core latest and require no template/CLI release.
- Verification: Core build and all 1,028 unit tests pass. Fifteen source browser
  regressions and nine packed alpha cases pass on Canvas/WebGL 1/2, including
  independent output resolutions and readback recovery. API checks have zero
  missing entries; all 20 examples compile against built and packed declarations.
- A strict-peer temporary install with published UI/Game/DragonBones/runtime
  and all four Spine lines passes full declaration checking and resolves one
  packed Core 3.1.0 instance. Repository consumer manifests and locks stay intact.

## 2026-11-06 — Examples and Templates adopt Core 3

- Update demo, game and star-catcher plus the five external Templates games
  to published Core 3.0.0 and CLI 4.1.2. Existing UI/Game users adopt UI 5.0.0
  and Game 3.0.0; Core-only examples remain Core-only. Keep exact/caret styles.
- MilfMaster adopts DragonBones 0.2.0; Tentax adopts Spine 4.0 adapter 0.3.0.
  Keep document 0.14.0, Atlas 0.1.0, all other declarations and all non-Kurot
  lock versions. Each application resolves one registry Core 3 instance.
- Adapt the six old ticker receiver arguments in Card Booster startup/disposal
  and MilfMaster gift/confetti presentation. Existing arrow callbacks preserve
  instance ownership, timing and cleanup; authored skins/resources stay unchanged.
- All eight registry installs and frozen offline installs pass, together with
  strict development/release builds and complete declaration checks. All 753
  existing application/model tests pass; relevant architecture/tool checks pass.
- Browser checks pass for both demo builds and the game KUI gallery's native
  button, slider/progress, list and Skin-replacement behavior. Star Catcher passes
  all six development/release gameplay and lifecycle cases.
- Card Booster, Runaway and Skydive development/release browser regressions pass.
  MilfMaster's affected confetti passes development/release WebGL and development
  Canvas. Tentax's development fixture covers components, bets, dialogs and
  disposal; its release business browser scenarios are not rerun. Fixtures are
  local and do not establish live backend behavior. No SDK version is bumped.

## 2026-11-06 — Coordinated release publication complete

- Audit all nine engine packages and four Spine adapters against the official
  registry. Every source manifest version is published and matches npm latest:
  Core 3.0.0, UI 5.0.0, Game 3.0.0, CLI 4.1.2, document 0.14.0, runtime
  0.12.0, DragonBones 0.2.0, Atlas/bitmap-font 0.1.0; Spine 4.0/4.1/4.2
  adapters 0.3.0 and Spine 4.3 adapter 0.4.0.
- Verify CLI 4.1.2 archive SHA-512 and all 285 files against the tested
  preparation. The compressed archive is byte-identical; confirm document
  dependency ^0.14.0 and callback-only Tween.call in the game starter.
- Synchronize CLI and root publication markers. The release left further
  wording cleanup for later patches and application adoption to each project.
  This verification changed no versions.

## 2026-11-06 — Runtime 0.12 publication verified

- Verify @kurot/ui-runtime 0.12.0 and npm latest 0.12.0. Downloaded archive
  SHA-512 integrity passes; all 167 files and the compressed archive are
  byte-identical to the artifact tested with published Core 3.0.0, UI 5.0.0
  and document 0.14.0. Its 90-test and packed strict-type validation still applies.
- Confirm peers Core ^3.0.0, UI ^5.0.0 and document ^0.14.0, package exports
  and shipped declarations. No dependency or lock changes are needed.
- Synchronize repository README and runtime publication markers. CLI 4.1.2
  [completed the release](#2026-11-06--coordinated-release-publication-complete) later that day.

## 2026-11-06 — Native publications and runtime readiness

- Verify UI 5.0.0, Game 3.0.0, DragonBones 0.2.0, Spine 4.0/4.1/4.2 adapter
  0.3.0 and Spine 4.3 adapter 0.4.0 against exact registry versions and latest
  tags. All seven downloaded archives pass registry SHA-512 verification.
- Published UI/Game retain the earlier wording. Removing comments yields the
  same runtime code and declarations as the tested preparation. Reserve native
  description, guide and comment cleanup for later patches without bumping now.
- DragonBones matches the prepared archive byte-for-byte. Spine differs only
  in package.json indentation, with identical metadata, runtime and declarations.
- Correct ui-runtime's UI 5.0.0 lock integrity to the official published archive;
  keep Core ^3.0.0, UI ^5.0.0 and document ^0.14.0 peer/development ranges.
- Runtime frozen installation, build and all 90 tests pass with official Core
  3.0.0, UI 5.0.0 and document 0.14.0. [Runtime 0.12.0](#2026-11-06--runtime-012-publication-verified)
  shipped before CLI 4.1.2. No consumer application was upgraded here.

## 2026-11-06 — Native engine and UI descriptions

- Replace broad EUI/Egret compatibility positioning with Kurot's own rendering,
  scene, event, KUI Skin, layout, binding and state contracts. Update package
  metadata, current guides, agent context and API comments/references.
- Keep explicit imported file-format support, parser names, migration docs,
  benchmark references, historical releases and third-party copyright/provenance.
- Update UI/Game/CLI release descriptions in source. The published Core 3.0.0
  and ui-document 0.14.0 archives retain their original wording. No package
  version or dependency range changed during this edit.
- Verification: 21 edited TypeScript files retain identical comment-free syntax
  and types. UI/Game/CLI/document builds pass; all 333 document tests pass.
  Generated API references have zero gaps; all 19 examples compile against
  built and source-free packed declarations. Runtime algorithms are unchanged.

## 2026-11-06 — Core 3 publication verified

- Verify @kurot/core 3.0.0 and npm latest 3.0.0 against the official registry.
  Downloaded archive SHA-512 integrity passes; all 3,206 files and the compressed
  archive are byte-identical to the previously tested release artifact.
- Confirm runtime engineVersion and API index version 3.0.0, callback-only
  ticker declarations and removal of Texture.getPixels/toDataURL.
- Update repository Core publication markers. The published archive remains
  immutable and retains the original preparation markers. Existing SDK Core 3
  lock integrities already match the registry; no dependency changes are needed.
- UI 5.0.0, Game 3.0.0, DragonBones 0.2.0, ui-runtime 0.12.0, CLI 4.1.2 and
  the four sibling Spine adapters [followed Core](#2026-11-06--coordinated-release-publication-complete)
  on November 6.

## 2026-11-06 — Core 3 coordinated release preparation

- Prepare Core 3.0.0, UI 5.0.0, Game 3.0.0, DragonBones 0.2.0,
  ui-runtime 0.12.0 and CLI 4.1.2.
- Require Core ^3.0.0 in UI/Game/DragonBones/ui-runtime; runtime also requires
  UI ^5.0.0. CLI keeps ui-document ^0.14.0 and no runtime Core/UI dependency.
- Synchronize runtime Capabilities.engineVersion, source manifests, dependency
  tables, package READMEs, callback contracts and generated API references.
- Prepare sibling Spine 4.0/4.1/4.2 adapters 0.3.0 and Spine 4.3 adapter 0.4.0
  for Core ^3.0.0 only; keep Spine runtime lines and rendering algorithms.
- Core shipped before the native consumers and Spine adapters. Runtime followed
  UI, and CLI followed Core/Game so new projects resolve the matching callback
  APIs. Application and template adoption was separate.

- Validation: all six engine builds and 1,882 tests pass; DragonBones full
  typechecking passes. CLI's default parallel run hit a 5-second process-test
  timeout; all 208 tests pass with two workers and unchanged test thresholds.
- All four Spine builds, strict source/test checks and 28 tests pass against
  prepared Core 3. Strict source-free consumers install with enforced peers;
  no third-party tool/runtime version updates are introduced in SDK locks.
- API verification has zero missing references; all 19 examples compile against
  built and packed declarations. Fourteen minified browser runs pass 64 checks:
  eight engine callback/transition/capture scenarios each on WebGL and Canvas,
  plus four Spine lines on Canvas/WebGL1/WebGL2 covering object identity,
  binary/atlas metadata, live animation pixels and listener cleanup.
- Registry-shaped SDK locks pass frozen offline installation using the prepared
  archive cache. No local file/link dependency or permanent override is committed.

### Callback ownership cleanup and initial source verification

- Remove Kurot-owned receiver parameters from Core ticker, UI Animation/Watcher/
  Binding and Game Tween callbacks/options. Keep stable function identity,
  callback snapshots, timing, forward-only steps and lifecycle ownership.
- Preserve the upstream DragonBones event receiver protocol. Adapt only its
  internal ticker driver to a stable arrow callback; keep imported runtime code
  and KUI/semantic document formats unchanged.
- Remove unsupported Texture.getPixels/toDataURL placeholders, their declarations
  and generated references. Keep real buffer operations and RenderTexture.getPixel32.
- Update native consumers, ui-runtime transitions, CLI starter and engine example
  calls. Initial validation retained published manifests/locks; the coordinated
  preparation above now assigns the incompatible releases. Templates/SAO remain
  on their existing dependency baselines.
- All six affected package builds and 1,882 unit tests pass, plus DragonBones
  full typechecking. Fifteen strict compiler negatives reject removed arguments,
  options and Texture members. New test files also pass complete strict checks.
- API generation/verification has zero missing references. All 19 examples compile
  against both built and source-free packed declarations. Packed Core/UI/Game/
  DragonBones/ui-runtime pass strict consumer types and eight browser scenarios
  on both WebGL and Canvas: ticker identity, binding, Animation/TouchScroll/
  ProgressBar, Tween, Timer, DragonBones receivers, numeric transitions and capture.
- Star Catcher passes strict types, four model tests, development/release builds
  and browser gameplay/lifecycle checks with the checkout Core; game also passes
  strict development/release builds. Cross-package validation uses temporary
  checkout peers, preserving the registry manifests and locks.

## 2026-11-06 — Examples and Templates adopt UI 4.2 / CLI 4.1.1

- Update CLI to 4.1.1 in demo, game, star-catcher and all five external Templates
  projects; existing UI consumers adopt UI 4.2.0. Core-only examples stay Core-only.
  Preserve each project's exact/ranged dependency style and refresh its independent
  registry installation and pnpm lock.
- Retain Core 2.8.0, Game, ui-document 0.14.0, animation adapters and other direct
  dependencies. Native packages resolve one shared Core instance, and each UI
  application shares document 0.14.0 with CLI. Application source and authored
  skins are unchanged; synchronize current README/context version baselines.
- All eight offline frozen installs, complete declaration checks and strict
  development/release builds pass. All 753 existing unit tests pass, alongside
  both architecture checks, Skydive tool types and Runaway resource verification.
- Development and minified-release browser checks pass for demo startup, game
  scene/gallery and Star Catcher gameplay/lifecycle; the gallery covers List
  selection/itemTap, ComboBox selection and Skin listener replacement.
- Card Booster, Runaway and Skydive pass their development/release browser
  regressions. MilfMaster's focused native condition-list checks cover changed
  data, account refresh, Skin replacement and reopening in both builds. Tentax's
  existing development smoke fixture covers compiled controls, betting, dialogs,
  history and disposal. Browser checks use local macOS Chromium and test-only
  protocol fixtures for networked applications.

## 2026-11-06 — UI 4.2.0 / CLI 4.1.1 publication verified

- Verify exact npm versions and latest tags as UI 4.2.0 and CLI 4.1.1. Download
  both registry archives and validate SHA-512 integrity and SHA-1 shasums.
  The archives are byte-identical to the tested preparation artifacts, including
  all 5,587 UI files and 285 CLI files.
- Confirm UI's Core peer ^2.5.2 and CLI's ordinary document dependency ^0.14.0.
  No new runtime dependency, peer minimum or unrelated SDK version is required.
- A fresh registry consumer passes strict development/release builds and a
  complete declaration check with skipLibCheck=false and noUncheckedIndexedAccess.
  It covers inferred/nullable list data, declared typed Skin fields and legacy
  renderer Skin arguments, with shared Core 2.8.0 and CLI document 0.14.0.
- Synchronize repository/package README and maintainer context to published
  status. Immutable registry archives retain the preparation wording shipped
  at publication. Examples and external Templates keep their existing manifests
  and locks pending explicit adoption.

## 2026-11-06 — Typed list data release preparation

- Prepare UI 4.2.0 for item-data generics across collections, list controls,
  renderers and events; keep unknown defaults and existing TSkin argument order.
  Nullable/sparse data, empty selection and runtime drawing behavior are preserved.
- Prepare CLI 4.1.1 to accept typed native list fields and distinguish SDK data
  parameters from Skin parameters. Keep native type/inheritance checks, concrete
  source-data constraints and non-data arguments checked; KUI format is unchanged.
- Keep UI's Core peer ^2.5.2, CLI's document dependency ^0.14.0 and unrelated SDK
  versions unchanged. ui-runtime's UI ^4.1.0 peer already accepts UI 4.2.0.
- CLI starter manifests keep latest lookups. Existing examples and external
  Templates keep their manifests and locks until explicit post-publication adoption;
  projects using typed KUI host fields need UI >= 4.2.0 and CLI >= 4.1.1 within 4.x.
- Synchronize package/root README, maintainer context, typed-list contracts and
  generated API identity. See [UI 4.2.0 and CLI 4.1.1 on npm](#2026-11-06--ui-420--cli-411-publication-verified).
- Verification: both package builds, all 465 UI tests and all 208 CLI tests pass.
  API validation reports zero missing references and compiles all 19 examples
  against built declarations and source-free packages. Prepared UI/CLI archives
  contain matching versions, README/CHANGELOG and unchanged dependency minima.
- One existing CLI style-watch test hit its 5-second timeout on the initial run.
  A subsequent isolated single-worker full run passes without code or timeout changes.

## 2026-11-05 — Examples and Templates adopt UI/CLI 4.1

- Update CLI to 4.1.0 in demo, game, star-catcher and all five external Templates
  projects. Existing UI/document consumers adopt UI 4.1.0/document 0.14.0.
  Preserve exact/ranged declaration styles and refresh each independent registry
  lock/installation; no project adds ui-runtime.
- Keep Core 2.8.0, Game and animation adapters at their existing versions. Verify
  shared native Core identity and matching application/compiler document versions.
  Application code and authored skins retain their existing behavior.
- All eight frozen installs, complete declaration checks and strict development/
  release builds pass, along with 753 existing unit tests, the existing architecture
  checks and Runaway resource validation.
- Browser checks pass for both development and minified release: demo startup,
  game scene/default UI gallery, Star Catcher gameplay/lifecycle and the five
  Templates. MilfMaster coverage focuses on KUI slot geometry, Sticky layers,
  spin modes, input and skin replacement; networked games use local fixtures.
- Synchronize example/template README baselines and template CHANGELOG records.
  Browser verification uses local macOS Chromium, not production backends or
  Windows/device acceptance.

## 2026-11-05 — RichLabel typography releases published

- Verify npm exact versions and latest tags: UI 4.1.0, ui-document 0.14.0,
  CLI 4.1.0 and ui-runtime 0.11.0.
- Download all four registry archives and verify SHA-512 integrity, archived
  versions and dependency declarations. Every archive is byte-identical to its
  previously tested release artifact; the prepared SDK locks remain valid.
- Confirm CLI's ordinary dependency is ui-document ^0.14.0; runtime peers are
  UI ^4.1.0, ui-document ^0.14.0 and Core ^2.4.0. The host must also satisfy
  UI's Core ^2.5.2 requirement.
- A fresh registry consumer install, strict declaration check and CLI release
  build pass with no diagnostics. CLI/runtime share document 0.14.0; native
  consumers share one Core 2.8.0/UI 4.1.0 instance.
- Synchronize repository README and context/architecture publication wording.
  Immutable npm archives retain the preparation wording shipped at publication.
  Editor, SAO, examples and external Templates retain their existing versions.

## 2026-11-05 — RichLabel component typography release preparation

- Prepare UI 4.1.0, ui-document 0.14.0, CLI 4.1.0 and ui-runtime 0.11.0.
  RichLabel component properties supply omitted Span appearance; local fields
  remain explicit and textFlow snapshots are not rewritten.
- Reuse Core fallback/rendering and scalar XML/state machinery. Keep Core
  2.8.0, UI's Core minimum ^2.5.2, semantic format 2 and unrelated SDKs unchanged.
- CLI adopts document ^0.14.0; runtime adopts UI ^4.1.0/document ^0.14.0 and
  validates UI 4 materialization with one shared accepted Core instance.
- Preparation left Editor, SAO, examples and external Templates unchanged.
  UI and document could ship independently. CLI and runtime needed their
  respective prerequisites on npm.
- Verification: all four clean builds, 1,062 unit tests, 21 native text browser
  checks and 12 source-free packed browser cases pass. Packed development and
  release output covers Canvas/WebGL1/WebGL2 on Core 2.5.2 and 2.8.0, with one
  shared Core/UI instance in each consumer. API generation, declaration examples,
  frozen offline installs and identical clean-build archives also pass.
- CLI process/watch tests showed intermittent timeouts during verification;
  the final single-worker full run passes all 181 tests without timeout changes.
  CLI/runtime locks recorded the candidate UI/document archive integrity.
  [Published archive checks](#2026-11-05--richlabel-typography-releases-published)
  confirmed the same bytes for all four packages.

## 2026-11-04 — Examples and Templates adopt UI 4 / CLI 4

- Update registry UI/CLI declarations and pnpm locks in game, demo and
  star-catcher examples; retain Core 2.8.0 and other SDK dependencies.
- The game gallery uses declared fields and named handlers, removing skin-part
  casts and releasing handlers on replacement. Strict development/release builds,
  full declarations and browser clicks, Slider/progress updates, panel reopening,
  replacement and field cleanup pass. Core-only demo startup also passes in both modes.
- Star Catcher retains Core-only gameplay; four unit tests and all three browser
  cases pass in both development and minified release output. One initial browser
  run timed out; a complete rerun passed without source or test changes.
- Separately update the five external Templates projects to registry UI/CLI 4.
  Business KUI views and their concrete-view consumers adopt declared fields;
  generic framework enumeration and Skin metadata retain their intended APIs.
  Application changes and validation are recorded in each project's CHANGELOG.
- All eight selected consumers pass frozen installation, strict development/release
  builds and complete declarations. The six projects with unit suites pass 750
  tests. All five Templates pass development browser interaction; release checks
  pass for Card Booster, Skydive, Runaway and focused MilfMaster presentation paths.
  Tentax's existing compiled-field/auto-bet smoke harness covers development.

## 2026-11-04 — UI 4.0.0 / CLI 4.0.0 publication

- Verify both exact npm versions and latest tags as 4.0.0. Download the registry
  archives and verify SHA-512 integrity; all 5572 UI and 277 CLI archived files
  match the prepared release, including runtime fields and build-time checks.
- Synchronize repository README/context publication status and release entries.
  Published archives retain their preparation-time documentation.
- Commit the SDK release before adopting it in engine examples and external
  Templates. Core, Game, ui-document and ui-runtime versions remain unchanged.

## 2026-11-04 — UI 4.0.0 / CLI 4.0.0 preparation

- Prepare default host-field Skin binding in UI and semantic declaration checks
  in CLI as independent major releases. Views use declare fields and direct access;
  view-specific helpers receive the concrete view. Keep framework part enumeration.
- Centralize field ownership, native validators/setters, conflict preflight and
  cleanup in Component. Validate before installing KUI outputs and on source watch
  rebuilds; retain last good outputs and retry after corrected Skin input.
- Synchronize manifests, current READMEs/guides, architecture/context/version tables
  and generated UI references.
- Preserve Core peer/dev ^2.5.2 and UI's registry 2.5.3 lock; preserve CLI's
  ui-document ^0.13.0 and registry 0.13.2 lock. Move TypeScript to CLI's ordinary
  dependencies without changing its locked 5.9.3 version or unrelated tooling.
- ui-runtime 0.10.0's UI ^3.4.0 peer excludes UI 4. Its adoption needs separate
  validation and release; no dependent SDK version/peer is silently changed.
  Existing application UI 3 / CLI 3 ranges and exact pins need explicit adoption.
- Preparation left CLI starters, engine examples and external Templates
  unchanged. Both packages [shipped on November 4](#2026-11-04--ui-400--cli-400-publication).
- UI build/442 tests and CLI build/176 tests pass. Generated API checks report
  no missing entries; all 19 examples compile against built and source-free
  packed declarations. New UI tests also pass strict declaration checking.
- Packed UI/CLI with downloaded, integrity-verified Core 2.8.0 pass module/global
  development/release builds, full consumer type checks and browser interaction:
  direct fields, base-constructor binding, concrete-view helpers, clicks, Slider
  dragging, skin replacement, old listener cleanup and field release.

## 2026-11-02 — UI 3.7.1 publication

- Verify the exact npm version and latest tag, download the registry archive,
  and validate SHA-512 integrity and SHA-1 checksum. All 5542 archived files
  match the prepared release byte for byte, including 348 dist and 5190 docs
  files, the UILayer implementation, declarations and versioned API references.
- Run all eight UILayer regressions against downloaded UI 3.7.1 / Core 2.8.0
  public entry points. All 19 API examples and the regression fixture pass
  strict declaration checks without engine source. Local build and all
  418 UI unit tests pass with the existing Core 2.5.3 development installation.
- Synchronize README/context publication status and the package release entry.
  Immutable npm archives retain their preparation-time status text. Keep all
  versions, dependency/peer ranges and application/development locks unchanged.

## 2026-11-02 — UI 3.7.1 preparation

- Prepare the UILayer resize/listener-lifecycle fix as a compatible UI patch.
  Synchronize the manifest, package/root README, context/version table and
  generated API references. See [UI 3.7.1 publication](#2026-11-02--ui-371-publication).
- Keep Core ^2.5.2 peer/dev requirements and the registry 2.5.3 development lock.
  ui-runtime's UI ^3.4.0 peer/dev ranges accept this patch; its older lock is
  optional adoption. No other SDK requires a compatibility change or release.
- Keep CLI starter latest placeholders and all application dependencies/locks.
  examples/game and MilfMaster/Runaway/Tentax accept the patch through ^3.7.0;
  Card Booster/Skydive/Editor/SAO and native Skia projects have exact UI pins
  and need a deliberate manifest/installation update when adopting it.
- Clean UI build and all 418 tests pass. Generated API/version checks and all
  19 strict examples pass against built and packed declarations. Source-free
  packed UI 3.7.1/Core 2.8.0 verifies resize-driven child layout, Stage-bound
  preservation and listener cleanup across removal and stage changes.

## 2026-11-01 — Example SDK adoption

- Adopt registry Core 2.8.0 and CLI 3.9.0 in demo, game and Star Catcher, plus
  UI 3.7.0 in game. Preserve compatible ranges in demo/game and exact pins in
  Star Catcher. Core-only examples acquire no UI/Game runtime dependency.
- Synchronize manifests, installations, pnpm locks and current README baselines.
  Keep Game 2.0.1, ui-document 0.13.2 and unrelated tooling unchanged; game/UI
  resolve one Core instance. Lock changes include CLI's required CSS parser.
- Frozen installation, strict development/minified-release builds and full
  declaration checking pass for all three examples. Star Catcher's model tests
  and all six development/release browser tests pass for gameplay, input,
  pause/restart, narrow layout and final teardown.
- Development and release browser checks pass for demo startup and game's
  ordinary scene/native UI gallery, including default skins, list data and a
  real pointer click on the gallery button. No script or HTTP resource errors.

## 2026-11-01 — Core 2.8.0 / UI 3.7.0 / CLI 3.9.0 publication

- Verify all three exact npm versions and latest tags, download their registry
  archives, and validate SHA-512 integrity and SHA-1 checksums. Core's 3209,
  UI's 5542 and CLI's 252 archived files match the locally prepared releases
  byte for byte, including expected package paths and source-free declarations.
- Confirm UI 3.7.0 contains the final Image source-revision and BitmapLabel
  disposed-context error fixes, their updated API contracts and lifecycle guide.
- Run all 24 async regressions against downloaded Core/UI public entry points;
  compile 19 API examples against source-free declarations. Downloaded CLI passes
  six strict module/global development/release builds and native context/Theme
  execution; unchanged Game/DragonBones/ui-runtime share the published Core/UI.
- Synchronize repository README/context publication status and package release
  entries. Immutable npm archives retain their preparation-time status text.
  Preserve versions, dependency/peer ranges and application/development locks.

## 2026-11-01 — Core 2.8.0 / UI 3.7.0 / CLI 3.9.0 preparation

- Prepare independent feature releases for decoded ImageBitmap sources and
  explicit upload cleanup in Core, local UIContext/radio-group ownership in UI,
  and module Skin exports in CLI. Synchronize runtime engineVersion, package/root
  READMEs, current contracts, context/version tables and generated API references.
  See the [three published archives](#2026-11-01--core-280--ui-370--cli-390-publication).
- Preserve every dependency range, peer minimum, installation and lock. UIContext
  works on the existing Core ^2.5.2 contract; only ImageBitmap adoption needs Core
  >= 2.8.0. Module compilation needs CLI >= 3.9.0 and local UIContext needs UI
  >= 3.7.0, within their current majors. Core's bitmap-font and CLI's ui-document
  dependencies remain unchanged.
- UI, Game, DragonBones and ui-runtime Core peers accept 2.8.0; ui-runtime's UI
  peer accepts 3.7.0. No dependent SDK needs a compatibility migration/release.
  Compatible example/application ranges can opt in through lock updates. Exact
  Star Catcher/Core/CLI and Card Booster/Skydive Core/CLI pins need an explicit
  adoption change if selected. Templates and examples keep their current locks;
  starter latest placeholders and default global registration remain.
- Clean builds and 1001 Core / 410 UI / 161 CLI unit tests pass. Two browser
  WebGL 1/2 regressions verify actual ImageBitmap pixels, updates, ownership and
  context restoration. Generated Core/UI APIs report zero missing entries;
  19 extracted examples compile against built and source-free packed declarations.
- Source-free Core/UI/CLI packages pass strict module/global development/release
  builds, local/default/nested Skin execution, fonts, late radio binding,
  disposal and global Theme loading. Exact registry Core 2.5.2 passes UI's peer
  minimum runtime/type checks. Unchanged packed Game/DragonBones/ui-runtime share
  the target Core/UI, and the complete loader passes skipLibCheck=false.
- Checked local archives include current declarations, compiled helpers, guides
  and generated API files; whitespace and version/dependency audits pass.
- Fix follow-up UI async boundaries: Image revokes superseded same-name replies
  at source assignment; BitmapLabel checks context disposal on both success and
  error. Add 24 regressions and verify the external three-case reproducer passes.
- Before publication on November 1, exact registry requests for Core 2.8.0,
  UI 3.7.0 and CLI 3.9.0 returned 404. The tags then pointed to 2.7.0,
  3.6.2 and 3.8.1 respectively. All three releases shipped later that day,
  including the follow-up UI fixes in 3.7.0.

## 2026-11-01 — CLI 3.9.0 preparation

- Prepare CLI 3.9.0 for user-managed publication with optional module Skin
  registration, frozen factory exports in both modes, and documentation for
  resolving the generated theme's development/hashed release module URL.
  Synchronize package/root README, architecture/context and source version table.
- Preserve ui-document ^0.13.0 and the existing 0.13.2 development lock. No
  SDK depends on CLI at runtime. UIContext checks used the source that
  shipped in UI 3.7.0 while the UI manifest still specified 3.6.2.
- Consumer adoption is optional: demo/game and MilfMaster/Runaway/Tentax ranges
  accept 3.9.0. Star Catcher, Card Booster and Skydive exact pins require an
  explicit manifest update if selected. Starters retain latest placeholders;
  application manifests, installations and locks are unchanged here.
- Clean CLI build and all 161 tests pass (29 files), including six native ESM
  development/release registration cases and accepted/invalid configuration.
  Packed CLI/local UI source integration passes with registry Core 2.5.3 and
  2.7.0 for simultaneous contexts, defaults, nested factories, fonts and disposal.
  The complete loader example and public config compile with strict types and
  skipLibCheck=false. Archive contents/version and diff whitespace checks pass.
- See the [registry verification](#2026-11-01--core-280--ui-370--cli-390-publication) for the published CLI.

## 2026-10-30 — Core 2.7.0 / CLI 3.8.1 publication and Templates adoption

- Verify both exact versions and npm latest tags, download the registry archives
  and verify their SHA-512 integrity. Core's 3205 files and CLI's 251 files match
  the prepared archives byte for byte, including the new resource protocol.
- Synchronize repository README/context publication status; immutable published
  archives retain their preparation-time documentation.
- Adopt the registry releases in card-booster, milf-master, runaway, skydive and
  tentax manifests, independent pnpm locks and installations. Preserve exact pins
  versus compatible ranges and unrelated direct dependency versions. Update
  Skydive's exact release-age exceptions to the two selected versions.
- Synchronize current Template READMEs, agent baseline and release instructions
  with ordinary registry usage; local SDK substitutions are no longer required.
- All five frozen installs, strict development/minified release builds and full
  declaration checks pass, with 743 combined unit tests. Required architecture
  and Skydive tool checks pass. Each installed UI/Game/animation adapter resolves
  the application's same Core 2.7.0 instance.
- Registry-based release browser checks pass for all five: Card Booster opening /
  controls / startup, MilfMaster Welcome / locales and cache, Skydive lifecycle,
  Runaway game / independent entrance, and Tentax native entrance / real Spine.
  Output audits retain root js/resource paths, generated JS hashes and automatic
  release metadata. These checks use local fixtures rather than live backends.

## 2026-10-30 — Core 2.7.0 and CLI 3.8.1 preparation

- Replace the whole-build directory scheme with matching Core/CLI source
  changes: CLI publishes its existing release timestamp as HTML metadata, Core
  versions local resource requests, and generated JS retains its current hashes
  and paths. No generated base or asset-directory relocation remains.
- New CLI starters enable resource versioning. Adopt the helper for native
  font/config/Theme/video requests in all five Templates; remove Runaway's
  directory-copy release wrapper and update cache/deployment documentation.
- Prepare Core 2.7.0 and CLI 3.8.1 for user-managed publication, with dated
  package entries, current README/context versions and regenerated API indexes.
  [Core shipped before CLI](#2026-10-30--core-270--cli-381-publication-and-templates-adoption) on October 30.
- Native helper adoption requires Core >= 2.7.0 within 2.x and release query
  metadata requires CLI >= 3.8.1 within 3.x. Other SDK peers already accept Core
  2.7.0; their versions, real API minima and development locks remain unchanged.
  Demo/game ranges accept both releases as optional adoption. Star Catcher
  retains exact older pins and needs explicit manifest/lock adoption if selected.
  Templates require explicit adoption of both releases. Their
  manifests/installations and locks retain the registry baseline in this change.
- Core/CLI builds and 986/144 tests pass. All five Templates pass strict dev/
  release, full declaration checks, 743 combined unit tests and release browser
  regressions. The two-publish cache fixture and both CLI starter browser checks
  pass, including resource queries and unchanged generated JS URL structure.
- Verify local npm archives include the new public helper, plugins and starter
  wiring, exclude the removed legacy plugin, and pass packed-package cache /
  starter build, type and browser integration checks.

## 2026-10-30 — Example stage-configuration adoption

- Adopt registry Core 2.6.0 and CLI 3.8.0 in demo, game and Star Catcher,
  updating their independent manifests, installations and pnpm locks. Preserve
  Star Catcher's exact pins and the other examples' compatible ranges.
- Game also adopts UI 3.6.2 and Game 2.0.1, retaining ui-document 0.13.2.
  Verify that UI and Game resolve the application's same Core instance.
- All three entries use `createPlayer({ canvas })`; existing kurot.config.ts
  stage settings supply the generated canvas defaults. Validate the demo/game
  canvas before creating Player and remove Star Catcher's unused size imports.
- Synchronize example READMEs and native-gallery maintenance instructions with
  the registry installation. Checkout source bindings are optional maintenance
  tools, not prerequisites for the ordinary gallery.
- Frozen installation, strict development/minified release builds and full
  declaration type checks pass for all three. Star Catcher's four model tests
  and six development/release browser tests pass, including input, scoring,
  ending, restart, narrow layout and teardown.
- Development and release browser checks pass for demo startup and both game
  routes. The gallery checks native buttons, text input, toggles, animated
  slider/progress synchronization, panel close/reopen and mobile pointer mapping,
  with no application script, console or resource errors in the completed runs.
- All three actual dev processes accept saved width/frame-rate changes and
  restoration through generated HTTP canvas attributes without restarting.
  Original stage configurations are restored. No SDK implementation, version,
  compatibility minimum or development lock changes are included.

## 2026-10-30 — CLI 3.8.0 publication

- Verify npm exact version and latest as CLI 3.8.0, with Core latest 2.6.0.
  Download the published CLI archive, verify registry SHA-512 integrity and
  compare all 243 files byte for byte with the tested preparation checkout.
  The configuration watcher, diagnostics, guides and both new starters are included.
- Synchronize CLI's repository README/context and release publication status.
  Core 2.6.0 and CLI 3.8.0 are both published; the CLI's new template runtime
  prerequisite is available. Preserve earlier dated preparation/publication
  snapshots and the immutable package documentation.
- No further SDK bumps or application/example dependency adoption are included.
  Existing build, 957 Core / 145 CLI unit-test and both browser-backend results
  apply to the verified published code; this follow-up changes documentation only.

## 2026-10-30 — Core 2.6.0 publication

- Verify npm exact version and latest as Core 2.6.0. Download the published
  archive, verify registry SHA-512 integrity and compare all 3200 files byte
  for byte with the tested preparation checkout. Stage-option resolution,
  declarations and generated API metadata are included.
- Synchronize Core's repository README/context/architecture publication status.
  The immutable npm archive retains the documentation from preparation.
- CLI 3.7.0 was still `latest` at the Core check. [CLI 3.8.0](#2026-10-30--cli-380-publication)
  shipped later that day with its Core prerequisite available. The Core check
  left SDK and application dependencies, locks and installations unchanged.

## 2026-10-30 — Core 2.6.0 and CLI 3.8.0 preparation

- Prepare Core 2.6.0 for per-field canvas stage defaults and CLI 3.8.0 for
  validated stage configuration watching, atomic HTML updates and canvas-only
  game/empty starters. Both feature releases shipped on October 30.
- Synchronize manifests, README files, context/version indexes, startup and
  watching contracts, and generated Core API references. Preserve historical
  release records and feature-introduction minimums.
- Core shipped first. New starters need Core >= 2.6.0 within 2.x.
  The template registry placeholders remain. Existing UI/Game/DragonBones/
  ui-runtime and compatible Spine peers already accept Core 2.6.0, so their
  package versions and compatibility minima remain unchanged.
- SDK development locks and application/example installations are not adopted
  here. demo/game's ranges accept both releases as optional adoption;
  Star Catcher's exact Core 2.5.4 / CLI 3.7.0 pins need explicit declaration
  changes if selected later. Existing explicit startup options retain priority.
- Core build/declarations and 957 tests pass; CLI build and 145 tests pass.
  The two real browser backend runs pass dev save/reload, recovery, overrides
  and release startup. API generation/consistency and all 19 strict examples
  pass against built and source-free packed SDKs. Core's API files match 2.6.0;
  the CLI archive includes all 243 expected files. Both versions were absent
  from the registry during the initial check.

## 2026-10-28 — Published CLI/document dependency adoption

- Verify registry ui-document 0.13.2 (323 files) and CLI 3.7.0 (239 files)
  by downloading their archives and checking SHA-512 integrity against npm.
  Synchronize current publication status while preserving dated preparation
  and older publication snapshots.
- Adopt the releases in 19 selected installation directories: CLI/ui-runtime
  development, Tauri Editor, Studio, Reskin, Reskin-Next API, Skia/tooling hosts,
  the Mobile game example, engine examples, Runaway/Skydive/Tentax/MilfMaster,
  DemoWorkspace/Test1 and the MilfMaster welcome prototype. Keep CLI and
  ui-runtime's ^0.13.0 compatibility ranges and SDK versions unchanged.
- Check compiler-owned document resolution as well as direct dependencies.
  Correct retained 0.13.1 compiler copies in Mobile/Studio; verify Studio's
  corrected graph with frozen installation and 11 actual-CLI regressions.
  Exact fresh-release exceptions name only the selected CLI/document versions,
  retaining the projects' other release-age policies.
- Prepare Skia 0.1.6 for its changed dependency metadata: exact CLI 3.7.0 and
  document 0.13.2, with build, 45 Node tests and a 147-file package/export check.
  It is not published. The native test host uses this file package; registry
  Skia Demo keeps 0.1.5, whose internal 3.6.0/0.13.1 compiler chain requires
  publication and adoption of Skia 0.1.6 before it can be replaced.
- Tauri passes its build/type checks, 436 unit tests and 12 Rust tests.
  Four new regressions cover numeric RadioButton labels, other ToggleButton
  subclasses, states, formatting and native component previews. All 61 Runaway
  skins pass read-only validation/round trips using the installed kernel.
  Rebuild an ad-hoc-signed 0.29.0 App separately from the running trial;
  its code signature verifies. GUI/native-window suites are not rerun here.
- CLI passes 132 tests, ui-runtime 77, Studio's selected integration suite 76,
  Reskin 141, and the selected API checks 43. Updated games pass their affected
  strict development/release builds and existing unit/type checks. MilfMaster's
  registry CLI passes the previous cache/versioned-resource regression without
  its retired 3.6.0 patch reference.
- Electron Editor is explicitly excluded and its repository remains unchanged.
  Branch/main reorganization, commits and online publication are deferred as
  requested; this adoption does not publish another SDK or desktop artifact.
- All 19 selected installations pass frozen-lock verification. All 58 affected
  build/type/unit/lint steps pass, with Skia's separate build/tests/package and
  the compiler-resolution/cache rechecks above. `git diff --check` passes in
  all 13 affected Git repositories; DemoWorkspace/Test1 is a plain directory.

## 2026-10-28 — ui-document 0.13.2 preparation and dependency audit

- Prepare ui-document 0.13.2 for the built-in Button-subclass XML string fix.
  Public exports, semantic format 2 and foundation catalog membership remain
  unchanged. The initial registry check found document 0.13.1 and Skia 0.1.5
  tagged `latest`. [Document 0.13.2](#2026-10-28--published-clidocument-dependency-adoption)
  shipped later that day.
- CLI's ^0.13.0 ordinary dependency and ui-runtime 0.10.0's ^0.13.0
  peer/development ranges accept the patch. Their development locks still use
  0.13.0 and may adopt independently; neither SDK needs another version or
  higher compatibility minimum. The CLI 3.7.0 release was
  separate from this fix.
- Published Skia 0.1.5 pins document 0.13.1. Delivering the fix through that
  SDK requires a dependency change and a Skia patch release, such as 0.1.6.
  Skia Demo pins Skia 0.1.5 and document 0.13.1; adopting both is explicit.
  The local Skia native test app also pins document 0.13.1.
- Tauri Editor 0.29.0, Electron Editor 0.28.6, Studio, Reskin-Next API and
  Skydive pin document 0.13.1. They need declaration/lock updates when adopting.
  Bundled products must rebuild; an already released product needs a new
  artifact version under its own release rules. An unpublished product version
  can include the dependency change before its first release.
- Reskin, Runaway, Tentax, MilfMaster, DemoWorkspace/Test1 and the MilfMaster
  welcome prototype accept the patch through ^0.13.1. Existing 0.13.1 locks
  remain optional adoption; no blanket application version bumps are needed.
- demo/game/star-catcher currently install CLI 3.3.1, which depends on document
  ^0.11.0. To adopt this fix they must update that CLI installation, for example
  to compatible CLI 3.6.1. demo/game's ^3.3.1 ranges accept it; star-catcher's
  exact pin needs an explicit declaration change. game additionally installs
  document 0.13.0 directly, which does not replace the compiler's 0.11.x copy.
  Verify both direct and transitive parser resolutions after any adoption.
- The game/empty scaffolds retain latest placeholders and resolve registry
  versions when creating new projects; no template version change is required.
  The Mobile game example's CLI 3.6.0 already accepts document ^0.13.0.
  Core, UI, Game, DragonBones, Atlas, bitmap-font, Spine and Mobile SDKs have no
  relevant kernel dependency and need no release for this fix.
- Build and all 319 document tests pass. The packed 0.13.2 artifact has 323
  files and works with unchanged CLI 3.6.1 for Button-family code generation
  and state labels. No dependent SDK/application manifest, lock or installation
  is modified. See [package notes](packages/ui-document/CHANGELOG.md#0132--2026-10-28).

## 2026-10-27 — CLI 3.7.0 preparation

- Prepare CLI 3.7.0 for publication with optional content-addressed release
  asset directories, the game starter's Theme URL correction and HTML parsing
  regressions. The release shipped on October 27 and was
  [verified on October 28](#2026-10-28--published-clidocument-dependency-adoption).
- CLI adds build-time parse5 ^7.3.0 and retains ui-document ^0.13.0. Other SDK
  versions, peer minima and development locks are unchanged.
- Existing compatible CLI ranges may adopt the release through their own
  installation/lock and rebuild. Exact pins need declaration updates when
  adopting the feature; application/template/example installations are unchanged.
  See [CLI release notes](packages/cli/CHANGELOG.md#370--2026-10-27) and
  [release assets](packages/cli/docs/release-assets.md).

## 2026-10-18 — Documentation organization

- Keep API indexes, README files, context maps and guides focused on current
  contracts, usage, compatibility requirements and verification commands.
- Consolidate historical publication/adoption records here and in package/tool
  changelogs. Preserve the earlier source documents in Git history.

## Published SDK snapshot — 2026-10-18

At 14:06 UTC, each exact registry version and latest tag below matches its
source manifest. These are published SDK versions; application installations,
SDK development locks and feature-introduction versions are separate baselines.

| Package | Verified npm latest |
| --- | --- |
| [@kurot/core](https://registry.npmjs.org/@kurot%2fcore/2.5.5) | 2.5.5 |
| [@kurot/ui](https://registry.npmjs.org/@kurot%2fui/3.6.2) | 3.6.2 |
| [@kurot/game](https://registry.npmjs.org/@kurot%2fgame/2.0.1) | 2.0.1 |
| [@kurot/cli](https://registry.npmjs.org/@kurot%2fcli/3.6.1) | 3.6.1 |
| [@kurot/ui-document](https://registry.npmjs.org/@kurot%2fui-document/0.13.1) | 0.13.1 |
| [@kurot/ui-runtime](https://registry.npmjs.org/@kurot%2fui-runtime/0.10.0) | 0.10.0 |
| [@kurot/atlas](https://registry.npmjs.org/@kurot%2fatlas/0.1.0) | 0.1.0 |
| [@kurot/dragonbones](https://registry.npmjs.org/@kurot%2fdragonbones/0.1.0) | 0.1.0 |
| [@kurot/bitmap-font](https://registry.npmjs.org/@kurot%2fbitmap-font/0.1.0) | 0.1.0 |

UI/CLI package downloads and SHA-512 integrity are rechecked below. Other SDK
publication checks retain their earlier artifact evidence; this snapshot
rechecks their version metadata without changing dependencies or installations.

## Recorded releases and adoption

### UI authoring and CLI declaration patches — 2026-10-18

[CLI 3.6.1](https://registry.npmjs.org/@kurot%2fcli/3.6.1) is published. Its latest
tag, downloaded tarball and SHA-512 integrity are verified; all 234 files match
prepared commit 46459e97. Both game/empty templates contain README/AGENTS entry
docs, and the compiled generator emits getter-based host skinParts declarations
compatible with skipLibCheck=false. Runtime Skin output is unchanged.

[UI 3.6.2](https://registry.npmjs.org/@kurot%2fui/3.6.2) is now published and
verified, including latest, downloaded tarball and SHA-512 integrity. The archive
has 5,520 files, including 344 compiled/declaration/map files, 5,165 API files,
the standard production/directory guide and complete ScoreHUD recipe. It is
byte-identical to the local package used for preparation checks in 46459e97.
Runtime/API files match the checkout; subsequent status edits affect only docs.

The earlier 14:03 UTC check returned UI latest=3.6.1 and HTTP 404 for 3.6.2.
The 14:06 UTC recheck confirms 3.6.2 and supersedes that pending status.

Kurot-Studio adopts exact registry CLI 3.6.1 in commit 048e5c1, updating only its
CLI pin and corresponding lock version/integrity. All other direct and transitive
dependency resolutions remain unchanged. Offline frozen installation with
lifecycle scripts disabled, the Host/renderer/preload build, complete format/
code-rule/boundary/type checks and 175 test files / 1,451 tests pass. Its real
CLI development and release integration baselines now check 3.6.1. Existing games
keep their own CLI installations. The application is not published or pushed.

Core/UI implementations and engine dependency ranges/locks are unchanged.
Other SDKs and applications retain their own adoption schedules. Published
archives retain their preparation-time documentation; these post-publication
status updates apply to the repository and do not replace an npm artifact.
See [dependency impact](CHANGELOG.md#ui-authoring-and-cli-declaration-patches--2026-10-18)
and [verification](tools/api-docs/VERIFICATION.md).

### API documentation patches — 2026-10-18

Published versions and their registry latest tags were verified on 2026-10-18:

| Registry version | Bundled API files | Checked content |
| --- | ---: | --- |
| [Core 2.5.5](https://registry.npmjs.org/@kurot%2fcore/2.5.5) | 2,552 | API reference and game-authoring guide |
| [Game 2.0.1](https://registry.npmjs.org/@kurot%2fgame/2.0.1) | 560 | API reference and public docs/ packaging |
| [UI 3.6.1](https://registry.npmjs.org/@kurot%2fui/3.6.1) | 5,165 | API reference and JSDoc examples |

All three downloaded tarballs pass their registry SHA-512 integrity check.
Every API file matches commit d081f6a byte-for-byte; each archive includes public
declarations and excludes engine src/. No consumer source, peer minimum or
dependency lock change is required to read these references. These checks do
not update application installations or publish any further package.

The standard UI authoring guide and ScoreHUD recipe were added to the repository
after UI 3.6.1 publication, so they are not inside that archive. Published CLI
3.6.0 was latest at that earlier check, and its downloaded game template contains
neither the newly added README nor AGENTS.md. Both files shipped with
[CLI 3.6.1](#ui-authoring-and-cli-declaration-patches--2026-10-18). Existing
projects manage their own instructions. The CLI 3.6.0 download also passed
its registry integrity check.

Core 2.5.4 is published, verified on npm on 2026-10-12, including latest, package
download, registry integrity and all 628 generated files matching the tested
build. It fixes continuous
SoundChannel Web Audio loops, including finite counts on the audio clock, initial
offsets, position and cleanup. Existing `loops` semantics are preserved.
HTML unlimited fallback uses native looping; finite fallback remains browser-timed.
Published 2.5.3 lacks this correction. SDK dependency ranges and development locks
are unchanged; existing peers accept 2.5.4 without dependent SDK bumps or raised
minima. Editor 0.28.5 uses exact registry Core 2.5.4 with a matching Bun lock and
rebuilt local trial App; no remote release is initiated. Reskin and the selected
Templates/tentax and Templates/milf-master adopt ^2.5.4 with matching registry
installations/locks and rebuilt outputs. The demo/game examples also adopt ^2.5.4
and rebuild; other SDK and independent Reskin project installations are unchanged.
Tentax's unchanged MP3 and music manager were verified through an isolated checkout
bundle; its newly minified release is checked against repeated decoded samples.
Read packages/core/docs/audio-playback.md.

UI 3.6.0 is published, verified on npm on 2026-10-11, including latest, package
download, integrity and all 344 generated files matching the tested build. It reserves
outline-safe Label layout space, including automatic dimensions, wrapping and
fitting. Outlined Label sizes and line breaks can change; use explicit top for
progressively typed dialogue. The Core peer/dev range rises from ^2.4.0 to ^2.5.2
for public line ink metrics and unified glyph-block alignment. UI development
installs registry Core 2.5.3 with a matching lock; the 2.5.2 minimum is tested
separately. Core, CLI and ui-document need no new release. Runtime 0.10.0's
peer/dev UI ^3.4.0 already accepts 3.6.0, provided its host satisfies UI's Core peer.
Editor 0.28.3 adopts exact registry UI 3.6.0 with a matching Bun lock and ordinary
local App build. The explicitly selected Templates/tentax and Templates/milf-master
adopt ^3.6.0 with matching registry installations/locks and rebuilt outputs.
The game example's existing range accepts it; its installation/lock and other
SDK development locks are unchanged. Reskin has no
direct UI dependency. The MilfMaster harness can substitute a test bundle via
--ui-trial without modifying dependencies.

UI 3.5.0 is published, verified on npm on 2026-10-10, including latest, package
download and registry integrity. Its Label fitting/alignment modules match the
published build.
The published 3.5.0 baseline extends Label shrink
to complete multiline layouts, with outline allowance, stable alignment frames,
nominal automatic dimensions and unchanged authored line modes. Published UI
3.4.0 remains single-line only. Core peer ^2.4.0, APIs, KUI/resource formats and
other SDK versions are unchanged. Published 3.5.0 developed against Core 2.4.0.
Runtime 0.10.0's peer/dev UI ^3.4.0 accepts 3.5.0 without a new SDK release.
The game example (^3.1.0) may update its installation/lock and rebuild separately.
At the 3.5.0 adoption, Templates/tentax and Templates/milf-master declared
UI ^3.5.0, with matching registry installations/locks and rebuilt outputs.
CLI's new-game template resolves latest on create; existing projects are unchanged.
Editor 0.28.2 is a local trial with its Inspector restriction removed and fitting
alignment corrected. Its installation/lock and ordinary App build use exact
registry UI 3.5.0 and one Core 2.5.3; the temporary UI source binding is removed.
Other applications and SDK development locks retain their own installations.
Core-only SDKs, the document kernel, CLI and independent
Reskin projects need no release. Read packages/ui/docs/label-text-layout.md and
docs/dependency-policy.md for required versus optional consumer adoption.

Core 2.5.3 and ui-document 0.13.1 are published, verified on npm on 2026-10-10. TextField
and BitmapText now default to middle, inherited by Label, RichLabel, BitmapLabel
and EditableText. Explicit top/bottom and state overrides remain effective;
multiline controls only line generation. Dynamic alignment uses the existing
unified glyph block; input retains stable editing rows and overflow scrolling.
BitmapText retains bitmap-font line metrics. The headless catalog records middle
for all four UI text types without inserting omitted properties into XML.
Use explicit top for content intended to begin at the top of a taller box.
UI/Game/DragonBones/Spine/ui-runtime peers accept Core 2.5.3; no new SDK versions
or higher minima are required. CLI 3.6.0/runtime 0.10.0 already accept document
0.13.1 through ^0.13.0. Their development locks are unchanged. Editor 0.27.5,
Reskin, Tentax and MilfMaster explicitly install registry Core 2.5.3 and document
0.13.1 with matching locks and rebuilt outputs. Editor removes its rich-text top
fallback and restores the native instance default; 0.27.5 is a local trial, not a
remote release. Other applications and independent Reskin projects are unchanged.
Atlas and the bitmap-font kernel are unchanged.
Read packages/core/docs/text-layout.md and packages/ui-document/docs/text-layout.md.

Core 2.5.2 is published; npm latest, package download and registry integrity
were verified on 2026-10-10. Its alignment/rendering modules match the tested
local build. Dynamic top/middle/bottom now share one
complete glyph block, independent of multiline. Input uses stable nominal editing
rows in all modes; overflowing input remains top-aligned for caret scrolling.
Nominal measurements and public/dependency/XML contracts are unchanged. In 2.5.2,
TextField and ordinary Label default to top; button caption skins explicitly use middle.
Dynamic top/bottom captions can move from 2.5.1. Existing UI/Game/DragonBones/Spine/
ui-runtime peers accept the patch without new SDK versions or higher minima.
At the 2.5.2 adoption, Editor 0.27.4, Reskin, Tentax and MilfMaster installed
registry Core 2.5.2 with matching locks and rebuilt outputs. Editor 0.27.4
was committed and its release tag pushed; CI completion was not awaited. Read packages/core/docs/text-layout.md. UI/CLI/headless
packages require no release. MilfMaster's omitted button caption alignments are
now explicitly middle, including ButtonPlainBlueSkin.

Core 2.5.1 is published; npm latest, package download and registry integrity
were verified on 2026-10-10. Its published block-alignment modules match the
tested local build. Dynamic middle alignment centers the complete glyph block
independently of multiline, retaining blank rows and relative row baselines/spacing. INPUT uses
stable editing rows; top/bottom and nominal measurements are unchanged. Block
bounds are cached with the line layout and shared by drawing, link hits and
render padding. Read packages/core/docs/text-layout.md. No public API, dependency
or XML/resource-format change is required. SDK peers accept this patch without
new versions. At the 2.5.1 adoption, Editor 0.27.3, Reskin, Tentax and
MilfMaster installed registry Core 2.5.1 with matching locks and rebuilt
outputs. Editor 0.27.3's release tag has been pushed; CI completion was not
awaited. Other SDKs and CLI are unchanged. Other
applications and independent Reskin projects retain their own installations.

Editor 0.27.5, Reskin and the explicitly selected Templates/tentax and
Templates/milf-master now install registry Core 2.5.3/document 0.13.1 with matching app locks.
Editor and both templates install CLI 3.6.0; Reskin keeps CLI project-owned.
The demo/game templates use the engine example's native KUI skins, palette and
2× atlas, replacing their EUI defaults. Tentax and MilfMaster synchronize only
their web loading page and logo with the CLI game template. Editor frame measurements and
grid writes are logical; Reskin grid authoring/validation is logical while source
PNG replacement sizes remain physical and repacking retains resolution. Existing
independent Reskin projects and other consumers are unchanged. No SDK bump is required.

Atlas has a portable pixel-only root entry and a separate Node PNG subpath using
pngjs. No current package consumes it. Core loads prebuilt sheets without atlas;
Editor, Reskin or CLI adoption is a separate change.
Core 2.5.0 and CLI 3.6.0 are published, verified on npm on 2026-10-10, including
latest tags, package downloads and registry integrity. Published Core includes
the density/text/scissor fixes. Published CLI includes 16 XML skins, the 2× atlas,
mascot logo and build corrections. Its actual create command generates Core
^2.5.0, UI ^3.4.0 and CLI ^3.6.0. Source versions alone do not confirm publication.

Core 2.5.0 adds independent immutable Texture/SpriteSheet source density, with
physical sampling and logical frame dimensions/trim/grids. Existing 1× resources
retain their behavior. It fixes shared alphabetic/ink text alignment, preserving
stable multiline/input font frames and nominal layout sizes; restores the root
WebGL target after the first scratch allocation; and encloses fractional physical
scissor bounds to retain ItemRenderer edge pixels. Nested/rotated stencil clips
are unchanged. Read packages/core/docs/texture-density.md and text-layout.md.

CLI 3.6.0 ships 16 native XML skins, a Kurot-owned rounded 2× atlas (512×512,
sheet resolution: 2), palette colors and a looping mascot brand splash. XML sizes
and nine-slice grids stay logical. Default Button padding is symmetric and Panel
titles use middle alignment. It also preserves development constructor names
for Theme lookup and omits empty runtime asset directory trees after KUI filtering.
Read packages/cli/docs/default-ui-skins.md. The new game skin kit requires
Core ^2.5.0. `create` resolves registry SDK versions; template placeholders remain
latest and existing projects retain their own resources and locks.

Private tools/default-ui-assets uses registry Atlas 0.1.0 and pinned resvg;
CLI and runtime SDKs gain no atlas dependency. It generates the game template
and examples/game assets. An isolated native gallery links built checkout Core
and installed registry UI/Game/document without editing application installations.
The game example has an explicit document dependency for project font/style setup.

UI, Game, DragonBones, Spine and ui-runtime peers already accept Core 2.5.0;
no dependent SDK bump, raised peer minimum or development-lock update is required.
CLI retains published document ^0.13.0. Apps adopt Core installation/lock and
rebuild explicitly. Projects adopting the new 2× skin kit require Core ^2.5.0;
Editor/Reskin authoring adoption also needs logical frame measurements derived
from sheet density. Their installations are unchanged. UI/document APIs,
resource-manifest/KUI formats and all seven other package versions are unchanged.

DragonBones is maintained in `packages/dragonbones`, with a Core ^2.1.1 peer
and no UI/Game dependency. `src/runtime` contains the official TypeScript
sources adapted to ESM and compiled with the adapter directly to `dist`.
Imported types and object-pool contracts are retained; original commit and
hashes are recorded in `upstream.json` for provenance. See the package
instructions before editing the runtime. Version 0.1.0 is published and develops
against published Core 2.2.0 without local overrides. No current game consumes
this package.

Core 2.4.0 is published, verified on npm on 2026-10-09. It adds independent
centered flipX/flipY and the reflection-frame hook, without changing authored
negative-scale semantics. UI 3.4.0 and ui-document 0.13.0 are published, verified
on npm on 2026-10-09. UI requires Core ^2.4.0 and installs the registry release
with a matching pnpm lock. CLI 3.5.0 development now installs document 0.13.0;
ui-runtime 0.10.0 development installs all three published peers with one shared
Core and a matching registry lock. CLI 3.5.0 and runtime 0.10.0 are published, verified on npm on 2026-10-09.
Editor 0.24.0 explicitly adopts all five registry SDKs. Game/DragonBones/Spine
need no release; other applications and templates retain their own dependencies.
Read docs/centered-flips.md for the published contracts and consumer adoption order.

Published CLI 3.6.0 has an asset-copy correction that omits empty runtime directory
trees after filtering KUI sources, including skin-only resource/ui. Generated
theme JSON and compiled Skin modules remain required; mixed directories retain
runtime files, and template copies preserve empty directories. Registry CLI 3.5.0
does not include the correction. Adoption needs a CLI 3.6.0 installation and a
project rebuild, without engine changes or dependency/format migration.
