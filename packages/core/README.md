# @kurot/core

TypeScript / ESM / ES2022 display, rendering, events, text, resources and media
for browser games.

Version **3.11.0** ·
[Release notes](CHANGELOG.md)

See [GPU textures](docs/gpu-textures.md) for optional ASTC loading and Worker deployment.

Start with the [game authoring guide](docs/game-authoring.md),
[API topics](docs/api/topics.md) or [symbol index](docs/api/index.md). Read only
the relevant symbol/member pages; installed packages include public declarations
and docs without requiring the engine source.

| Contract | Guide |
| --- | --- |
| Text wrapping, alignment, measurement and fonts | [Text layout](docs/text-layout.md) |
| Frequently changing scores, amounts and multipliers | [Shared digit pages](docs/bitmap-fonts.md#shared-pages-for-dynamic-numbers) |
| Backing resolution, mipmaps, packed video alpha, downsampling and frame statistics | [Render quality](docs/render-quality.md) |
| Texture units, density and atlas frames | [Texture density](docs/texture-density.md) |
| Bitmap scale, repeat and clip | [Bitmap fill](docs/bitmap-fill.md) |
| Inline video clocks, sharing and retirement | [Video playback](docs/video-playback.md) |
| Audio time units, loops and channel cleanup | [Audio playback](docs/audio-playback.md) |
| Resources, manifests and errors | [Resource loading](docs/resource.md) |
| Subtree caching, GPU surfaces and Canvas fallback | [Cache textures](docs/cache-textures.md) |
| Shader and filter ownership | [Filters](docs/filters.md) |
| Dynamic background blur and modal ordering | [BackdropBlur](docs/backdrop-blur.md) |

When leaving a game view, destroy its player before reusing the canvas. Destruction detaches WebGL context listeners and releases player-owned GPU storage; the application still owns its decoded pixels. Aborting a ResourceLoader batch ends its queue notifications. An already-running analyzer may finish its own work, but cannot settle or retry the next batch.

Finite Web Audio repeats end on the scheduled output frame, including when the decoded sound's length cannot be represented exactly in seconds. See [audio playback](docs/audio-playback.md) for offset and loop-count behavior.

## Share inline video textures

Core 3.11.0 adds `VideoSource` for independent playback and `VideoPool`
for scene-owned clocks. Acquire once per consumer, bind the borrowed
texture when ready, then detach the view before releasing its lease.

```ts
import { VideoPool } from '@kurot/core';

const pool = new VideoPool();
const options = { url: 'resource/video/loop.webm', loop: true };
const first = pool.acquire('loop', options);
const second = pool.acquire('loop', options);
// Both handles expose the same texture once the first frame is ready.
// Release each handle when its view is detached.
first.release();
second.release();
pool.dispose();
```

Final release closes a clip by default. The [playback guide](docs/video-playback.md)
covers optional idle reuse, gesture retries, independent timing and cleanup.
The original Video display object and manually managed textures remain supported.

## Restore packed video alpha

Use [`BitmapData.fromPackedVideo(video)`](docs/api/BitmapData-class/static-fromPackedVideo-method.md)
when a single video stores RGB in its top half and opacity in the red channel
of its bottom half. In WebGL 1 and 2, every sprite sharing that wrapper uses
the same premultiplied texture in the player's context.

Keep your existing playback clock. Call `BitmapData.invalidate(data)` once
per new picture, even when many sprites display it. Leave atlas sampling
on `'linear'`. See [setup, fallback and counters](docs/render-quality.md#restore-packed-video-alpha).

## Downsample a standalone video

Core 3.8.0 adds optional WebGL prefiltering for standalone video frames.
For example, when displaying a 512 px video at 134 backing pixels, WebGL
first reduces it to 256 px. This helps preserve thin lines during motion.

```ts
import { Event, Video } from '@kurot/core';

const clip = new Video();
clip.fullscreen = false;
clip.muted = true;
clip.videoSampling = 'prefilter';
clip.width = clip.height = 134;
stage.addChild(clip);
clip.once(Event.COMPLETE, () => clip.play(0, true));
clip.load('media/icon.webm');
```

Remove the clip and call `clip.close()` when its owner leaves the scene.
For a custom player, set `data.videoSampling = 'prefilter'` once on the
`BitmapData` shared by all views. Call `BitmapData.invalidate(data)` when a
new frame arrives. Keep packed media and atlases on the default `'linear'`
setting. Canvas 2D keeps browser sampling and `smoothing = false` keeps nearest.
See [video sampling and ownership](docs/render-quality.md#downsample-a-standalone-video).

## GPU subtree caching

Core 3.5 renders WebGL `cacheAsBitmap` / `cacheAsTexture` subtrees directly into
reusable GPU framebuffer textures. Existing cache configuration continues to
work; Canvas retains its bitmap fallback. Changed text and Graphics can still
upload their individual raster textures. Destroying the Player or disabling a
cache releases its GPU storage.

Use Core >= 3.5.1 within 3.x for consecutive cache updates and cache-to-mask
transitions: it includes the sampler-state and first-frame clearing corrections.
Existing cache calls and Canvas fallback require no migration.

Core >= 3.5.2 within 3.x also reuses unchanged text textures during ordinary
WebGL drawing. Text content and style changes still refresh pixels; Canvas
snapshots, masks and subtree caches retain independent update tracking. This
optimization applies to native TextField and UI Label/RichLabel without enabling
`cacheAsBitmap`. See [text layout](docs/text-layout.md#baselines-and-cached-metrics).

Draw Calls include offscreen cache and effect work. Cache rebuilding therefore
can increase that count while reducing Canvas work and uploads; measure render
time and FPS as well. See [cache textures](docs/cache-textures.md) for composition,
invalidation, resolution, ownership and the reproducible scrolling comparison.

## Optional background progress

Core 3.4 adds a project-selected background policy:

```ts
import { createPlayer } from '@kurot/core';

const canvas = document.querySelector<HTMLCanvasElement>('canvas')!;
const app = createPlayer({ canvas, backgroundPolicy: 'continue' });
// Release application-owned Timer/Tween subscriptions when leaving the game.
// app.destroy();
```

The default `'pause'` retains existing scheduling. With `'continue'`, logical
frames, Tween and Timer share one clock; hidden frames do not draw. After browser
throttling or freezing, elapsed frames replay in bounded tasks. Business pauses
remain paused. `getTimer()` then measures logical time: use `Date.now()` for
server deadlines, and connect independent frame/second schedulers to the ticker.
Destroying the player cancels its scheduling. See [ticker lifecycle](docs/ticker.md)
for callback order, catch-up limits and subscription ownership.

## Shared resource loading

Core 3.3 adds `Resource.getResourceItem` and `Resource.loadSource`. Names,
declared sheet frames and unambiguous manifest URLs resolve to one owner;
unregistered URLs use their original string as the cache key. Group and direct
loads share pending analyzer work. See [resource loading](docs/resource.md)
for retries, cache lifetime and URL versioning.

## Stable text layout

Dynamic TextField rows use font-wide ascent/descent and one alphabetic baseline.
Accents and descenders no longer recenter an unchanged row. Automatic height
includes the full font frame; fonts with tall metrics can therefore measure
higher than their authored size. Glyph/outline capture bounds stay separate.
Input editing and bitmap-font line heights keep their existing contracts.
Render-only bounds retain negative bearings, right overhang, italic ink and
fractional antialiasing without changing logical row frames or baselines.
Mixed-size dynamic rows remain scrollable through the last row, including a
small body row after a taller title; input scrolling keeps nominal editing rows.
See [text layout](docs/text-layout.md) for wrapping, font readiness and bounds.

Core >= 3.6.0 exposes optional `ILineElement.hasEmergencyBreak` on rows that
use emergency word breaks. UI >= 5.3.0 uses this metadata to prefer intact words
when fitting multiline Labels, before falling back at the minimum font size.
Core's existing Unicode wrapping and input behavior are unchanged.

## Callback ownership

Core 3 uses callback-only ticker registration. Use stable arrow members or callbacks
bound once when they access instance state. See [ticker ownership](docs/ticker.md).

## Background blur

Core 3.2 adds the native `BackdropBlur` display node. Insert it before a modal
mask and popup to blur earlier content while keeping later foreground sharp.
Set width/height in logical units and synchronize them on resize. The node
passes input through by default and does not pause game logic.

WebGL 1/2 use GPU-only sampling, pooled targets and local compositing; Canvas
uses a reusable approximation or preserves original background when native
filters are unavailable. Parent offscreen effects isolate sampling; rendered
cached ancestors are rejected. Full-screen Retina effects remain expensive;
prefer modest quality and a suitable resolution cap. See
[the complete contract and example](docs/backdrop-blur.md).

The separate UI package provides an
[UI 5.1 layout wrapper](https://github.com/kurot-engine/kurot/blob/main/packages/ui/docs/backdrop.md); XML integration is not added.

## Texture alpha testing

Core 3.1 adds `texture.hitTestAlpha(x, y)` for the original alpha of trimmed
texture content, including atlas views, rotation and source density. Coordinates
are logical content coordinates after subtracting animation frame placement;
do not adjust `texture.offsetX/Y` again. The method truncates toward zero and
samples without smoothing. Any nonzero alpha hits, including 1.

The shared Canvas sampler requires no Bitmap/RenderTexture allocation or Player
initialization. It reads ordinary mutable sources on every call. Packed video
uses a CPU copy shared until the next invalidation. The sampler propagates
readback errors and resets sampling state without disposing borrowed pixels. See
[the full contract](docs/texture-density.md#texture-alpha-testing).

Core 3.1 removes the unsupported base `Texture.getPixel32()` declaration as an
explicit minor-release type compatibility exception. RGBA reads from an actual
Canvas capture remain on `RenderTexture.getPixel32()`; ordinary Texture no
longer exposes the getPixel32/getPixels/toDataURL placeholders.

## Installation

The package includes the generated API reference and game authoring guide.
Core 3 supports canvas stage-attribute startup.

```bash
pnpm add @kurot/core@3
```

The [density policy, static mipmaps and frame statistics](docs/render-quality.md)
require Core 3.7.0 or later. Stage render scale requires 3.7.1, standalone
video prefiltering requires 3.8.0, and packed video alpha and its counters
require 3.9.0. Existing projects keep their sampling defaults.

Core depends on `@kurot/bitmap-font ^0.1.0` for bitmap-font data and shared
layout. Package installation resolves this dependency from npm. Install other
Kurot packages separately when the application needs their capabilities.
UI provides BitmapLabel when the application needs native bitmap-font UI layout.

## Features

**Rendering Engine**

- WebGL-first with automatic Canvas 2D fallback when WebGL initialization fails
- High-DPI backing stores and resolution-aware WebGL text and vector graphics rasterization
- WebGL-only InstructionSet pipeline with separate Build and Execute phases
- Multi-texture batching (up to 8 textures per draw call)
- RenderGroup layers — localize instruction rebuilds to the affected subtree
- Filters: Blur (ping-pong dual-pass), Glow, DropShadow, ColorMatrix, custom shaders
- Masks: automatic selection between scissor / stencil / offscreen compositing, including nested scroll clips
- Subtree texture caching through `cacheAsTexture()` and its `cacheAsBitmap` alias
- WebGL Context Lost recovery
- ImageBitmap pixel sources, explicit pixel/upload disposal and bounded weak
  registration cleanup; see [decoded pixel ownership](docs/texture-density.md#decoded-pixel-ownership).

**Display Objects**

- Full scene graph: DisplayObject → Container → Sprite → Stage
- Independent centered `flipX`/`flipY`, preserving authored position, scale and
  anchors; shared rendering/input transforms and subclass reflection-frame hook.
- Bitmap (with scale9Grid), Shape, Mesh, TextField, BitmapText, Video
- Graphics vector drawing (rect, circle, ellipse, arc, bezier, gradients, dashed lines)
- cacheAsBitmap / cacheAsTexture, tint, skew, zIndex sorting

**Event System**

- Native event classes: Event, TouchEvent, TimerEvent, ProgressEvent, etc.
- Capture / bubble two-phase dispatch, object pooling, `once()` built-in
- Unified touch + mouse handling, multi-touch support

**Other**

- 7 screen scale modes (showAll / noScale / exactFit / noBorder, etc.)
- Resource manager — async/await loading, group-based batching, 6 built-in parsers (Image / Json / Text / Sound / Sheet / Font)
- HttpRequest / ImageLoader networking
- Sound (Web Audio + HTML Audio fallback) / Video playback
- ByteArray / Timer / Logger / FontManager / LocalStorage
- Full `strict: true` TypeScript across runtime APIs

### Rendering Backends

`Player` tries `webgl2` and then `webgl` directly on the supplied canvas. If both context types fail to initialize, it falls back to the Canvas 2D renderer. No temporary canvas is created solely to probe WebGL support.

```typescript
const app = createPlayer({ canvas });
console.log(app.player.isWebGL ? 'WebGL' : 'Canvas 2D');
```

The flat InstructionSet pipeline and multi-texture batching apply to the WebGL backend. The full-scene Canvas fallback uses direct display-tree traversal. Canvas support is still part of the normal WebGL path: text, Graphics, RenderTexture, and pixel hit testing may be rasterized through Canvas before being uploaded or composited by WebGL.
Bitmap nine-slice rendering works in both backends. WebGL `cacheAsBitmap`
subtrees render directly into reusable GPU textures; Canvas keeps its bitmap cache.

**Migrating from Egret (1.0.0 breaking changes)**

- `.hashCode` and the `HashObject` base class were removed. Use `WeakMap`-keyed lookups or `===` for object identity instead of comparing integer hash codes. Internal consumers were migrated to `WeakMap` in 0.6.3.
- `Resource.instance` (singleton getter) was removed — import the shared `resource` instance directly: `import { resource } from '@kurot/core'`.
- The multi-Player listener registration API on `DisplayObject` / `DisplayObjectContainer` (`addStructureChangeListener` / `addRenderableDirtyListener` / `addContainerStructureChangeListener`) was removed — the engine is single-Player by design.
- `WebGLRenderContext.getInstance()` / `resetInstance()` were removed — `Player` constructs the context directly.
- Internal fields were renamed with a `$` prefix (e.g. `$x`, `$y`, `$renderDirty`) to separate engine state from public API.
- Vendor-prefixed fallbacks (`experimental-webgl`, `webkitAudioContext`, `webkit/moz fullscreen`) and the hand-rolled base64 implementation were removed in favour of native APIs.

**vs. Egret**

| Aspect      | Egret             | Kurot                   |
| ----------- | ----------------- | ----------------------- |
| Code size   | 42,340 lines      | ~18,500 lines           |
| Modules     | `namespace egret` | ES Module               |
| Type safety | pervasive `any`   | `strict: true`          |
| Target      | ES5               | ES2022                  |
| Pipeline    | RenderNode tree   | Flat InstructionSet     |
| Batching    | same-texture      | multi-texture (8/batch) |

**Design Credits**

The rendering pipeline draws on Pixi.js 8 batching concepts and Egret's retained
display-tree heritage. Kurot defines its own current API and lifecycle contracts:

| Aspect                                | Source    | Notes                                                           |
| ------------------------------------- | --------- | --------------------------------------------------------------- |
| InstructionSet + RenderPipe two-phase | Pixi.js 8 | Build → flat instructions, Execute → dispatch by `renderPipeId` |
| RenderGroup layers                    | Pixi.js 8 | `isRenderGroup` isolates subtree instruction sets               |
| Multi-texture batching                | Pixi.js   | `aTextureId` per vertex, up to 8 textures per draw call         |
| Tint                                  | Pixi.js   | `displayObject.tint` passed as premultiplied vertex color       |
| Dirty flag separation                 | Pixi.js 8 | `structureDirty` (rebuild) vs `renderDirty` (patch)             |
| Retained display tree and events      | Egret     | Adapted to Kurot's native types and lifecycle contracts           |
| Filter shaders                        | Egret     | Original GLSL, blur upgraded to ping-pong dual-pass             |
| WebGL state management                | Egret     | DrawCmdManager batching command queue                           |
| Mask strategies                       | Egret     | scissor / stencil / offscreen compositing                       |

## Quick Start

For a complete gameplay loop, read the [game-authoring guide](docs/game-authoring.md)
and the repository's [Star Catcher reference project](https://github.com/kurot-engine/kurot/blob/main/examples/star-catcher/README.md).

```typescript
import { createPlayer, Sprite, Shape } from '@kurot/core';

const app = createPlayer({
	canvas: document.getElementById('game-canvas') as HTMLCanvasElement,
	frameRate: 60,
	scaleMode: 'showAll',
	contentWidth: 640,
	contentHeight: 1136,
});

const root = new Sprite();
app.start(root);

const rect = new Shape();
rect.graphics.beginFill(0xff0000);
rect.graphics.drawRect(0, 0, 100, 100);
rect.graphics.endFill();
rect.x = 100;
rect.y = 100;
root.addChild(rect);

// stop() pauses this Player's rendering; the shared ticker can keep running.
// Clean up application-owned activity before final app destruction.
// app.destroy();
```

`createPlayer()` automatically uses the device pixel ratio, capped at `2`.
Stage defaults can also come from canvas attributes emitted by the CLI; see
[stage configuration](docs/stage-configuration.md) for precedence, validation
and the Core >= 2.6.0 requirement.
Pass `resolution` explicitly when a project needs a different sharpness and
GPU-memory tradeoff. Individual `TextField` instances can also override their
raster density through `textField.resolution`. The value can be changed while
the application is running through `app.screenAdapter.resolution`; automatic
text and `cacheAsTexture(true)` caches will be regenerated at the new density.
WebGL vector graphics are also re-rasterized when their display scale increases;
their cached sampling scale is capped at 8× to bound zoom-related memory use.

Core 3.7.1 exposes the [fitted backing scale](docs/render-quality.md#rasterizing-a-stage-sized-surface)
on `app.stage`. Read `renderScale` for uniform raster density or `renderScaleX`
and `renderScaleY` for precise dimensions when handling `Event.RESIZE`.
The default [ticker](docs/ticker.md#scheduling) paces scheduled draws and
`ENTER_FRAME` by elapsed time on high-refresh displays. No configuration
change is needed. Use elapsed time for animations and return `false` from
`startTick` callbacks unless an extra draw is intentional.

The Core 2.5.0 [texture density API](docs/texture-density.md) adds independent
source density through `new Texture(2)` and sheet JSON `resolution: 2`.
High-density images retain logical dimensions and nine-slice corners while
sampling physical atlas pixels.

## Multilingual text

`TextField.wordWrap = true` uses Unicode 17.0 UAX #14, with dictionary
segmentation for complex-context scripts and alphabetic overflow wrapping.
Automatic wraps consume separator spaces without painting them at the start
of the next line. Original text and UTF-16 input offsets are preserved.
Non-breaking spaces and punctuation keep their Unicode constraints.
See [text layout](docs/text-layout.md) for the profiles and conformance tests.

## Development

```bash
pnpm install
pnpm run build        # compile
pnpm run test         # run tests
pnpm run dev          # watch mode
```

## Documentation

- [Game authoring](./docs/game-authoring.md) — short consumer path through input, time, rules, restart, cleanup and acceptance checks
- [CHANGELOG.md](./CHANGELOG.md) — versioned release notes, including the full list of 1.0.0 breaking changes
- [Architecture](./docs/architecture.md) — engine structure and rendering pipeline
- [Resource system](./docs/resource.md) — resource configuration, loading, and lifecycle
- [Bitmap fonts](./docs/bitmap-fonts.md) — supported descriptors, native rendering, metrics and ownership
- [Live demo](https://irwinmc.github.io/kurot-demo/) — interactive rendering examples

## Test Pages

Interactive test pages in `examples/` require an HTTP dev server (ES Modules don't work over `file://`):

```bash
pnpm benchmark
```

| Page            | Description                                                           |
| --------------- | --------------------------------------------------------------------- |
| **Visual Test** | 19 cases: Shape, Graphics, Filters, Mask, RenderGroup, Animation      |
| **Bitmap Test** | Bitmap rendering: scale, rotation, SpriteSheet, scale9Grid, batching  |
| **Mesh Test**   | Mesh deformation: Quad / Fan / Grid presets, Wave / Ripple / Twist    |
| **Sound Test**  | Sound / SoundChannel: load, play, volume, loop, error handling        |
| **Video Test**  | Video: load, play/pause, seek, volume, resize                         |
| **Net Test**    | HttpRequest / ImageLoader: GET / POST, responseType, timeout, abort   |
| **Benchmark**   | Shared Kurot/PixiJS/Egret comparison across 7 deterministic workloads |

Kurot and PixiJS run on WebGL 1 and WebGL 2. The bundled Egret 5.4.1 baseline
supports WebGL 1 only; unsupported combinations are omitted rather than
reported as zero-cost results.

The benchmark has three task-oriented commands:

```bash
pnpm benchmark
pnpm benchmark:smoke
pnpm benchmark:compare
```

`benchmark` starts the visible interactive page, `benchmark:smoke` quickly
checks that every supported engine/backend integration works, and
`benchmark:compare` runs the complete reproducible comparison matrix. Automated
runs print case-by-case progress and write reports to the ignored local
`examples/benchmark/results/` directory. Each run records its commit, exact
browser version, machine characteristics, raw samples, and a commit-addressed
history entry. Chromium also reports JS heap use; all adapters report logical
benchmark texture count, while Kurot additionally reports its retained blur
framebuffer pool.

Release regression gates are deliberately machine-scoped. Set a stable
`BENCHMARK_MACHINE` name on a reference machine and approve the generated
`results/baseline-candidate.json` as
`examples/benchmark/baselines/<machine-name>.json`. A later
`benchmark:compare` automatically applies the baseline only when the machine
name and exact browser version match. Timing limits use both observed variance
and a 12% floor; a baseline row needs at least five samples before it can gate.

Visual regression is a local, on-demand check for renderer changes. The tests
cover Canvas 2D, WebGL 1, WebGL 2, and WebGL context restoration:

```bash
pnpm test:visual
```

After an intentional renderer change has been visually reviewed, regenerate the
golden images with `pnpm test:visual:update`. Failed comparisons retain expected,
actual, and diff images under the ignored local `test-results/` directory.

The golden scene explicitly uses middle-aligned text, matching Core 2.5.3.
It loads its bundled Chakra Petch bold font before layout, so glyph-block
placement does not depend on a system Arial substitute. The font and its SIL
Open Font License are in `examples/visual-regression/fonts/`. Text-alignment
tests separately check the default and explicit top/middle/bottom modes.
Baselines live in `examples/visual-regression/tests/snapshots/<platform>/`
because font rasterization and ink metrics can differ between operating systems
even with the same font file. `pnpm test:visual:update` updates only the current
platform's baselines. Review text-layout changes before updating snapshots and
keep the existing pixel thresholds.

Resource-lifetime soak tests repeatedly rebuild scenes, upload and dispose
textures, pressure blur framebuffer pools, force garbage collection, and restore
a lost WebGL context. The short release smoke is:

```bash
pnpm test:soak
```

Long evidence runs use the explicit `test:soak:30m`, `test:soak:2h`, and
`test:soak:overnight` commands. Reports are written under the ignored
`examples/benchmark/results/soak/` directory. Virtual-list renderer reuse is
owned by the UI package and is intentionally outside this core test suite.

The example index also links to a release device-matrix page. It captures
browser/display details, the reported GPU renderer, WebGL limits, completed
manual checks, and known exceptions as a portable JSON record. This supports
manual macOS, Windows, iOS, Android, integrated-GPU, and discrete-GPU release
coverage without treating one machine's result as evidence for another.
`pnpm test:device-matrix` smoke-tests the diagnostics and JSON export path; it
does not replace the manual checks on physical devices.

## License

MIT

## Resource manifests

Sheet subkeys are metadata objects. Image/frame grids use logical coordinates;
see the [resource format contract](https://github.com/kurot-engine/kurot/blob/main/packages/ui-document/docs/resource-nine-slice.md)
for validation, defaults and authoring rules.

## Bitmap fonts

[Core bitmap fonts](docs/bitmap-fonts.md) use the headless @kurot/bitmap-font
package for data and layout. Built-in `font` resources load the descriptor and
its image page; `BitmapText` draws cropped glyphs through WebGL batching or
Canvas using the same layout. Descriptor data is immutable, text borrows its
font, and direct construction owns the page unless `ownsTexture: false` is set.

Widths/heights are layout constraints; use scaleX/scaleY to resize the artwork.
Height admits complete lines, and explicit `multiline = false` keeps the first
hard-separated line unwrapped. `BitmapText.EMPTY_FACTOR` is deprecated in favor
of `font.data.spaceAdvance`. See the linked contracts before migrating custom
bitmap-text measurements.
UI BitmapLabel, document font references and CLI/runtime font adapters use
this contract; project resource ownership remains explicit.

Core 3.10.0 and UI 5.5.0 support [shared digit pages](docs/bitmap-fonts.md#shared-pages-for-dynamic-numbers)
on WebGL 1 and 2. Set `cacheDigits = true` on a native `Label` or `EffectLabel`
for a frequently changing number with stable styling. Each player shares pages
across matching controls and releases a page when its last user detaches.
Lazily creating a glyph view reuses the page upload until its source pixels
change. Canvas 2D keeps the original text renderer.

## Release resource versions

Core >= 2.7.0 within 2.x and CLI >= 3.8.1 within 3.x add automatic release
queries to local resource requests when output.versionedAssets is enabled. JS retains its content hash. Native
fetch/FontFace/Theme callers use `resolveResourceUrl`; Core transports call it
internally. See [resource URL resolution](docs/resource.md#url-resolution).
