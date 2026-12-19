# Changelog

All notable changes to `@kurot/core` are documented here.

---

## 3.11.0 — 2026-12-19

- Add [VideoSource and VideoPool](docs/video-playback.md) for inline textures,
  explicit shared timelines, independent playback and scene-owned leases.
  Final release closes immediately unless bounded idle reuse is enabled.
- Preserve the last texture during buffering. Handle gesture blocking, delayed
  playback results, optional startup timeouts, page suspension and paused
  seeks. Recover interrupted frame callbacks with a polling fallback.
- Switch packed alpha composition without restarting playback or rebuilding
  SpriteSheet views. Continue GPU and pool cleanup after individual failures.
- Keep existing Video, manual BitmapData, resources and sampling defaults.
  No new dependencies or downstream SDK changes are required.

## 3.10.0 — 2026-12-19

[Published on npm](https://www.npmjs.com/package/@kurot/core/v/3.10.0).
A clean build of [`1116e1ec2`](https://github.com/kurot-engine/kurot/commit/1116e1ec26a3e344f2f64cf899592fd5aca6261e)
reproduced the archive byte for byte. The registry recorded the preceding
commit `3f17c3748` as `gitHead`.

- Add bounded, player-owned [digit pages](docs/bitmap-fonts.md#shared-pages-for-dynamic-numbers)
  for UI 5.5.0's opt-in `Label.cacheDigits` and `EffectLabel.cacheDigits` on
  WebGL 1 and 2. Reuse bitmap text batching and release each page with its
  final user. Existing TextField and Canvas rendering stay unchanged.
- Preserve the source pixel revision when SpriteSheet creates a view. Lazy
  glyph access no longer re-uploads an unchanged canvas.
- Restore source-over blending after WebGL context loss so transparent
  margins of overlapping quads preserve previously drawn glyphs.

## 3.9.0 — 2026-12-18

- Add [packed video alpha](docs/render-quality.md#restore-packed-video-alpha)
  through `BitmapData.fromPackedVideo(video)`. WebGL 1 and 2 combine the
  upper RGB plane and lower opacity mask in the player's existing context.
  Atlas views sharing one wrapper reuse the result. Creating a view or
  redrawing a paused frame leaves the media revision unchanged.
- Expose upload, GPU composition and CPU reconstruction counts through
  `BitmapData.packedVideoStats`. Pass `'cpu'` to compare paths. Canvas
  rendering, explicit alpha tests and GPU setup fallback can reconstruct
  the image on demand.
- Existing `Video` and `BitmapData` callers keep their sampling and playback
  behavior. No migration or media conversion is required.

## 3.8.0 — 2026-12-18

[Published on npm](https://www.npmjs.com/package/@kurot/core/v/3.8.0).
The [verified source](https://github.com/kurot-engine/kurot/commit/e518758425c8fb910dc709518ea215d3927eb598)
reproduces the archive byte for byte. The registry recorded the preceding
commit `1f420a8da` as `gitHead`.

- Add opt-in [video downsampling](docs/render-quality.md#downsample-a-standalone-video)
  through `Video.videoSampling` and `BitmapData.videoSampling`. WebGL can share
  up to three premultiplied 2×2 reductions per isolated source and frame.
  The default stays `'linear'`. Unsmoothed draws, partial views, Canvas 2D
  and static mipmaps keep their existing sampling behavior.
- Track video uploads per context and release derived surfaces with their
  source. Reuse paused frames, refresh paused seeks and poll playback counters
  when video frame callbacks are unavailable.
- Restore the parent render target after prefiltering so a newly allocated
  object mask draws the first video frame correctly. Rebuild levels on demand
  after context restoration and use the original frame if allocation fails.
- Align `Capabilities.engineVersion` and benchmark reports with the Core
  package version. No dependency, asset or application migration is required.

## 3.7.1 — 2026-12-18

- Fix [foreground frame pacing](docs/ticker.md#scheduling) on high-refresh
  displays. Scheduled rendering and ENTER_FRAME now follow elapsed time up to
  60 FPS. Tick callbacks, explicit redraws and continuous logic retain their contracts.
- Expose [Stage.renderScale, renderScaleX and renderScaleY](docs/render-quality.md#rasterizing-a-stage-sized-surface).
  RESIZE listeners see the fitted backing size and transform, including changes
  to density alone. A nested resize keeps the latest fit.
- No migration required. Check animations that counted excess ENTER_FRAME
  events on high-refresh displays. Use elapsed time for duration-based motion.

## 3.7.0 — 2026-12-07

- Add the optional @kurot/core/gpu entry point, Player.textureContext and native ASTC upload with integrity checks, worker decompression and context restoration.

- Add optional device density tracking with ratio, area and dimension limits.
  Fixed resolution and the existing startup cap remain available.
- Add per-page WebGL mipmap and trilinear minification. Reuse generated
  levels across views and rebuild after mutable uploads or context restoration.
- Add opt-in rolling render intervals and snapshots of backing size, WebGL
  uploads and mip builds. Collection stops on player destruction.
- Existing callers need no migration. See [render quality](docs/render-quality.md)
  for atlas restrictions, video behavior and measurement boundaries.

## 3.6.0 — 2026-11-11

[Published on npm](https://www.npmjs.com/package/@kurot/core/v/3.6.0). The archive passed SHA-512
verification and matched the [rebuilt package](https://github.com/kurot-engine/kurot/blob/main/CHANGELOG.md#2026-12-18--verify-sdk-publication-records)
byte for byte.

- Expose optional `ILineElement.hasEmergencyBreak` metadata for rows ending at
  an emergency word break. Keep existing Unicode line selection, dimensions,
  source offsets and rendering unchanged; UI fitting can distinguish normal
  wrapping from the oversized-word fallback without another segmentation pass.

## 3.5.2 — 2026-11-11

[Published on npm](https://www.npmjs.com/package/@kurot/core/v/3.5.2). The archive passed SHA-512
verification and matched the [rebuilt package](https://github.com/kurot-engine/kurot/blob/main/CHANGELOG.md#2026-12-18--verify-sdk-publication-records)
byte for byte.

- Reuse unchanged WebGL text rasters and textures across ordinary frames instead
  of rerasterizing and uploading them on every draw. TextPipe tracks an uploaded
  content version rather than the shared display dirty flag; placement/alpha
  changes keep their textures, while content, styling, dimensions, resolution
  and context restoration remain invalidation sources.
- Preserve independent text updates when Canvas snapshots consume display-cache
  dirty flags before GPU rendering. Commit texture versions only after upload
  succeeds; retain cache-ancestor invalidation and the Canvas fallback.
- Add WebGL1/2 raster/upload and pixel regressions for repeated frames,
  content/style invalidation, effects, nested caches, snapshots and recovery.
  Extend Label/RichLabel automatic-width and textFit browser checks to verify
  unchanged layout frames reuse their text textures.

## 3.5.1 — 2026-11-10

[Published on npm](https://www.npmjs.com/package/@kurot/core/v/3.5.1). The archive passed SHA-512
verification and matched the [rebuilt package](https://github.com/kurot-engine/kurot/blob/main/CHANGELOG.md#2026-12-18--verify-sdk-publication-records)
byte for byte.

- Set the full multi-texture sampler mapping for every batch, aliasing unused
  samplers to its bound source at unit zero. Sequential GPU cache rebuilds no
  longer sample framebuffer attachments through stale sampler slots or retain
  transparent results. Reuse the mapping array without extra texture uploads.
- Associate queued clears with an explicit render target so disabling a cache
  before allocating an object mask cannot leave the previous frame visible.
  Keep the resource-release flush and GPU cache/Canvas behavior.
- Keep interrupted cache captures invalid when context loss occurs before its
  DOM event. Cover changed and stable frame pixels, alternating batch sizes,
  nested caches/effects, failed-capture rollback and first-frame mask cleanup.

## 3.5.0 — 2026-11-10

The published [npm package](https://www.npmjs.com/package/@kurot/core/v/3.5.0)
matches the tested archive byte for byte, including SHA-512 integrity. Its
`gitHead` and annotated release tag identify the same source. See the
[publication record](https://github.com/kurot-engine/kurot/blob/main/CHANGELOG.md#2026-11-10--core-350-published-and-verified)
for the integrity and commit.

- Render WebGL `cacheAsBitmap` / `cacheAsTexture` subtrees into persistent GPU
  framebuffers, preserving the public API and Canvas fallback. Reuse unchanged
  source textures; include descendant GPU effects and nested cache captures.
- Retain local cache geometry through movement, regenerate dirty content and
  resolution changes, and release targets on disable, empty content or context
  disposal. Context restoration rebuilds cache attachments before sampling them.
- Report actual submitted GPU draws across cache/effect targets in Player's draw
  count. Cache updates may issue more GPU draws while eliminating Canvas subtree
  redraws and image uploads; the scrolling benchmark reports both costs.

## 3.4.0 — 2026-11-10

[Published on npm](https://www.npmjs.com/package/@kurot/core/v/3.4.0).

- Add project opt-in `backgroundPolicy: 'continue'`: advance logical frames and
  Tween/Timer time together, suppress hidden Player rendering, and replay elapsed
  time after throttling or freezing in bounded, separate tasks. Keep default
  scheduling, separate business pause from visibility, and cancel all continuous
  scheduling on Player stop/destroy or lifecycle disposal.
- Export `BackgroundPolicy` and `LifecycleOptions`; expose logical `ticker.time`
  and sampled `ticker.pendingTime`. In continue mode `getTimer()` uses logical
  time, so server deadlines must use a real-world clock. Independent project
  frame/second sources opt into the ticker explicitly; they are not intercepted.
- Keep application pause independent of visibility in both policies, and stop
  owned scheduling on createPlayer destruction in the default policy as well.
- Cover callback and promise order, hidden drawing, repeated visibility changes,
  business pause, long debt, integer-millisecond animation boundaries and teardown.

## 3.3.0 — 2026-11-09

The published [npm package](https://www.npmjs.com/package/@kurot/core/v/3.3.0)
matches the tested archive byte for byte, including SHA-512 integrity. Its
`gitHead` and annotated release tag identify the same source. See the
[publication record](https://github.com/kurot-engine/kurot/blob/main/CHANGELOG.md#2026-11-09--core-330-ui-520-and-cli-512-published-and-verified)
for the integrity and commit.

- Resolve manifest names, unambiguous manifest URLs and sheet frames to their
  owning entry. `Resource.loadSource(source, urlType)` also loads unregistered
  URLs into the same cache used by `get` and `destroy`. Concurrent group,
  direct and frame requests share one analyzer request; failures remain retryable.
- Preserve a frame's manifest ownership when multiple sheets use the same name,
  including after one sheet is destroyed. Invalid sheet definitions reject without
  leaving a pending request or partial frame cache.

## 3.2.3 — 2026-11-08

Published on npm. The downloaded archive matches the tested candidate byte for byte and the registry SHA-512 integrity.

- Aborting a ResourceLoader batch now ignores late analyzer completions and retries; subsequent batches finish independently.
- Destroying a WebGL player detaches its context listeners and releases its uploads, pooled targets and buffers without disposing callers' pixel sources.
- Finite Web Audio playback stops at the requested output frame even when the decoded buffer's duration rounds upward. Previously a short sound played twice could emit the first sample of a third play.
- Refresh the reviewed text region of the macOS and Linux golden scenes; context restoration still reproduces the original frame.

## 3.2.2 — 2026-11-08

Published; exact version and npm latest verified on 2026-11-08. Registry archive
integrity is verified during consumer installation. Public signatures and stable
font-frame layout remain unchanged. Runtime engineVersion is 3.2.2.

### Fixed

- Keep the terminal dynamic-text row reachable with mixed font sizes and
  spacing. Derive the row-scroll limit from the terminal row's visible portion
  at candidate row starts, retaining the more-than-half-row policy. Cover a
  fully fitting 32px title followed by 16px body text, not only oversized rows.
  Nominal input editing rows retain their existing range calculation.
- Preserve negative horizontal bearings, right overhang and fractional-advance
  antialiasing in dynamic text. Cache ink observations with laid-out rows without
  adding public layout fields or changing advances, line heights or baselines.
- Protect synthetic italic ink when native metrics omit its skew, using a
  font-frame-sized render guard shared by Canvas/GPU textures, caches and filter
  captures. Retain exact input/explicit mask viewports. No font-name or language
  special cases are introduced.

Earlier ink-retention validation: Core build and all 1,149 unit tests passed.
All 24 targeted browser cases passed with Chromium/WebKit, Canvas/WebGL 1/2
and 1x/2x rendering. Native
drawing comparisons cover 12 test fonts, their actual scripts and fallback
glyphs, 12–96px sizes, plain/italic text and outlines; Canvas additionally
compares fractional outlines, while UI tests check fractional GPU clipping.
The existing cache/filter/mask/input and layout-stability checks also pass.
That verification did not publish a package or application.

Scroll-range validation: the fitting-title, row-gap and exact-half-row cases
fail before the correction and pass afterward. All 24 new unit cases pass,
including ordinary uniform rows, input, resizing and overlapping rows. Core
build, strict fixture compilation, all 1,173 Core and 586 UI unit tests pass.
Twelve Chromium/WebKit browser cases cover Canvas/WebGL 1/2 at physical 1x/2x;
the scrolled body matches standalone body pixels, with normal title/body sizes,
row spacing and the oversized-title boundary.

Release verification — 2026-11-08: build and all 1,173 Core unit tests pass.
Generated API references match 3.2.2 with no missing symbols or members;
all 22 shared API examples compile against built and source-free packed
declarations. Packed metadata and documentation versions agree.

## 3.2.1 — 2026-11-07

Published; exact version and npm latest verified on 2026-11-07. Downloaded
archive SHA-512/SHA-1 integrity passes; all 3,295 files and the archive bytes
match the tested release preparation. Repository publication markers are updated
after verification; immutable npm archives retain their original preparation wording.

### Fixed

- Align dynamic text with stable font ascent/descent and shared alphabetic
  baselines instead of recentering each string's ink. Accents and descenders
  no longer shift unchanged rows. Retain nominal input editing geometry.
- Measure dynamic row height from font frames as well as authored run sizes;
  preserve blank rows, rich runs, rendering overhang and actual-height scrolling.
- Add 31-language baseline/typewriter regressions and licensed font fixtures;
  update native Canvas/WebGL alignment and outline pixel comparisons.

### Layout impact

- The authored font size and all public properties remain intact. Natural
  height now includes the font's full ascent/descent; fonts with tall metrics
  can increase automatic height or shrink more inside fixed textFit bounds.
  INPUT editing rows and bitmap-font line heights retain their contracts.

Validation: clean build, 1,146 unit tests and 24 source-free packed browser cases
pass. Browser checks use Chromium/WebKit on macOS, Canvas/WebGL 1/2 and physical
1x/2x targets. Packed declarations pass all 22 shared API examples; archives
exclude implementation source and test assets. Runtime engineVersion is 3.2.1.

## 3.2.0 — 2026-11-07

Published; exact version and npm latest verified on 2026-11-07. Downloaded
archive SHA-512/SHA-1 integrity passes; all 3,299 files match the tested release
preparation byte-for-byte. Repository publication markers are updated after
verification; the immutable npm archive retains its original preparation markers.

### Added

- Add native BackdropBlur and BackdropBlurOptions for dynamic regional
  background blur in display order. Keep later foreground sharp, pass input
  through by default and leave ticker/game suspension to the application.
- Reuse GPU BlurFilter passes and bounded effect targets on WebGL 1/2, with
  GPU-only sampling, premultiplied interpolation, transformed local blur,
  clipping, density, sampling padding and target-edge extension.
- Add a Canvas approximation with reusable working surfaces; preserve original
  pixels when context.filter is unavailable. Document isolation, stacked
  effects, cache restrictions and SAO integration.
- Add an interactive backdrop-blur example and browser pixel/lifecycle tests.

### Rendering optimization

- Capture directly from existing parent textures; single-sample WebGL 2 canvases
  downsample during framebuffer blit. Preserve the native-size temporary needed
  by WebGL 1 and antialiased default canvases, returning it before blur executes.
- Move BlurFilter's existing large-radius working-density reduction before
  snapshot creation, eliminating redundant full-density local images and
  intermediate upsampling. Keep application antialiasing and stage rendering.
- Composite only the transformed effect quad. Interpolate premultiplied alpha
  using destination blending, eliminating the original-image sampler.
- Add a reproducible GPU timer-query benchmark with warmed per-scenario pools,
  raw samples, median/p95 and explicit unavailable/disjoint-timer errors.

### Fixed

- Flush queued root-target activations before resizing the drawing buffer to
  preserve the first rendered frame after resolution changes.
- Preserve render groups' own filters and clips, including incremental rebuilds.
- Preserve nonzero Rectangle-mask origins on the axis-aligned scissor path.
- Unwind nested Canvas transforms, alpha, tint and clip state after a backdrop
  sampling failure. A later frame preserves its original pixels and opacity.
- Propagate inherited alpha and render density through Canvas object-mask
  isolation, applying mask/final composition opacity once to match WebGL.

### Release scope

- Bump Core only, including Capabilities.engineVersion, active documentation
  and generated API references. Existing UI/Game/DragonBones/ui-runtime and Spine
  Core ^3.0.0 peers accept 3.2.0 and require no dependent SDK release.
- New BackdropBlur callers require Core >=3.2.0 within 3.x. Defer UI Backdrop,
  XML/CLI/document/runtime integration, SAO and example/template adoption until
  their explicitly selected follow-up. CLI starter Core latest needs no change.

### Validation

- Core build, example/benchmark production build and 1,057 tests pass. Strict
  compilation includes the browser fixtures, benchmark and interactive example.
- Twelve real Chromium cases cover Canvas/WebGL 1/WebGL 2 at device/output
  densities 1/2/3 plus fractional resize. Pixel assertions cover dynamic
  background, sharp foreground, exterior identity, transparent alpha, ancestor
  opacity, stacking, affine transforms, clips, parent isolation and edge fill.
- Include single-sample WebGL 2 at all three densities. Assert real downsampled
  blit sizes, borrowed parent texture ownership, local composite geometry,
  early large-radius reduction and visible pixels under each optimization.
- Check repeated removal/reinsertion without new GPU textures or Canvas
  objects, no GPU CPU readback, sampling exception recovery, real WebGL context
  loss/restoration and Player cleanup. Canvas-without-filter fallback passes.
- Add red-before/green-after nested Canvas exception tests plus real pixel
  assertions for masked-parent world alpha and failure recovery.
- Fifty existing related browser cases pass, including ordered/custom/multipass
  effects, resource restoration, nested clips and unchanged golden screenshots.
- Generated API coverage has no missing declarations; all 21 API examples pass
  strict compilation against built and source-free packed declarations.
- The source-free Core 3.2.0 archive passes all twelve backdrop browser cases
  again, with runtime engineVersion 3.2.0 and no engine implementation source
  loaded from the checkout.

### GPU measurement — 2026-11-07

M1 Max / ANGLE Metal, 1920 × 1080 backing canvas, fixed 960 × 540 logical
fixture. Antialiased runs use before/after/after/before order, 30 timed samples
per scenario per run after 12 warmups, without a concurrent GPU test runner.
The table combines 60 GPU samples per version; idle pools are cleared before
each scenario. Pool sizes are warmed idle effect targets, not total GPU memory.

| Full-screen case, Q1 | GPU median before → after | Idle pool before → after |
| --- | --- | --- |
| Radius 12, inherited 2× | 7.27 → 7.12 ms | 33.31 → 33.31 MiB |
| Radius 12, resolution 0.5 | 1.20 → 1.16 ms | 9.50 → 9.50 MiB |
| Radius 48, inherited 2× | 2.18 → 2.04 ms | 31.82 → 11.33 MiB |
| Radius 96, inherited 2× | 1.59 → 1.42 ms | 34.72 → 8.98 MiB |

The small-radius full-resolution case remains expensive; minor timing changes
can reflect GPU clocks/scheduling. Large radii chiefly reduce intermediate
storage. A separate single-sample run at radius 12 / resolution 0.5 measures
0.624 → 0.525 ms and 9.50 → 2.08 MiB; production antialiasing is not changed
to obtain this path. See [raw results and metadata](https://github.com/kurot-engine/kurot/blob/main/packages/core/examples/benchmark/backdrop/results/2026-11-07-m1-max.json).

## 3.1.0 — 2026-11-06

Published; exact version and npm latest verified on 2026-11-06. Downloaded
archive SHA-512 integrity passes; all 3,208 files and the compressed archive
are byte-identical to the tested release artifact. Repository publication
markers are updated after verification; the immutable npm archive retains
its original preparation markers.

### Added

- Add Texture.hitTestAlpha(x, y) for original trimmed-content alpha. Truncate
  logical coordinates toward zero before density conversion, map atlas rotation
  and ignore frame placement/trim offsets already handled by the caller. Any
  nonzero alpha hits, including 1; transparent/outside pixels return false.
- Reuse the existing lazy Canvas hit-test buffer without per-call Bitmap,
  RenderTexture or Canvas objects. Read current pixels without an alpha cache;
  keep display state and output resolution independent. Propagate Canvas errors
  while resetting sampler state/origin taint and preserving borrowed sources.

### API cleanup and compatibility

- Remove the unsupported Texture.getPixel32 declaration, which always threw.
  Keep real RenderTexture.getPixel32 capture reads and inherit hitTestAlpha on
  RenderTexture. Explicitly accept this removed declaration as a minor-release
  type compatibility exception: code calling getPixel32 through the base Texture
  type must use RenderTexture for RGBA captures or hitTestAlpha for raw alpha.
- Release Core only. Existing UI/Game/DragonBones/ui-runtime and Spine Core
  ^3.0.0 peers accept 3.1.0 and do not use the removed placeholder; their versions
  and minimums remain unchanged. CLI/document/Atlas/bitmap-font are unaffected.
  SDK development locks, examples and external applications remain on their own
  accepted baselines; callers adopting hitTestAlpha require Core >=3.1.0 within 3.x.
- CLI game/empty starters already select Core latest and need no template or CLI
  release. New projects can resolve published 3.1.0; existing projects
  retain their explicit declarations and locks.

### Documentation

- Describe the engine through native rendering, display, event and resource
  capabilities in package metadata, README and architecture guides. Remove
  broad Egret API compatibility claims; retain documented file-format support,
  migration guidance and third-party provenance. Published 3.0.0 is unchanged.
- Synchronize source/runtime version 3.1.0, package/root READMEs, agent context,
  texture sampling/ownership and ticker capability guides. Regenerate public API
  references and include a strict-compilable hitTestAlpha example.

### Verification

- Build and all 1,028 unit tests pass (87 files), including strict positive and
  negative API checks. All 15 source browser regressions pass: nine alpha cases
  across Canvas/WebGL 1/2 at 1×/2×/3× output resolution, plus six existing atlas
  fill/crop/cache cases. The packed Core passes the same nine alpha cases and
  reports runtime engineVersion 3.1.0.
- API tooling tests and generated coverage/link checks pass with 168 exports,
  2,149 members and zero missing references. All 20 Core/Game/UI API examples
  compile strictly against both built and source-free packed declarations.
- A temporary consumer installs the packed Core with published UI 5.0.0,
  Game 3.0.0, DragonBones 0.2.0, ui-runtime 0.12.0, document 0.14.0 and all
  four Spine adapter lines with strict peers. Complete declaration checking
  passes; all nine native SDKs resolve the same Core 3.1.0 instance. Repository
  manifests/locks for those consumers remain unchanged.

## 3.0.0 — 2026-11-06

Published; exact version and npm latest verified on 2026-11-06. Downloaded
archive SHA-512 integrity passes; all 3,206 files and the compressed archive
are byte-identical to the tested release artifact. Repository publication
markers are updated after verification; the immutable npm archive retains
its original preparation markers.

### Breaking

- Remove the receiver parameter from SystemTicker.startTick/stopTick. Deduplicate
  and remove callbacks by function identity; execute them without a receiver.
  Preserve callback snapshots, timestamps, rendering requests and pause behavior.
- Remove Texture.getPixels and Texture.toDataURL, which always threw and had no
  RenderTexture implementation. Keep RenderTexture.getPixel32 and real buffer
  readback/export operations unchanged.
- Update Timer and authoring examples. Add runtime and strict compiler regressions
  for callback identity, bound owners, mutation during dispatch and removed APIs.
  Runtime version identity is now 3.0.0; bitmap-font remains ^0.1.0.

- Verification: package build and all 1007 unit tests pass against matching
  prepared dependencies. Source/packed declaration and browser integration are
  recorded in the repository CHANGELOG.

## [2.8.0] — 2026-11-01

Published; exact version, npm latest and downloaded archive SHA-512 integrity
verified on 2026-11-01. All 3209 archived files match the locally prepared release.

### Added

- Accept decoded ImageBitmap pixel sources and close owned bitmaps exactly once
  on BitmapData.dispose(). Borrowed sources retain their owner's lifetime.
- Synchronize Capabilities.engineVersion with the 2.8.0 package identity and
  document alpha declarations, shared pixel ownership and restoration tracking.

### Documentation

- Clarify BitmapData loading callbacks, source dimensions/replacement, display
  invalidation and pixel/upload ownership. Group public and internal methods,
  preserve implementations, and synchronize generated API documentation.
- Clarify display-tree event ordering, borrowed matrix/bounds lifetimes, retained
  drawing commands, texture coordinate units and stage adaptation settings across
  the display directory. Keep runtime logic and public signatures unchanged.

### Fixed

- Normalize ImageBitmap sources with the default alpha declaration through a
  temporary Canvas 2D upload surface; preserve explicitly premultiplied direct
  uploads. Reclaim scratch pixels and failed texture allocations on exceptions.
- Release explicitly disposed BitmapData uploads immediately; continue pixel
  cleanup if upload cleanup throws. Context restoration replaces the release hook.
- Index BitmapData restoration registrations with a WeakMap, reuse their weak
  entries on reupload and incrementally inspect at most eight entries per new
  registration. Explicit disposal removes both entries; restoration performs
  one full invalidation/pruning pass instead of a scan per reupload.

### Compatibility

- This feature release adds an optional source type; ImageLoader retains its
  existing HTML image path. Direct ImageBitmap uploads require already-premultiplied
  pixels and an explicit declaration; default input is normalized on upload.
- Existing dependency ranges and locks remain unchanged. UI, Game, ui-runtime,
  DragonBones and compatible Spine Core peers accept 2.8.0 without a peer bump.
  UIContext itself does not require the new Core API; applications adopting
  ImageBitmap must explicitly select Core >= 2.8.0 within 2.x.

### Verification

- Clean build and all 1001 unit tests pass (84 files), including bounded
  registration work for 100/1000/2000 live sources, indexed reuploads, disposal,
  alpha conversion and exception cleanup.
- Browser WebGL 1/2 pixel tests pass for none/default/premultiply ImageBitmap
  modes, explicit premultiplied input, texture updates, owned/borrowed disposal
  and real context-loss/restoration reuploads. No page or GL errors remain.
- API references match 2.8.0 with 168 exports, 2152 members and zero missing
  entries. All 19 Core/Game/UI API examples compile against built and source-free
  packed declarations. The packed Core works with UI 3.7.0 / CLI 3.9.0 and
  unchanged Game/DragonBones/ui-runtime consumers using one shared Core.

## [2.7.0] — 2026-10-30

Published; exact version, npm latest and downloaded archive SHA-512 integrity
verified on 2026-10-30. All 3205 archived files match the prepared artifact.

### Added

- Export resolveResourceUrl for CLI release metadata. Append the automatic build
  number to same-origin resource/ files while preserving queries/fragments and
  keeping development, remote, JS and API URLs unchanged. Available before Player.
- Apply the resolver to GET HttpRequest, ImageLoader, Sound/Video and resource
  audio, including secondary atlas and bitmap-font pages. Native fetch/FontFace
  and UI Theme callers use the public helper explicitly.
- Add URL/transport regressions and document the CLI >= 3.8.1 within 3.x
  protocol. Native font/fetch/Theme adoption requires Core >= 2.7.0 within 2.x.

### Fixed

- Synchronize Capabilities.engineVersion with the 2.7.0 package identity.

### Verification

- Build and all 986 tests pass; browser cache verification covers real manifest,
  atlas/font descriptor pages and native font requests across two deployments.

## [2.6.0] — 2026-10-30

Published; exact version, npm latest and downloaded archive SHA-512 integrity
verified on 2026-10-30.

### Added

- Resolve initial stage settings from explicit options, then canvas `data-*`
  attributes, then existing defaults. Support CLI canvas-only startup without
  a runtime dependency on CLI configuration. Validate consumed attributes before
  allocating a Player; preserve explicit overrides and existing DPR/sizing behavior.
- Add public startup regressions and a real CLI/browser save/reload check for
  both backends, invalid configuration recovery, explicit overrides and release.

### Compatibility and adoption

- This minor release adds canvas stage-attribute defaults without changing the
  public option types or package dependencies. Each explicit option still wins;
  absent attributes retain the previous defaults. Invalid consumed attributes
  fail before Player allocation. Attributes are read once at startup.
- UI, Game, DragonBones, ui-runtime and compatible Spine Core peers accept
  2.6.0. Their SDK versions, peer minima and development locks do not need to
  change. CLI's build-time document dependency is unaffected.
- CLI 3.8.0's updated starters require Core 2.6.0 for canvas-only startup.
  Existing applications can retain explicit options and their current
  SDK installations. Compatible ranges may adopt through a lock update; exact
  Core pins require an explicit declaration update when adopting.

### Documentation — 2026-10-18

- Record 2.5.5 publication and route game authors to the repository's new UI
  workflow. The UI guides postdate UI 3.6.1; Core runtime/dependencies are unchanged.

### Verification — 2026-10-30

- Build, declaration generation and all 957 unit tests pass (81 files), including
  per-field attribute resolution, explicit overrides, defaults and invalid values.
- Real CLI/browser checks pass on WebGL and Canvas 2D for canvas-only startup,
  repeated stage saves and manual reloads on the same dev process, invalid-config
  retention/recovery, explicit overrides and minified release startup. Neither
  backend reports browser errors.
- Regenerated API references match 2.6.0 with 167 exports, 2152 members and zero
  missing entries. All 19 Core/Game/UI JSDoc examples compile strictly against
  built declarations and source-free packages. The packed Core includes all
  2552 API documentation files; other SDK versions are unchanged.
- The published archive contains 3200 files, all matching the prepared checkout
  byte for byte, including stage-option resolution, declarations and API metadata.
  Repository publication-status updates follow verification; the npm archive
  retains its preparation-time documentation.

## [2.5.5] — 2026-10-18

Published; verified on npm on 2026-10-18, including latest, tarball integrity
and bundled API references matching the tested commit. Documentation-only patch
over 2.5.4.

### Documentation

- Expand common display, graphics, text, input, timer, texture, audio and network
  JSDoc with checked defaults, logical/physical units, failure paths and cleanup
  ownership. Add a timer-disposal example; remove resolved comment-gap exemptions.
- Add generated public API references, capability/symbol/member indexes,
  explicit coverage reports and strict-compiled JSDoc examples. Fill in
  application/resource ownership, ticker identity and texture-density guidance without changing
  executable code, public signatures or SDK dependencies.
- Add a short public game-authoring guide and a complete repository Star Catcher
  reference with deterministic rules, keyboard/touch input, pause, restart and
  cleanup. Its check command verifies development and release behavior.
- Correct resource quick-start paths/imports and document the Player stop versus
  gameplay pause boundary. Runtime implementations, signatures and exports are unchanged.

### Compatibility

- Existing Core peers accept 2.5.5; no consumer migration or raised dependency
  minimum is required. UI, Game, DragonBones, ui-runtime and compatible Spine
  adapters need no dependent release for this Core patch.
- Applications can use the documentation in the published package or read
  the repository docs while retaining their installed runtime.

## [2.5.4] — 2026-10-12

Published; npm latest, package download and registry integrity verified on 2026-10-12.
All 628 generated files match the tested local build.

### Fixed

- Fix Web Audio repeats to use one native looping source, retaining the total
  `loops` count and first-play offset. Finite playback ends on the audio clock;
  joins no longer wait for JavaScript ended callbacks.
- Wrap channel position per iteration, freeze finite completion, suppress queued
  callbacks after manual stop and release source/gain nodes.
- Use native HTML looping for unlimited fallback playback; retain finite fallback
  counting and document its browser-dependent timing limitation.
- Add unit and minified browser regressions, including sample comparisons with
  Tentax's application-owned MP3. See [audio playback](docs/audio-playback.md).

### Compatibility

- Preserve existing `Sound.play(startTime, loops)` parameters: non-positive counts
  are unlimited, positive counts are total plays, and the offset applies only to
  the first play. No public API, dependency, resource or XML-format change.
- Existing UI/Game/DragonBones/Spine/ui-runtime peers accept 2.5.4 without new
  SDK releases or raised minima. SDK development locks are unchanged.
  Apps adopt published 2.5.4 through their installation/lock and rebuild; exact
  Core pins must be updated explicitly. CLI and headless packages need no release.
- Published Core 2.5.3 does not contain the fix. Continuous scheduling reproduces
  decoded samples; it does not trim asset silence or repair waveform boundaries.

### Verification — 2026-10-12

- Core build and all 941 unit tests pass (81 files), including 41 audio tests.
- All 22 minified browser checks pass, covering 44.1/48 kHz, finite/unlimited
  counts and first-play offsets. Tentax's current MP3 has zero inserted/missing
  frames across unlimited/two-play joins and stops at the exact finite boundary.
  Its unchanged music manager crosses the real-time boundary on one source
  during a 200 ms control-thread stall, using an isolated checkout Core bundle.
- Clean prepublish build and package packing verify version 2.5.4, all 642 files,
  native looping/finite scheduling, declarations and public docs. Packed files
  match the checkout byte for byte; tests and the application MP3 are excluded.
  Dependency declarations are unchanged and `git diff --check` passes.

## [2.5.3] — 2026-10-10

Published; package download, registry integrity and tested alignment modules verified on 2026-10-10.

### Changed

- Default TextField and BitmapText to middle alignment. Label, RichLabel,
  EditableText and BitmapLabel inherit their host Core defaults.
- Keep explicit top/bottom and skin-state overrides effective in both line modes.
  Multiline only controls line generation. Dynamic glyph bounds, stable input
  rows, overflow scrolling, bitmap-font metrics and nominal measurements retain
  their existing contracts.

### Compatibility

- Text with omitted alignment can move within a taller box. Set top explicitly
  for content intended to begin there; XML is not migrated automatically.
- Published ui-document 0.13.1 records middle for all four UI text types without
  adding a Core dependency or inserting omitted properties. Apps adopt runtime
  and authoring installations/locks explicitly and rebuild.
- No public API, runtime dependency, resource or XML-format change. Existing SDK
  peers accept the patch without another UI/Game/DragonBones/Spine/runtime release.
  The standalone bitmap-font kernel retains its own layout default.

### Verification — 2026-10-10

- Core build and all 924 unit tests pass (81 files), including default alignment,
  both line modes, bitmap-font placement and input editing/overflow geometry.
- All 12 minified browser checks pass in Canvas and WebGL 1/2 at 1×/2×, including
  default single/multiline centering, explicit alignments, multilingual/rich text,
  outlines, caches, caret, selection, composition and character hits.
- UI 3.4.0 builds with its registry Core minimum; all 335 UI tests pass against
  checkout Core 2.5.3 through an isolated alias and Canvas measurement fixture.
  SDK development dependencies/locks and application installations are unchanged.
- Package dry-run verifies version 2.5.3, all 641 files, compiled middle defaults,
  declarations and public docs. `git diff --check` passes.

## [2.5.2] — 2026-10-10

Published; npm latest, package download and registry integrity verified on 2026-10-10.

### Fixed

- Align dynamic top, middle and bottom using the same complete glyph block in
  single-line and multiline modes. Preserve relative baselines, row spacing,
  blank rows, mixed-size rich runs and fallback glyph extents.
- Preserve antialiasing at aligned glyph edges and skip fully hidden glyph rows
  before applying outline margins. Canvas, WebGL rasterization, links, caches
  and capture padding use the same alignment contract.
- Retain stable input editing-row bounds for all three modes, including caret,
  selection, composition, character hits and overflowing input scrolling.

### Compatibility

- TextField and ordinary Label still default to top. Button caption skins use
  middle explicitly; multiline controls only hard breaks and wrapping.
- Dynamic top/bottom captions can move compared with 2.5.1. Nominal measurements,
  font fitting, public APIs, dependencies and XML/resource formats are unchanged.
- UI/Game/DragonBones/Spine/ui-runtime peers accept this patch without new SDK
  releases or raised minima. Applications adopt the installation/lock and rebuild
  explicitly. CLI and headless packages require no release.

### Verification — 2026-10-10

- Registry package integrity is verified; its four alignment/rendering modules
  match the tested local build.
- Core 2.5.2 build and all 922 unit tests pass (81 files), including native
  single-line/multiline input geometry, selection and overflowing editing rows.
- All 12 minified browser checks pass: Canvas, WebGL 1/2 at 1×/2×. Independent
  Canvas references verify all three alignments, 18 multilingual captions in
  regular/bold faces, 24/40/56 px automatic height, rich paragraphs, blank rows,
  wrapping, clipped overflow, outlines, caches, input caret/selection/composition
  and character hits. Fully hidden scrolled glyph rows do not paint outlines.
- UI 3.4.0 builds with its registry Core minimum; all 327 UI tests pass against
  checkout Core 2.5.2 through an isolated test alias and Canvas measurement fixture.
  Development dependencies/locks and application installations are not replaced.
- Package dry-run verifies the 2.5.2 manifest, all 641 files, alignment modules,
  declarations and public docs. `git diff --check` passes.

## [2.5.1] — 2026-10-10

Published; npm version metadata and latest verified on 2026-10-10.
The package downloads with matching registry integrity; its block bounds,
vertical alignment and render bounds modules match the tested local build.

### Fixed

- Decouple dynamic `verticalAlign = "middle"` from `multiline`. Single and
  multiple lines center their complete glyph block, including mixed-size rich
  runs and fallback glyphs. Identical one-line content has the same placement
  in either line mode. Blank rows retain their nominal height and line spacing.
- Reuse cached block bounds for drawing, link hits and render-only glyph/outline
  padding so nested bitmap caches and WebGL text captures retain centered ink.
- Preserve stable input row baselines, caret, selection and composition geometry
  in both line modes; preserve top/bottom alignment and nominal measurements.

### Compatibility

- No new API, dependencies, XML fields or resource format. Existing multiline
  dynamic middle-aligned captions can move to their visual center; changing
  glyphs can translate the block without changing its relative baselines.
- Unchanged UI, Game, DragonBones, Spine and ui-runtime SDK peers accept this
  patch without version bumps. Applications adopt Core and rebuild explicitly.
  Editor's exact 2.5.0 pin must be changed to adopt it; compatible game ranges
  such as `^2.5.0` need an installation/lock update. CLI and headless packages
  require no release. See [text layout](docs/text-layout.md).

### Verification — 2026-10-10

- Core 2.5.1 build and all 900 unit tests pass (81 files).
- All 12 minified browser checks pass in Canvas, WebGL 1/2 at 1×/2×.
  Independent Canvas references verify identical one-row placement in both
  line modes, 24/40/56 px automatic-height captions, multilingual paragraphs,
  wrapping, rich text, blank rows, outlines and nested caches. Input caret,
  selection, composition underline and second-row character hits pass.
- Package dry-run verifies the 2.5.1 manifest, compiled block-alignment module,
  declarations and updated documentation; `git diff --check` passes.
  No application dependency or SDK peer changes.

## [2.5.0] — 2026-10-10

Published; registry version metadata and latest verified on 2026-10-10.
CLI 3.6.0 is also published; its game template requires this Core release.
The published archive downloads through npm pack with matching registry integrity;
its density API, text baseline module and fractional scissor correction are present.

### Added

- Independent immutable `Texture.resolution`, inherited by SpriteSheet views,
  and optional sheet JSON `resolution`. Sampling/UV coordinates remain physical
  while original dimensions, trim offsets, repeat periods and nine-slice borders
  remain logical. Bitmap/Image scale, clip, repeat, tint and Canvas-backed caches
  support mixed source densities in Canvas and WebGL. Existing sheets default
  to 1×; malformed densities fail loading. See [texture density](docs/texture-density.md).

### Fixed

- Preserve ItemRenderer and other bitmap edges at fractional WebGL viewport
  scales/translations. Axis-aligned clips enclose transformed physical bounds
  before calculating scissor dimensions, retaining partially covered edge pixels.
  Integer boundaries and nested/rotated stencil clips keep their existing behavior.
- Center single-line dynamic middle-aligned text by measured ink bounds across
  languages. Share alphabetic baselines between rich runs; retain stable font
  frames for paragraphs, empty lines and inputs. Keep layout/measurement sizes
  nominal, preserve glyph overhang in dynamic captures, and align link hits,
  selection, caret and composition decoration with the same row geometry.
- Restore the root WebGL render target after the first scratch-buffer allocation
  by cycling a real 1×1 target, preventing the second frame from retaining old
  pixels while drawing into the scratch framebuffer.

### Compatibility

- Compatible API addition; existing 1× resources and public text flags retain
  their contracts. No new runtime dependencies or resource-manifest/KUI fields.
- UI, Game, DragonBones, Spine and ui-runtime Core peers already accept 2.5.0.
  Their package versions, peer minima and development locks need no incidental
  change. Applications adopt this Core installation/lock and rebuild explicitly.
- Projects using the CLI 3.6.0 default 2× skin kit require Core >=2.5.0 within
  the 2.x line. Editor/Reskin adoption additionally needs logical frame dimensions
  derived from source density; their current installations remain unchanged.

### Verification — 2026-10-10

- Core build and 890 unit tests; CLI build and 112 unit tests pass.
- Package dry-run verifies the 2.5.0 manifest, implementation/declarations,
  density/text documentation and release notes.
- 12 minified text alignment/outline browser checks pass in Canvas, WebGL 1/2
  at 1×/2×. Six golden/context-restoration/high-density checks and 30 filter
  checks pass. Reviewed golden changes include the shared text baseline and
  the correctly rendered blurred surface after root-target restoration.
- Four fractional-viewport pixel regressions pass in WebGL 1/2 at 1×/2×,
  including reflection and scrolling. All 24 related nested-clip, outline and
  filter-chain checks pass after scissor quantization.
- Isolated native KUI example passes strict development and release builds;
  the local 2× preview retains stable English/Thai/Chinese input baselines and
  the intended 2-pixel pressed caption offset. Windows is not tested.

## [2.4.0] — 2026-10-09

Published; verified on npm on 2026-10-09. Existing Core 2.x peer ranges
accept this optional API addition. UI 3.4.0 adopts the reflection-frame hook
and requires Core ^2.4.0.

### Added

Added independent false-default flipX/flipY on DisplayObject, reflecting around the local content or scroll viewport center while preserving authored scale, position and anchors. Both backends and coordinate/hit-test paths share the effective transform; reflected ancestor bounds changes refresh descendant transforms.

See [centered flips](https://github.com/kurot-engine/kurot/blob/main/docs/centered-flips.md) for semantics, adoption and
consumer verification. UI development now installs published Core 2.4.0 with
a matching registry lockfile; no local Core override is needed.

### Verification

Core build and all 842 unit tests pass. Three minified pixel regressions
pass through the UI consumer in Canvas 2D, WebGL 1 and WebGL 2, covering
centered transforms, scrolling clips, caches, percent resizing and render groups.

## [2.3.3] — 2026-10-09

### Fixed

- Honor Bitmap/Image `fillMode="repeat"` in WebGL and Canvas, including nested
  bitmap caches. Tile the original texture size instead of stretching it.
- Preserve transparent atlas trim margins and crop incomplete edge tiles without
  sampling adjacent frames. Support rotated atlas regions and tinted images.
- Honor `fillMode="clip"` at natural size. Nine-slice applies only to `scale`,
  matching the existing documented fill-mode contract.

### Compatibility

- Compatible rendering fix with no API, resource, KUI or dependency changes.
  Existing UI/Game/DragonBones/Spine/ui-runtime peers accept it; no dependent
  SDK bump is required. Applications must adopt the installed Core and rebuild.
- Core 2.3.3 is published. Editor 0.23.2 adopts the exact registry package
  and Bun lock, replacing 0.23.1's explicit local trial binding.

### Verification

- Core build and all 836 unit tests pass. Twelve minified pixel regressions
  pass across Canvas 2D, WebGL 1 and WebGL 2 at 1x/2x, covering fill modes,
  rotation, trim, tint, cached updates, scale and text-outline preservation.
- Packaged Editor regression uses TutorialPanelSkin's actual 17px atlas frame
  and authored Image under two cached ancestors in Design and Preview. The
  published 2.3.2 baseline fails; the locally built patch passes. A second
  packaged regression preserves native Label/RichLabel outlines.

## [2.3.2] — 2026-10-08

### Fixed

- Preserve dynamic TextField outlines at the edges of Canvas drawing and WebGL
  text textures, including strokes supplied by individual rich-text runs.
- Include descendant text ink in display-list caches, filter captures and
  object-mask buffers while retaining layout bounds, alignment and hit areas.
- Skip fully hidden lines at viewport edges so their outlines do not leak into
  the visible stroke margin. Input fields and external clips remain exact.

### Compatibility and verification

- Compatible patch with no public API, dependency or resource-format change.
  Existing consumer peer ranges accept it without dependent SDK version bumps;
  applications must update their installed Core and rebuild to receive the fix.
- Core build and all 813 unit tests pass. Six minified browser cases cover
  Canvas 2D, WebGL 1 and WebGL 2 at 1x/2x resolution; 40 existing filter and
  nested-clipping browser regressions also pass.

## [2.3.1] — 2026-10-08

### Fixed

- An unstyled blank rich-text run uses the TextField base font size instead of
  falling back to a later styled run. Styled blank and trailing lines retain
  their existing run-size behavior.

### Compatibility and verification

- Compatible patch with no API, dependency or format changes. Existing Core 2.x
  peer ranges accept it; UI 3.3.0 retains Core ^2.3.0 as its API minimum.
- Add a regression for a blank unstyled run between differently sized runs;
  Core build and all 806 tests passed before publication.

## [2.3.0] — 2026-10-08

### Added

- Add `TextField.measureText(width = NaN)` for content measurement independent
  of rendered bounds. It preserves rendered line caches, clipping, scrolling and
  dirty flags, and honors rich-text run styles, wrapping and line spacing.

### Fixed

- Measure rich-text line heights from their actual run sizes instead of imposing
  the base TextField font size. Blank and trailing hard-separated lines retain
  the applicable run size; input fields retain their existing size contract.
- Assigning plain text clears rich-text styles even when the string is unchanged.

### Compatibility and verification

- No new runtime dependency or resource/KUI format change. Existing Core 2.x
  peers accept this release; adopting UI 3.3.0 requires Core 2.3.0 or later.
- Cover independent measurement, mixed and blank run heights, single-line/input
  behavior, invalid widths and switching from rich to plain text. UI's browser
  suite checks minified Canvas 2D, WebGL 1 and WebGL 2 text rendering.

## [2.2.1] — 2026-10-08

### Fixed

- Keep Thai/Lao/Khmer dictionary wrapping and alphabetic overflow wrapping
  functional in minified bundles that rename rule functions. Customize LB28 by
  its imported function identity instead of its name.
- Protect grapheme clusters in normal word wrapping, emergency word wrapping
  and `wordWrap = false`. Family emoji, flags, skin-tone modifiers, combining
  marks and conjuncts stay intact. An oversized cluster can overflow the field
  width rather than being split.

### Internal

- Share cached word/grapheme `Intl.Segmenter` instances with the public
  segmentation utilities. Reuse each paragraph's grapheme end offsets between
  ordinary and emergency layout; do not retain text or segment results globally.
- Keep `@cto.af/linebreak` pinned to 4.0.3 and the default Unicode 17.0 profile
  unchanged. No public API, runtime dependency, resource or KUI format change.

### Tests

- Add a minified browser-bundle regression with `keepNames: false`, using
  esbuild as a development dependency only.
- Cover complete-character wrapping, oversized clusters, rich-text boundaries,
  CRLF source lengths, input hit testing and existing soft-wrap caret affinity.
- Retain all 19,338 official Unicode 17.0 line-break conformance cases.
- Verify a packed consumer with published UI 3.2.0 and DragonBones 0.1.0:
  strict declaration checking and a complete minified bundle render correctly
  through Canvas 2D, WebGL 1 and WebGL 2 with `keepNames: false`.

## [2.2.0] — 2026-10-08

### Added

- Add built-in `ResourceType.Font` and `FontAnalyzer` for native JSON, Egret JSON
  `.fnt` and single-page, unpacked BMFont text. Load pages relative to their
  descriptors, deduplicate concurrent font loads and clean up owned page data.
- Draw `BitmapText` through native WebGL texture batching and Canvas, including
  trimmed glyphs, kerning, alignment, tint and ordinary clipping.
- Expose immutable `BitmapFont.data`, explicit page ownership through
  `BitmapFontOptions`, and independent `BitmapText.measureText()`.

### Fixed

- Restore readable `BitmapText.width`/`height` accessors and invalidate cached
  layout/rendering after text, font or metric changes.
- Keep a separately loaded PNG alive when its font resource is destroyed.

### Internal

- Use published `@kurot/bitmap-font ^0.1.0` for validation, parsing, serialization
  contracts and shared layout. Remove the local source dependency override.
- Add `BitmapTextPipe` and route bitmap text directly through both renderers.

### Migration

- Bitmap text now uses explicit per-font advances, fixed line-height boxes and
  complete-line height clipping. `multiline = false` keeps the first hard line
  unwrapped; width/height constrain layout rather than scaling glyphs.
- `BitmapText.EMPTY_FACTOR` remains deprecated; `font.data.spaceAdvance` controls
  fallback spaces. Font pages require a full unrotated texture at scale factor 1.
- The UI `BitmapLabel` wrapper requires a separate UI release. CLI/KUI and Editor
  adoption are not included. See [bitmap-font contracts](docs/bitmap-fonts.md).

### Tests

- Cover native glyph geometry, WebGL dispatch, layout invalidation, independent
  measurement, ownership, descriptor-relative loading, concurrency and retries.
- Validate the original number font in WebGL 2, WebGL 1 and Canvas, including
  clearing/changing text, clipping, zero advances and RenderTexture capture.

## [2.1.1] — 2026-10-05

### Fixed

- Keep scrollRect viewports fixed while scrolling under an outer clip or rotation.
  The WebGL stencil path now uses the same viewport origin as the scissor path,
  avoiding a repeated scroll offset in nested Scrollers.

### Internal

- Preserve rectangular-mask origins while normalizing scrollRect clip origins.
  Public APIs, resource formats and text-layout contracts are unchanged; no
  project migration is required for this patch.

### Tests

- Cover positive/negative scroll offsets under scaled outer clips and rotated
  transforms, plus rectangular-mask origin preservation.
- Verify fixed viewport boundaries during drag, after release and after canvas
  zoom in the packaged Editor, including the actual Provably Fair Settings skin.

## [2.1.0] — 2026-10-05

### Added

- Add `TextField.invalidateTextMetrics()` for font readiness changes without
  a family rename. Call it after a late-loaded font becomes ready.

### Changed

- Make explicit `TextField.multiline = false` render one unwrapped first line,
  including dynamic text. Dynamic fields default to multiline and input fields
  to single-line until assigned; explicit intent survives type changes.
- Keep wordWrap as the Unicode-versus-character wrapping choice in multiline
  mode. Fixed height clips content without changing its measured line count.

### Migration

- Dynamic text previously wrapped even with multiline false. Remove that explicit
  value or use true where multiple lines are intended. Source text is unchanged.

### Tests

- Cover dynamic/input defaults, explicit multiline intent across type changes,
  all hard separators, rich text, width wrapping and fixed-height clipping.
- Verify single-line and font-readiness behavior through native UI Labels with
  real fonts in both WebGL and Canvas. Label font shrinking itself belongs to
  the separate UI release.

## [2.0.1] — 2026-10-04

### Fixed

- Use Unicode 17.0 UAX #14 line-break opportunities for word wrapping, including
  CJK punctuation, non-breaking spaces and word joiners. Retain dictionary
  segmentation for Thai, Lao and Khmer and bounded alphabetic overflow wrapping.
- Consume automatic-wrap separator spaces on the preceding line, fixing
  indented continuation lines and overstated Label/Skin measurements.
- Evaluate rich-text line breaks across style boundaries, measure complete
  runs, and preserve caret/selection source offsets through hidden spaces and
  CRLF. Honor Unicode mandatory line separators.

### Internal

- Add the pinned browser-compatible `@cto.af/linebreak` runtime dependency.
- Extract width fitting from TextField; reuse candidate measurements and avoid
  rescanning oversized words and completed style spans.
- Include the public docs directory in the npm package, including the text
  layout contract and updated package context.

### Tests

- Check all 19,338 official Unicode 17.0 default line-break cases, with a
  provenance-checked compressed fixture and its Unicode license.
- Add multilingual width, punctuation, rich-text, input-rendering and long-word
  measurement regressions. No public API or resource/XML schema change.

## [2.0.0] — 2026-10-03

### Breaking Changes

- `ResourceConfigEntry.subkeys` now requires a map from frame names to metadata
  objects. Old comma-separated strings are rejected; refresh each sheet in the
  Editor before using its resource manifest with this version.

### Added

- Resource entries and sheet frames can carry `scale9grid` metadata for UI
  compilation. Core indexes the frame names but does not automatically apply
  the grid to arbitrary `Bitmap` instances.

### Fixed

- Validate all subkey maps before registering resources or rewriting URLs.
  Exact resource names take precedence over frame aliases.

### Tests

- Added object-subkey registration, invalid-manifest atomicity, and name
  precedence regressions.

## [1.0.28] — 2026-09-26

### Fixed

- WebGL partial transform updates keep a scrolled viewport's clipping rectangle
  fixed while its contents move. This prevents content outside the viewport
  from briefly appearing after a transform update.
- Canvas rendering now applies `scale9Grid` to bitmaps, including those inside
  `cacheAsBitmap` subtrees rasterized for WebGL. Nine-slice borders retain their
  size when the center is stretched.

### Tests

- Added a regression for a scrolled clip under an updated ancestor transform.
- Added a Canvas nine-slice regression using an atlas image stretched from
  80×50 to 130×50 with `scale9Grid="38,0,3,50"`.

## [1.0.27] — 2026-09-23

### Fixed

- WebGL vector graphics are rasterized at the display scale when zoomed, so
  thin strokes remain sharp instead of enlarging a low-resolution cached
  texture. Cached rasterization is reused at the same scale and limited to
  eight times the logical size, the device texture limit, and a bounded
  supersampling pixel budget.
- Graphics bounds now account for half the stroke width on each side. An
  inset stroke on a rectangle therefore remains within its declared outer
  dimensions for both odd and even line widths.

## [1.0.26] — 2026-09-23

### Fixed

- WebGL context creation and capability checks now share a 2D renderer
  configuration: no depth buffer and a required stencil buffer. When a
  `scrollRect` is nested inside another clip, its stencil mask can limit drawing on the
  main canvas. This restores the correct fill length of `ProgressBar` in the
  Editor's preview mode.

### Tests

- The player initialization test checks that both WebGL 2 and WebGL 1 request
  stencil support.
- Added WebGL 1/2 pixel regressions for a 65% fill nested inside a document
  clip; the complete visual suite passes (66 tests).
- Verified the Editor preview canvas has 8 stencil bits and displays a
  65 / 100 progress bar with partial fill and visible text.
- Core unit suite passes (67 files, 702 tests), and implementation and
  declaration builds pass.

## [1.0.25] — 2026-09-23

### Fixed

- Nested WebGL rectangular masks now retain the matching push rectangle for
  their pop geometry. Inner `scrollRect` clips therefore no longer consume the
  following draw command or leave later siblings incorrectly masked.
- Scroll-rectangle pop geometry now restores the push transform before it is
  emitted, keeping mask removal aligned when clipped children use different
  transforms.

### Tests

- Added regressions covering paired stencil rectangle tracking after
  multi-texture batches.
- Core unit suite passes: 67 test files and 702 tests.
- TypeScript implementation and declaration builds pass.

## [1.0.24] — 2026-09-23

### Fixed

- WebGL stencil masks now flush an active multi-texture batch before writing
  mask geometry, so mask vertices use the expected single-texture vertex
  format instead of being interpreted with the preceding batch layout.
- Mask push and pop commands no longer enqueue an additional rectangle draw
  command for geometry already consumed by the stencil operation.

### Tests

- Added regressions covering mask push and pop after multi-texture batches.
- Core unit suite passes: 67 test files and 702 tests.
- TypeScript implementation and declaration builds pass.

## [1.0.23] — 2026-09-19

### Fixed

- Canvas traversal now clears consumed cache-dirty flags on ordinary display
  objects. Repeated descendant changes can therefore propagate through nested
  containers and refresh a cached ancestor instead of leaving stale pixels.
- The fix applies to Canvas rendering and WebGL `cacheAsBitmap`, whose cached
  subtree is rasterized through the Canvas renderer before texture upload.

### Tests

- Added regressions for repeated descendant updates, propagation through
  ordinary containers, nested caches, and unchanged-frame cache reuse.
- Core unit suite passes: 66 test files and 700 tests.
- TypeScript implementation and declaration builds pass.

## [1.0.22] — 2026-09-18

### Fixed

- Trimmed atlas Bitmap content and offsets now scale within the original
  untrimmed canvas size, instead of stretching the cropped image to fill it.
  This fixes oversized UI icons in both WebGL and Canvas, including tinted
  Canvas drawing.
- WebGL nine-slice drawing now subtracts trimmed transparent margins before
  calculating the stretched area and preserves fixed borders. Texture scale
  factors are applied when converting between source pixels and logical sizes.

### Tests

- Added 10 regressions covering trimmed and untrimmed Bitmaps, independent
  axis scaling, rotated texture metadata, zero sizes, nine-slice drawing,
  small-size fallback, and Canvas tint paths.
- Core unit suite passes: 65 test files and 698 tests.
- TypeScript implementation and declaration builds pass.

## [1.0.21] — 2026-09-07

This release completes the WebGL custom-filter path and adds ordered multi-pass
effects, bloom, and an interactive Filter Lab. Existing ShaderLib and ShaderLib2
sources remain unchanged.

### Added

- Added explicit WebGL 1/2 program variants for `CustomFilter`, reflected numeric
  uniform validation and upload, automatic input/output sizing uniforms, and
  invalidation when effect parameters change.
- Added auxiliary `BitmapData` samplers with independent sampling settings,
  coordinate transforms, content updates, and context-restoration support.
- Added `MultiPassFilter` with earlier-pass/original-image inputs, per-pass
  resolution scales, and bounded intermediate render-target reuse.
- Added `BloomFilter` with brightness threshold, intensity, blur quality, and
  lower-resolution extraction/blur passes. Bloom is an LDR effect.
- Added filter resolution controls and downsampling for large blur radii.
- Added Filter Lab with side-by-side previews, WebGL backend selection,
  adjustable effects, fixed-workload measurements, and JSON export.
- Added a filter authoring guide covering shader contracts, coordinates,
  resource ownership, and multi-pass composition.

### Fixed

- Fixed arbitrary Mesh indices being lost when switching from a multi-texture
  Bitmap batch to Mesh drawing.
- Large Mesh inputs now split into bounded batches with remapped indices,
  preserving triangle order and UVs instead of overflowing fixed GPU buffers.
- Canvas Mesh sampling now handles rotated atlas regions, including tinted
  non-square regions. Both backends use local vertex positions directly,
  without adding atlas trim offsets to Mesh geometry.
- Filters now execute in array order instead of applying blur first and only
  retaining the first subsequent non-blur effect.
- Fixed framebuffer orientation, repeated alpha application, and intermediate
  blending in filter chains.
- Fixed Glow knockout behavior and zero-radius Blur selecting a glow program.
  Blur quality now controls the number of blur pass pairs.
- Fixed nested filter/clip state, same-object mask/filter composition, and
  filtered parents clipping descendant filter padding without changing layout
  bounds.
- Shader compilation/link failures now report actionable errors, clean up
  failed resources, and allow following frames to render normally.
- Custom programs are cached by context and source; auxiliary textures and
  pooled filter targets are reset on context restoration and released during
  player destruction.

### Usage notes

- `CustomFilter`, `MultiPassFilter`, and `BloomFilter` require WebGL. The Canvas
  fallback and Canvas-backed `RenderTexture`/texture caches do not capture
  these GPU effects.
- Blur radii must be finite and non-negative; Blur quality must be an integer
  from 1 to 16. Glow quality still does not change its fixed sampling kernel.
- Filter Lab timings measure synchronous `render + gl.finish`, not FPS or
  isolated GPU execution time. Its baseline disables filters on current code;
  it is not a comparison against the previous release.

### Tests

- Core unit suite: 64 test files, 688 tests passing.
- Browser regression suite: 46 tests passing, including existing Canvas/WebGL
  golden scenes and WebGL 1/2 filter, resource-reuse, and restoration coverage.
- Added 16 Mesh browser regressions and two mesh splitting unit tests for
  mixed batches, capacity limits, dynamic geometry, and atlas consistency.
- Two additional Filter Lab browser tests pass, covering both WebGL backends,
  parameter controls, workload measurements, and JSON downloads.
- TypeScript implementation/declaration builds, new example type checks, and
  the benchmark production build pass.

## [1.0.20] — 2026-09-04

This release restores Egret-compatible wrapping and automatic height
measurement for width-constrained dynamic text.

### Fixed

- Width-constrained dynamic `TextField` content now wraps even when
  `multiline` is `false`, allowing EUI `Label` instances to measure their
  natural multiline height.
- `multiline` now controls wrapping only for input text: single-line input
  remains unwrapped, while multiline input continues to wrap.

### Tests

- Added regression coverage for dynamic text wrapping, automatic text height,
  single-line input, and multiline input.
- Full Core test suite passes: 61 test files and 670 tests.
- TypeScript implementation and declaration builds pass.

## [1.0.19] — 2026-09-04

This release modernizes editable text rendering while preserving the native
browser input, selection, and IME behavior required across desktop and mobile.
Input text now remains in Kurot's canonical render path instead of switching
between Canvas/WebGL text and a visibly overlaid DOM editor.

### Added

- Added synchronized selection and caret state for editable `TextField`
  instances, including click-to-position behavior and a blinking rendered
  caret.
- Added IME composition-range rendering so in-progress text remains visible
  and underlined until composition completes.
- Added automatic horizontal scrolling for focused single-line input.
- Added native pixel-scroll synchronization for multiline input. The hidden
  `textarea` retains browser-standard keyboard, deletion, touch, and trackpad
  scrolling while Kurot renders the visible text, selection, and caret.
- Added password and multiline input cases to the interactive text test page.

### Changed

- Focused input fields remain in the normal text render pipeline, keeping
  backgrounds, borders, typography, and high-density positioning stable while
  editing.
- Input focus now begins after a completed tap, preventing pointer movement
  from prematurely opening or closing the native editor.
- Character restrictions are applied after IME composition completes instead
  of discarding in-progress composition text.
- Multiline taps now resolve both horizontal and vertical text position,
  including the current pixel scroll offset.
- Public `scrollV` remains line-based and is synchronized with the internal
  multiline pixel offset.

### Fixed

- Fixed input text changing size or moving toward the upper-left after losing
  focus.
- Fixed multiline input scrolling too early, failing to follow the caret, or
  exposing only one line while deleting and navigating existing text.
- Fixed stale multiline scroll offsets after content becomes shorter.
- Fixed trailing line breaks failing to produce their final empty line.
- Fixed transformed touch coordinates using a plain object where the matrix
  API requires a `Point`, which could prevent input fields from receiving a
  completed tap.

### Tests

- Added regression coverage for DOM editor geometry, hidden-editor behavior,
  focus timing, selection, caret, IME composition, horizontal overflow,
  multiline pixel scrolling, scroll clamping, and touch hit mapping.
- Added interactive password and multiline cases to the text test page for
  browser and device validation.
- Full Core unit suite: 61 test files, 669 tests passing.
- TypeScript implementation and declaration builds passing.

---

## [1.0.18] — 2026-09-03

This release completes high-density rendering support across the main WebGL
target and its offscreen rendering paths. Text, cached display objects, masks,
and filters now preserve their logical size while rendering at the configured
pixel density.

### Added

- Added a mutable `ScreenAdapter.resolution` property for changing render
  density at runtime without recreating the player.
- Added DPR 2 visual-regression coverage for stage sizing, text rendering,
  cached content, masks, and filters.

### Changed

- `cacheAsTexture()` now inherits the active renderer resolution by default,
  while an explicit cache resolution continues to override it.
- Cached display objects regenerate their backing surfaces when the inherited
  renderer resolution changes.
- WebGL mask and filter buffers now allocate at the active resolution, clamped
  to the GPU maximum texture size.
- Blur, glow, and drop-shadow sampling parameters now scale with their
  offscreen render resolution.
- Canvas-backed cache rendering now propagates its resolution through nested
  text and graphics rendering.

### Fixed

- Preserve the stage-to-render-target root transform when WebGL instructions
  are patched in place. This prevents dirty objects, including input text after
  blur, from shrinking and moving toward the upper-left on high-DPI displays.
- Preserve the logical dimensions and placement of filtered and masked content
  while using high-density offscreen buffers.

### Tests

- Full Core unit suite: 61 test files, 656 tests passing.
- TypeScript implementation and declaration builds passing.

---

## [1.0.17] — 2026-09-02

### Fixed

- Re-upload invalidated `HTMLCanvasElement`-backed `BitmapData` when its
  `contentVersion` changes, matching the existing dynamic-video upload path.
- Preserve the existing `WebGLTexture` while refreshing canvas pixels, avoiding
  stale cached and procedurally rendered content without unnecessary GPU
  texture allocation.

### Tests

- Added a WebGL regression test covering canvas invalidation, texture reuse,
  and version-aware pixel upload.

## [1.0.16] — 2026-09-01

This release adds source-aware alpha handling to the WebGL texture upload
pipeline. Textures exported with premultiplied alpha can now be uploaded
without multiplying their edge colors a second time, while ordinary images,
canvas surfaces, and video textures retain their existing behavior.

### Added

- **Premultiplied source metadata** — `BitmapData.premultipliedAlpha` records
  whether the source pixels have already been multiplied by alpha. It defaults
  to `false`, preserving the previous behavior for every existing resource.
- **Texture-upload regression coverage** — added focused WebGL tests for
  straight-alpha creation, premultiplied-alpha creation, and dynamic texture
  updates that switch between the two source modes.

### Changed

- **Source-aware WebGL uploads** — `RenderContext.createTexture()` and
  `updateTexture()` accept an optional source-alpha flag. WebGL now enables
  `UNPACK_PREMULTIPLY_ALPHA_WEBGL` for straight-alpha sources and disables it
  for sources that are already premultiplied.
- **Explicit unpack state per upload** — both texture creation and update paths
  set the WebGL unpack state on every upload, preventing one resource's alpha
  mode from leaking into the next upload.

### Compatibility

- Existing `BitmapData`, ordinary image, canvas, text, graphics, cached-content,
  and video uploads continue to use the original upload-time premultiplication.
- Runtime adapters such as Spine can opt in per atlas page when their resource
  metadata declares that the source texture is already premultiplied.

### Tests

- Full Core unit suite: 59 test files, 644 tests passing.
- TypeScript implementation and declaration builds passing.

---

## [1.0.15] — 2026-08-21

This release establishes reproducible renderer validation across Kurot,
PixiJS, and Egret while fixing the backend differences exposed by that work.
Canvas 2D, WebGL 1, and WebGL 2 now share deterministic visual coverage, and
the benchmark suite records correctness, performance, resource lifetime, and
device evidence without reducing the result to a single overall score.

### Added

- **Cross-engine benchmark harness** — added seven deterministic workloads with
  Kurot, PixiJS 8, and Egret 5.4.1 adapters. Automated Chromium runs cover
  supported WebGL 1/2 combinations, repeat each standard case five times, and
  export raw JSON plus median/range Markdown summaries.
- **Performance history and conservative gates** — benchmark protocol v2 records
  commit, dirty-worktree state, exact browser version, named-machine identity,
  frame/render time, draw calls, JS heap when available, logical texture count,
  and Kurot's retained blur framebuffer pool. Approved same-machine baselines
  can reject statistically meaningful regressions without comparing unrelated
  hardware.
- **Deterministic visual regression suite** — added reviewed Canvas 2D, WebGL 1,
  and WebGL 2 golden scenes for transforms, tint/alpha/blend, masks, filters,
  graphics, text, cached content, mesh deformation, RenderTexture, and WebGL
  context restoration.
- **Resource-lifetime soak runner** — added short, 30-minute, two-hour, and
  overnight profiles for repeated scene construction, texture upload/disposal,
  blur framebuffer-pool pressure, heap plateau checks, and context recovery.
- **Release device matrix** — added a responsive diagnostics page and JSON
  evidence export for browser, display, touch, GPU renderer, WebGL limits,
  completed manual checks, and known device exceptions.
- **Renderer diagnostics** — `Player` now exposes read-only blur framebuffer-pool
  entry and byte counts without adding work to the normal render loop.

### Fixed

- **Canvas 2D backend parity** — implemented multiplicative tint for Bitmap,
  Graphics, and Mesh content; rendered Mesh geometry through textured triangles
  instead of a flat rectangle; and calibrated CSS blur strength against the
  WebGL blur pipeline.
- **WebGL cached-content positioning** — removed duplicate offset application
  when compositing cached display lists, fixing double-translated
  `cacheAsBitmap` output.
- **WebGL mask composition** — resets the composite buffer transform, alpha, and
  tint before applying a rendered mask, aligning masked output with Canvas 2D.
- **Additive blending across multi-texture batches** — multi-texture commands now
  form blend-state boundaries, and direct masked leaves save and restore their
  blend mode correctly.
- **Mixed vertex-layout batching** — flushes pending geometry before switching
  into the multi-texture vertex layout, preventing incompatible vertex formats
  from sharing one upload.
- **WebGL context restoration** — recreates vertex/index buffers, invalidates
  pooled render targets, and refreshes cached Graphics/Text GPU textures after
  a restored context.
- **Mobile visual validation** — the golden scene now uses the engine's
  `StageScaleMode.SHOW_ALL`, so the complete 640×480 scene remains visible on
  constrained portrait and landscape viewports without changing its logical
  content.

### Changed

- **Benchmark code is dev-only** — moved the benchmark runtime out of `src/`
  and colocated it with adapters, vendor baselines, Playwright configs, and
  tests under `examples/benchmark/`; it remains outside the published API.
- **Version identity synchronization** — updated package/agent documentation,
  benchmark reports, and `Capabilities.engineVersion` to `1.0.15`.

### Tests

- Full Core unit suite: 58 test files, 641 tests passing.
- Visual regression: 5 passing cases covering Canvas 2D, WebGL 1/2, and WebGL
  1/2 context restoration.
- Cross-engine smoke: 5 supported Kurot/PixiJS/Egret backend combinations
  passing.
- Resource soak and device-matrix export smoke tests passing.

---

## [1.0.14] — 2026-08-13

This release turns `Video` into a directly renderable display object and modernizes video-frame texture updates. Applications can now add a `Video` straight to the display list without manually bridging it through `BitmapData`, `Texture`, and `Bitmap`; WebGL uploads occur only when the browser produces a new decoded frame.

### Added

- **Directly renderable `Video`** — `Video` now extends `Bitmap` and internally owns the `BitmapData`/`Texture` bridge for its `HTMLVideoElement`. It can be positioned, sized, and added to any `DisplayObjectContainer` like other display objects.
- **Decoded-frame scheduling** — video textures are invalidated through `HTMLVideoElement.requestVideoFrameCallback()`, matching texture uploads to decoded video frames instead of the engine's display refresh rate. `requestAnimationFrame()` is used when the video-frame callback API is unavailable.
- **Media playback properties** — added public `muted`, `loop`, and `playsInline` accessors backed by the native video element. Setting `muted` also sets `defaultMuted`, enabling standards-compliant muted autoplay.

### Changed

- **Versioned dynamic textures** — `BitmapData.invalidate()` now advances its single `contentVersion`, while each `WebGLRenderContext` privately tracks the uploaded version for each resource in a `WeakMap`. Backend synchronization state no longer leaks into `BitmapData`, and an existing video texture is updated only when the resource content changes.
- **Stable GPU texture identity** — video playback reuses the same `WebGLTexture` handle and updates its pixels in place. It no longer uploads the same frame again merely because the display object is drawn in another engine frame.
- **Poster/video switching** — poster textures remain available before playback, while starting playback explicitly restores the decoded video texture even if poster loading completed later.
- **Playback rejection handling** — a rejected native `HTMLVideoElement.play()` promise now dispatches `IOErrorEvent` instead of becoming an unhandled promise rejection.

### Tests

- Expanded `test/Video.test.ts` with direct-renderability, media-property forwarding, decoded-frame invalidation, and video-texture restoration coverage.
- Expanded `test/BitmapData.test.ts` with content-version invalidation coverage.
- Full Core suite: 56 test files, 639 tests passing.

---

## [1.0.13] — 2026-08-13

This release prepares the render pipeline for future backend swapping (e.g. WebGPU) **without changing any rendered output**. The execution layer is decoupled from concrete WebGL types behind two backend-neutral interfaces, so the leaf render pipes no longer import anything under `webgl/`. Behavior is identical to 1.0.12; the changes are purely structural.

### Changed

- **Flattened render-pipe layout** — moved `InstructionSet` and all render pipes (`Bitmap`/`Filter`/`Graphics`/`Mask`/`Mesh`/`Particle`/`Text`) out of `player/webgl/` into `player/` and `player/pipes/`, so GPU-neutral code no longer lives under the WebGL-specific tree. Import paths updated across the renderer, pipes, and tests.
- **`RenderContext` interface** — extracted the contract between pipes and a GPU backend into `player/RenderContext.ts`. `WebGLRenderContext` now `implements RenderContext`; its method bodies are untouched. Texture/offscreen handles are exposed as opaque aliases `TextureHandle` and `OffscreenBufferHandle` (both `= unknown`) rather than leaking `WebGLTexture`/`WebGLRenderBuffer`.
- **Backend-managed texture GC** — `GraphicsPipe`/`TextPipe` no longer hold a raw GL reference to delete textures later. Texture lifecycle is delegated to the context via `registerTextureForGC`/`unregisterTextureGC`/`deleteTexture`, so pipes never need to know which backend created a texture.
- **`RenderBuffer` interface** — extracted `player/RenderBuffer.ts` as the second coupling point (the buffer state leaf pipes read/write). `WebGLRenderBuffer implements RenderBuffer`; leaf-pipe `execute()` signatures now take `RenderBuffer` instead of `WebGLRenderBuffer`. The interface narrows only what pipes actually use (`context`/`globalAlpha`/`globalMatrix`/`offsetX`/`offsetY`/`saveTransform`/`restoreTransform`); WebGL-specific members stay on the concrete class.

### Removed (breaking)

- **`RenderBuffer` class renamed to `CanvasBuffer`** — the public Canvas 2D offscreen-buffer class (`player/canvas/RenderBuffer.ts`) was renamed `CanvasBuffer` to free the `RenderBuffer` name for the new backend-neutral interface. Re-exported from `@kurot/core`; downstream `@kurot/*` packages had no references, but external `import { RenderBuffer } from '@kurot/core'` will need updating.
- **`DisplayList.renderBuffer` → `DisplayList.canvasBuffer`** — the public field (type `CanvasBuffer`) was renamed to match its type. Likewise `renderBuffer` fields on `GraphicsPipe`/`TextPipe` cache entries.

### Docs

- Consolidated per-package Egret comparisons into a single `docs/egret-migration.md`.
- Refreshed `ai-context.md` (core/ui/game): removed stale staleness notes, fixed the `destroyRenderable` typo, corrected directory/line/test counts.
- Refined `pixi-alignment.md` roadmap: clarified dynamic texture-slot sizing, Shader Bits composition, KTX2 status, and WebGPU timing guidance.

---

## [1.0.12] — 2026-08-12

This release simplifies renderer initialization before the engine enters feature development. `Player` now attempts WebGL directly on the application canvas instead of creating a second temporary WebGL context solely for capability detection.

### Changed

- **Direct WebGL initialization** — `Player` now requests `webgl2`, then `webgl`, on the supplied application canvas. If both fail, initialization falls through to the existing Canvas 2D renderer.
- **No probe canvas allocation** — removed `Player`'s call to `checkWebGLSupport()`, avoiding a redundant temporary canvas and WebGL context that could consume resources or produce a false fallback on constrained devices. The exported utility remains available for compatibility.
- **README refresh** — documents the WebGL/Canvas backend boundary, internal Canvas rasterization duties, current 1.0.12 feature set, committed architecture/resource references, and the latest test pages.

### Tests

- `test/CreatePlayer.test.ts` — expanded: verifies the supplied canvas receives the `webgl2` → `webgl` → `2d` initialization sequence and that no separate WebGL probe canvas is created.

---

## [1.0.11] — 2026-08-12

This release hardens pooled WebGL resource lifecycles after the 1.0.10 rendering-pipeline work. It prevents stale offscreen state from leaking between effects and keeps dynamically sized blur resources within a fixed GPU-memory bound.

### Fixed

- **Complete `WebGLRenderBuffer` reuse reset** — pooled offscreen buffers now reset transform snapshots, tint, texture bindings, draw counts, offscreen coordinates, stencil data, and scissor state before reuse. Buffers are only reused by the WebGL context that created them.
- **RenderBuffer overflow disposal** — when the shared pool is full, pending commands are flushed before discarded buffers dispose their framebuffer and texture, instead of resizing them to a retained 1×1 allocation.
- **Bounded blur framebuffer pool** — temporary blur texture/framebuffer pairs are capped at 16 entries and approximately 64 MiB of RGBA texture memory across all dimensions. The oldest retained pair is explicitly deleted when either cap is reached, preventing unbounded GPU-memory growth when filtered content changes size.
- **Context-restore bookkeeping** — restoring a WebGL context now resets both blur pool entries and their retained-entry count.

### Tests

- `test/WebGLRenderBuffer.test.ts` — new: full transient-state reset, context ownership, and pool-overflow disposal.
- `test/WebGLBlurFramebufferPool.test.ts` — new: count and memory bounds, GPU-resource eviction, byte accounting, and empty-bucket cleanup.

---

## [1.0.10] — 2026-08-12

This release closes the largest architectural gap left over from the Egret port: mask and filter offscreen rendering no longer bypasses the instruction pipeline. The dedicated `_directDraw` tree-walk that mirrored the main `_buildLeaf` switch has been removed, leaving a single shared leaf-dispatch path for both the main pass and offscreen effect buffers. Bundled with it are correctness fixes for offscreen transforms on rotated/scaled targets, multi-instruction renderables, tint inheritance, and several renderer leaks.

### Changed

- **Unified mask rendering through the instruction pipeline** — mask/clip subtrees now build into a reusable scratch `InstructionSet` instead of being drawn via `_directDraw`. Nested effects, cached (`cacheAsBitmap`/`cacheAsTexture`) content, and RenderGroups are preserved inside mask subtrees, and RenderGroups are inlined in mask-local coordinate space. Mask composites are flushed before their pooled framebuffers are released. This removes the duplicated leaf-rendering switch and the divergence between main-pass and effect-pass rendering flagged in the 1.0.9 architecture review.
- **Shared WebGL leaf dispatch** — leaf instruction creation and pipe dispatch are now centralised, so the main build pass and mask rendering share the same path through `BitmapPipe` / `MeshPipe` / `GraphicsPipe` / `TextPipe` / `ParticlePipe`.
- **`InstructionSet`: multiple instructions per renderable** — the per-renderable index map previously stored a single instruction slot, which silently dropped transform refreshes for objects owning more than one transform-bearing instruction (e.g. an effect push together with its leaf). It now tracks an array of indices and refreshes all of them.
- **Precision dirtying for offscreen effects** — `$markTransformDirty` / `$markRenderDirty` are now separated on the offscreen path so cached content and effect buffers refresh only the state that actually changed.

### Fixed

- **Offscreen effect transforms on rotated/scaled targets** — mask and filter offscreen buffers previously only accounted for translation, so compositing broke when the target object was rotated or scaled. An inverse world transform is now applied to convert world-space instructions into the buffer's local coordinate space, and mask compositing uses a dedicated framebuffer draw method for safe UV flipping.
- **Tint inheritance respects the closest non-default ancestor** — a child no longer picks up a distant ancestor's tint when an intermediate ancestor resets tint to the default.
- **RenderGroup rebuild during partial renderer updates** — a RenderGroup is now recalculated when a dirty renderable lands inside it during a partial (non-structural) update pass, instead of being skipped.
- **Renderer leaks and unbounded pools** — `InstructionSet` arrays are cleared and dirty renderables are deduplicated on rebuild; `FilterPipe` and `MaskPipe` now null out their cached state and cap their instruction pools to prevent unbounded growth across frames.

### Tests

- `test/EffectTransform.test.ts` — new: offscreen transform correctness on rotated/scaled targets, and multi-instruction transform refresh.
- `test/InstructionSet.test.ts` — expanded: multi-instruction-per-renderable indexing, array clearing, dirty-renderable deduplication.
- `test/InstructionPool.test.ts` — new: filter/mask pipe pool cap and null-out behaviour.
- `test/RenderGroup.test.ts` — new: RenderGroup rebuild during partial updates, plus mask-subtree RenderGroup inlining.
- `test/WebGLRendererDirty.test.ts` — new: dirty-mark propagation and partial-update correctness.
- `test/WebGLRendererLeaf.test.ts` — new: shared leaf dispatch for main and mask rendering.
- `test/MaskPipe.test.ts` — expanded: complex (nested effects + cached content) mask visual and lifecycle regression.
- `test/WebGLVertexArrayObject.test.ts` — new: VAO sizing and cache-array behaviour used by the new framebuffer draw path.
- `test/DisplayObject.test.ts` — expanded: transform/alpha dirty marking used by the offscreen path.

---

## [1.0.9] — 2026-08-06

### Added

- **`cacheAsTexture()` with resolution and scaleMode** — new PixiJS-style cache API (`options: { resolution, scaleMode }`) with Egret-compatible `cacheAsBitmap` as a boolean alias. `isCachedAsTexture` and `updateCacheTexture()` provide fine-grained control over the cached subtree.
- **Resolution-aware offscreen rendering** — `DisplayList` now supports `resolution` and `actualResolution`, scaled to fit within `maxTextureSize`. Both `CanvasRenderer` and `WebGLRenderer` apply the resolution scale when drawing cached bitmaps, and `scaleMode` controls `imageSmoothingEnabled` / GL filtering.

### Changed

- **Precision dirtying: `$markTransformDirty`** — transform-affecting setters (`x`, `y`, `scaleX`, `scaleY`, `rotation`, `skew`, `alpha`, `visible`, `tint`, `anchorOffset`) now call `$markTransformDirty()` instead of `$markDirty()`, avoiding unnecessary texture regeneration on cached display objects that have only moved or recoloured. `$markDirty` now delegates to `$markTransformDirty` plus sets `$renderDirty`.
- **DisplayList pool capped at 8** — recycled DisplayList objects are now limited to a pool of 8 to prevent unbounded memory growth.
- **DisplayList `release()` releases WebGL textures** — cached bitmaps now properly free their GPU resources when returned to the pool.

### Tests

- `test/DisplayObject.test.ts`: expanded with cache-texture resolution and scaleMode coverage.

---

## [1.0.8] — 2026-08-06

### Fixed

- **TextField: normalize non-string values in `text` setter** — the setter now converts `null`, numbers, and objects to strings via `String(value)` before storing, matching Egret/DOM behaviour. Previously unexpected types could reach the line-layout engine and throw.
- **Resource: track canonical item name for `destroyAll`** — when loading a resource by subkey (e.g. `button_up_png` resolving to the `eui` sheet), the `loadedNames` set now records the parent item name so `destroyAll()` destroys the complete sheet instead of only the requested sub-resource.
- **ResourceConfig: trim subkeys and skip empty entries** — whitespace and empty fragments in comma-separated `subkeys` strings (`" , ,"`) no longer create spurious empty key entries.

### Tests

- `test/TextField.test.ts`: 1 case (non-string value normalization).
- `test/Resource.test.ts`: 2 cases (subkey trimming, parent sheet tracking).

---

## [1.0.7] — 2026-08-06

### Added

- **`destroy()` on KurotApp** — `createPlayer()` now returns a `destroy()` method that tears down the player, touch handler, screen adapter, and lifecycle listener in one call. `stop()` is now purely resumable (no longer disposes resources); disposal is deferred to `destroy()`. Calling `start()` after `destroy()` throws.
- **ResourceLoader: stable monotonic progress** — replaced the broken `activeCount` / `(total + loaded)` formula with `completedCount` / `totalCount`. Consumer callbacks (`onComplete`, `onError`, `onProgress`) are now wrapped in a `safeNotify` try/catch so exceptions in user code do not corrupt loader bookkeeping or stall the queue.

### Fixed

- **TouchHandler: mouse drag tracking outside canvas** — moved `mousemove`/`mouseup` listeners from `canvas` to `window`, so drag interactions continue tracking after the pointer leaves the canvas bounds. `dispose()` now clears `_touchDownTarget` and resets `_useTouchesCount`.
- **SystemTicker: `setupLifecycle` returns a dispose function** — previously the `visibilitychange` listener was registered with no way to remove it. Now returns a cleanup function that calls `removeEventListener`.

### Tests

- `test/CreatePlayer.test.ts` — new (1 case: destroy lifecycle + stop resumability).
- `test/ResourceLoader.test.ts` — 2 cases (monotonic progress, consumer callback exception resilience).
- `test/TouchHandler.test.ts` — new (1 case: mouse interaction ended outside canvas).

---

## [1.0.6] — 2026-08-06

### Fixed

- **StageText: single-line height alignment** — replaced the padding-based vertical alignment with explicit `top` + `height` positioning. The previous approach used `padding` to distribute remaining space, which could push text outside the visible area when the field height exceeded the font size.

---

## [1.0.5] — 2026-08-06

### Changed

- **StageText: rewritten DOM positioning via display-list matrix** — replaced the manual `localToGlobal()` + `canvas.getBoundingClientRect()` coordinate conversion and accumulated-rotation loop with a single `$getConcatenatedMatrix()` call, applied as a CSS `matrix()` transform on the wrapper div. This correctly handles translation, scale, rotation, and canvas scaling in one step without the per-frame `_gscaleX`/`_gscaleY` ratio bookkeeping. The input element now uses `box-sizing: border-box` with simplified padding calculations for single-line vertical alignment.

---

## [1.0.4] — 2026-08-05

### Fixed

- **TextField: single-line mode no longer wraps at max-width** — `calculateLines` now checks `!this._multiline` before breaking a text segment across lines. Previously, even with `multiline = false`, text segments that exceeded the field's available width would be forcibly split, causing single-line TextFields (especially INPUT type) to overflow vertically. Single-line fields now keep all text on one line regardless of width.

---

## [1.0.3] — 2026-07-27

### Fixed

- **TextField**: Overrode the `width` and `height` **getters**. The class previously only overrode the setters, which in JS/TS shadows the parent getter on `DisplayObject` — so reading `tf.width` / `tf.height` returned `undefined` instead of the explicit or measured value. Both the getter and setter are now overridden together, returning `$explicitWidth`/`$explicitHeight` when set, or the measured content bounds otherwise. This was the root cause of INPUT TextFields rendering at zero size and disappearing.
- **StageText**: Commented out the `_inputDiv.style.clip = rect(...)` line (and its `clearInputElement()` reset). The deprecated CSS `clip` property was firing TS lint warnings (`'clip' is deprecated`); the rect was equal to the element's own `width × height`, so it was a no-op (real clipping is done by `overflow: hidden` + explicit `width`/`height`). Removing it has zero runtime effect and silences the warning.

### Changed

- **examples/text-test.html**: The `Input mode` test case no longer sets `tf.background` / `tf.border` on the TextField. Instead it draws the background as a sibling `Shape` (`graphics.drawRect`) at the same position and dimensions. This decouples the input background from the TextField's own texture, so it is unaffected by any future TextPipe INPUT-mode early-return (which would drop the whole texture, including a self-drawn background). Matches the skin-based pattern used by `@kurot/ui`'s `TextInput`.

---

## [1.0.2] — 2026-07-27

Type-safe event listeners via `EventMap`. `EventDispatcher` now accepts an optional `TMap` generic mapping event-type strings to their concrete `Event` subclasses, so listeners receive the correct subclass without manual `as` casts. Callers that don't declare a map keep working via the existing `(e: Event) => void` fallback overload — fully backward-compatible.

> Note: `1.0.1` was a version-number-only bump with no code changes; it is intentionally omitted from this changelog.

### Added

- **EventDispatcher**: Optional `<TMap extends EventMap>` generic on the class, plus type-safe overloads for `addEventListener`, `removeEventListener`, and `once` keyed by `TMap[K]`. The implementation signature uses a type-erased `AnyListener` to bypass strict-mode parameter contravariance (TS2394). Existing callers see no change.
- **EventMap type**: Exported from `events/index.ts` (`Record<string, Event>`-compatible base for declaring event-type → subclass mappings).
- **Typed event maps** declared at each event source:
    - `DisplayObjectEvents` on `DisplayObject` — covers `TouchEvent.TOUCH_BEGIN/MOVE/END/TAP`, `FocusEvent.FOCUS_IN/OUT`, `Event.ADDED/REMOVED_TO_STAGE`, `Event.ENTER_FRAME`, etc.
    - `HttpRequestEvents` on `HttpRequest` — `HTTPStatusEvent.HTTP_STATUS`, `IOErrorEvent.IO_ERROR`, `ProgressEvent.PROGRESS`, `Event.COMPLETE`.
    - `SoundEvents` on `Sound`.
    - `ImageLoaderEvents` on `ImageLoader`.
    - `TimerEvents` on `Timer` — `TimerEvent.TIMER`, `TimerEvent.TIMER_COMPLETE`.

### Changed

- **InputController / TextField / HttpRequest**: Internal listener registrations and several test sites dropped their `e as TouchEvent` / `e as HTTPStatusEvent` / `e as ProgressEvent` casts now that the dispatcher hands back the correct subclass directly.

### Tests

- Added `test/EventMap.test.ts` (178 lines) covering type-safe dispatch, the untyped fallback overload, `once()` with a typed map, and mistyped-event-name compile errors.
- Added `test/DisplayObject.test.ts` typed-listener coverage.
- Updated `test/EventDispatcher.test.ts`, `test/HttpRequest.test.ts`, `test/HTTPStatusEvent.test.ts`, `test/ProgressEvent.test.ts`, `test/TouchEvent.test.ts` to use the new typed signatures. Total test count: 565 → 583.

---

## [1.0.0] — 2026-07-26

First stable release. From this version forward the public API surface (exports from `src/index.ts`) is committed to backward-compatible evolution per semver.

### Fixed

- **StageText**: Removed 6 development-time `console.log` debug statements (in `resetStageText`, the focus/blur listeners, `initElementPosition`, `executeShow`, and the deferred-focus path) that would spam the console of any production app using text inputs. These were not routed through `Logger` and could not be silenced.
- **WebGLRenderer**: Documented and preserved the per-frame root-buffer projection reset at the end of `render()`. The call `WebGLRenderBuffer.release(WebGLRenderBuffer.create(buffer.context, 0, 0))` looks like a no-op pool cycle but its real effect is the `pushBuffer` / `popBuffer` pair inside `WebGLRenderBuffer.resize()`, which queues an `activateBuffer` command; when `flush()` runs it, `_activateBuffer()` calls `onResize()` and restores the GL projection / viewport to the root canvas size. Without it, any in-frame activation of an offscreen buffer (filters / masks / cacheAsBitmap) leaves the projection set to the offscreen size and the next frame is vertically offset (observed as text and mesh content rendering halfway down the canvas instead of at its set position). The `_nestLevel` guard around it is also preserved with a `DO NOT remove` comment: although `render()` never recurses today, the guard ensures a future WebGL cacheAsBitmap / drawToTexture will only reset the projection on the outermost call. Both pieces were briefly deleted as "dead code" during the 1.0.0 cleanup and immediately reverted after the regression was caught.

### Removed

- **HashObject / IHashObject / `.hashCode`**: Removed entirely. This was a 2014-era port of Java's `Object.hashCode()` identity-comparison pattern, introduced because ES5 had no `Map`/`WeakMap`. With modern JS, object identity comparison is done with `===` and object-keyed lookups with `WeakMap`/`WeakSet` — neither needs an int ID. The last engine-internal consumer (BitmapData's `Map<number, DisplayObject[]>`) was already migrated to a `WeakMap` in 0.6.3, and a full audit found zero remaining reads of `.hashCode` across `src/`, `test/`, and `examples/`. Removing it drops a per-instance field + global counter increment from every `Point`/`Matrix`/`Rectangle`/`Texture`/`BitmapData`/`SpriteSheet`/`Graphics`/`Event`/`EventDispatcher`/`Filter`. **Breaking for any user code that read `.hashCode`** — replace with `WeakMap`-keyed or `===`-based identity.

### Changed

- **WebGL**: Removed the `experimental-webgl` context fallback in `WebGLRenderContext` and `checkWebGLSupport()`. The `experimental-webgl` name was the IE11 / early-Safari / old-Android-Chrome alias; every modern browser that supports WebGL returns the standard `'webgl'` context (Safari 8+ since 2014). Also dropped the redundant `window.WebGL2RenderingContext` / `window.WebGLRenderingContext` feature-detects — `getContext('webgl2')` / `getContext('webgl')` already return `null` when unsupported.
- **Sound**: Removed the `webkitAudioContext` fallback. Prefixed `AudioContext` was last used by Safari <14.1 (2021); standard `AudioContext` is universally supported now.
- **Video**: Replaced the `requestFullscreen` / `exitFullscreen` vendor-prefix dispatchers (`webkitRequestFullscreen`, `mozRequestFullScreen`, `webkitExitFullscreen`, `mozCancelFullScreen`) with native `requestFullscreen()` / `exitFullscreen()`. The unprefixed API has been standard in every browser since 2018.
- **Base64Util**: Replaced the hand-rolled base64 bit-twiddling with native `btoa` / `atob`. The custom implementation was an ES5-era workaround for old IE; `btoa`/`atob` are universally supported since 2014. The chunked `String.fromCharCode` loop preserves performance on large buffers.

### Build

- **package.json**: Added a `prepublishOnly` hook (`npm run clean && npm run build`) so `npm publish` always ships a freshly built `dist/`. `dist/` is gitignored, so without this hook publishing from a fresh clone or CI would emit an empty package.

### Docs

- **README**: Added a stable (1.0.0) badge and an explicit evergreen-browsers-only targeting note. Added a "Migrating from Egret" section listing every 1.0.0 breaking change (`.hashCode`/`HashObject` removal, `Resource.instance` removal, multi-Player listener API removal, `WebGLRenderContext` singleton removal, `$`-prefixed internal fields, vendor-prefix shim removal). Fixed the test count (569 → 565). Replaced the dead `docs/architecture.md` and `docs/resource.md` links (those files were gitignored, never committed, never published) with the in-package `CHANGELOG.md` and the public demo URL.
- **CORE_REVIEW.md → docs/core-review.md**: Moved out of the published tree (`docs/` is gitignored). This file is an internal review/backlog artifact and was never meant for public consumption.

### Notes

- This release consolidates the stabilization work shipped across 0.6.0–0.6.3, plus a final pass removing 2014-era browser-compatibility shims now that the engine targets modern browsers (ES2022 / evergreen browsers only): the internal `$`-prefixed field renames (0.6.0), the removal of the `Resource.instance` singleton, the multi-Player listener registration API, and the `WebGLRenderContext` singleton (0.6.3), the removal of the Java-era `HashObject` / `.hashCode` identity layer (1.0.0), and the removal of dead vendor-prefix fallbacks (`experimental-webgl`, `webkitAudioContext`, `webkit/moz fullscreen`, hand-rolled base64). No further breaking changes are planned for the 1.x line.
- The 1.0.0 cleanup was iterated against the local `reference/pixijs/pixijs-8.17.1` source to confirm the direction matches what a modern TypeScript game engine actually ships (no `experimental-webgl` fallback, no `webkitAudioContext`, no `HashObject` identity layer).

---

## [0.6.3] — 2026-07-25

### Changed

- **Breaking**: Removed the `Resource.instance` singleton getter (and `_instance` field). Callers should use the existing `export const resource` instance directly. The singleton held a process-wide instance that was awkward to reset between sessions/tests and hid the fact that `Resource` is constructed once at module load.
- **Breaking**: Removed the multi-Player listener registration API (`DisplayObject.addStructureChangeListener`, `DisplayObject.addRenderableDirtyListener`, `DisplayObjectContainer.addContainerStructureChangeListener`) and restored direct static-field assignment. The engine is single-Player by design — `Player` now assigns `DisplayObject.$onStructureChange` / `$onRenderableDirty` / `DisplayObjectContainer.$onContainerStructureChange` directly in its constructor and clears them in `destroy()`. The previous listener-chain registry existed only to support multiple Player instances on one page, a scenario that was never actually supported and added overhead to every dirty-marking path.
- **Breaking**: `WebGLRenderContext` is no longer a singleton. Removed `getInstance()` / `resetInstance()` and made the constructor `public`. `Player` now constructs `new WebGLRenderContext(canvas)` directly. On WebGL init failure, references are dropped so the half-constructed context can be GC'd (previously `resetInstance()` had to be called manually).

### Fixed

- **BitmapData**: Fixed a memory leak in the static `_displayList` registry. It was keyed by `bitmapData.hashCode` (a `Map<number, DisplayObject[]>`), so entries for discarded `BitmapData` objects were never removed and kept strong references to both the `BitmapData` and its dependent `DisplayObject`s alive indefinitely. Switched to a `WeakMap<BitmapData, Set<DisplayObject>>` keyed by the `BitmapData` itself, so entries are reclaimed automatically when the `BitmapData` is GC'd. The per-node membership list also moved from `Array` to `Set` for O(1) add/remove.
- **Event**: `resetForPool()` now clears `this.data` before resetting the event type/bubbles/cancelable. Pooled events previously retained the payload from their last dispatch, leaking arbitrary user data (and strong references to render objects) back into the pool and into the next unrelated dispatch.
- **TextPipe**: Added `FinalizationRegistry`-based texture cleanup for `TextField` caches. Nothing in the engine calls `destroyRenderable()` during the normal TextField lifecycle (UI relayouts and virtualized lists just drop references), so cached WebGL textures previously leaked — the GC callback is now the actual reclamation path, mirroring `GraphicsPipe`'s existing pattern. `destroyRenderable()` also now immediately unregisters and deletes the texture for use as an optional explicit entry point.

### Added

- **License**: Added an MIT `LICENSE` file at the package root with the copyright notice.

### Tests

- Added a `TextPipe` test suite covering texture caching, cache invalidation, and the destroy/GC path.

---

## [0.6.2] — 2026-07-24

### Fixed

- **WebGLRenderer**: Ancestor container transform/alpha/tint changes now refresh descendant leaf instructions. Previously, changing a plain container's transform had no effect on WebGL output until a full structural rebuild, since containers never own a leaf instruction of their own.
- **ResourceLoader**: Fixed `activeCount` queue-counting bugs that could hang `start()` indefinitely — the retry path double-decremented the active count, and items with no registered analyzer never decremented it at all. All completion paths (success, failure, synchronous throw, missing analyzer) now retire through a single `finishItem()` entry point.
- **ResourceLoader**: A synchronously-thrown (rather than rejected) analyzer `loadFile()` call no longer wedges the loader — it's now caught and routed through `finishItem()` like any other failure.
- **Resource**: Concurrent `loadGroup()` calls no longer overwrite each other's queue/callbacks on the shared `ResourceLoader` instance. Calls are now serialized through a persistent promise chain (`groupLoadQueue`), each still resolving/rejecting independently.
- **ByteArray**: `bytesAvailable`, `validate()`, and the internal `_validate()` bounds check now use the logical write position instead of physical buffer capacity, preventing reads of unwritten, zero-filled memory when `bufferExtSize` pre-allocates extra capacity ahead of writes.
- **EventDispatcher**: `once()` listeners could fire more than once when a nested/reentrant `dispatch()` on a different dispatcher drained the shared once-listener queue. The queue now tracks each listener's owning dispatcher and only pops entries belonging to the dispatcher currently draining.

### Removed

- **ByteArray**: Removed the redundant `readAvailable` getter, which duplicated `bytesAvailable` once both were redefined against the logical write position.
- **Resource**: Removed the unused `isConfigLoaded` field (written by `loadConfig()` but never read anywhere).

### Changed

- **Docs**: Added JSDoc coverage across `WebGLRenderer`'s build/execute pipeline (`render`, `_releaseInstructions`, `_buildLeaf`, `_buildFilter`, `_buildClip`, `_buildScrollRect`, `_makeCacheInstruction`, `_executeInstructions`, `_applyTransform`, `_executeDisplayListCache`, `_directDraw`) and consolidated scattered inline comments into method-level doc comments in `Resource.loadGroup`, `ResourceLoader.loadItem`, and `WebGLRenderer._updateDirtyRenderables` / `_buildInstructions`.

### Tests

- Added coverage for `ResourceLoader` (concurrent requests, retry exhaustion, missing analyzers, promise rejection, thread-count limits).
- Added coverage for `Resource` concurrent group loads and failure scenarios.
- Added coverage for `ByteArray`'s logical-vs-physical read boundary with `bufferExtSize`.
- Added coverage for `EventDispatcher.once()` behavior across nested/reentrant dispatch.

---

## [0.6.1] — 2026-07-22

### Added

- **HttpRequest**: `status` getter exposing the HTTP response status code. Dispatches `HTTPStatusEvent` before `COMPLETE`/`IO_ERROR`, and now treats 4xx/5xx responses and status `0` (CORS/blocked preflight) as `IO_ERROR` failures instead of silently completing, matching `fetch()` error semantics.
- **HttpRequest**: `setRequestHeader()` with a `_pendingHeaders` queue — headers set before `open()` are queued and applied during `send()`.
- **Sound**: Generation-based cancellation so a pending async load callback can't update state after `close()`.

### Tests

- Added test coverage for `HttpRequest` (2xx/4xx/5xx responses, network failures, status exposure) and `ImageLoader`.

---

## [0.6.0] — 2026-05-07

### Changed

- **Breaking**: Renamed internal fields across `DisplayObject`, `DisplayObjectContainer`, `Bitmap`, `Graphics`, `Mesh`, `Shape`, `Sprite`, `Stage`, `BitmapData`, `RenderTexture`, `TouchEvent`, `ColorMatrixFilter`, and related modules to use a `$` prefix, distinguishing internal/engine-owned state from public API surface.
- Moved stage event lists from `DisplayObjectContainer` to `DisplayObject`.
- `EventDispatcher` now invokes listeners with an explicit `this` context.

---

## [0.5.17] — 2026-05-06

### Changed

- **Text rendering**: Switched to Egret-style `textBaseline='middle'` rendering (advancing `drawY` by half the line height before drawing) instead of manual baseline offset calculation, simplifying both rendering and hit-testing. Later switched to `textBaseline='alphabetic'` so positioning relies on stable `actualBoundingBox` metrics across OS font substitution (e.g. Arial → SF Pro on iOS).

---

## [0.5.16] — 2026-05-05

### Added

- **Particle system**: Rendering support for both the canvas and WebGL renderers, including a new `ParticlePipe`.
- **Test coverage**: Added suites for `BlendMode`, `CustomFilter`, `Shape`, `Sprite`, `Stage`, spatial operations, `Bitmap`, `BitmapData`, `Mesh`, `Texture`, `TouchEvent`, `SpriteSheet`, `DebugLog`, `Filter`, `HTTPStatusEvent`, `ProgressEvent`, and `Sound`/`SoundChannel` (with an `Audio` mock and isolated module state via dynamic imports).

### Fixed

- Particle offset calculation and missing per-particle alpha.
- `Bitmap` reference counting when its texture changes while already on stage.
- `BitmapText` layout not invalidating on width/height change (affects line-breaking); `TextField` not invalidating on size change.

### Changed

- **Word wrapping**: Replaced regex-based tokenization with `Intl.Segmenter` for locale-aware word/grapheme segmentation, correctly handling Latin, CJK, Thai/Khmer, and mixed-script text.
- Pruned trivial property/constructor tests in favor of P1 edge-case coverage (boundary conditions, sorting).

---

## [0.5.9] — 2026-05-05

### Added

- **WebGL2**: Uniform Buffer Object (`UBOManager`) support for frame-level projection uniforms, later reverted in favor of direct `gl.uniform*()` uploads after it caused stale projection state when switching render buffers (fixed once via `updateProjection()`, then removed entirely for simplicity — see 0.5.10).
- Dedicated `fullscreen_vert` shader for filter blur passes so each pass sets its own projection uniform independently.

### Fixed

- `projectionVector` uniform not updating correctly for fullscreen quad draw calls.
- GLSL uniform block binding syntax causing compilation issues on some WebGL implementations; removed unused `uTextureSize` uniform (briefly re-added, then dropped again).

---

## [0.5.10] — 2026-05-05

### Changed

- **WebGL2**: Removed `UBOManager` — reverted to direct `gl.uniform*()` uploads for `projectionVector` on both WebGL1 and WebGL2 paths. Multi-texture fragment shader simplified to constant (rather than dynamic) sampler indexing for GLSL ES 3.00 compatibility.

---

## [0.5.2] — 2026-05-04

### Added

- **WebGL2 support**: Prefers a WebGL2 context at initialization with WebGL1 fallback for older devices, via a unified GL type alias. All GLSL shaders received an explicit `#version 100` directive for WebGL1.
- **Graphics**: `FinalizationRegistry`-based texture cleanup to prevent GPU memory leaks when `Graphics` objects are garbage-collected.
- **Text module expansion**: `HtmlTextParser.ts` (HTML text parsing), `InputController.ts` (selection/cursor/keyboard input handling), `TextMeasurer.ts` (font metrics), `WordWrap.ts` (line-breaking).

### Fixed

- `MaskPipe` scissor rect calculation for scroll offsets — content scroll offsets were incorrectly included in the scissor rect instead of only screen offsets.
- Shape graphics commands were cleared on stage removal, preventing shapes from re-rendering when re-added to the display list.

### Changed

- Reorganized the player module: canvas rendering into `player/canvas/`, WebGL pipes into `player/webgl/pipes/`, shaders into `player/webgl/shaders/`, each with a barrel `index.ts`.

---

## [0.3.11] — 2026-05-03 to 2026-05-04

### Fixed

- **Text rendering**: Corrected vertical-centering math for middle-aligned text under `textBaseline='top'` (the em-square was being centered instead of the actual glyphs) — measures font metrics to compute a correction offset, then fixes a sign error in that correction.
- `Event.setDispatchContext()` now preserves the original dispatch target during bubble/capture phases, only assigning `_target` at the `AT_TARGET` phase or on initial assignment.
- Renderables with empty graphics commands at build time (e.g. UI components whose `Validator` fills commands a frame later) now trigger a full instruction rebuild once content becomes available, instead of never rendering.
- `MaskPipe` scissor rect calculation corrected to avoid double-applying offsets already baked into the matrix via scroll-rect handling.

### Changed

- Added `willReadFrequently` hints to canvas 2D contexts used for pixel readback (`RenderTexture.getPixel32`, hit testing), avoiding repeated browser warnings.
- Removed debug logging that had been added for touch hit-testing (`CheckBox`/`RadioButton`/`Button`, `TouchHandler`).

---

## [0.3.3] — 2026-05-03

### Fixed

- **FilterPipe / MaskPipe**: Correct GL state management to prevent stale blend state leaking between filter and mask passes.

### Changed

- Replace explicit `undefined` assignments with optional property syntax across the codebase.
- Declare `children` field explicitly in `DisplayObjectContainer` and remove non-null assertions.

---

## [0.3.2] — 2026-05-02

### Added

- **Resource manager**: Comprehensive resource management system with full documentation — supports asset loading, caching, and lifecycle management.
- **Capabilities system**: Runtime feature-detection API for querying WebGL extensions and platform capabilities.
- **TextPipe**: Complete text rendering pipeline integrated into the player.

### Changed

- **Namespace migration**: Renamed all internal namespaces from `Heron` → `Kurot` to align with the new package identity.
- Fixed main entry point path in `package.json`.
- Added comprehensive migration status and API compatibility guide (`docs/migration.md`).

---

## [0.2.4] — 2026-04-11

### Added

- **TextField rendering pipeline**: Full Canvas 2D and WebGL rendering path for `TextField`, including scroll offset, padding, clipping, and native `INPUT` mode support.
    - Prevents double-text artifact when native input is focused.
    - Fixes canvas buffer scaling and border handling in coordinate mapping.
    - Refines `StageText` padding and clipping for better vertical alignment.
- **TextPipe**: `TextField` WebGL rendering (offscreen canvas rasterization → `WebGLTexture` upload). `WebGLRenderer` registers `TextPipe` and routes to it by `renderObjectType`.
- **`InstructionSet`**: Initial unit test coverage.
- **Benchmark scenes**: `rapid-churn` and `texture-swap` scenes added to the benchmark suite with Egret comparison.
- **Example pages**: Index page, mesh test, net test, video test, and sound test HTML examples.
- **Video rendering**: Dynamic scaling and per-frame WebGL texture updates.

### Fixed

- Mesh rendering and tint color calculations corrected.
- Mesh animation angle calculation improved.
- Range input overflow in mesh test layout.
- Blend mode state restoration and WebGL context-loss handling.

### Changed

- Example UI modernized with glassmorphism design and consistent layout.
- Scale mode updated from `exactFit` to `noScale` in examples.
- Benchmark build configuration and scripts added.

---

## [0.2.3] — 2026-04-11

### Added

- **WebGL performance benchmarking suite**: Comprehensive multi-scene benchmark with detailed logging and dynamic-transform scene, covering 5 stress-test scenarios.
- **Bounds caching**: `DisplayObject` now caches computed bounds to avoid redundant recalculation.
- **Blend mode state management**: Explicit blend mode tracking in the render pipeline.
- **WebGL Context Lost recovery**: full recovery path for `webglcontextlost`/`webglcontextrestored`.

### Fixed

- Drop shadow padding calculation in filter pipeline.
- Blend mode state not restored after filter/pipe passes (`FilterPipe` / `MaskPipe`), plus an instruction object pool for both pipes.
- Video frame rendering.

### Changed

- Filter compositing and blur pipeline restructured for clarity.
- `WebGLRenderContext` reorganized with section comments and `readonly` fields.
- Imports consolidated to explicit module paths across player and display modules.

---

## [0.2.0] — 2026-04-09

### Added

- **Multi-texture batching**: WebGL renderer now batches up to 8 textures per draw call, dramatically reducing GPU state changes.
- **Two-pass separable Gaussian blur**: Ping-pong FBO approach for high-quality, GPU-efficient blur filters.
- **GPU-accelerated CSS filters**: Canvas filter rendering path optimized with CSS filter fallback.
- **Mask rendering**: `DisplayObject` mask support with correct graphics state management.
- **Gradient rendering**: Refactored gradient pipeline in the filter system.
- **Render instruction pipeline**: Dirty-tracking system drives incremental display list updates.
- **Render object type tracking** and render groups for batching optimization.
- **Graphics caching**: Canvas-to-WebGL rasterization cache for static `Graphics` objects.
- **Pixel-perfect hit testing**: Accurate pointer event dispatch using rendered pixel data.
- **Comprehensive unit tests**: `vitest` configuration and test suite covering core modules.

### Changed

- `WebGLRenderContext` fully reorganized with section comments and `readonly` fields.
- Event handler naming standardized across player and WebGL modules.

---

## [0.1.0] — 2026-04-09 _(initial release)_

### Added

- **Core display hierarchy**: `DisplayObject`, `DisplayObjectContainer`, `Stage`, `Sprite`, `Bitmap`, `Mesh`, `Shape` with full Egret-compatible API.
- **Event system**: Object-pooled event dispatch, specialized event types (`TouchEvent`, `TimerEvent`, `Event`), and `EventDispatcher`.
- **WebGL rendering pipeline**: `DisplayList` caching, `SystemTicker`, `ScreenAdapter` integration.
- **Text system**: `TextField` with HTML parsing, `BitmapFont` / `BitmapText` for texture-based text.
- **Filter system**: Drop shadow, blur, color matrix, and glow filters.
- **Media**: `Sound`, `SoundChannel`, `Video` with audio decode queue.
- **Networking**: HTTP utilities (`URLLoader`, `URLRequest`).
- **Geometry**: `Point`, `Rectangle`, `Matrix` with full Egret-compatible surface.
- **Utilities**: `ByteArray`, `Timer`, `Base64Util`, `Logger`, `toColorString`.
- **External interface**: Bridge for JS ↔ game communication.
- Project initialized as `@kurot/core` (formerly `heron-core`), a modern TypeScript rewrite of the Egret game engine targeting WebGL multi-texture batching and a strict instruction-driven render pipeline.

## Repository adoption notes — early Core 2.x

## Release and adoption history: early Core 2.x

These records were moved from the root AGENTS.md on 2026-10-18. Publication
checks and application adoption describe the recorded release, not the current
state of every checkout. Read the target project's manifest, lock and installed
packages for its actual versions; source versions alone do not establish npm
publication. Bare package paths below are relative to the repository root.

For current dependency rules read [dependency policy](https://github.com/kurot-engine/kurot/blob/main/docs/dependency-policy.md).
Consult package docs for current APIs and migration contracts.

Later releases: [Core 2.4–2.5 history](https://github.com/kurot-engine/kurot/blob/main/CHANGELOG.md).

### Recorded early 2.x releases

Core 2.3.3 is published, verified on npm on 2026-10-09. It fixes Bitmap/Image
repeat and clip in WebGL, Canvas and nested bitmap caches. Repeat retains original
texture periods, trim margins, rotated atlas regions and clipped edge tiles;
nine-slice applies only to scale. See packages/core/docs/bitmap-fill.md.
No API/resource/KUI/dependency migration or dependent SDK bump is required.
UI 3.3.0/runtime 0.9.0 and Game/DragonBones/Spine peers accept it. Current
UI 3.4.0/runtime 0.10.0 require Core ^2.4.0, which includes the correction. Editor 0.23.2
installs exact registry Core 2.3.3 with a matching Bun lock, replacing 0.23.1's
explicit local trial binding. Ordinary builds need no local engine checkout.
Templates, examples and Reskin are unchanged; their compatible installations
may adopt the patch separately. Source versions never confirm publication.

Core 2.3.1 and UI 3.3.0 are published.
UI 3.3.1 is preserved in commit 60e6404, not published. It contains the transformed-layout correction in
`packages/ui/src/kurot/core/fit-transformed-bounds.ts` and UIState. It applies
parent allocations to flipped/scaled/rotated/skewed components and tracks the
affected local axes. Published UI 3.3.0 still falls back to preferred dimensions
for non-identity transforms. Only the UI patch version changes for this repair. Peer ranges and application
locks are unchanged. The correction is also included in published UI 3.4.0;
adopting that release requires Core ^2.4.0.
Centered flipX/flipY are published in Core 2.4.0, UI 3.4.0 and document 0.13.0.
CLI 3.5.0 and runtime 0.10.0 are also published and consume those releases.
Read docs/centered-flips.md for Core 2.4.0/UI 3.4.0/document 0.13.0/CLI 3.5.0/
runtime 0.10.0 requirements and the temporary-test/registry-lock boundary.
Negative scale continues to use the existing anchor transform.
Core 2.3.2 is published. It fixes TextField outline clipping using render-only
stroke margins in Canvas/WebGL, caches and effect captures, without changing
layout or input/external clip boundaries; see packages/core/docs/text-layout.md.
It is not included in published Core 2.3.1. No API migration, dependency-range
change or dependent SDK bump is required. UI 3.3.0/runtime 0.9.0 and
Game/DragonBones/Spine peers accept 2.3.2; current UI 3.4.0/runtime 0.10.0
require Core ^2.4.0, which includes the fix. Development locks may adopt accepted
versions separately.
Editor 0.22.1's local trial pins published Core 2.3.2 with an updated Bun lockfile.
Reskin, templates and examples receive the correction only after an explicit
installation/lock update and rebuild;
legacy Core 1.x projects remain unaffected.
Core 2.3.1 fixes an unstyled blank run borrowing a later rich run's size.
It introduces no API requirement; published UI 3.3.0 retains Core ^2.3.0. Core adds pure
TextField.measureText and fixes rich-run line heights and clearing rich styling
with an identical plain string. UI adds independent RichLabel (textFlow only)
and fixes BitmapLabel automatic maxWidth measurement; its peer minimum is
Core ^2.3.0 and development baseline is ^2.3.1. The UI 3.3.0 registry baseline
installs Core 2.3.1 from npm with a matching
registry lockfile without local overrides. UI 3.2.0/runtime 0.8.2 and
Game/DragonBones/Spine peers accept 2.3.0 without SDK bumps. KUI/document,
ui-document 0.12.0, CLI 3.4.0 and ui-runtime 0.9.0 are published with the
matching authoring, compilation and materialization contracts. Editor adoption
is explicit; templates and other projects are unchanged.
See packages/ui/docs/rich-label.md. Latest published versions are Core 2.5.4
and UI 3.6.0; source versions do not establish npm publication.

ui-document 0.12.0 is published. It adds independent
BitmapLabel/RichLabel catalog entries, typed bitmap-font references and literal
textFlow Span property elements, including named states, without changing format 2.
Read packages/ui-document/docs/text-components.md. Published CLI 3.3.1 and
ui-runtime 0.8.2 still use ^0.11.0 and do not support these built-in types.
CLI 3.4.0 and ui-runtime 0.9.0 are published with native
BitmapLabel/RichLabel compilation and materialization. CLI depends on published
ui-document ^0.12.0; runtime requires Core ^2.3.0, UI ^3.3.0 and document ^0.12.0.
Editor 0.22.1's local trial adopts this published chain and replaces its private
BitmapLabel catalog/adapter with the native font contract. It adds BitmapLabel
and RichLabel authoring, scoped bitmap-font refresh and native rich-text editing.
These local trial changes do not publish a desktop release or upgrade external projects.
Other SDKs, templates and examples are unchanged. Older CLI/runtime locks remain
valid for their existing features; adopting these new text types requires explicit
upgrades. Core 2.3.1 is an optional patch over the runtime minimum 2.3.0.

Core 2.2.1 is published. It fixes minified TextField dictionary
and emergency wrapping and protects complete graphemes in both wrapping modes.
It retains Unicode 17.0, the pinned linebreak dependency and UTF-16 input offsets.
UI 3.2.0/runtime 0.8.2 and Game/DragonBones peers accept this patch; installed
and locked Core versions must be updated to receive it. Current UI 3.4.0/runtime
0.10.0 require Core ^2.4.0, which includes the correction.
Core 2.2.0 is published with bitmap-font ^0.1.0 and no local dependency override.
It adds font resources and native BitmapText rendering. UI 3.2.0 is published
with BitmapLabel and Core ^2.2.0 in peer/dev dependencies, without local overrides.
Published UI 3.1.0 requires Core
^2.1.0 and does not contain BitmapLabel. KUI/Editor adoption is separate.
Game 2.0 declares Core 2.x.
The separate Kurot-Spine repository publishes Spine 4.0–4.2 adapter 0.2.1 and
Spine 4.3 adapter 0.3.1 with peer ^1.0.16 || ^2.0.0 and development ^2.2.1.
Publication was verified on npm on 2026-10-08. Packed adapters pass
type/behavior/browser checks on Core 1.0.16, 2.0.0 and 2.2.1. Earlier
0.2.0 / 0.3.0 declare only ^1.0.16, which excludes Core 2.x. Reskin and
the copied Tentax project accept the Spine 4.0 patch through ^0.2.0. Update their
installations/locks and rebuild when adopting it; no unrelated SDK bump is needed.
Templates/tentax now declares Core ^2.2.1, UI ^3.2.0 and Spine 4.0 ^0.2.1;
its lockfile and installation resolve those published versions with one shared Core.
ui-runtime 0.8.2 requires Core ^2.1.0, UI ^3.1.0 and ui-document ^0.11.0.
CLI 3.3 requires ui-document ^0.11.0.
CLI 3.3.1 is published with whole-resource dev synchronization,
including Core-only projects, without adding an atlas dependency. Installed CLI
3.3.0 does not include these watcher fixes. Source versions do not confirm npm
publication. Engine examples and the KUI sample install CLI 3.3.1 from npm;
the Editor working tree uses CLI 3.5.0. Legacy EXML projects remain on CLI 1.3.x. See
packages/cli/docs/dev-resource-watching.md for manual refresh and batch boundaries.
ui-document 0.9.0 adds Label fitting metadata without changing format version 2.
ui-document 0.10.0 adds shared style.json fonts/colors and @style:colors:<key>
XML references without changing the internal color-token record or format version 2.
ui-runtime 0.8.2 adopts the published document kernel; consumers expand Label
presets and resolve stylesheet colors in preview copies. Colors can alternatively
be registered as color design tokens.
Core 2.1.0 makes explicit `multiline = false` single-line; remove the flag or
use `true` where wrapping is intended. UI 3.1 uses `invalidateTextMetrics()`
for Label fitting and late font readiness; Core 2.0.x is not sufficient.
Core 2.1.1 fixes nested/rotated WebGL scrollRect clipping without API or format
changes. Update installed/locked Core versions to receive the correction;
UI 3.1.0/runtime 0.8.2 and Game peers accept this patch. Current UI 3.4.0/runtime
0.10.0 require Core ^2.4.0, which includes the correction.
Schema-defined XML strings are literal: remove old synthetic backslash type
escapes explicitly; Editor and CLI must adopt the same parser contract.
Core 2.0 and CLI 3.0+ reject comma-separated sheet `subkeys`
in resource manifests. Refresh legacy sheets in the Editor before upgrading KUI projects;
see [`packages/ui-document/docs/resource-nine-slice.md`](https://github.com/kurot-engine/kurot/blob/main/packages/ui-document/docs/resource-nine-slice.md).

### Project style support in ui-document 0.10.0

ui-document 0.10.0 and CLI 3.2.0 share style.json font parsing and a named colors
palette. Skin XML uses @style:colors:<key> references; compilation/preview
resolve copies while authoring XML/history keep references. Core/UI rendering is
unchanged. See packages/ui-document/docs/project-styles.md before extending this
contract. The previous @token:color:<key> XML prefix is rejected; update authored
references explicitly. Literal strings and other token categories are unchanged.
The original color integration shipped in ui-document 0.10.0, CLI 3.2.0 and
ui-runtime 0.8.1. The Label preset integration originally used document 0.11.0
and CLI 3.3.0. Current CLI 3.6.0/runtime 0.10.0 require document ^0.13.0;
CLI-built skins do not require ui-runtime.
Engine examples use CLI 3.3.1, while legacy EXML projects keep their independent
dependency set. Editor 0.19.2 adopted document 0.11.0, CLI 3.3.0 and
runtime 0.8.2; its 0.19.3 snapshot pinned CLI 3.3.1. The current Editor working
tree (Editor 0.28.5) uses Core 2.5.4/UI 3.6.0/document 0.13.1/CLI 3.6.0/runtime 0.10.0.
Existing signed installers are not
rebuilt by a dependency update.
Package source versions alone do not confirm npm publication.

CLI 3.2.1 is published. Its game template includes style.json, locale.json, English
properties and licensed regular/bold fonts with project-owned initialization.
See packages/cli/docs/game-template.md for the initialization and fallback contract.
The empty template stays Core-only, and existing projects are not modified.

### Label presets in ui-document 0.11.0

ui-document 0.11.0 supports style.json.labels and Default-only Label
textStyle="@style:labels:<key>". Local fields and individual Skin state fields win.
`resolveUILabelStyles` expands compilation/preview copies before color resolution;
XML/history retain references. No Core/UI changes or migration. See packages/ui-document/docs/project-styles.md.
ui-document 0.11.0 and CLI 3.3.0 are published. CLI uses
published ui-document ^0.11.0 without a local override. UIStyleSheet requires
labels; the parser supplies an empty map for an absent JSON section.
These APIs are not in ui-document 0.10.0 or CLI 3.2.1. Published ui-runtime 0.8.2
requires ^0.11.0; runtime 0.8.1 excludes the new kernel.
The KUI sample and engine examples use published CLI 3.3.1; the sample also uses
ui-document 0.11.0 without local overrides. Editor 0.19.2 adopts the matching
published runtime. Package source versions alone do not confirm publication.

## Text-layout adoption audit — 2026-10-08

### Core 2.2.1 adoption snapshot

This section records the dependency audit for 2.2.1, before the later native
RichLabel releases and Editor 0.22.0. For current peer requirements and 2.3.2
adoption, see the [independent release policy](https://github.com/kurot-engine/kurot/blob/main/docs/dependency-policy.md).

Published UI 3.2.0 requires Core `^2.2.0` for BitmapLabel. Older UI 3.1.0 and
ui-runtime 0.8.2 declare Core `^2.1.0`; game 2.0.0 declares `^2.0.0`.
Existing example lockfiles still resolve Core 2.1.1 and UI 3.1.0; accepting a
version in a dependency range does not update an installed package.
DragonBones 0.1.0 declares Core `^2.1.1` and develops against published Core
2.2.0. Its animation adapter does not depend on TextField wrapping changes.
CLI templates use `latest`.
Label font shrinking calls `invalidateTextMetrics()` and requires Core 2.1.0
or later. Core 2.2.1 preserves that TextField contract and remains accepted by
these existing peer ranges. Bitmap-font rendering is separate from TextField;
see [bitmap fonts](docs/bitmap-fonts.md). The new UI BitmapLabel requires Core 2.2.0
and published UI 3.2.0; published UI 3.1.0 does not contain it.

Core 2.2.1 is published. The 2026-10-08 dependency audit checked declarations,
lockfiles and installed package versions. Older versions inside an accepted
range are optional adoption for projects/development, not SDK release blockers.
See the [independent release policy](https://github.com/kurot-engine/kurot/blob/main/docs/dependency-policy.md).

| Consumer                                | Audited Core declaration                                                  | Locked or pinned Core at audit                               | Adoption or migration                                                                                                      |
| --------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| UI development                          | `^2.2.0`                                                                  | 2.2.0                                                        | Optionally refresh the development lockfile.                                                                               |
| DragonBones development                 | `^2.2.0`; peer `^2.1.1`                                                   | 2.2.0                                                        | Optionally refresh the development lockfile. The peer already accepts 2.2.1.                                               |
| Game / ui-runtime development           | `^2.1.1`                                                                  | 2.1.1                                                        | Optionally refresh the development lockfiles. Their peers already accept 2.2.1.                                            |
| Engine examples / copied Reskin project | `^2.1.1`                                                                  | 2.1.1                                                        | Refresh application lockfiles when adopting the fix.                                                                       |
| Templates/tentax                        | `^2.2.1`                                                                  | 2.2.1                                                        | Adopted with UI 3.2.0 and Spine 4.0 adapter 0.2.1; strict development/release builds and all 170 application tests passed. |
| Editor                                  | `2.1.1`                                                                   | 2.1.1 in bun.lock and the installation                       | Update the exact dependency, lockfile and installation; rebuild to deliver the fix.                                        |
| Reskin application                      | `^2.1.1`                                                                  | 2.1.1 in bun.lock and the installation                       | Refresh the Bun lockfile and installation when adopting the fix; validate the Spine 4.0 adapter.                           |
| milf-master template                    | `^2.1.1`                                                                  | No lockfile or installed Core                                | New installs accept 2.2.1; use `^2.2.1` to require the corrected baseline.                                                 |
| Separate Spine 4.0–4.3 adapters         | Published 0.2.1 / 0.3.1 peers `^1.0.16 \|\| ^2.0.0`; development `^2.2.1` | Development 2.2.1; earlier 0.2.0 / 0.3.0 have Core 1.x peers | Refresh consumer installations/locks to adopt the published adapter patches.                                               |

UI, Game, ui-runtime and DragonBones need no new release solely to receive this
Core patch: their published peers already accept 2.2.1. Development installs
may be refreshed independently. Raising their development baseline to 2.2.1 is separate
from raising the minimum supported peer version.

Earlier Spine 4.0–4.2 adapter 0.2.0 and 4.3 adapter 0.3.0 peers exclude Core
2.x. Published 0.2.1 / 0.3.1 have peers `^1.0.16 || ^2.0.0`, validated using
packed adapters on Core 1.0.16, 2.0.0 and 2.2.1. Publication was verified on
npm on 2026-10-08. Reskin and the copied Tentax project accept the Spine 4.0
patch through their existing `^0.2.0` range; refresh their installed adapter and
rebuild. Templates/tentax has adopted published adapter 0.2.1 and Core 2.2.1,
with UI/Game/Spine resolving the same Core instance. The Core patch itself does
not update these consumers.

CLI's empty/game templates use `latest`, which resolved to Core 2.2.1 at this audit.
CLI itself, bitmap-font, atlas and ui-document have no Core dependency to update.
The Kurot-Dev website is static and does not install the engine runtime.

### Updating from Core 2.2.0 to 2.2.1

The 2.2.0 wrapper customizes rules by function name. Minifiers that rename
functions can silently disable alphabetic overflow tailoring and cause SA-script
dictionary wrapping to throw `Rule not found: "LB28"`. Core 2.2.1 customizes
the pinned dependency's rules by imported function identity, so this text path
no longer requires preserved function names. Kurot CLI's existing
`keepNames: true` setting remains useful for other name-based consumer APIs;
this patch does not change the CLI build contract.

Passing the official default corpus does not cover every real-text sequence.
The dependency exposes internal break opportunities for some composed emoji,
including family ZWJ sequences. Core 2.2.1 filters optional layout opportunities
through grapheme boundaries and uses those boundaries for character wrapping.
The untailored default Unicode profile remains unchanged. This affects
TextField layout without changing DragonBones playback or the separate
bitmap-font layout contract. No asset or project migration is required; update
the installed package and lockfile. Core 2.2.1 is published to npm.

References: [UAX #14 revision 55](https://www.unicode.org/reports/tr14/tr14-55.html),
[official corpus](https://www.unicode.org/Public/17.0.0/ucd/auxiliary/LineBreakTest.txt),
[@cto.af/linebreak](https://github.com/cto-af/linebreak).
