# @kurot/ui — AI context map

For local Skin/asset/font resolution or automatic radio-group isolation, read
[UI contexts](ui-context.md). Compiled module factories require CLI >= 3.9.0.
For named textures, atlas frames, URL caches and ownership, read
[image sources and cache ownership](asset-adapter.md).

For game UI, read [standard authoring](ui-authoring.md) and the
[ScoreHUD pair](recipes/score-hud.md). For API lookup, use
[topics](api/topics.md) and the [symbol/member index](api/index.md).
This maintainer map covers `@kurot/ui@5.5.0`,
with Core peer **^3.2.1** for stable text frames and native BackdropBlur.
Inherited defaults follow the installed Core; set important alignment explicitly.
Source and its public barrel define the current API.

Source root: `src/kurot/`. Public API: `src/index.ts` is a flat re-export of
7 barrels — `core`, `layouts`, `components`, `events`, `states`, `collections`,
`binding` — see §4.

UI 5 uses callback-owned Animation/Watcher/Binding APIs and Core 3's
callback-only ticker. Read [callback ownership](callbacks.md).
For ProgressBar targets, displayed values, label precision and events, read
[progress animation](progress-bar.md).

## 1. Directory map

```
src/kurot/
├── core/           Layout contract + state machine + theming.
│                   IUIComponent (interface every UI component implements),
│                   UIState (the actual layout state machine — see §3),
│                   Validator/validator (render-preparation validation scheduler),
│                   Theme/getTheme()/setTheme(), IViewport, IAssetAdapter/IThemeAdapter.
├── components/     Group, Component (delegation core — see §2), Skin, and
│                   concrete widgets: Button, Label, EffectLabel, BitmapLabel, RichLabel, CheckBox, RadioButton,
│                   ToggleButton/ToggleSwitch, ProgressBar, HSlider/VSlider,
│                   Rect, Image, EditableText, TextInput, Panel, ViewStack,
│                   Scroller, UILayer, DataGroup, List, TabBar, ComboBox,
│                   ItemRenderer, HScrollBar/VScrollBar, Animation, Range.
├── text/           Internal text measurement and font-fitting algorithms.
│                   Used by components; not part of the public export barrels.
├── states/         View States: State, IOverride, SetProperty,
│                   SetStateProperty, AddItems. Declarative skin state-diffing.
├── binding/        Watcher (property-chain observer), Binding (static helpers:
│                   bindProperty/bindHandler/bindProperties). Available to programmatic skins and runtime integration code.
├── collections/    ICollection, ArrayCollection. Observable data source for
│                   DataGroup/List/TabBar/ComboBox.
├── layouts/        LayoutBase (abstract), BasicLayout, VerticalLayout,
│                   HorizontalLayout (both extend LinearLayoutBase), TileLayout,
│                   ILayoutTarget.
└── events/         UIEvent, ItemTapEvent, CollectionEvent, PropertyEvent,
                    ScrollerThrowEvent.
```

## 2. Non-obvious current behavior

- Component binds Skin IDs as host fields. Application views use `declare` fields
  and direct access; CLI 4 validates known Skin associations. Native controls
  register validators and retain setters, including Slider listener ownership.
  Removal hooks see all old fields; cleanup releases only owned references.
  Stage removal retains the Skin. Read [part fields](skin-part-fields.md).
- UILayer follows logical Stage dimensions on attachment and RESIZE. Its callback
  retains the layer instance, and cleanup uses the subscribed Stage because
  REMOVED_FROM_STAGE arrives after the layer's stage reference has been cleared.
- Backdrop is a code-created Component with one owned Core BackdropBlur, no
  intrinsic size, no default Skin and pass-through input. Normal parent layout
  determines its region; four zero edges fill a UILayer/BasicLayout. It adds no
  resize/ticker listener. See [backdrop](backdrop.md).

- `flipX`/`flipY` are native Core booleans inherited by every UI display
  component. Group and Component provide their validated, unscaled actual frame
  through `$getFlipBounds()`. `UIState.getActualBounds()` reads this frame without
  validating recursively. Layout uses the authored matrix, independent of flips;
  negative scale remains anchor-based. Resizing moves the reflection center.

- **`Skin` is NOT a `Group`/DisplayObject subclass.** `components/Skin.ts`
  defines `class Skin extends EventDispatcher<SkinEvents>` — a plain data
  holder, not a visual container. A skin's
  `elementsContent: DisplayObject[]` are physically parented onto the _host_
  `Component` by `Component._setSkin()`, not onto the skin itself. The skin
  object itself never appears in the display tree — its only job is to
  declare `skinParts`/`states`/bindings.
- Skin resolves unknown nonempty state requests to the first declaration before
  undoing overrides. An unchanged effective state keeps children mounted;
  an undeclared empty state still clears overrides. Component keeps the requested
  name and its existing computed-state rules. See [state transitions](architecture.md#4-view-states-and-overrides).
- `Skin.setPart(name, value)` is the intentional write-side counterpart to
  `getPart(name)`: programmatic materializers use it to install authored part
  names as real Skin properties, using the same storage as other Skin parts. Callers must reject names that
  collide with `Skin` or inherited runtime members. For Agent-generated UI,
  treat such a collision as invalid authored data and surface a rename
  diagnostic rather than silently rewriting or accepting the name.
- **Two independent, near-duplicate state machines exist.** `Group` implements
  `states`/`currentState`/`_commitCurrentState()` itself (containers have no
  skin). `Component` delegates state application to its attached
  `Skin.currentState` setter. Both call the same `IOverride.apply/remove(host,
skin)` signature, but `Group._commitCurrentState()` passes `this` cast
  `as unknown as Skin` — a type-unsafe workaround since Group has neither a
  real Component nor a real Skin.
- `Component._invokeSkinFactory()` distinguishes KUI-compiled factory
  functions (called with `.call(this)` to supply the host) from real
  `class extends Skin` constructors (detected from their function source and
  invoked with `new`).
- `Component.touchEnabled`/`touchChildren` diverge from the raw `Sprite`
  value while `enabled === false`: the setter stores intent in
  `_explicitTouchEnabled`/`_explicitTouchChildren` but forces the live value
  to `false`. Reading `.touchEnabled` always returns the live (possibly
  forced) value, not the cached intent — easy to miss.
- `UIState.setWidth()`/`setHeight()` write to `this._owner.$explicitWidth`, a
  **core** `DisplayObject` field — not a UIState-local field. Only the
  _measured/actual_ size lives in `UIState`. Setting `.width` is not a simple
  property write: it triggers `invalidateProperties()` +
  `invalidateDisplayList()` + parent invalidation as side effects.
- **Reading `.width`/`.height` can force a synchronous layout pass.**
  `getWidth()/getHeight()` call `_validateSizeNow()` before returning — this
  therefore a getter may perform layout work before returning.
- `Component.measure()` reads `UIState.getUnscaledPreferredBounds()` so skin
  measurement stays in component-local units. Its own scale/rotation/skew must
  affect parent layout bounds only; using transformed preferred bounds here
  applies the transform twice to implicitly sized skins.
- Anchor/percent constraints (`left`/`right`/`percentWidth`, etc.) have zero
  effect until the component is added to a `Group` that has a `layout`
  assigned. Setting them on a standalone/unparented component is a no-op.
- **Transformed allocations use parent-space dimensions.**
  `core/fit-transformed-bounds.ts` converts them to local sizes for negative scale,
  rotation and skew. UIState tracks the allocated local axes so width/height
  reads do not discard a rotated one-axis allocation. Anchor/translation affect
  positioning, not size. Incompatible aspect ratios fit the largest contained
  local rectangle; local minima win when containment is impossible.
- `isUIComponent()` is duck-typed (`'ui' in obj`) — any object with a `.ui`
  property passes, not necessarily a real `Group`/`Component`.
- **Virtual layout defaults to OFF.**
  Must opt in explicitly: `list.useVirtualLayout = true`.
- `ArrayCollection.filterFunction()` **mutates `_source` in place** — filtered-
  out items are permanently removed from the backing array, not just hidden
  from the view. To "unfilter," reassign `source`.
  Also: `source =` setter dispatches `RESET` (resets scroll position
  downstream in `DataGroup`); `replaceAll()` deliberately avoids that to
  preserve scroll position — called out in its own doc comment.
- UI 4.2 adds item-data generics (default unknown) through collections,
  lists and events. ItemRenderer keeps `TSkin` first, data second. Empty/sparse
  values retain their native null/undefined behavior. Read
  [typed list data](list-data-types.md) for null/undefined behavior. Declared typed
  list fields in KUI hosts require CLI >= 4.1.1 within 4.x.
- `Watcher`/`Binding` are **not automatically reactive**. They depend on the
  host manually dispatching `PropertyEvent.PROPERTY_CHANGE` in its setters
  (`PropertyEvent.dispatchPropertyEvent(this, 'propName')`). A property whose
  setter doesn't dispatch this event will never be observed by a binding.
- `Skin.$watchers` (populated by compiled skin factories) must be drained via
  `Skin.unwatchAll()` — done automatically by `Component._setSkin()` when
  detaching, but a hand-rolled skin creating `Watcher`s outside `$watchers`
  will leak listeners.
- `UIEvent.dispatchUIEvent()` is a no-op guard: it returns early
  (`if (!target.hasEventListener(eventType)) return true;`) without
  constructing the event object at all if nobody's listening — used
  pervasively to avoid allocation overhead on every property/position change.
- `childrenCreated()` and `UIEvent.CREATION_COMPLETE` both fire exactly **once
  per component instance**, synchronously, right after `createChildren()` on
  first add to stage. Re-adding a removed component does **not** re-fire
  either — it instead force-validates synchronously via
  `validator.validateClient()`.

## 3. Domain-specific terminology

| Term                                               | Definition                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | Where defined                                                                           |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `UIState`                                          | The actual layout state machine every `Group`/`Component` delegates to via `this.ui`. Owns constraint fields (left/right/top/bottom/center/percent) packed into a `Record<K, number\|boolean>` keyed by a numeric `const enum K`. Talks back to its host only through the narrow `IUIOwner` interface, decoupling it from any specific DisplayObject subclass.                                                                                                                    | `core/UIState.ts`                                                                       |
| `IUIOwner`                                         | The callback interface `UIState` uses to talk back to its host component (`createChildren()`, `commitProperties()`, `measure()`, `updateDisplayList()`, `childrenCreated()`). Implemented by `Group` and `Component`.                                                                                                                                                                                                                                                             | `core/UIState.ts`                                                                       |
| Validation cycle                                   | Three deferred phases run in order before core renders: **validateProperties** (shallow→deep, `commitProperties()`), **validateSize** (deep→shallow, `measure()`), **validateDisplayList** (shallow→deep, `updateDisplayList()`). Scheduled through the core ticker's `callLater` queue by the global `Validator`/`validator` singleton and sorted by `$nestLevel` (a **core** `DisplayObject` field, not a UI concept — see `packages/core/src/kurot/display/DisplayObject.ts`). | `core/Validator.ts`                                                                     |
| `Validator.validateClient(target)`                 | Forces synchronous validation of everything at or below `target`'s depth. Used by `validateNow()` and by the re-add-to-stage path in `UIState`.                                                                                                                                                                                                                                                                                                                                   | `core/Validator.ts`                                                                     |
| `Theme`                                            | Maps a component's class name (`hostComponentKey`) to a default skin class name, loaded via `IThemeAdapter` (network fetch by default). Components created before the theme finishes loading queue into a `_delayList` and get skinned retroactively.                                                                                                                                                                                                                             | `core/Theme.ts`                                                                         |
| `skinParts`                                        | Skin supplies the names and objects. Component validates and installs complete host fields and a read-only enumeration map before onSkinReady. Old fields and the map remain available throughout onSkinRemoved. Native validators preserve registered setters; ordinary fields reject member collisions. | `components/Skin.ts`, `components/Component.ts`, `components/skin-part-bindings.ts` |
| Skin/State/SetProperty pattern                     | Declare `skinParts` + `states: State[]` in a `Skin` subclass. `Component.currentState` flows into `Skin.currentState`, which diffs old vs new `State.overrides` and calls `apply()`/`remove()` on each `IOverride`.                                                                                                                                                                                                                                                               | `states/State.ts`, `states/IOverride.ts`, `states/SetProperty.ts`, `components/Skin.ts` |
| `IViewport`                                        | Extends `IUIComponent` with `contentWidth`/`contentHeight` (readonly) and `scrollH`/`scrollV`/`scrollEnabled`. Implemented by `Group` (and thus `DataGroup`/`List`), consumed by `Scroller`.                                                                                                                                                                                                                                                                                      | `core/IViewport.ts`                                                                     |
| Virtual layout                                     | Layout mode where only currently-visible-index item renderers are instantiated; off-screen renderers recycle into `DataGroup._freeRenderers` (a `Map<class, ItemRenderer[]>` free-list pool keyed by renderer class). Toggled via `layout.useVirtualLayout`. Off by default.                                                                                                                                                                                                      | `layouts/LayoutBase.ts`, `components/DataGroup.ts`                                      |
| `childrenCreated()` vs `UIEvent.CREATION_COMPLETE` | `childrenCreated()` is the imperative override hook, called synchronously once right after `createChildren()`. `CREATION_COMPLETE` is the event fired immediately after, for external listeners. Both fire at the same instant, exactly once per instance.                                                                                                                                                                                                                        | `core/UIState.ts` (`$onAddToStage`), `events/UIEvent.ts`                                |

## 4. Public API surface (`src/index.ts`)

Flat re-export of 7 barrels, in this order: `core`, `layouts`, `components`,
`events`, `states`, `collections`, `binding`.

- **core**: `IUIComponent`, `IUIOwner`, `UIState`, `isUIComponent`, `Validator`/`validator`, `Theme`/`getTheme`/`setTheme`, `UIContext`/`UIContextOptions`/`SkinFactory`/`getUIContext`, `IViewport`, `IAssetAdapter`/`DefaultAssetAdapter`, `setAssetAdapter`/`getAssetAdapter`, `IThemeAdapter`/`DefaultThemeAdapter`, `Direction`, `ScrollPolicy`, `IDisplayText`, `IItemRenderer`.
- **layouts**: `ILayoutTarget`, `LayoutBase`, `BasicLayout`, `LinearLayoutBase`, `VerticalLayout`, `HorizontalLayout`, `TileLayout`, `ColumnAlign`, `RowAlign`, `JustifyAlign`, `TileOrientation`.
- **components**: `Group`/`GroupEvents`, `Component`/`ComponentEvents`, `Skin`/`SkinEvents`; `Button`, `Label`/`TextFitMode` (type), `BitmapLabel`, `RichLabel`, `CheckBox`, `RadioButton`/`RadioButtonGroup`, `ToggleButton`, `ToggleSwitch`, `ProgressBar`, `HSlider`/`VSlider`/`SliderBase`, `Rect`, `Backdrop`, `Image`, `EditableText`, `TextInput`, `Panel`, `ViewStack`, `Scroller`, `TouchScroll`, `UILayer`, `DataGroup`, `List`/`ListBase`, `TabBar`, `ComboBox`, `ItemRenderer`, `HScrollBar`/`VScrollBar`/`ScrollBarBase`, `Animation`, `Range`.
- **events**: `UIEvent`, `ItemTapEvent`, `CollectionEvent`/`CollectionEventKind`, `PropertyEvent`, `ScrollerThrowEvent`.
- **states**: `State`, `IOverride`, `SetProperty`, `SetStateProperty`, `AddItems`.
- **collections**: `ICollection`, `ArrayCollection`.
- **binding**: `Watcher`, `Binding`.

## 5. Dependency on `@kurot/core` — and the dirty-flag interaction

Builds directly on core's `DisplayObject`/`DisplayObjectContainer`/`Sprite`
(`Group` and `Component` both `extend Sprite`), `EventDispatcher`/`Event`,
`Rectangle`/`Matrix`/`Point`, and `TextField` (wrapped by `Label`/
`EditableText`).

**UIState deliberately hooks into core's render-dirty system.** In
`UIState._setActualSize()`, after updating width/height it explicitly calls
`this._owner.$markDirty()` — the source comment explains why: a layout size
change affects rendered bounds, and since UI layout is deferred to the core
ticker's render-preparation queue (while core's dirty propagation runs
synchronously on the mutation's own tick), a `cacheAsBitmap`-flagged ancestor could otherwise
render a stale bitmap after deferred measurement completes. Similarly,
`Skin`'s re-add-to-stage path forces `validateNow()` synchronously to avoid
`structureDirty` firing before the `Validator` has filled in graphics
commands. **Takeaway: UI validation is deferred but runs through core's ticker
before the corresponding render; add-to-stage and size changes still explicitly
bridge layout invalidation into core's render-dirty system.**

Also: `Group`/`Component` override several `$`-prefixed **internal** core
methods (`$updateUseTransform`, `$setMatrix`, `$setAnchorOffsetX/Y`,
`$setX/Y`) purely to hook `ui.$invalidateParentLayout()`. Code that mutates
transform directly at the core level bypassing these overrides risks not
triggering a parent layout re-validation — a coupling point worth knowing
before patching core's transform code.

## 6. Task → file map

| I want to...                                  | Look at                                                                                                                                                                   |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Add a new skinnable widget                    | `components/Component.ts` for the base pattern, model on `components/Button.ts`                                                                                           |
| Add a new container-only widget (no skin)     | `components/Group.ts`                                                                                                                                                     |
| Change Label font fitting                     | `text/fit-label-text.ts` for metric calculation; `components/Label.ts` for layout and lifecycle integration                                                               |
| Add a new layout algorithm                    | `layouts/LayoutBase.ts`, follow `layouts/VerticalLayout.ts`                                                                                                               |
| Debug a state not applying                    | `components/Skin.ts` (`currentState` setter, `_applyState`), `states/State.ts`, `states/IOverride.ts`                                                                     |
| Debug a binding not firing                    | Check the source property's setter actually calls `PropertyEvent.dispatchPropertyEvent` — see `binding/Watcher.ts`                                                        |
| Add virtual-layout support to a new layout    | `layouts/LayoutBase.ts` (`elementAdded`/`elementRemoved`/`getElementIndicesInView`/`clearVirtualLayoutCache`), reference `layouts/VerticalLayout.ts`'s `elementSizeTable` |
| Understand validation/render scheduling order | `core/Validator.ts`, core `player/SystemTicker.ts`                                                                                                                        |
| Measure UI validation/rendering performance   | `examples/benchmark/` for the visual runner, scenarios, Playwright automation, and local JSON/Markdown reports                                                            |

## Text and font contracts

Label layout reserves separate horizontal/vertical outline/AA insets around stable Core font-frame
rows. Measurement, wrapping and fitting share these content bounds. Current
glyph ink never changes the baseline or automatic height within a row of the
same font; adding rows still changes the aligned block. Empty
Label and EditableText preserve their native sizing rules. `textFit` defaults
to `none`; `shrink` supports single/multiline text, keeps authored `size` and
reports read-only renderedSize/textFitOverflow. `minFontSize` defaults to 12
logical units and must be finite and >= 1. Automatic axes are unconstrained.
With multiline word wrapping, fitting first rejects emergency word breaks,
then accepts the existing fallback only at the minimum size. This uses Core's
optional `ILineElement.hasEmergencyBreak` (Core >= 3.6.0); hosts without it retain
legacy fitting. RichLabel outline layout itself keeps the Core ^3.2.1 minimum.
Font readiness requires `label.invalidateSize()` even when the family name is
unchanged. See [Label layout](label-text-layout.md).

[EffectLabel](effect-label.md) is a single-line Component available in TypeScript and KUI.
The text folder owns measurement, style validation and its cached Bitmap.
Core 3.7.1 adds Stage.renderScale for raster density. Earlier hosts use 1×. A detached label
releases its private pixels. KUI `gradientStops` elements contain `ColorStop` data.
The CLI and runtime translate an explicit empty list to native `undefined`.

[Digit caching](digit-cache.md) is a TypeScript-only opt-in on Label and
EffectLabel. `text/DigitRun.ts` borrows a player-owned BitmapFont on WebGL
with Core 3.10.0 or later. Preserve whole-line measurement and
fallback on older Core peers, Canvas, overflow and unsupported strings.

BitmapLabel uses Core BitmapText and borrows a configured BitmapFont/resource.
Superseded loads cannot overwrite a new font; asynchronous failures dispatch
IO_ERROR. [BitmapLabel](bitmap-label.md) documents ownership and constraints.

RichLabel is an independent Component with `textFlow` plus seven component
typography defaults. It does not expose Label plain text, presets or fitting.
OutlineLayout defaults to render-only; reserve-space shares Label's content
insets using effective run styles. defaultOutlineLayout and a construction
UIContext can select the policy for new instances; outlineLayout overrides one
instance. It owns copies of runs/styles, uses continuous wrapping and restores
whole-flow states. [RichLabel](rich-label.md) documents measurement and cleanup.
