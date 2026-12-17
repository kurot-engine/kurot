# @kurot/ui-runtime — AI context map

[`@kurot/ui-runtime@0.15.0`](https://www.npmjs.com/package/@kurot/ui-runtime/v/0.15.0)
turns validated `UIDocument`
data into Kurot display objects for browser execution and editor preview.
See the [changelog](../CHANGELOG.md) for release details.

It peer-depends on `@kurot/ui-document@^0.16.0`, `@kurot/ui@^5.4.0`, and
`@kurot/core@^3.0.0`. UI 5.4 also requires Core `^3.2.1`. Resolve both
Core peers to the same installation. The runtime does not own component
behavior, rendering, document schemas, or Stage lifecycle.

Document XML string attributes are literal, including state text and
numeric/boolean-looking strings. Materialize those values unchanged. The runtime
does not parse or migrate XML; old synthetic escape prefixes must be removed
explicitly by the author. See [KUI XML values](../../ui-document/docs/kui-xml.md#values).

Source root: `src/kurot/runtime/`. Public API: `src/index.ts`.

RichLabel `outlineLayout` is an optional component enum, never a Span style
or inserted default. KUI support requires document >=0.15.0, CLI >=5.2.0 or
runtime >=0.14.0, and native UI >=5.3.0. See [text components](text-components.md).

## Public API

- `createKurotUI(document, options)` validates and materializes one complete
  document. It returns the root, instance and controller maps, root data
  controller, and a listener disposer rather than owning a Stage.
- `CreateKurotUIOptions.registry` replaces the foundation semantic registry;
  extend a foundation registry when custom and built-in types coexist.
- `CreateKurotUIOptions.assets` supplies the complete project asset, resource,
  and design-token registry. It is required when the root references assets.
- `CreateKurotUIOptions.adapters` maps project component keys to construction,
  property, child-attachment, and optional binding rollback hooks.
- `CreateKurotUIOptions.data` supplies initial values for root Contract fields.
- `CreateKurotUIOptions.onAction` receives declared semantic actions.
- `CreateKurotUIOptions.resourceAdapters` maps each registered resource
  category to runtime values; every default returns the stable resource key.
- `KurotUIRuntimeError` exposes a stable `code`, exact semantic `path`, and any
  document validation `diagnostics`.

## Text integration

[EffectLabel](text-components.md#effectlabel) requires UI 5.4 and
ui-document 0.16. Expand font roles before materialization.
`builtins/applyEffectLabelProperties.ts` normalizes resolved gradient lists
and explicit clears for both regular setters and appearance states.
Only this component's four RGB fields use per-channel transitions.

BitmapLabel/RichLabel are independent Component subclasses. Explicit handlers
under `builtins/` share only text layout; Label typography is not inherited.
RichLabel flows use `isUITextFlow` and native owned copies. BitmapLabel font
adapters return either a configured resource key or a real BitmapFont.
Native measurement, resource loading/cache ownership and content copy rules
remain in Core/UI. Whole-flow states and typed data bindings use existing
native/transactional restoration, including undefined base fonts. See
[text-components.md](text-components.md).

## Built-in boundary

The audited built-in types are `kui.Group`, `kui.Label`, `kui.BitmapLabel`,
`kui.RichLabel`, `kui.EffectLabel`, `kui.EditableText`,
`kui.Image`, `kui.Rect`, `kui.Button`, `kui.ToggleButton`, `kui.ProgressBar`,
and `kui.TextInput`. Layout descriptors accept `kui.BasicLayout`,
`kui.HorizontalLayout`,
`kui.VerticalLayout`, and `kui.TileLayout`. Rectangle descriptors are converted
to `@kurot/core` `Rectangle` instances.

Property names are applied in sorted order and children retain document order.
Unknown or malformed runtime values fail instead of being assigned dynamically.
The runtime does not fill in component Schema defaults; Kurot constructors own
their runtime defaults.

`flipX`/`flipY` route through native DisplayObject boolean properties, including
state restoration and transactional data bindings. The runtime does not convert
flags into scale changes or perform reflection geometry; Core/UI own the frame.

`kui.ToggleButton` uses its real constructor default of `toggle = true`.
`kui.ProgressBar` accepts `minimum`, `maximum`, `value`, `direction`, and
`slideDuration`; its `thumb` and `labelDisplay` appearance parts remain owned by
the native component behavior.

`kui.TextInput` remains the application-facing control. Its appearance may use
`kui.EditableText` as the native `textDisplay` part and `kui.Label` as
`promptDisplay`. Authored TextInput values are applied before its appearance,
then forwarded by the real control when those parts bind. Input type is
currently restricted to plain `text` by the shared Schema and runtime.

Reusable component internals are materialized under slash-qualified identities,
for example `play-action/label`. Use `qualifyNodeId` and `qualifyAppearanceScope` for arbitrary authored IDs: literal percent, slash and the appearance separator are escaped per segment. Parameters apply through declared bindings,
then instance overrides apply as the most specific values. Slot children retain
their owning document scope. Appearance internals use an `@appearance:` scope
and are installed as a native `Skin`; declared states become `State` and
`SetProperty` objects. A selected appearance variant is applied to the
materialized skin tree before native states are installed.

Appearance node IDs and declared part names are passed unchanged to
`Skin.setPart()`. The runtime does not rename conflicting identifiers or hide
them in a separate part store. Authoring tools and Agents must therefore obey
the `ui-document` appearance naming rule: identifiers that collide with
`Skin` or inherited runtime members are invalid and should produce a clear
diagnostic that asks the author or generator to rename them.

Assigning the completed appearance `Skin` to a host uses `@kurot/ui@4`'s
atomic lifecycle: the host receives one complete part map before built-in
component binding runs. `Skin.setPart()` remains the write-side materializer
API and is not the removed `Component.setSkinPart()` lifecycle API.
The synthetic Group represented by the authored `<Skin>` element is metadata,
not a display child. Its direct children become `Skin.elementsContent`, and
its width, height, and size limits configure the native Skin so percentage and
edge constraints resolve against the host component's actual dimensions.
Size-limit token references resolve through the project registry. State
and variant overrides targeting the synthetic root apply to the native Skin
itself.

Reusable component Contracts with states receive one `KurotUIStateController`
per expanded instance. `setState(name)` applies overrides atomically and
`clearState()` restores the pre-state values. Appearance states continue to use
native Kurot `Skin` state handling. Numeric state overrides may declare bounded
duration, delay, and easing transitions.

Every materialized asset scope receives a `KurotUIDataController`. Declared
one-way bindings are applied in stable name order, and invalid updates fail with
`invalid-data`. Root initial values come from `CreateKurotUIOptions.data`;
reusable component scopes currently begin from Contract defaults. Declared
`tap` and `change` actions are forwarded through `onAction`; `dispose()` removes
the listeners owned by the materialization.

Required fields need an initial value or Schema default. A data update commits
its controller value only after every target succeeds; failure restores applied
targets in reverse order. Reflective properties restore automatically.
Adapters that keep bound values outside the runtime object must implement both
`captureProperty` and `restoreProperty`.

`Image.source` is forwarded to the existing `@kurot/ui` resource mechanism.
Authored `skinName` values are forwarded to the native component and resolved
through the generated Skin factories registered by the KUI build. Semantic
appearance assets are materialized as native `Skin` instances and assigned
directly. The package does not invent resource or Theme lookup.
Every appearance node is registered in the native Skin so state overrides can
address anonymous nodes through their synthetic IDs. Only non-synthetic IDs
become public `skinParts`; explicit contract parts may add aliases. This keeps
anonymous nodes internal while preserving the canonical Skin XML rule that
authored IDs expose parts without a separate contract block.

Resource resolution dispatches by exact category: image, sprite-frame, font,
Spine, or animation. The built-in defaults preserve the registered key. Spine
and animation rendering still require project component adapters; this package
does not depend on a particular animation or Spine implementation.

## Task lookup

- Component creation: `src/kurot/runtime/builtins/componentFactories.ts`
- Project validation and orchestration: `src/kurot/runtime/createKurotUI.ts`
- Recursive tree construction: `src/kurot/runtime/materializeNode.ts`
- Authored node property application: `src/kurot/runtime/apply-node-properties.ts`
- Child attachment strategy: `src/kurot/runtime/append-runtime-child.ts`
- Scoped node identity: `src/kurot/runtime/node-identity.ts`
- Component reuse: `src/kurot/runtime/materializeComponentInstance.ts`
- Appearances and states: `src/kurot/runtime/materializeAppearance.ts`
- Reusable component states: `src/kurot/runtime/states/`
- Contract data and semantic actions: `src/kurot/runtime/dynamics/`
- Appearance transitions: `src/kurot/runtime/transitions/`
- Resource-category adapters: `src/kurot/runtime/resources/`
- Token and resource resolution: `src/kurot/runtime/resolvePropertyValue.ts`
- Runtime property orchestration: `src/kurot/runtime/applyRuntimeProperty.ts`
- Built-in property routing: `src/kurot/runtime/builtins/applyBuiltInProperties.ts`
- DisplayObject properties: `src/kurot/runtime/builtins/applyDisplayObjectProperties.ts`
- UIComponent properties: `src/kurot/runtime/builtins/applyUIComponentProperties.ts`
- Component properties: `src/kurot/runtime/builtins/applyComponentProperties.ts`
- Group properties: `src/kurot/runtime/builtins/applyGroupProperties.ts`
- Label properties: `src/kurot/runtime/builtins/applyLabelProperties.ts`
- Label fitting contract and lifecycle: `docs/label-text-layout.md`
- EditableText properties: `src/kurot/runtime/builtins/applyEditableTextProperties.ts`
- TextInput properties: `src/kurot/runtime/builtins/applyTextInputProperties.ts`
- Image properties: `src/kurot/runtime/builtins/applyImageProperties.ts`
- Rect properties: `src/kurot/runtime/builtins/applyRectProperties.ts`
- Button properties: `src/kurot/runtime/builtins/applyButtonProperties.ts`
- ProgressBar properties: `src/kurot/runtime/builtins/applyProgressBarProperties.ts`
- Layout descriptors: `src/kurot/runtime/descriptors/createLayout.ts`
- Rectangle descriptors: `src/kurot/runtime/descriptors/createRectangle.ts`
- Custom adapter contracts: `src/kurot/runtime/types.ts`
- Browser smoke preview: `examples/preview/`
- Runtime tests: `test/`, including the representative Crash-game integration

## Commands

```sh
pnpm --dir packages/ui-runtime install
pnpm --dir packages/ui-runtime build
pnpm --dir packages/ui-runtime test
pnpm --dir packages/ui-runtime preview
```

## Resource configuration

The runtime accepts resolved `scale9Grid` rectangles and clears inherited
grids when an Image receives `false`. See
[the resource-default contract](../../ui-document/docs/resource-nine-slice.md)
for conversion and compilation boundaries.

## Project styles

The ui-document parser owns `@style:colors:<key>` XML syntax
and the optional fixed `resource/config/style.json` contract. Internal color
token records remain unchanged; no runtime property-routing change is needed.
Consumers perform configuration I/O and font loading. They may resolve every
document and registered appearance with `resolveUIStyleColors()` into disposable
copies, or register palette entries as color tokens in `UIAssetRegistry` before
materializing the original document. Never save the expanded copies or rewrite
authored references. The previous XML color prefix is rejected without an alias.

## Label presets

Read the shared project-styles.md contract before materializing Label presets.
Callers resolve resource defaults, then `resolveUILabelStyles()` with the parsed
stylesheet, then colors into disposable copies of every root/appearance/component.
The runtime does not read config or consume textStyle as a native property.
Local/state fields win and native states restore the resolved baseline. Keep
authored references for saving/history. CLI uses the same preset expansion
order at build time; runtime and CLI resolve their own document dependencies.

## Label text layout

`textFit` and `minFontSize` route directly to native Label properties. Core
keeps explicit `multiline = false` single-line, including automatic height.
The shared authoring catalog rejects invalid fitting modes and minimum sizes,
and only permits `textFit = 'none'` on EditableText. The runtime does not author
`renderedSize` or `textFitOverflow`; these are native observations after layout.
See [runtime text layout](label-text-layout.md) for defaults, fit bounds,
state restoration, font readiness and document-mutation boundaries.

## RichLabel component typography

RichLabel accepts seven component defaults: fontFamily (literal CSS string), size,
textColor, stroke, strokeColor, bold and italic. Explicit Span fields win; omitted
fields follow the component. Raw runs remain snapshots. Scalar state restoration
and XML attribute codecs are reused. No baseStyle, new property format, Label
presets or fitting is added. Use UI 4.1 / document 0.14 / CLI 4.1 / runtime 0.11.
