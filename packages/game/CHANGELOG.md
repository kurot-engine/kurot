# Changelog

All notable changes to `@kurot/game` are documented here.

---

## 3.3.0 — 2026-12-17

- Read `clips` and `regions` directly from Kurot MovieClip descriptors. The new `MovieClipDataFactory.atlas` getter exposes the borrowed descriptor. The legacy `mcDataSet` view is created on first access.
- Export native MovieClip types and `DefaultMovieClipTextureParser`. Existing parser imports, legacy `mc/res` data and the Core peer dependency remain supported.

## 3.2.0 — 2026-12-07

- Add MovieClipDataFactory.loadAtlas for single-page and multi-page animation sets with optional GPU variants, per-page PNG fallback, cancellation and explicit release. The base Core peer stays compatible. The native GPU loader requires Core 3.7 or later.

## 3.1.0 — 2026-12-07

- Add MovieClipAtlas and MovieClipDataFactory.fromPages/loadPages. Validate page references, load all textures before playback and release partial acquisitions on failure. Legacy MovieClip construction and the Core peer range remain unchanged.

## 3.0.1 — 2026-11-08

Published on npm. The downloaded archive matches the tested candidate byte for byte and the registry SHA-512 integrity.

- URLLoader transfers ownership of a completed Sound before dispatching COMPLETE. Closing or reusing the loader still cancels an unfinished sound, but no longer invalidates a previously delivered one.
- Clarify native ScrollView and URL loader behavior and retain MovieClip exporter contracts and named parser APIs.

## 3.0.0 — 2026-11-06

Published; exact version and npm latest verified on 2026-11-06. Downloaded
archive SHA-512 integrity passes (653 files). Runtime JS and declarations
match the tested preparation after removing comments. Source wording, metadata
and generated documentation cleanup remains unreleased for a later patch.

### Breaking

- Remove Tween.call's receiver argument; the optional argument array is now the
  second parameter. Remove TweenOptions.onChangeObj/onLoopCompleteObj and their
  stored receivers. Callbacks run unbound, without a fallback to the tween target.
- Preserve forward-only call steps, seeking/yoyo behavior, update/loop arguments,
  exceptions and lifecycle ownership. Follow Core's callback-only ticker API in
  the shared Tween driver and ParticleSystem.
- Add runtime and strict compiler regressions for argument arrays, caller-bound
  callbacks, update/loop receivers and rejected removed options/signatures.
  Require Core ^3.0.0; Sprite/MovieClip/ScrollView behavior stays unchanged.

- Verification: package build and all 85 unit tests pass against matching
  prepared dependencies. Source/packed declaration and browser integration are
  recorded in the repository CHANGELOG.

### Documentation

- Record 2.0.1 publication and correct installation/docs-distribution status.
  Runtime, public signatures and dependency requirements remain unchanged.



## [2.0.1] — 2026-10-18

Published; verified on npm on 2026-10-18, including latest, tarball integrity
and bundled API references matching the tested commit. Documentation-only patch
over 2.0.0.

### Documentation

- Clarify Tween option defaults, MovieClip frame/timing validation, cached-data
  ownership, ScrollView lifecycle and particle/loader cleanup in source JSDoc.
  Keep all runtime behavior, public declarations and exports unchanged.
- Add generated public API references, capability/symbol/member indexes,
  explicit coverage reports and strict-compiled JSDoc examples. Fill in
  Tween timing/cancellation, particle ownership and standalone example imports without changing
  executable code, public signatures or SDK dependencies.
- Include public `docs/` in future package artifacts and link usage, architecture
  and contributor context from README. Published 2.0.0 lacks the docs directory.
- Runtime implementations, signatures and exports are unchanged.

### Compatibility

- The Core peer remains ^2.0.0 and the development declaration/lock remain
  unchanged. This documentation patch does not require Core 2.5.5 or UI.
- Game consumers may update their installation after publication to read docs
  from the package; existing compatible games require no code migration. No
  dependent SDK, application, example or template is upgraded here.

## [2.0.0] — 2026-10-03

### Breaking

- Require `@kurot/core@^2.0.0` in peer and development dependencies.
  Applications must upgrade Core and convert string-valued sheet `subkeys`
  to metadata maps by refreshing legacy sheets in Kurot Editor.
  Game APIs retain their existing contracts.

### Tests

- Built and ran the game suite against the local Core 2.0.0 source.

## [1.0.6] — 2026-08-10

### Added

- **MovieClipDataFactory: pluggable `textureParser`** — frame texture creation is now delegated to a `MovieClipTextureParser` strategy (default `EgretMovieClipTextureParser`), letting projects replace the Egret coordinate conversion without subclassing the factory. Exported as `EgretMovieClipTextureParser`, `MovieClipTextureParser`, and `MovieClipTextureSource`.

### Changed

- `@kurot/core` moved to `peerDependencies` — prevents duplicate core instances in projects using both packages.

### Tests

- `test/MovieClipDataFactory.test.ts`: 1 case (custom texture parser).

---

## [1.0.4] — 2026-08-06

### Fixed

- **ScrollView: lazy bounds refresh + per-axis scroll policy** — `scrollRight`/`scrollBottom`/`getMaxScrollLeft`/`getMaxScrollTop` now call `_updateScrollBounds()` on read, so bounds are always current even after content size changes without an explicit layout pass. `AUTO` policy now correctly disables scrolling on axes where the content fits within the viewport (`_canScrollHorizontally`/`_canScrollVertically`), and resets the scroll position to zero when content shrinks to fit. Inertia velocity is converted from pixels/ms to pixels/frame.
- **ScrollView: touch tracking survives removal mid-gesture** — uses `_touchStage` (captured at touch-begin) instead of `this.stage` for listener detachment, so stage listeners are always cleaned up even if the view is removed from the display list during a gesture. `_cancelTouch()` centralises touch state reset.
- **ParticleSystem: emissionRate validation** — `emissionRate` is now a getter/setter, rejecting `NaN`, `Infinity`, and negative values at construction and on assignment.

### Dependencies

- `@kurot/core`: `^1.0.5` → `^1.0.7`

### Tests

- `test/ScrollView.test.ts` — new (4 cases).
- `test/ParticleSystem.test.ts` — new (3 cases).

- **MovieClip texture conversion strategy** — `MovieClipDataFactory` now uses an injectable `MovieClipTextureParser`. The default `EgretMovieClipTextureParser` treats Egret frame `x`/`y` values as registration-point-relative drawing offsets and preserves cropped bitmap dimensions, preventing negative offsets from compressing MovieClip frames. Projects can inject a different parser for other exporter conventions.

## [1.0.4] — 2026-08-06

### Fixed

- **ScrollView: lazy bounds refresh + per-axis scroll policy** — `scrollRight`/`scrollBottom`/`getMaxScrollLeft`/`getMaxScrollTop` now call `_updateScrollBounds()` on read, so bounds are always current even after content size changes without an explicit layout pass. `AUTO` policy now correctly disables scrolling on axes where the content fits within the viewport (`_canScrollHorizontally`/`_canScrollVertically`), and resets the scroll position to zero when content shrinks to fit. Inertia velocity is converted from pixels/ms to pixels/frame.
- **ScrollView: touch tracking survives removal mid-gesture** — uses `_touchStage` (captured at touch-begin) instead of `this.stage` for listener detachment, so stage listeners are always cleaned up even if the view is removed from the display list during a gesture. `_cancelTouch()` centralises touch state reset.
- **ParticleSystem: emissionRate validation** — `emissionRate` is now a getter/setter, rejecting `NaN`, `Infinity`, and negative values at construction and on assignment.

### Dependencies

- `@kurot/core`: `^1.0.5` → `^1.0.7`

### Tests

- `test/ScrollView.test.ts` — new (4 cases).
- `test/ParticleSystem.test.ts` — new (3 cases).

---

## [1.0.1] — 2026-07-27

Type-safe event listeners, mirroring the `EventMap` work shipped in `@kurot/core` 1.0.2. The game package's own event sources now declare typed event maps so listeners receive the concrete `Event` subclass without manual `as` casts. No public API shape changes — existing `(e: Event) => void` callers keep working via the inherited fallback overload.

### Added

- **URLLoader**: `URLLoaderEvents` interface mapping `Event.COMPLETE → Event`, `IOErrorEvent.IO_ERROR → IOErrorEvent`, `ProgressEvent.PROGRESS → ProgressEvent`. `URLLoader` is now `extends EventDispatcher<URLLoaderEvents>`, so `loader.addEventListener(ProgressEvent.PROGRESS, e => e.bytesLoaded)` infers `e` as `ProgressEvent`.

### Changed

- **ScrollView**: the three private touch handlers (`_handleTouchBegin` / `_handleTouchMove` / `_handleTouchEnd`) now take `(e: TouchEvent)` directly instead of `(e: Event) + const touch = e as TouchEvent`. `ScrollView` inherits `DisplayObjectEvents` from core's `DisplayObject` (via `Sprite`), which already maps `TOUCH_BEGIN/MOVE/END/CANCEL → TouchEvent`, so the cast removal is a pure type-level win — no runtime change. This clears the last `as XxxEvent` cast in the game package.
- **URLLoader**: `_handleProgress` now takes `(e: ProgressEvent)` directly; the `e as ProgressEvent` cast is gone.

### Build

- **package.json**: Bumped `@kurot/core` dependency from `^1.0.1` to `^1.0.3`. Required because the typed event maps (`DisplayObjectEvents`, `EventMap` generic on `EventDispatcher`) were introduced in core 1.0.2, and core 1.0.3 carries the `TextField` width/height getter fix.

---

## [1.0.0] — 2026-07-26

First stable release. From this version forward the public API surface (exports from `src/index.ts`) is committed to backward-compatible evolution per semver. This release aligns `@kurot/game` with `@kurot/core` 1.0 and locks the core peer dependency to `^1.0.1`.

### Fixed

- **URLLoader**: `close()` now removes the `COMPLETE` / `IO_ERROR` / `PROGRESS` listeners from the underlying `HttpRequest` before aborting it. Previously only `_imageLoader` and `_sound` were fully cleaned up; `_xhr` was only aborted and dereferenced, leaving listeners attached until the next `load()` call or GC. The three loader paths now share the same remove → close → dereference pattern.

### Build

- **package.json**: Added a `prepublishOnly` hook (`npm run clean && npm run build`) so `npm publish` always ships a freshly built `dist/`. `dist/` is gitignored, so without this hook publishing from a fresh clone or CI would emit an empty package.
- **package.json**: Filled in `author` (`Kelvin <kyia.x52@gmail.com>`) and dropped the redundant `exports.`.require` entry — the package is ESM-only, matching core 1.0.

### Notes

- This release consolidates the work shipped across 0.1.2 → 0.3.4 into a single first stable version. The 0.3.x line introduced the major features that define the 1.0 API surface:
  - **Tween** (`0.3.0`+): `repeat` / `yoyo` cycles, thenable completion (`await Tween.get(...)`), bezier solver refactor, `onChange` / `onLoopComplete` callbacks, `setPosition()` seeking, and global `pauseAll` / `resumeAll` / `removeAllTweens` controls. Pooling was refactored so finished tweens return to a pool and the global ticker registers/unregisters automatically based on active tween count.
  - **MovieClip** (`0.3.2`): refactored to **external frame scheduling** — `MovieClip` no longer owns a ticker or measures elapsed time; the game loop calls `advanceFrame()` for each logical animation frame. This keeps the engine's animation clock centralized and makes frame stepping explicit.
  - **URLLoader** (`0.3.3`+): `URLVariables` support for both GET (appended as query string) and POST (sent as form-encoded body with automatic `Content-Type` header when none is set). `close()` now aborts in-flight `HttpRequest` / `ImageLoader` / `Sound` uniformly.
- No breaking changes are introduced by 1.0.0 itself beyond the version bump. The 0.3.x API is preserved as-is; 1.0 marks the stability commitment, not a behavioural change.
- An internal code review found no A-class issues. Three B-class improvements were noted; only B1 (URLLoader listener cleanup) was applied for this release. The other two (Tween per-frame snapshot allocation and ScrollView operator-precedence readability) were accepted as-is.

---

## Pre-1.0 versions

The 0.1.x – 0.3.x releases were developed without a changelog. The feature highlights above summarise what the 1.0 API surface inherited from them. Consult `git log` for the detailed history of those releases.

---

## Template for future releases

```
## [x.y.z] — YYYY-MM-DD

### Added
- ...

### Changed
- ...

### Fixed
- ...

### Removed
- ...
```
