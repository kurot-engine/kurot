# Native text compilation

The compiler registers native text types through ui-document and generates Skin
factories. Applications supply an accepted Core/UI pair; the CLI does not bundle
its own engine. Semantic document format is 2.

```xml
<Skin xmlns="https://kurot.dev/ui/1" class="TextSkin" states="disabled">
    <BitmapLabel id="score" text="100.80" font="score_font" />
    <RichLabel id="notice" width="240" size="20" stroke="1" size.disabled="18">
        <textFlow>
            <Span text="Balance: " />
            <Span text="100.80" bold="true" textColor="#FFCC00" />
        </textFlow>
        <textFlow.disabled />
    </RichLabel>
</Skin>
```

Register `score_font` as a `font` in default.res.json. Core's font analyzer loads
the descriptor and its image page; `style.json.fonts` describes vector fonts
and is a separate contract. BitmapLabel uses glyph metrics, not Label size,
colors or text presets. Scale the component when bitmap glyph scaling is needed.

RichLabel inherits Component, not Label. Its only content property is textFlow.
Supported Span styles are fontFamily, size, bold, italic, textColor, strokeColor
and stroke. Runs share continuous wrapping; omitted styles use native defaults
independently. UI 4.1 component properties fontFamily, size, bold, italic,
textColor, strokeColor and stroke provide the defaults; explicit Span fields
win, including false and zero. Ordinary scalar assignments and SetProperty
state overrides are emitted directly. No baseStyle or new XML property element
is generated. CLI 4.1 consumes document ^0.14.0 for this catalog.
Text, including spaces, backslashes and numeric-looking strings,
is literal. Use `&#10;` for explicit hard line breaks.

RichLabel also accepts optional `outlineLayout="render-only|reserve-space"`
and `outlineLayout.stateName` attributes through document ^0.16.0. The compiler emits ordinary assignments and SetProperty
state overrides, validates both enum values, and never fills an omitted base
value. The application must supply UI >=5.3.0 when using this property. The
minimum compilation pair is CLI 5.2.0 / document 0.15.0. The CLI supplies
its own document dependency. Compiled skins run directly through UI. See [outline spacing](../../ui-document/docs/text-components.md#optional-outline-spacing).

A state flow replaces the complete run array. `<textFlow.disabled />` clears
content, while an omitted state flow inherits it. Generated native SetProperty
overrides restore the prior array when removed. Span elements are not component
nodes; `.kurot/skin-parts.d.ts` exposes only the identified text components.

New text components reject unsupported properties and malformed base/state
values before emitting output. Existing CLI-only controls and project classes
retain their separate registration rules. Authored XML is never rewritten, and
failed builds retain the last good theme bundle and part declarations.

See the [shared authoring contract](../../ui-document/docs/text-components.md)
and [native RichLabel](../../ui/docs/rich-label.md). Existing apps that do not
use the new tags need no UI/Core upgrade just to update the CLI. Editor adoption
is separate; an old Editor does not acquire new authoring controls from a CLI upgrade.

## EffectLabel

Use the [KUI example and field rules](../../ui-document/docs/text-components.md#effectlabel)
with ui-document 0.16 and UI 5.4 or later. The CLI expands font roles
and resolves palette references in the default properties and state lists.
Only the component ID becomes a skin part. For `id="title"`, use
`declare title: EffectLabel;` on the host and import the type from `@kurot/ui`.

The generated module constructs `new EffectLabel()` and assigns ordinary
arrays of `{ offset, color }`. Omission emits no assignment. Empty
`<gradientStops />` or `<gradientStops.disabled />` emits `undefined` for
the native property. State changes use `SetProperty` and restore the previous
value on exit. The generated skin needs neither ui-document nor ui-runtime.

The compiler rejects malformed stops, non-color uses of palette tokens,
unknown font roles and unsupported text fields. An invalid rebuild retains
the last successful skin module and part declarations.
