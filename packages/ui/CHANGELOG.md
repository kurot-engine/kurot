# Changelog

All notable changes to `@kurot/ui` are documented here.

---

## 5.5.0 — 2026-12-19

[Published on npm](https://www.npmjs.com/package/@kurot/ui/v/5.5.0).
A clean build of [`1116e1ec2`](https://github.com/kurot-engine/kurot/commit/1116e1ec26a3e344f2f64cf899592fd5aca6261e)
reproduced the archive byte for byte. The registry recorded the preceding
commit `3f17c3748` as `gitHead`.

- Add [`Label.cacheDigits` and `EffectLabel.cacheDigits`](docs/digit-cache.md)
  for frequently changing single-line numbers. TypeScript opt-in defaults to
  false. Core 3.10.0 and later share glyph pages by style and density on
  WebGL 1 and 2. Changing the value can reuse an existing page without
  repainting the full string or uploading another texture.
- Preserve measurement, fitting and text events. Canvas, earlier supported
  Core versions, changing styles and unsupported strings use the original
  paint path. The Core peer stays `^3.2.1`. No skin or KUI changes are required.

## 5.4.0 — 2026-12-18

- Add [EffectLabel](docs/effect-label.md) and `EffectColorStop` for single-line
  gradient fills, outline, depth, glow, numeric font weight and tracking.
  Use `Stage.renderScale` on Core 3.7.1 or later and a 1× raster on older
  supported hosts. Keep the Core `^3.2.1` peer and existing text controls.
- Support KUI through ui-document 0.16 with CLI 5.5 or ui-runtime 0.15.
  Compare compiled skins and runtime appearances with native instances on Canvas
  2D, WebGL 1 and WebGL 2 at three raster densities.

## 5.3.0 — 2026-11-11

[Published on npm](https://www.npmjs.com/package/@kurot/ui/v/5.3.0). The archive passed SHA-512
verification and matched the [rebuilt package](../../CHANGELOG.md#2026-12-18--verify-sdk-publication-records)
byte for byte.

- Prefer normal Unicode word boundaries when `multiline`, `wordWrap` and
  `textFit="shrink"` are enabled together. Search for the largest fitting size
  before accepting emergency word breaks at `minFontSize`; report remaining
  overflow from the final fallback layout. Requires Core >= 3.6.0's optional
  `ILineElement.hasEmergencyBreak` metadata; older supported Core hosts retain
  legacy fitting. Other wrapping/fitting modes and authored sizes are unchanged.
- Add opt-in `RichLabel.outlineLayout = 'reserve-space'` to share Label's
  outline-safe content frame for measurement, wrapping and painting. Resolve
  effective per-run styles without changing authored flows or mixed-size rows.
- Preserve the render-only default. `RichLabel.defaultOutlineLayout` selects
  subsequent instances; UIContext can override construction policy and each
  instance can override its own. Existing instances do not change when startup
  settings change. The outline policy leaves Label fitting and input/bitmap text
  behavior unchanged.

## 5.2.3 — 2026-11-11

The published [npm package](https://www.npmjs.com/package/@kurot/ui/v/5.2.3)
was marked `latest` on 2026-11-11. All 5,722 archived files match the tested local package
byte for byte; downloaded SHA-512 and SHA-1 match the registry. npm `gitHead`
still points to the preceding commit, so artifact comparison establishes the
matching implementation. See the [publication record](../../CHANGELOG.md#2026-11-11--ui-523-published-and-verified).

- Keep ProgressBar animation displays and targets within changed bounds. Retarget
  rapid assignments from the current display, stop stale animations for immediate
  updates, handle zero ranges and finish at the exact fractional endpoint.
- Format default animation labels using authored value/range precision instead
  of raw interpolation tails. Numeric values, custom labelFunction callbacks and
  label-method overrides retain full precision. Public value reads continue to
  follow the display; skins and existing change-event behavior remain unchanged.

Core peer remains `^3.2.1`; this patch requires no KUI or dependent SDK migration.

## 5.2.2 — 2026-11-10

[Published on npm](https://www.npmjs.com/package/@kurot/ui/v/5.2.2).

- Fix Label and RichLabel automatic width after long → short → long content
  changes in an automatic Group with paired edge constraints. Separate preferred
  width from allocated bounds and consume layout reflow constraints per
  measurement. Content with unchanged natural dimensions still reflows at the
  parent's current width; relaxing parent maximums restores the preferred width.
- Automatic Label width with maxWidth and shrink expands before fitting and
  restores the authored font size for shorter text. Parent width/height limits,
  minimum-size overflow, wrapping, outline insets and clipping retain their
  existing behavior. Core text policies and public component APIs are unchanged.

Validation: all nine SDK builds and 2,626 tests pass, including 641 UI tests.
The 49 UI Chromium cases pass across Canvas and WebGL 1/2; automatic text
round trips restore identical pixels and repeated validation adds no measurement
work. All 91 ui-runtime tests also pass against the local Core/UI source.
The original width reproduction passes against the built UI and Core 3.3.0
without resetting a private constraint. Both packed CLI templates build in
development and release modes; all 22 API examples compile against built and
packed declarations.

## 5.2.1 — 2026-11-09

[Published on npm](https://www.npmjs.com/package/@kurot/ui/v/5.2.1).

- Resolve unknown nonempty Skin state requests to the first declared state
  before removing overrides. If the effective state is unchanged, keep its
  children attached with the same identity, order and visibility. Sparse
  ItemRenderer skins can remain visible and tappable through presses and
  repeated selection. Empty-state reset, stateless skins, declared custom and
  selected states, and scrolling cancellation retain their existing contracts.

Validation: UI build, 622 unit tests and 46 Chromium cases pass. Native mouse
presses in Canvas/WebGL 1/2 retain both content pixels and the hit target, with
no detach/reattach events and one core tap plus one List item tap per click.
The original sparse-skin reproduction passes against the compiled UI and Core
3.3.0 without its simulated fallback. All 22 API examples compile against built
and packed declarations. The 91 ui-runtime tests pass with both its accepted
Core/UI 3.0.0/5.0.0 lock and the local Core/UI source; test fixtures explicitly
reset the base appearance and supply complete Canvas text metrics.

## 5.2.0 — 2026-11-09

The published [npm package](https://www.npmjs.com/package/@kurot/ui/v/5.2.0)
matches the tested archive byte for byte, including SHA-512 integrity. Its
`gitHead` and annotated release tag identify the same source. See the
[publication record](../../CHANGELOG.md#2026-11-09--core-330-ui-520-and-cli-512-published-and-verified)
for the integrity and commit.

- Include the [Scroller gesture fix](#515--2026-11-09) prepared for 5.1.5.
- DefaultAssetAdapter uses Core's Resource cache for named images, sheet frames
  and URLs. Cached textures return synchronously, including when a List rebuilds
  its rows; failures complete once with undefined. The adapter accepts a scoped
  Resource. Custom adapters and Image's protection against stale replies remain
  unchanged. Full frame and group sharing requires Core >= 3.3.0; the supported Core
  peer stays at ^3.2.1 with basic loading on older versions.

## 5.1.5 — 2026-11-09

The Scroller fix first shipped in [UI 5.2.0](#520--2026-11-09).
There is no separate 5.1.5 release on npm.

- Scrolling preserves the original bubbling `TOUCH_END`, so outer gesture
  listeners can finish once per finger. Scrolling cancels row and button
  activation and suppresses the following tap without affecting other fingers.
  Nested Scrollers claim a drag once, according to the scrolling axis.
  Starting a new drag during a rebound closes the previous scroll's
  `CHANGE_START` / `CHANGE_END` pair first.
- Custom controls that activate on release should check
  `!event.isDefaultPrevented()` before performing the action, and always clean
  up the gesture. This change requires no skin migration or Core update;
  the Core peer stays at `^3.2.1`.

## 5.1.4 — 2026-11-09

[Published on npm](https://www.npmjs.com/package/@kurot/ui/v/5.1.4).

- A List tap follows the pressed renderer and data item even if its skin
  changes the hit child before release. A drag intercepted by a Scroller,
  a release outside the row, or recycling the row does not select an item.
  A completed tap on an already selected row still emits one `itemTap`.
- Pressing a selected ItemRenderer again keeps its `down` appearance when
  the skin omits `downAndSelected`. Disabling the selected item uses
  `disabledAndSelected` when declared, otherwise `disabled`.
- Core's global `TOUCH_TAP` matching and the Core peer (`^3.2.1`) are
  unchanged. Existing row skins do not need migration.

## 5.1.3 — 2026-11-09

[Published on npm](https://www.npmjs.com/package/@kurot/ui/v/5.1.3).

- A tapped RadioButton now returns to its `up` skin when another radio is
  selected or the group's selection is cleared. This works with both basic
  skins and skins that define `AndSelected` states. A press still in progress
  keeps its `down` state until release or cancellation.
- No public API, skin migration or dependency change. The Core peer remains
  `^3.2.1`.

## 5.1.2 — 2026-11-08

Published; exact version, npm latest and Core ^3.2.1 peer verified on 2026-11-08.
Registry archive integrity is verified during consumer installation. Public
signatures and stable font-frame baselines remain unchanged.

### Fixed

- Reserve the outline radius plus 2 logical pixels per vertical side of Label,
  instead of twice the radius plus 2. A 29px font frame with stroke=2 now measures
  37px rather than 41px. Keep the stable font frame and reserve the vertical
  allowance only once around the complete multiline block.
- Keep horizontal outline/overhang protection separate and add a font-relative
  italic guard. Measurement, fitting and painting use the same insets; the guard
  uses authored size so shrinking or retyping cannot move the content origin.
  Retain exact Scroller clipping and native input/RichLabel/BitmapLabel behavior.

### Dependencies

- Keep Core peer ^3.2.1 and the compatible development range ^3.2.0. Recommend
  Core 3.2.2 alongside this patch for render-only ink retention and mixed-size
  scrolling; those corrections add no required API or peer-minimum change.
- Release checks used the existing Core 3.2.1 development lock and also
  exercised the local Core 3.2.2 source.

Validation: UI build and all 586 unit tests pass. All 36 targeted browser cases
pass on macOS with Chromium/WebKit, Canvas/WebGL 1/2 and 1x/2x rendering. Checks
cover 31 languages, italic overhang, 12–96px sizes, fractional/thick outlines,
automatic/fixed/maximum bounds, fitting, scrolling, wrapping and retyped text.
No boundary ink is lost in the outline checks; interior clip-compositing AA
rounding is allowed up to 2/255. Final verification also uses the prepared
Core ink-retention correction, without changing logical font frames or baselines.
An Editor background WKWebView probe using built Core/UI passes 192 native
pixel comparisons and measures the 24px Barlow/stroke=2 case at 37px.

Release verification — 2026-11-08: build against registry Core 3.2.1 and all
586 UI unit tests against local Core 3.2.2 pass. Generated API references match
5.1.2 with no missing symbols or members; all 22 shared API examples compile
against built and source-free packed declarations, including paired Core 3.2.2.

## 5.1.1 — 2026-11-07

Published; exact version and npm latest verified on 2026-11-07. Downloaded
archive SHA-512/SHA-1 integrity passes; all 5,720 files and the archive bytes
match the tested release preparation. Repository publication markers are updated
after verification; immutable npm archives retain their original preparation wording.

### Fixed

- Use Core's stable font-frame height consistently for Label automatic sizing
  and textFit. Keep fixed outline insets and authored size restoration; remove
  content-dependent glyph-height measurement and its cache.
- Regress 31 languages with real, subsetted fonts: automatic/fixed frames,
  accent changes, wrapping, clear/retype, fitting recovery and Scroller edges.
  Retain input/bitmap contracts and RichLabel's native dynamic measurement.
- Compare Label/RichLabel pixels for all 31 languages and three vertical
  alignments, with/without outlines. Check mixed fonts, sizes, colors, bold/italic
  runs, automatic/fixed rich-text height and repeated rendered typewriter output.

### Dependencies

- Require Core ^3.2.1 for stable dynamic font-frame measurement. Core 3.2.1
  was published before UI 5.1.1. The published development range ^3.2.0 accepts
  3.2.1 and is not installed as a consumer runtime dependency. After publication,
  update the checkout's development lock/installation to registry Core 3.2.1;
  no runtime output, dependent SDK version or repeat publication is required.
- No other SDK, template or application version is bumped for this patch.

Validation: clean build, 578 unit tests and 60 source-free packed browser cases
pass against Core 3.2.1, including 31 languages and native Label/RichLabel pixels.
Browser checks use Chromium/WebKit on macOS, Canvas/WebGL 1/2 and 1x/2x targets.
Packed declarations pass all 22 shared API examples. Browser guards confirm one
shared packed Core instance with runtime engineVersion 3.2.1.

## 5.1.0 — 2026-11-07

Published; exact version and npm latest verified on 2026-11-07. Downloaded
archive SHA-512/SHA-1 integrity passes; all 5,720 files match the tested release
preparation byte-for-byte. Repository publication markers are updated after
verification; the immutable npm archive retains its original preparation markers.

### Added

- Add code-created Backdrop: one Core BackdropBlur with standard UI dimensions,
  constraints, percent/center allocation and inherited display transforms.
  Four zero edges fill a UILayer/BasicLayout and follow logical Stage resize.
- Keep no intrinsic preferred size, default Theme/UIContext Skin, resize/ticker
  callback or per-node capture resource. Default hit testing passes through;
  explicitly enabling touchEnabled opts into the validated local bounds.
- Forward blurX/blurY/quality/resolution to Core. Preserve ordered stacking,
  alpha, clipping, cache errors and Canvas approximation/fallback semantics.
  No KUI/catalog/CLI/runtime or application integration is included.

### Dependencies

- Require Core ^3.2.0 for the new imported BackdropBlur API; adopt its verified
  published artifact in the UI development lock. Published UI 5.0.0 retains
  Core ^3.0.0 and does not include Backdrop.
- Existing ui-runtime ^5.0.0 peers accept UI 5.1.0; no dependent SDK release is
  required. Consumers adopting UI 5.1 need Core >=3.2.0 within 3.x. Keep existing
  example/application locks until explicitly selected for adoption. CLI's game
  starter already selects UI latest and needs no CLI/template release.

### Validation — 2026-11-07

- Build and all 481 unit tests pass, including nine Backdrop layout, input,
  theme bypass, parameter and lifecycle cases. All 30 browser cases pass against
  registry Core 3.2.0: nine Backdrop cases across Canvas/WebGL 1/WebGL 2 and
  1×/2×/3× device/output density, plus 21 existing UI regressions.
- Pixel checks cover dynamic background, sharp foreground, world alpha,
  multiple modals, clipping, transformations, resize, removal/reinsertion and
  recovery after a rejected texture cache. Input remains application-owned.
- Benchmark production build and strict compilation of the new test fixtures
  pass. Generated API coverage has zero missing references; all 22 Core/Game/UI
  examples compile against built and source-free packed declarations.
- The prepared UI 5.1.0 archive passes all nine Backdrop browser cases again,
  with 55 pixel/layout/input/lifecycle assertions per case, one shared packed
  Core 3.2.0 and no checkout implementation source loaded. Packed version,
  required peer and generated API versions match the release manifest.
- After publication, downloaded npm UI 5.1.0 and Core 3.2.0 pass the same nine
  browser cases and all 22 strict API examples, sharing one source-free Core.

### Documentation

- Present the package as Kurot's native UI, including KUI skins, typed
  collections, layout, binding and states. Replace EUI compatibility positioning
  in metadata, keywords, guides and API comments with native contracts.

## 5.0.0 — 2026-11-06

Published; exact version and npm latest verified on 2026-11-06. Downloaded
archive SHA-512 integrity passes (5,588 files). Runtime JS and declarations
match the tested preparation after removing comments. The immutable archive
retains its original descriptions/comments; native wording cleanup is included
in the 5.1.0 release above.

### Breaking

- Remove callback receiver arguments from Animation, Watcher construction/watch/
  setHandler and Binding.bindHandler. Watcher's optional next link is now its
  third constructor argument. Initial and later notifications run unbound.
- Follow Core's callback-only ticker API. Keep TouchScroll's update callback as
  a stable arrow member so throw/bounce animations retain their owning instance.
- Add runtime and strict compiler coverage for unbound callbacks, downstream
  Watchers, handler replacement, unwatch, animation completion/stop and bounce.
  Existing Skin factory and EventDispatcher receiver contracts are unchanged.
- Require Core ^3.0.0 for its callback-only ticker contract. Keep existing
  list generics, Skin part binding and KUI semantics unchanged.

- Verification: package build and all 472 unit tests pass against matching
  prepared dependencies. Source/packed declaration and browser integration are
  recorded in the repository CHANGELOG.



## 4.2.0 — 2026-11-06

Published; exact version and npm latest verified on 2026-11-06. Downloaded
archive SHA-512 integrity passes; all 5,587 files and the compressed archive
are byte-identical to the tested release artifact.

### Added

- Add unknown-defaulted item generics across collections, data groups, lists,
  TabBar/ComboBox and collection/item-tap event payloads. Infer ArrayCollection
  elements from supplied arrays while preserving unknown for an untyped empty
  collection. Keep ItemRenderer's existing TSkin argument first, data second.
- Preserve null data and type sparse/missing reads, mutation results, empty
  selection and uninitialized renderer/event data with undefined. Refine native
  listener declarations without replacing runtime event methods.
- Add strict positive/negative compiler fixtures and runtime regressions for
  nullable data, mutations, virtual reuse, selection, cancellation and events.
  No Core/resource/KUI-format change or application migration is included.

### Compatibility and verification

- Generic arguments default to unknown; ItemRenderer retains TSkin first.
  Typed list Skin fields require CLI >= 4.1.1 within 4.x. Core peer remains
  ^2.5.2; no other SDK release or consumer dependency update is required.
- UI build and all 465 tests pass. Strict source and packed-declaration consumers
  cover inference, nullable values, legacy Skin arguments and invalid data.
  Existing runtime JS ASTs match all 88 published modules after comment removal.

## 4.1.0 — 2026-11-05

Published; exact version and npm latest verified on 2026-11-05. Downloaded
archive SHA-512 and package manifest match the tested release artifact.

### Added

- Expose RichLabel component fontFamily, size, textColor, stroke, strokeColor,
  bold and italic. Omitted run fields use the component; explicit values,
  including false/zero and values equal to current defaults, remain local.
- Keep raw textFlow snapshots independent of typography. Replacing/clearing
  content retains component settings. Changed setters notify only their own
  property; metric changes invalidate wrapping/automatic-height caches.
- Preserve construction defaults, UIContext fonts, continuous wrapping and
  render-only outline padding. RichLabel remains independent of Label without
  plain text, presets, shrinking or a baseStyle object.

### Compatibility and verification

- Core peer remains ^2.5.2. KUI attributes use document 0.14 / CLI 4.1;
  semantic materialization uses runtime 0.11. Existing applications retain their
  installations until they deliberately adopt the feature.
- Native tests and browser checks cover local overrides, zero/false values,
  snapshot ownership, assignment order, content replacement, state restoration,
  measurement caching and Canvas/WebGL rendering.

## [4.0.0] — 2026-11-04

Published; exact version, npm latest and downloaded archive SHA-512 integrity
verified on 2026-11-04. All 5572 archived files match the locally prepared release.

### Breaking

- Bind every named Skin part directly to its Component host before onSkinReady.
  Views declare their types and use this.btnClose; framework skinParts enumeration
  remains available. No binding mode, decorator or per-view copy helper is needed.
- Reject parts that overwrite host methods, arbitrary accessors, initialized
  business fields or non-writable targets. Native controls explicitly validate
  their slots; malformed native part types now fail instead of being ignored.
- Keep old fields available throughout onSkinRemoved, then release only installed
  references still owned by the skin. A new skin clears omitted parts. Application
  reassignment is preserved and conflicts with a later binding of the same name.

### Implementation

- Centralize preflight, data-field ownership and native setter binding in Component.
  Preserve Slider touch setters, Panel title propagation, input state and existing
  native event/listener setup. Stage removal retains the attached skin and fields.
- Validate candidates before committing skinName or detaching the old skin.
  Recheck business-field changes made during cleanup. Existing KUI, Skin factories,
  resource formats and Core APIs are unchanged.
- Update current authoring, ScoreHUD, context and architecture guides for declare
  fields and direct view access. View-specific helpers receive their concrete view.

### Compatibility

- Keep Core peer/dev ^2.5.2 and its existing 2.5.3 development lock. CLI 4 supplies
  build-time declaration validation; the UI runtime itself uses existing Skin metadata.
- ui-runtime 0.10.0's UI ^3.4.0 peer excludes UI 4. Its adoption requires separate
  validation and release; this preparation changes only UI and CLI packages.
- Existing application UI 3 ranges/pins require explicit adoption of this major.
  Templates, CLI starters and engine example dependencies are deferred to publication.

### Verification

- Build and all 442 tests pass across 45 files. The 24 new cases cover field
  binding, conflicts, replacement, inherited construction, native setters,
  cleanup-hook access, cached title ordering and reassigned native parts.
  The new test files also pass strict declaration checking.
- Generated API checks pass with 92 exports, 5016 members and zero missing
  entries. All 19 Core/Game/UI examples compile against built and source-free
  packed declarations.
- Packed UI 4 / CLI 4 with downloaded, integrity-verified Core 2.8.0 pass strict
  development/release builds and complete declaration checks without SDK source.
  Module and global Theme modes both pass browser clicks, Slider dragging,
  base-constructor binding, skin replacement/listener cleanup and field release.

## [3.7.1] — 2026-11-02

Published; exact version, npm latest and downloaded archive SHA-512 integrity
verified on 2026-11-02. All 5542 archived files match the locally prepared release,
including the UILayer resize and listener-lifecycle fixes.

### Fixed

- Keep UILayer's resize callback bound to its own instance so logical viewport
  changes resize the layer and its child layout instead of writing Stage bounds.
- Retain the subscribed Stage for listener cleanup after removal, including
  ancestor removal, repeated attachment, stage changes and multiple UI roots.

### Tests

- Add eight UILayer regressions covering initial sizing, growing/shrinking
  viewports, percentage/centered child layout and Stage listener ownership.

### Compatibility

- Core peer/dev requirements remain ^2.5.2 with the existing registry 2.5.3 lock.
  Public APIs, KUI/resource formats and all dependency ranges are unchanged.
- ui-runtime's existing UI ^3.4.0 accepts this patch and needs no release or
  peer update. Consumer installation/lock adoption is optional; exact UI pins
  need an explicit update to adopt the fix. Application dependencies stay unchanged.

### Verification

- Clean build and all 418 unit tests pass (43 files) with the unchanged registry
  Core 2.5.3 development lock. Seven new regressions fail before the fix; all
  eight UILayer cases pass after it. Strict test declaration checking also passes.
- Generated API references match 3.7.1 with 92 exports, 4991 members and zero
  missing entries. All 19 Core/Game/UI API examples compile against built and
  source-free packed declarations.
- Packed UI 3.7.1 with Core 2.8.0 passes resize/child-layout, Stage-bound
  preservation, removal and stage-change checks without implementation source.
- After publication, all eight regressions also pass against downloaded npm
  UI 3.7.1 / Core 2.8.0 public entry points. All 19 API examples and the
  regression fixture pass strict declaration checks with skipLibCheck=false.

## [3.7.0] — 2026-11-01

Published; exact version, npm latest and downloaded archive SHA-512 integrity
verified on 2026-11-01. All 5542 archived files match the locally prepared release,
including the Image request-revision and BitmapLabel late-error fixes.

### Added

- Add opt-in UIContext for local Skin/default/asset resolution and UI fonts;
  propagate context through factories and delayed DataGroup renderers, with
  disposal guards for late Image and bitmap-font results. Global mode remains.
- Export UIContext, UIContextOptions, SkinFactory and getUIContext. Document
  synchronous construction scope, borrowed providers and explicit teardown.

### Fixed

- Reject obsolete Image replies with a source-assignment revision, including
  A-to-B-to-A changes before property validation. Late replies cannot replace or
  clear the current texture or emit an extra COMPLETE; asset ownership stays
  with the provider.
- Apply the same request/context validity check to BitmapLabel success and error
  callbacks. A disposed UIContext suppresses late IO_ERROR as well as COMPLETE,
  including disposal between font validation and queued error reporting.
- Migrate automatic RadioButton groups immediately on late context binding and
  subtree insertion, including plain Core containers. Remove previous global
  membership while preserving selected state, nested captured owners, explicit
  groups and explicit opt-out. Binding notifications use weak node observations.
- Resolve automatic groups before add-to-stage initialization, so child creation
  and CREATION_COMPLETE callbacks see the destination group, including inherited
  context changes through a plain Core ancestor.
- Scope named RadioButton groups to UIContext so equal names cannot share
  selection across games or retain a disposed game's UI/resource owner.

### Compatibility

- Core peer/dev requirements remain ^2.5.2 with the existing registry 2.5.3 lock.
  UIContext uses existing Core APIs and does not require Core 2.8.0. The latter
  is needed only when an application adopts ImageBitmap sources.
- Compiled local factories need CLI >= 3.9.0 within 3.x and module registration;
  authored Skin instances/constructors and default global applications remain.
  ui-runtime's existing UI ^3.4.0 already accepts 3.7.0; unchanged SDKs require
  no dependent release or lock adoption. No application dependencies are changed.

### Verification

- Clean build and all 410 unit tests pass (42 files) with the unchanged registry
  Core 2.5.3 lock, including late binding, plain Core ancestors, creation-complete
  ordering, captured owners and explicit radio groups.
- Add 24 asynchronous Image/BitmapLabel regressions covering same-name request
  races, changes before property commit, direct/cleared sources, active/disposed
  contexts, wrong font types, success/error events and unscoped providers. The
  original external reproducer also passes all three cases after these fixes.
- After publication, all 24 regressions also pass against the downloaded npm
  Core 2.8.0 / UI 3.7.0 public entry points without implementation source.
- Packed UI 3.7.0 / CLI 3.9.0 integration passes strict development/release
  compilation with Core 2.8.0. Native execution verifies same-name local/default/
  nested skins, fonts, radio isolation, disposal and existing global Theme loading.
- The exact registry Core 2.5.2 peer minimum passes source-free packed UI runtime
  and full declaration checks; the ^2.5.2 peer remains justified. Unchanged
  ui-runtime 0.10.0 materializes native UI using the shared packed Core/UI.
- API references match 3.7.0 with 92 exports, 4991 members and zero missing
  entries. All 19 Core/Game/UI API examples compile against built and source-free
  packed declarations; the complete CLI loader also passes skipLibCheck=false.

## [3.6.2] — 2026-10-18

Published; verified on npm on 2026-10-18, including latest, downloaded tarball
SHA-512 integrity, all 344 runtime and 5,165 API files, and both new guides.
Documentation-only patch over 3.6.1. See [release history](../../CHANGELOG.md).

### Documentation

- Add standard game UI authoring and project-directory conventions, plus a
  complete ScoreHUD TS/Skin pair with lifecycle and controller cleanup. These
  guides ship under docs/ in this version; published 3.6.1 lacks them.
- Record published package verification and correct the architecture baseline.
- Document CLI 3.6.1's skinParts declaration fix and full declaration checks.

### Compatibility

- Runtime implementations, types, exports and KUI/resource formats are unchanged.
  Core peer/dev requirements remain ^2.5.2 with registry 2.5.3 in the existing lock.
- ui-runtime's UI ^3.4.0 already accepts 3.6.2. No dependent SDK release,
  dependency-range update or application migration is required. Installing this
  patch for bundled guides is optional.

### Verification

- Build and all 371 unit tests pass with the unchanged registry Core 2.5.3 lock.
- API coverage/version checks pass with zero missing declarations; 19 extracted
  Core/Game/UI examples compile against built and packed SDK declarations.
- The packed UI 3.6.2 guides and CLI 3.6.1 template compile the exact ScoreHUD
  recipe against published Core 2.5.5 in development/release modes, with strict
  TypeScript and skipLibCheck=false, without engine source. Browser acceptance
  remains a host-game check. No Core/UI implementation or dependency lock changes.

## [3.6.1] — 2026-10-18

Published; verified on npm on 2026-10-18, including latest, tarball integrity
and bundled API references matching the tested commit. Documentation-only patch
over 3.6.0.

### Documentation

- Expand layout, skin, text, image, button, collection, renderer and scroller
  JSDoc with defaults, units, errors and cleanup responsibilities. Document
  manual binding teardown and the multiple-Watcher bindProperties cleanup case.
  Preserve runtime code, signatures, exports and dependency locks.
- Add generated public API references, capability/symbol/member indexes,
  explicit coverage reports and strict-compiled JSDoc examples. Fill in
  theme JSON loading, skin ownership and detachable binding examples without changing
  executable code, public signatures or SDK dependencies.

### Compatibility

- The Core peer/dev range remains ^2.5.2, with the existing registry Core 2.5.3
  development installation/lock. This patch does not require Core 2.5.5.
- ui-runtime's existing UI ^3.4.0 peer accepts 3.6.1; it needs no release or
  raised minimum. Adoption in SDK development locks or application/example locks
  is optional. No KUI, skin or resource migration is required.

## [3.6.0] — 2026-10-11

Published; verified on npm on 2026-10-11. Requires published Core ^2.5.2.
See [Label outline layout](docs/label-text-layout.md#outline-safe-layout).

### Fixed

- Dynamic Label outlines now reserve a symmetric internal safety inset in normal
  layout and fitting. Automatic dimensions include this inset and any glyph
  block taller than nominal rows; wrapping, painting and shrink checks share the
  same content bounds. Scroller viewports retain complete edge outlines without
  per-Scroller configuration or relaxed clips.
- Preserve authored alignment, state overrides, minimum overflow, blank rows,
  automatic axes and stable top-aligned typewriter origins after clearing.
  Empty/unoutlined Labels and EditableText retain native sizing/viewport rules.
  RichLabel, BitmapLabel and Core nominal measurement are unchanged.

### Compatibility and adoption

Outlined Label dimensions and wrapping may change, including when fitting is
disabled. Recheck tightly sized captions and keep explicit top alignment for
progressively typed dialogue. Empty/unoutlined Labels, EditableText, RichLabel
and BitmapLabel retain their layout contracts. No public property or KUI/resource
format migration is added.

The Core peer and development range increase from ^2.4.0 to ^2.5.2 for public
glyph metrics and unified block alignment. Development installs registry 2.5.3;
the 2.5.2 minimum is tested separately. Core itself needs no new release.
ui-runtime 0.10.0 already accepts UI 3.6.0 through ^3.4.0; its host must also
satisfy the new UI Core peer. CLI and ui-document need no changes or releases.

Applications adopt UI 3.6.0 and rebuild explicitly. Editor 0.28.3 adopts an exact
registry dependency with a matching Bun lock and ordinary local App build. The
selected Tentax and MilfMaster templates adopt ^3.6.0 with matching pnpm locks
and rebuilt outputs. Other applications, the game example and SDK development
locks remain unchanged.

### Verification

The clean prepublish build and all 371 unit tests pass with installed registry Core
2.5.3 and an isolated 2.5.2 minimum. All 18 minified browser tests pass, including
exact outline clips on Canvas/WebGL 1/2 at physical 1x/2x. An isolated packed-UI
consumer also passes all six backend/density checks for clipping, Japanese tails
and typewriter layout with Core 2.5.2; its strict TypeScript check passes.
The 3.6.0 tarball contains all 344 matching compiled/declaration/map files and
public documentation, excluding tests, node_modules and internal drafts;
frozen registry installation and `git diff --check` pass. The MilfMaster trial
harness verifies the actual compiled Drama skin and completed render frames
without replacing its registry dependencies. Registry latest, package download
and SHA-512 integrity are verified; all 344 published generated files match the
tested build.

## [3.5.0] — 2026-10-10

Published; verified on npm on 2026-10-10. Requires Core ^2.4.0, unchanged
from 3.4.0. See [Label fitting](docs/label-text-layout.md).

### Added

- Extend ordinary Label `textFit="shrink"` to complete multiline layouts,
  including wrapping, hard breaks, blank/trailing rows and line spacing.
  Recalculate wrapping at each candidate size while retaining the authored
  `multiline`, text and base size. No row limit or new authored property is added.

### Fixed

- Retain the original Label alignment frame and nominal automatic dimensions
  while reserving outline allowance in fit checks and the shared wrapping width.
  Toggling fitting does not move unchanged text or its icon-and-caption row.
- Refresh automatic dimensions after authored width/height changes and refit
  fixed-size Labels after font readiness invalidation.
- Preserve unconstrained automatic axes, avoid repeatedly deducting outline
  space under maximum widths, and report minimum or zero-content-width overflow
  without confusing nonempty text with empty content.

### Compatibility and adoption

Existing multiline Labels with `textFit="shrink"` begin fitting instead of
ignoring that policy. Omitted/true multiline continues to wrap; false remains
single-line. Minimums, password/first-line semantics and EditableText restrictions
are retained. `renderedSize` and `textFitOverflow` remain read-only results.
Core APIs, peer minima, KUI format and resource contracts are unchanged.

ui-runtime 0.10.0's UI ^3.4.0 peer already accepts 3.5.0. CLI and ui-document
already preserve the fitting fields; neither needs a new release. Applications
adopt the UI installation/lock and rebuild explicitly. Editor 0.28.2 uses exact
registry UI 3.5.0 with a matching Bun lock and ordinary App build; its temporary
UI source binding is removed. The selected Tentax and MilfMaster templates
adopt ^3.5.0 with matching pnpm locks and rebuilt outputs. Other applications
and SDK development locks are unchanged.

### Verification

The clean prepublish build, all 359 unit tests and 12 minified browser tests
pass against installed registry Core 2.4.0. Browser coverage includes centered
flips, independent RichLabel/BitmapLabel, multiline shrink on Canvas/WebGL 1/2
at 1x/2x and pixel-identical fitting toggles for all alignment combinations.
Local npm packing verifies version 3.5.0, unchanged Core ^2.4.0, compiled fitting
and alignment modules, declarations and public documentation, excluding tests,
node_modules and internal drafts. Registry latest, package download and integrity
are verified; the published Label/fitting modules match the tested build.
`git diff --check` passes.

## [3.4.0] — 2026-10-09

Published; verified on npm on 2026-10-09. Requires published Core ^2.4.0.
Applications adopt the new UI and Core installation/lock explicitly and rebuild.

### Added

Added centered flips inherited by every UI component, using its validated unscaled layout frame. Percent resizing and sparse content retain the same outer frame. Popup lifting/restoration preserves authored transforms and flips. Requires Core ^2.4.0 for the reflection-frame hook.

See [centered flips](../../docs/centered-flips.md) for semantics, adoption and
consumer verification. Development now installs published Core 2.4.0 with a
matching pnpm lockfile, without a local Core override.

### Verification

Frozen registry installation, UI build and all 327 unit tests pass against
published Core 2.4.0, including percent layout across common components and
popup reparenting. Three minified browser pixel tests pass on Canvas 2D, WebGL 1
and WebGL 2 with that same registry Core. The earlier source-chain trial passed
Editor type checks, 66 focused unit tests and one Electron Inspector/save/undo/redo test.

## [3.3.1] — 2026-10-09

Not published separately. Preserved in commit 60e6404; its layout correction is
included in published UI 3.4.0.

### Fixed

- Honor parent-space layout allocations for flipped, scaled, rotated and skewed
  components through the shared UIState. Percentage-sized flipped images now
  fill their allocated area instead of reverting to the texture's natural size.
- Preserve allocations mapped onto different local axes by a transform, respect
  local size limits and handle collapsed or degenerate transforms without NaN
  dimensions. Unconstrained local measurement and anchor offsets remain intact.

### Verification

- Build and all 316 UI tests pass, including flipped Group, Component, Image,
  Label, RichLabel, BitmapLabel, Button and Rect allocations. Browser trials of
  the unmodified Drama skin match Egret's 640×62 top-bar image dimensions and
  positions in WebGL and Canvas without changing the game's installed packages.

## [3.3.0] — 2026-10-08

### Added

- Export RichLabel as an independent Component wrapping one native TextField.
  Its only content interface is textFlow; ordinary Label text, appearance fields,
  fitting and style presets are not exposed. Per-run styling stays in the flow.
- Support continuous Unicode wrapping across runs, hard breaks, automatic bounds,
  parent width constraints, maximum width, line spacing and alignment.
- Copy assigned/read runs and styles, notify textFlow bindings, clear with [],
  cache unchanged measurements and invalidate metrics after late font readiness.

### Fixed

- Apply BitmapLabel.maxWidth when measuring automatic bounds without an explicit
  or parent-supplied width, keeping wrapped height consistent with rendering.
- Remeasure BitmapLabel and RichLabel automatic height after an authored width
  changes, including after the component has already completed layout.

### Dependencies and migration

- Require Core ^2.3.0 for independent rich-text measurement. UI development
  dependencies and the lockfile resolve published Core 2.3.1 without local
  overrides; the compatible patch does not raise the peer minimum.
- Native code and programmatic skins can use both text components. KUI catalogs,
  CLI compilation, ui-runtime materialization and Editor authoring are separate
  follow-up work; this release does not migrate projects or edit those packages.

### Verification

- Cover content ownership, binding, measurement, layout, late font readiness and
  per-run Canvas styling. Add minified Canvas 2D, WebGL 1 and WebGL 2 browser tests
  for rich text and bitmap labels, including width changes and clearing content.

## [3.2.0] — 2026-10-08

### Added

- Export BitmapLabel, a native UI component wrapping Core BitmapText with normal
  measurement, parent layout constraints, alignment, spacing and text bindings.
- Accept a caller-owned BitmapFont or a configured font-resource name. Resolve
  preloaded fonts synchronously and load missing fonts through Core's resource
  singleton, reporting completion and loading/type errors through events.
- Ignore superseded asynchronous font results, including A-to-B-to-A changes.
  Font ownership remains with the resource cache or caller.

### Dependencies and migration

- Require `@kurot/core ^2.2.0` in peer and development dependencies for rendered
  BitmapText, FontAnalyzer and pure text measurement. Upgrade older Core installs
  and lockfiles before adopting UI 3.2.0.
- Remove the local Core dependency override and build against published Core.
  UI continues to depend only on Core; bitmap-font is Core's dependency.
- BitmapLabel supports native code and programmatic skins. The ui-document
  catalog, CLI KUI tags, Editor and ui-runtime materializers do not yet adopt it.

### Tests and documentation

- Cover layout and measurement, alignment, binding notifications, cached and
  asynchronous font resolution, stale requests, invalid resources and errors.
- Translate architecture documentation to English and correct outdated Skin,
  theme-adapter, validation and virtual-layout descriptions against source.

## [3.1.0] — 2026-10-05

### Added

- Single-line Label `textFit="shrink"` and `minFontSize`, with derived
  `renderedSize` and `textFitOverflow` observations after validation.
- Export the `TextFitMode` type (`none` or `shrink`) from the public barrel.
- Fit within actual label constraints, reserve outline allowance, restore the
  authored size for shorter text, and refresh metrics after font readiness.
- Include public documentation in the npm package, including the Label text
  contract, architecture and package context.

### Changed

- Label defaults to multiline; explicit false means one unwrapped first line.
  EditableText keeps its single-line default and rejects shrinking.
- Preserve authored size through native state apply/remove and avoid feeding
  automatic measured dimensions back into fitting.

### Migration

- Explicit `multiline="false"` now means one unwrapped first line. Remove the
  flag or set it to true for text intended to wrap; files are not migrated.
- Set fitting policy on a Button's `labelDisplay` skin part. Multiline Labels
  retain their authored size, and EditableText rejects `textFit="shrink"`.
- Load fonts before measurement where possible. After a font becomes ready
  late, call `label.invalidateSize()` to refresh fitting and Core line metrics.

### Dependencies

- Require `@kurot/core@^2.1.0` in peer and development dependencies for
  `TextField.invalidateTextMetrics()`. Core 2.0.x is no longer sufficient.
- KUI authoring uses ui-document 0.9.x and matching CLI/ui-runtime releases;
  native UI still depends only on Core.

### Tests

- Verify native Button label fitting uses the label region, preserves authored
  sizes through disabled-state transitions, and follows active skin replacement.
- Cover minimum overflow, fractional sizes, outlines, hard separators, password
  display, late font readiness, automatic dimensions and parent layout changes.
- Verify real regular/bold fonts and Chinese fallback with 16 browser checks
  each on WebGL and Canvas, including Unicode wrapping and state restoration.

## [3.0.0] — 2026-10-03

### Breaking

- Require `@kurot/core@^2.0.0` in peer and development dependencies.
  Applications must upgrade Core and convert string-valued sheet `subkeys`
  to metadata maps by refreshing legacy sheets in Kurot Editor.
  Component APIs and the skin lifecycle retain their existing contracts.

### Tests

- Built and ran the UI suite against the local Core 2.0.0 source.

## [2.1.4] — 2026-10-02

### Fixed

- Keep auto-sized skin measurements in the host's local coordinates. Scale,
  rotation and skew now affect layout bounds once, rather than shrinking or
  expanding the measured dimensions before applying the transform again.

### Tests

- Add regressions for implicit skin sizing, negative/enlarged scales, transform
  changes, skin limits and explicit host dimensions.

## [2.1.3] — 2026-09-29

### Fixed

- HSlider and VSlider now inherit Range's default `maximum` of 100 instead of
  overriding it to 10. Explicit slider bounds continue to take precedence.

### Tests

- Updated slider regressions to cover the shared 0–100 default range.

## [2.1.2] — 2026-09-26

### Fixed

- Scroller now preserves a skin's `autoVisibility="false" visible="false"`
  scroll bars through layout, content-size changes, and touch gestures. These
  bars remain hidden while the viewport can still scroll.
- Automatically visible scroll bars stay hidden until a drag passes the touch
  threshold, then appear for the gesture and retain the existing auto-hide
  behavior.

### Tests

- Added regressions for skin-hidden scroll bars, continued touch scrolling,
  and automatic scroll bar visibility after the drag threshold.

## [2.1.1] — 2026-09-20

### Fixed

- Schedule deferred UI validation through the core ticker's render-preparation
  queue instead of an independent `requestAnimationFrame`. Newly mounted
  components now finish property commitment, measurement, and layout before
  the renderer can draw their initial frame, preventing skin elements from
  briefly appearing at their unlaid-out top-left positions.

### Tests

- Added a regression covering single-pass scheduling and the ordered
  properties, size, and display-list validation phases.

## [2.1.0] — 2026-09-20

### Added

- Made `Component.skinParts` a public read-only accessor so mediators and
  composition code can consume the same generated part contract as component
  subclasses without an application-level forwarding getter.
- Added a skin-name generic to `ItemRenderer`, matching `Component<TSkin>` for
  library or non-CLI renderers that must select their part contract explicitly.

### Changed

- Kept `skinParts` as the single part-access API; no secondary `parts` alias is
  exposed.

### Tests

- Retained the complete 27-file, 243-test UI regression suite and verified the
  generated host declarations against the public accessor.

## [2.0.0] — 2026-09-20

### Breaking Changes

- Replaced the Egret-style incremental skin-part lifecycle with an atomic
  complete-skin lifecycle. `Component.setSkinPart()`, `partAdded()`, and
  `partRemoved()` have been removed.
- Custom skinnable components must move skin-dependent initialization to
  `onSkinReady()` and cleanup to `onSkinRemoved()`.
- Skin part names are no longer written as dynamic properties on component
  instances. Subclasses access the complete read-only set through
  `this.skinParts` while the skin is ready.

### Added

- Added `Component<TSkin>` so generated project declarations can select the
  exact part set associated with a skin class name.
- Added the extensible `SkinPartsMap` registry and `SkinPartsOf<TSkin>` helper
  type as the public foundation for CLI-generated skin declarations.
- Added the protected `skinReady` state and guarded `skinParts` accessor.
  Access before attachment or after removal now throws a descriptive error.

### Changed

- Skin parts are collected into a fresh internal map and published as one
  complete set before `onSkinReady()` runs. Skin replacement invokes
  `onSkinRemoved()` while the complete old set remains readable, then discards
  the old map before installing the new one.
- Migrated Button, ComboBox, ItemRenderer, Panel, ProgressBar, ScrollBarBase,
  Scroller, SliderBase, and TextInput to the complete-skin lifecycle.
- Standardized component source ordering and expanded single-line JSDoc
  comments into the project's required multi-line format.

### Migration

```ts
// Before
protected override partAdded(partName: string, instance: unknown): void {
	if (partName === 'btnClose') {
		this.btnClose = instance as Button;
	}
}

// After
protected override onSkinReady(): void {
	super.onSkinReady();
	this.skinParts.btnClose.addEventListener(TouchEvent.TOUCH_TAP, this.onClose);
}

protected override onSkinRemoved(): void {
	this.skinParts.btnClose.removeEventListener(TouchEvent.TOUCH_TAP, this.onClose);
	super.onSkinRemoved();
}
```

### Tests

- Added regressions for complete part-set attachment, atomic skin replacement,
  guarded access outside the ready lifecycle, absence of dynamic host
  properties, built-in control part binding, and listener cleanup on removal.
- 27 test files and 243 tests pass.

## [1.1.12] — 2026-09-18

### Fixed

- Handle Scroller touch-end and touch-cancel on Stage in the capture phase,
  before viewport event suppression. Drag release now clears gesture state
  and starts rebound instead of leaving the viewport stuck out of bounds.
- Restore TouchScroll release inertia using recent velocity samples and
  bounded throw targets. Rebound and throw animations now notify completion,
  while interrupted animations stop without a stale completion callback.
- Complete TileLayout virtual item counting, visible renderer creation,
  offscreen recycling, index reporting, and measurement by data index.
- Prevent HorizontalLayout and VerticalLayout from treating an unpopulated
  virtual display list as an empty data source.

### Tests

- Add regressions for propagated drag release, inertia direction and bounds,
  rebound completion, interruption, and virtual renderer creation/recycling
  across tile, horizontal, and vertical layouts.
- Verify virtual tile measurement and empty collections, and retain
  BasicLayout's explicit non-virtual layout contract.

## [1.1.11] — 2026-09-04

### Fixed

- Allow a directly instantiated `EditableText` to receive pointer input by
  restoring touch handling for its internal input `TextField`.
- Defer `TextInput` focus forwarding until `TOUCH_TAP`, preserving the internal
  text field's touch-begin caret calculation and avoiding focus on cancelled
  gestures.

## [1.1.10] — 2026-09-02

### Fixed

- Synchronize a component's current view state when attaching a skin, so the
  initial state overrides are applied before the first render. This prevents
  controls such as `ToggleButton` and `ToggleSwitch` from displaying their
  authored base values instead of the initial `up` or selected state.

## [1.1.9] — 2026-08-31

### Changed

- `Skin.setPart()` now rejects authored names that collide with native Skin or
  inherited runtime members while continuing to support replacement of an
  already installed programmatic part.

---

## [1.1.8] — 2026-08-31

### Added

- **Skin: `setPart(name, value)`** — write-side counterpart to `getPart(name)`. Installs a named skin part (a `DisplayObject`) under an authored/external name that cannot be declared as a class field. Intended for programmatic materializers such as `@kurot/ui-runtime`; the dynamic-property access is now confined inside `Skin`, symmetric with `getPart`.

---

## [1.1.7] — 2026-08-10

### Added

- **Theme: dispatch `IOErrorEvent.IO_ERROR` on load failure** — when the theme config or compiled skins module fails to load, `Theme` now dispatches `IOErrorEvent.IO_ERROR` so consumers can handle missing or broken themes gracefully.

### Changed

- **Component: replace per-property transform overrides with `$setX`/`$setY`/`$updateUseTransform`/`$setMatrix`/`$setAnchorOffset`** — instead of overriding `scaleX`, `scaleY`, `rotation`, `skewX`, and `skewY` individually, the internal entry points (`$setX`, `$setY`, etc.) are now overridden, catching all transform changes (including programmatic `$setMatrix` calls) through a single path. `$setX`/`$setY` additionally call `invalidateProperties()` to schedule layout revalidation.
- **UIState: rename `_invalidateParentLayout` → `$invalidateParentLayout`** — the method is now part of the public `$`-prefixed internal API, consistent with the core convention.
- **`_setSkin`: exit old state before detaching** — `hostComponent = undefined` (which triggers state exit) is now called before `unwatchAll` and skin part removal, ensuring state overrides are removed while the display hierarchy is still intact.
- **Theme: removed all `console.log` debug output** — 6 debug logs leftover from early development have been removed. `console.error` calls remain for genuine load failures.

### Tests

- `test/TransformLayout.test.ts` — new (constraint transforms via internal entry points).
- `test/Skin.test.ts` — expanded state lifecycle coverage.

---

## [1.1.6] — 2026-08-10

### Fixed

- **UIState: invalidate cached parent after layout resize** — `setLayoutBoundsSize` now calls `$markDirty()` on the component after a size change, propagating dirtiness to ancestors so any `cacheAsBitmap` parent is re-rasterized after deferred UI measurement completes.

---

## [1.1.5] — 2026-08-07

### Changed

- **`@kurot/core` moved to `peerDependencies`** — projects that depend on both `@kurot/core` and `@kurot/ui` now share a single core instance, preventing duplicate display lists and global state.

---

## [1.1.4] — 2026-08-06

### Changed

- **EditableText: now extends `Label` instead of `TextField`** — the editable text component is now a full `Component` that wraps an internal `TextField`. This gives native-input fields proper layout participation (BasicLayout constraints resolve on the wrapper, `updateDisplayList` forwards final bounds to the native input element). Previously EditableText was a leaf `DisplayObject` that could not be measured or constrained by layouts. Added `inputType`, `restrict`, `selectionBeginIndex`, `selectionEndIndex`, `caretIndex`, `setFocus`, and `setSelection` proxies to the internal TextField.
- **All touch components: capture originating stage, not `this.stage`** — `Button`, `ItemRenderer`, `Panel`, `Scroller`, and `SliderBase` now store the `Stage` reference at touch-begin (`_touchStage`) and use it for listener detachment rather than reading `this.stage` at the end of the gesture. This prevents leaked listeners when a component is reparented or removed from the display list mid-gesture. All now implement `$onRemoveFromStage` and `TOUCH_CANCEL` to clean up touch state, and `Panel`/`SliderBase` cancel in-progress drags when the move area or thumb skin part is detached.
- **ComboBox: drop-down reparents to stage** — instead of only reordering within the parent (which fails inside layout containers), the drop-down is now temporarily moved directly to the stage when opened, using `$getConcatenatedMatrix()` to preserve its visual position. Restored to its original parent on close.
- **Scroller: viewport swap cleans up old touch state** — assigning a new viewport now stops any active scroll gesture and detaches stage listeners from the old viewport.

### Dependencies

- `@kurot/core`: `^1.0.5` → `^1.0.7`

### Tests

- ComboBox/TextInput: updated for new behaviours.

---

## [1.1.3] — 2026-08-06

### Fixed

- **ComboBox: skip display-order swap inside layout containers** — `_updateDisplayOrder` now checks whether the parent has a `layout` before changing child order. Changing the index inside a layout (e.g. `VerticalLayout`) would reposition the ComboBox itself rather than just raising the drop-down above siblings. The overlay-elevation behaviour is still available when placed in a layout-free wrapper.
- **TextInput: no longer pushes `prompt` into the internal `EditableText`** — the `partAdded` handler for `textDisplay` was syncing `this._prompt` into the EditableText, causing the placeholder text to appear as actual input content inside the text field. Removed.

### Dependencies

- `@kurot/core`: `^1.0.4` → `^1.0.5`

### Tests

- ComboBox: 1 case (does not change child order inside a layout container).
- TextInput: 1 case (does not duplicate prompt through the internal EditableText).

---

## [1.1.0] — 2026-08-05

### Fixed

- **HSlider / VSlider: thumb positioning respects track offset** — the thumb was positioned at `ratio * thumbRange` relative to the slider's origin (0,0), which only worked when the track skin part was aligned to the top-left corner. Now reads the track's layout bounds and offsets the thumb by `trackBounds.x` / `trackBounds.y`, so sliders with inset or centred tracks render correctly.
- **AddItems (state overrides): support `destination` defaulting to host** — when a state override's `destination` is empty, items are now added directly to the `host` Component instead of requiring a destination skin part. This enables EXML state overrides that target the component itself rather than a child container.

### Tests

- Slider: 2 cases (HSlider and VSlider thumb positioning with offset tracks).

---

## [1.0.9] — 2026-08-05

### Fixed

- **Scroller: scroll bars now respect viewport changes and never steal touches** —
  `viewport` setter propagates the new (or cleared) viewport to any existing `horizontalScrollBar` and `verticalScrollBar` skin parts so they stay in sync when the viewport is swapped at runtime. `partAdded` now sets `touchEnabled = false` and `touchChildren = false` on both scroll bars and hides them initially when `autoVisibility` is `true`, so they act as pure visual indicators and never block touches intended for the viewport.

### Tests

- Scroller: 3 cases (viewport binds/unbinds existing scroll bars, scroll bars are non-interactive).

---

## [1.0.8] — 2026-08-05

### Fixed

- **ComboBox: drop-down now renders above overlapping siblings** — opening the drop-down temporarily moves the ComboBox to the top of its parent's display-list so the list overlays other content instead of being buried behind neighbouring components. The original z-order is restored on close.
- **TextInput: tap-to-focus** — constructor now registers `TOUCH_BEGIN` on the component, forwarding to `textDisplay.setFocus()` so tapping anywhere in the input (including the prompt area) brings up the keyboard. The `promptDisplay` label is set to `touchEnabled = false` so it no longer blocks the tap.
- **HScrollBar / VScrollBar: proportional thumb sizing** — the scroll-bar thumb now scales proportionally to the visible-viewport fraction (`thumbWidth = scrollbarWidth * viewportWidth / contentWidth`), clamped between the skin-defined minimum and the scroll-bar's full extent. Previously the thumb always used its skin-defined size, which made it impossible to gauge visible-vs-total content ratio. The normal (non-edge) case now correctly calls `setLayoutBoundsSize(thumbWidth, NaN)` instead of `(NaN, NaN)`.
- **Scroller: show scroll bars on new gesture** — `_updateScrollBarVisibility()` is now called in `_onTouchBegin` alongside clearing the auto-hide timer, so scroll bars appear immediately when scrolling starts. The auto-hide timer now respects each scroll bar's `autoVisibility` flag.

### Tests

- ComboBox: 1 case (temporarily moves above sibling content while open).
- TextInput: 1 case (forwards a touch on the component to the editable skin part).

---

## [1.0.7] — 2026-08-05

### Changed

- **SliderBase: reuse scratch `Point` across frame** — replaced per-event `new Point()` allocations in `_onThumbDown` / `_positionToValue` (hot path: every touch move during drag) with an instance-level `_scratchPoint`. Removed dead `commitProperties` / `measure` / `updateSkinDisplayList` overrides and the never-read `_directionChanged` field.
- **Button: remove dead `_autoRepeat` property** — getter/setter existed but no code consumed the value. Simplified `partAdded` to compare `partName` instead of `instance === this.labelDisplay` (eliminates non-null assertions).
- **ListBase: clean up `adjustSelection` and `dataProviderRefreshed`** — removed identical if/else branches and premature `PropertyEvent` dispatch (silent adjustment per egret semantics, events deferred to `commitProperties`).

## [1.0.6] — 2026-08-05

### Fixed

- **Button: missing `hasState` guard in `getCurrentState`**: The selected-state layer (`upAndSelected`/`downAndSelected`/`disabledAndSelected`) was returned unconditionally without checking whether the skin exports those states, and without falling back to `down`/`disabled` when they are absent. A skin that omits the `AndSelected` variants would leave a selected button visually blank. Now matches egret `ToggleButton.getCurrentState` (L132-145): `hasState` guard + fallback.
- **SliderBase: thumb grab offset discarded on drag**: Touching the thumb immediately jumped it so the finger was at its centre instead of tracking from the exact grab point. Egret's `onThumbTouchBegin` computes a `clickOffset` in thumb-local space and subtracts it in `onStageTouchMove`; Kurot now does the same via `_touchOffsetX`/`_touchOffsetY`.
- **Scroller: missing `throwSpeed`, `CHANGE_START`/`CHANGE_END`, and auto-hide timer**: Three egret features were absent. (1) `throwSpeed` property now delegates to the underlying `TouchScroll.scrollFactor`. (2) `UIEvent.CHANGE_START` is dispatched once per scroll gesture when the touch exceeds the threshold; `UIEvent.CHANGE_END` fires when both horizontal and vertical throw animations have stopped. (3) A 200-ms `setTimeout` (matching egret's `autoHideTimer`) hides the scroll bars after the gesture ends.
- **ListBase: `adjustSelection` + deferred `selectedItem` + data-provider re-apply**: Collection mutations (`ADD`/`REMOVE`) now route through `adjustSelection`, which mutates the selection index silently (no event, no `itemSelected`) so that multiple operations within a single frame only produce one final commit. `selectedItem` setter no longer discards the item when `dataProvider` is `undefined` — it stores a pending item and resolves it in `commitProperties` once the data provider is available (egret `pendingSelectedItem`). `dataProviderRefreshed` re-applies `requireSelection` after `RESET`/`REFRESH`.

---

## [1.0.5] — 2026-08-03

### Fixed

- **Component (`enabled` / `touchEnabled` cycle completely broken)**: Three interdependent issues in the `enabled` setter and `touchEnabled` accessor:
    1. **`touchEnabled` getter always returned `undefined`**. Overriding only the setter on `Component.prototype` creates a JS accessor with `get: undefined`, which shadows the inherited `DisplayObject` getter. Every read of `.touchEnabled` on any Component subclass (Button, Label, TextInput, …) silently returned `undefined` instead of the real boolean.
    2. **`enabled = false` never disabled hit-testing**. The setter delegated to `this.touchEnabled = false`, but `Component`'s own `touchEnabled` setter contains a guard (`if (this._enabled) super.touchEnabled = value`) that skips the display-level write when the component is already disabled. The result: a disabled button still captured touches and blocked elements behind it — unlike egret, where disabled components are excluded from hit-testing.
    3. **disable → enable permanently broke touch**. The disable path clobbered `_explicitTouchEnabled` to `false`, and the re-enable path restored `$touchEnabled` from that corrupted value — leaving every Component subclass permanently non-touchable after a single disable/enable cycle.
       The fix matches egret's `$setEnabled`: the `enabled` setter now writes `touchEnabled` / `touchChildren` directly at the display-object level via `super.touchEnabled` / `super.touchChildren`, bypassing the guarded setters. Additionally, `touchEnabled` and `touchChildren` getters are now explicitly overridden to delegate to `super`, un-shadowing the parent accessor.
- **Skin factory: ES class constructors crash via `.call(this)`**: 1.0.4 fixed the EXML binding `this` context by switching from `new factory()` to `factory.call(this)`, but `call()` throws `TypeError` on genuine ES class constructors (the documented `skinName: (new () => Skin)` path). Now detects class constructors via `Function.prototype.toString()` and falls back to `new`.
- **Button: `selected` PropertyEvent never dispatched**: `selected` setter did not dispatch `PropertyEvent('selected')`, breaking data bindings (`{selected}`) on Buttons and ToggleButtons. Now dispatched after `_selected` is updated.
- **Button: redundant `touchEnabled` override after `enabled` setter fix**: The now-fixed `Component.enabled` setter handles `touchEnabled`/`touchChildren` at the display-object level. Button's own `this.touchEnabled = value` line was overwriting that with the user's new value regardless of pre-disable intent, so it has been removed.
- **Skin: `$watchers` / `unwatchAll` missing — watchers leaked on skin swap**: EXML-compiled bindings create `Watcher` instances that were never cleaned up when a skin was detached or replaced, causing memory leaks and stale callbacks firing on the wrong host. `Skin` now exposes a `$watchers` array and `unwatchAll()` method; `Component._setSkin` calls `oldSkin.unwatchAll()` before detaching the old skin.
- **EditableText: `text` PropertyEvent never dispatched**: `text` setter did not dispatch `PropertyEvent('text')`, so watchers/bindings on EditableText's text property were silent. Now dispatched after the internal `super.text = value` assignment.

### Tests

- Added `test/Enabled.test.ts` (30 cases): verifies `enabled` / `touchEnabled` / `touchChildren` cycle semantics for every Component subclass (Component, Button, Label, TextInput, Scroller, ItemRenderer) — initial state, disable-writes-display-touchEnabled, re-enable-restores, and preserves user's pre-disable intent for both `touchEnabled` and `touchChildren`.
- Total test count: 168 → 198.

---

## [1.0.4] — 2026-08-03

### Fixed

- **Scroller (viewport never added to display list)**: Assigning `scroller.viewport = group` registered the touch/property listeners and enabled scrolling on the viewport but never added it to the Scroller's display list, so the viewport (and any List/Group inside it) was completely invisible. Egret's `installViewport()` calls `this.addChildAt(viewport, 0)`; Kurot's setter now does the same, and the old viewport is removed (`removeChild`) with `scrollEnabled = false` reset.
- **Scroller (viewport never sized/positioned)**: `updateDisplayList` did not call `viewport.setLayoutBoundsSize(unscaledWidth, unscaledHeight)` / `setLayoutBoundsPosition(0, 0)`, so the viewport could end up unsized or mispositioned even after being added as a child. Egret's `Scroller.updateDisplayList` (reference L916-917) sizes the viewport to fill the Scroller and anchors it at (0,0); Kurot now matches.
- **Scroller (viewport orphaned on skin re-apply)**: Egret overrides `setSkin` to re-`addChildAt(viewport, 0)` after the skin (scroll bars) is applied so the viewport is never orphaned and sits beneath the bars. Kurot was missing this override; now added.
- **Scroller (static-object field)**: `private static readonly _vpBounds = new Rectangle()` was converted to a module-level constant, applying the same remedy as the HSlider/VSlider class-name-corruption fix from 1.0.3.
- **ItemRenderer (labelDisplay auto-sync)**: Added `partAdded`/`partRemoved`/`dataChanged` to auto-sync `labelDisplay.text = String(data)`, matching Egret's binding fallback. Previously the default ItemRenderer had no mechanism to push `data` into the label.
- **Label (\_widthConstraint)**: Added `_widthConstraint` mechanism (`setLayoutBoundsSize` override + `measure` update) so that when a parent layout constrains the Label's width, the measured height correctly accounts for text wrapping. Matches Egret's Label L695-710.
- **Label (text PropertyEvent)**: `text` setter now dispatches `PropertyEvent('text')` for data binding.
- **Panel (elementsContent)**: Added missing `elementsContent` setter so that EXML-declared children of `<eui:Panel>` are added to the display list. Previously they were silently discarded because Panel (via Component) had no such setter.
- **Panel (drag includeInLayout)**: Dragging the moveArea now sets `includeInLayout = false` to prevent the parent layout from snapping the panel back.
- **ViewStack (ICollection)**: ViewStack now implements `ICollection` (`length`/`getItemAt`/`getItemIndex`), dispatches `CollectionEvent` on child add/remove, and dispatches `PropertyEvent('selectedIndex')`. Enables `<eui:TabBar dataProvider="{viewStack}"/>`.
- **TabBar (ViewStack binding)**: TabBar now detects ViewStack dataProviders and sets up bidirectional binding: TabBar CHANGE → ViewStack.selectedIndex, ViewStack PropertyChange → TabBar.selectedIndex.
- **ListBase (CHANGING event)**: `commitSelection` now dispatches `Event.CHANGING` (cancelable) before interactive selection changes, matching Egret. `preventDefault()` reverts the selection.
- **ListBase (updateRenderer selection sync)**: `updateRenderer` now calls `itemSelected` to sync the renderer's `selected` state when renderers are created/recycled (virtual layout).
- **TextInput (inputType)**: Added `inputType` property (proxies to `textDisplay.inputType`) for mobile keyboard type control.
- **ProgressBar (slideDuration)**: Added `slideDuration` (default 500ms) value-change slide animation using the internal `Animation` utility. Matches Egret's default behavior.

### Fixed (CLI)

- **EXML binding codegen**: `emitBinding` was passing the entire expression to `parseBindingTemplate`, which treated simple chains like `"data"` as literal text (no inner `{}`), silently dropping the binding. Now checks for inner `{` first; simple bindings always generate `Binding.bindProperty(...)`.
- **Skin factory `this` context**: `Component._parseSkinName` now calls skin factory functions via `.call(this)` instead of `new`, so `Binding.bindProperty(this, ...)` inside EXML factories correctly references the host component.

### Tests

- Added 3 cases to `test/Scroller.test.ts` for viewport display-list contract.
- Added 2 cases to `test/Label.test.ts` for `_widthConstraint` behavior.
- Total test count: 163 → 168.

---

## [1.0.3] — 2026-08-03

### Fixed

- **HSlider / VSlider (invisible)**: Both sliders rendered with no visible thumb/track because `Theme.getSkinName()` could not resolve their skin. The cause was a `private static readonly _bounds = new Rectangle()` field on each class: the Rollup/esbuild bundler rewrites a class that has a static initialiser holding an object literal by renaming it internally (e.g. `HSlider` → `_HSlider`), so `constructor.name` — which the framework uses as the default `hostComponentKey` for skin lookup — returned `"_HSlider"` instead of `"HSlider"`. With no matching entry in the theme, the skin was never loaded and the `thumb`/`track` skin parts were never bound. Replaced the shared static `Rectangle` with a local allocation in `pointToValue`/`updateSkinDisplayList`. `updateSkinDisplayList` was also simplified to position the thumb via direct `.x`/`.y` assignment instead of `setLayoutBoundsPosition`, and the now-dead thumb-positioning fallback in `SliderBase` was removed (positioning is fully owned by the `HSlider`/`VSlider` overrides).
- **SliderBase / HSlider / VSlider (thumb not following drag)**: While dragging the thumb in `liveDragging` mode the thumb visually stayed put even though `value` updated correctly. `updateSkinDisplayList` positioned the thumb off `pendingValue`, but the `liveDragging` branch of `_onThumbMove` only updated `value` (never `_pendingValue`), so the two diverged during a drag. The thumb is now positioned from `this.value` (always current), and `_pendingValue` is synced inside the `liveDragging` branch so both stay consistent.

### Tests

- Cleaned up `test/SkinAlignment.test.ts`: removed a duplicate RadioButton mutual-exclusion case (already covered by `RadioButton.test.ts` — "defaults to radioGroup"), and corrected an HSlider test name/comment that implied HSlider never dispatches `Event.CHANGE` (it does dispatch CHANGE on interaction after the Slider fix; only programmatic `value` sets dispatch `propertyChange` without CHANGE).
- Translated all remaining Chinese comments/descriptions in `test/SkinAlignment.test.ts` to English.

---

## [1.0.2] — 2026-08-01

### Fixed

- **ProgressBar**: The thumb is now clipped via `scrollRect` instead of having its width overwritten, matching egret's `eui.ProgressBar.updateSkinDisplayList`. The port had implemented progress by directly setting `thumb.width = unscaledWidth * ratio`, which tied the thumb's size to the host's external width (ignoring the skin-defined width) and, as a side effect, repeatedly invalidated the layout during value changes — destabilising percent-width children (e.g. the `labelDisplay` Label) and causing their text to disappear once the value stopped changing. The thumb's size is now driven entirely by the skin/layout; `updateDisplayList` reads `thumb.width`/`thumb.height` and uses `scrollRect` to reveal only the progress portion. Handles all four directions (LTR/RTL/TTB/BTT).
- **Label**: `measure()` no longer leaks the temporary measurement width into the text field. Like egret's `Label.measure`, it now saves the text field's `$explicitWidth`, constrains it temporarily to measure wrapped dimensions, then restores the original value. Previously the field's `$explicitWidth` was left at the measurement value (`100000` when the label had no explicit width), which could corrupt line-wrapping for labels that rely on content-sized width (common in item renderers).
- **RadioButton / RadioButtonGroup**: Four high-severity deviations fixed. (1) RadioButton now defaults to `groupName = "radioGroup"` so that orphan radios still get mutual exclusion. (2) RadioButtonGroup now extends `EventDispatcher` and dispatches `Event.CHANGE` on interactive selection (via `buttonReleased`); programmatic `selected = true` syncs the group without dispatching CHANGE. (3) Group-level `enabled` is now supported — toggling it invalidates every member's state. (4) `selectedValue` getter falls back to the radio's `label` when `value` is empty, and the setter matches by either `value` or `label`. Additionally, `$setSelection` is now the single source of truth for selection changes (with a `fireChange` parameter), `selected = false` on the current selection clears the group's selection, and `$setSelected` bypasses the setter to avoid recursion (replacing the previous `_settingSelection` re-entry guard flag).
- **SliderBase / HSlider / VSlider**: Four high-severity deviations fixed. (1) `Event.CHANGE` is now dispatched on interaction (thumb drag with `liveDragging`, track tap, and release when `liveDragging` is false). (2) `UIEvent.CHANGE_START` and `CHANGE_END` bracket the drag lifecycle. (3) Default `maximum` is now 10 (was 100), matching egret. (4) `HSlider` and `VSlider` now override `pointToValue` and `updateSkinDisplayList` to position the thumb using the track's layout bounds (`trackWidth − thumbWidth`) instead of the slider's own `width`/`height`, which mispositioned the thumb whenever the track was inset or differed from the slider bounds. Added `liveDragging` (default true) and `pendingValue` properties.
- **ListBase**: Added `requireSelection` property (default false). When true, `commitSelection` refuses to deselect to −1 if there is data (restoring the previous selection), and enabling it with no selection auto-selects index 0. Enables "always-one-selected" semantics needed by TabBar.
- **Scroller**: Scrolling no longer triggers false taps on child components. The viewport now registers capture-phase listeners for `TOUCH_TAP` and `TOUCH_END`; when a scroll gesture is detected (touch moves beyond threshold), the upcoming tap is swallowed via `stopPropagation` so List items and other children don't receive a spurious click.
- **TabBar**: Constructor now sets `requireSelection = true` (matching egret), so a tab is always selected once data is available. Previously all tabs could be deselected.

### Tests

- Added `test/ProgressBar.test.ts` (14 cases): value clamping + `change` dispatch, `ratio` (including non-zero minimum and `range <= 0`), `labelDisplay` default format + `labelFunction`, and the `scrollRect` thumb-clipping contract for all four directions.
- Added `test/Label.test.ts` (2 cases): `measure()` leaves no side effect on the text field's `$explicitWidth`.
- Added `test/RadioButton.test.ts` (9 cases): default groupName mutual exclusion, group CHANGE dispatch (interactive vs programmatic), group `enabled` propagation, `selectedValue` label fallback, programmatic deselect clears group selection, addInstance adopts pre-selected radio.
- Added `test/Slider.test.ts` (9 cases): default maximum=10, `liveDragging` default, CHANGE dispatch (track tap / value-change guard), CHANGE_START/CHANGE_END lifecycle, `liveDragging=false` defers commit to release, `pointToValue` uses track bounds.
- Added `test/Scroller.test.ts` (2 cases): tap swallowed when touch moves beyond threshold, tap not swallowed when within threshold.
- Added 5 cases to `test/ListBase.test.ts` for `requireSelection`.
- Added `test/TabBar.test.ts` (4 cases): requireSelection default, auto-select index 0, prevent deselect, switch tabs.
- Added `test/ViewStack.test.ts` (6 cases): child visibility switching, auto-select index 0, CHANGE dispatch, out-of-range clears, remove selected → index 0, index shift on remove.
- Added `test/ItemRenderer.test.ts` (9 cases): state machine (up/down/disabled/upAndSelected/downAndSelected), skin.hasState fallback, data propertyChange, selected invalidateState.
- Added `test/TextInput.test.ts` (12 cases): property caching before skin part, forwarding on partAdded, getCurrentState (normal/normalWithPrompt/disabled).
- Added `test/DataGroup.test.ts` (5 cases): renderer creation, data binding, renderer recycling on dataProvider change, item replace.
- Total test count: 101 → 164.

---

## [1.0.1] — 2026-07-28

### Fixed

- **RadioButton**: Clicking a RadioButton no longer leaves the group with zero selection. `Button.buttonReleased` mutated `_selected` directly (`this._selected = !this._selected`), bypassing the (polymorphic) `selected` setter, so `RadioButton`'s override — which calls `group.notifySelected(this)` to deselect the other radios in the same `groupName` — was never invoked. The symptom was that `groupName` had no effect: selecting one radio did not deselect the others. `buttonReleased` now routes through the setter (`this.selected = !this.selected`), matching egret's `eui.ToggleButton.buttonReleased`. Since the `selected` setter already calls `invalidateState()`, the redundant `invalidateState()` was moved out of the toggle branch into the non-toggle `else` branch.
- **RadioButton**: Tapping an already-selected RadioButton now keeps it selected instead of deselecting it (standard radio semantics: once any radio in a group is selected it cannot be tapped back to empty). `RadioButton` overrides `buttonReleased` to early-return when `enabled === false || selected === true`, mirroring egret's `eui.RadioButton.buttonReleased`.

### Tests

- Added regression coverage in `test/SkinAlignment.test.ts` for the RadioButton group contract (3 new cases): (1) basic mutual exclusion via the `selected` setter, (2) mutual exclusion through the real `buttonReleased()` click path — the case that was silently green before the setter fix, (3) tapping a selected radio does not deselect it. (8 → 11 tests in this file.)

---

## [1.0.0] — 2026-07-28

First stable release. From this version forward the public API surface (exports from `src/index.ts`) is committed to backward-compatible evolution per semver.

### Fixed

- **ListBase / List / TabBar**: Restored the `Event.CHANGE` dispatch contract that was missing from the Kurot port. Egret's `ListBase.commitSelection` dispatches `Event.CHANGE` when selection changes due to **user interaction** (tapping an item), but **not** when changed programmatically (`selectedIndex = x`). Kurot had dropped this entire mechanism — `ListBase` had no `dispatchChangeAfterSelection` flag, `commitSelection` never dispatched `Event.CHANGE`, and the `List`/`TabBar` tap handlers set `selectedIndex` via the plain setter. This silently broke any consumer listening for `Event.CHANGE` on a List, including `ComboBox`'s drop-down selection. Added `setSelectedIndex(value, dispatchChangeEvent)` and a `_dispatchChangeAfterSelection` flag mirroring egret; `List`/`TabBar` tap handlers now call `setSelectedIndex(idx, true)`.
- **ListBase**: `commitSelection` now deselects the previous item (`itemSelected(oldIndex, false)`) before selecting the new one. Previously only the new item's renderer was marked `selected = true`, so switching selection left the old renderer visually highlighted. Egret's `commitSelection` (L586-589) always did both.
- **ListBase**: `commitSelection` now also dispatches a `PropertyEvent` for `selectedItem` (in addition to `selectedIndex`). Egret dispatches both (L597-598); binding/watcher consumers keyed on `selectedItem` were not being notified.
- **ComboBox**: Tapping the component now toggles the drop-down. `_onTriggerTap` was previously bound only when the skin declared a `button` skin part, but the standard `ComboBoxSkin` has no `button` — the whole component is the trigger. The constructor now registers a component-level `TOUCH_TAP` listener that toggles `isOpen`, while ignoring taps that land inside the open `dropDown` (so selecting a list item does not re-close it).
- **ComboBox**: `selectedItem` setter now routes through `selectedIndex` (via `dataProvider.getItemIndex`) so it dispatches `Event.CHANGE` and keeps `_selectedIndex`/`_selectedItem` consistent. Previously it set `_selectedItem` directly without dispatching CHANGE and could leave `_selectedIndex = -1` alongside a set `_selectedItem`.

### Added

- **EventMap type-safety across all UI components**: `Component`, `Group`, and `Skin` now declare typed event maps so `addEventListener` infers the concrete event subclass instead of falling back to `Event`. This mirrors the pattern core established in 1.0.2 (`DisplayObjectEvents`). New exported interfaces: `ComponentEvents` (extends `DisplayObjectEvents`, adds `PropertyEvent` + `UIEvent` types), `GroupEvents` (adds `CollectionEvent` + `ItemTapEvent`), `SkinEvents`. Listeners like `list.addEventListener(PropertyEvent.PROPERTY_CHANGE, e => e.property)` are now fully typed with no `as` cast.

### Tests

- Added `test/ListBase.test.ts` (5 cases) covering user-vs-programmatic CHANGE dispatch, PropertyEvent for both `selectedIndex`/`selectedItem`, previous-item deselection, and selectedIndex clamping.
- Added `test/ComboBox.test.ts` (8 cases) covering trigger-tap toggling, open/close + dropDown visibility, selection via `selectedIndex`/`selectedItem`, `itemToLabel` (labelField/labelFunction/primitives), and the not-in-provider clearing path.
- Added `test/EventMapOverride.test.ts` (4 cases) pinning the runtime contract of the `addEventListener`/`removeEventListener` overrides on `Component` and `Group` (register, fire, remove, no-op removal).
- Added `test/Binding.test.ts` (7 cases) covering `bindProperty` (initial write, change sync, multi-hop chain), `bindHandler` (immediate + subsequent), and `bindProperties` (single-chain + multi-part template concatenation).
- Added `test/Range.test.ts` (7 cases) covering value clamping (incl. max<=min) and `nearestValidValue` snap math (integer interval, interval=0, non-zero minimum, fractional interval).
- Added `test/Skin.test.ts` (10 cases) covering `hasState`, `getPart`, `elementsContent`, `currentState` transitions (override apply/remove, same-state no-op, empty-states no-op), and `hostComponent` PropertyEvent dispatch.
- Total test count: 35 → 76.

### Build

- **package.json**: Bumped to `1.0.0`. Added `author`, `repository`, refined `description`/`keywords`. Aligned `exports` with core/game (dropped the `require` entry — ESM-only). Changed `prepublishOnly` to `npm run clean && npm run build` so `npm publish` always ships a freshly built `dist/`.

### Notes

- This release consolidates the stabilization work shipped across 0.1.0–0.4.8. The 1.0.0 line commits the full egret-EUI-compatible component set (31 standard components + the `ComboBox` extension) plus the skin/layout/binding/state/collection infrastructure to backward-compatible evolution.
- `BitmapLabel` (egret's `eui.BitmapLabel`, a UI-wrapper around `egret.BitmapText`) is **not** ported in this release. It will be considered for a future minor version if there is demand.
