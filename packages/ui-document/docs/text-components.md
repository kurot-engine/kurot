# Native text components in KUI

These independent built-in types use semantic format 2. The headless catalog
validates font references, gradient stops and literal textFlow runs. Native
components own layout.
Alignment defaults to middle in the catalog, while the actual omitted-property
behavior comes from the installed Core. Explicit alignment and state values
remain authoritative, and omitted fields remain omitted in authored XML.

## Choose the component

| Component     | Content                                | Appearance                                                          | Layout                                             |
| ------------- | -------------------------------------- | ------------------------------------------------------------------- | -------------------------------------------------- |
| `Label`       | Plain `text`                           | Local properties and optional `style.json.labels` preset            | Wrapping, alignment and font shrinking             |
| `EffectLabel` | First line of plain `text`            | Solid or gradient fill, outline, depth, glow and tracking           | Alignment and optional shrinking                   |
| `BitmapLabel` | Plain `text` and typed `font` resource | Glyph metrics and colors from the bitmap font; display scaling/tint | Wrapping, spacing and alignment                    |
| `RichLabel`   | Ordered `textFlow` runs                | Component typography defaults plus literal per-run overrides        | Continuous Unicode wrapping, spacing and alignment |

BitmapLabel and RichLabel extend Component directly. RichLabel exposes
`fontFamily`, `size`, `textColor`, `stroke`, `strokeColor`, `bold` and `italic` as
component defaults for omitted Span fields. It has no plain `text`, `baseStyle`,
Label `textStyle` presets, `textFit` or `minFontSize`. BitmapLabel retains its
bitmap-font appearance without vector typography properties.
Ordinary geometry, constraints, visibility and Component properties remain
available. Content metrics are runtime observations, never authored properties.

Native Label shrinking supports single-line and multiline layouts. The headless
catalog accepts either mode without measuring text. See [Label fitting](text-layout.md).

## EffectLabel

Use `kui.EffectLabel` for a single-line title or amount. This requires UI 5.4
and document 0.16 with CLI 5.5 or ui-runtime 0.15. This example assumes
a `primary` font role and a `gold` color in [project styles](project-styles.md).

```xml
<Skin xmlns="https://kurot.dev/ui/1" class="PrizeSkin" states="up,down,disabled">
    <EffectLabel id="title" text="HEIST" fontFamily="@style:fonts:primary"
                 size="56" fontWeight="900" letterSpacing="1"
                 stroke="1" strokeColor="#77460A" depth="3" depthColor="#77460A"
                 textColor.disabled="#C0C0C0" depth.disabled="0">
        <gradientStops>
            <ColorStop offset="0" color="#FFF4AE" />
            <ColorStop offset="0.68" color="@style:colors:gold" />
            <ColorStop offset="1" color="#E89715" />
        </gradientStops>
        <gradientStops.down>
            <ColorStop offset="0" color="#FFFFFF" />
            <ColorStop offset="1" color="#26A8FF" />
        </gradientStops.down>
        <gradientStops.disabled />
    </EffectLabel>
</Skin>
```

The title starts gold, turns blue when pressed and uses solid gray when
disabled. Each state replaces the entire list. Leaving the state restores
the previous value, including the absence of a gradient.

- Omission leaves the native property untouched. An empty element encodes
  `[]` and explicitly clears the gradient to reveal `textColor`. A populated
  list takes precedence over `textColor`.
- Use at least two `ColorStop` entries in top-to-bottom order. Each has only
  `offset` (finite, 0 to 1 inclusive) and `color` (24-bit RGB or a palette
  reference). Equal offsets preserve order for hard edges. Stops carry no
  IDs and create no display children or skin parts.
- The semantic array has format `gradient-stops`. Use `UIGradientStop`,
  `UIGradientStops` and `isUIGradientStops` for authored values. XML and
  editing history preserve the references, ordering and explicit clears.
- `fontFamily` accepts a CSS stack or project role. `fontWeight` ranges from
  1 to 1000 and defaults to 400. `letterSpacing` accepts negative values.
  `size` and `minFontSize` are at least 1. `textFit` is `none` or `shrink`.
  Use `textAlign` (left, center, right) and `verticalAlign` (top, middle, bottom).
- `stroke`, `depth` and `glow` are nonnegative logical pixels, initially zero.
  `glowAlpha` ranges from 0 to 1. The four color fields `textColor`,
  `strokeColor`, `depthColor` and `glowColor` accept the same colors as a stop.
- This childless Component accepts plain `text`. Label presets, `bold`,
  multiline options and `textFlow` are unsupported. `renderedSize` and
  `textFitOverflow` are read-only runtime observations.

## Bitmap font resources

```xml
<BitmapLabel id="score" text="100.80" font="score_font"
             width="200" multiline="false" textAlign="right" />
```

`font` is a configured resource key, not a CSS family or descriptor path. The
semantic value is `{ kind: 'resource', resourceType: 'font', key: 'score_font' }`.
Project validation checks its registration. Font resources load a supported
bitmap-font descriptor and its texture page through Core's resource manager.
The resource loader owns the font; destroying a component must not destroy it.
The catalog does not require a font at authoring time; an omitted font displays
no glyphs until assigned. It never invents a vector-font fallback.

`text` and state text are literal strings. Typed resource keys retain their
identity even when they look like a scalar (`true`, `false`, `100.80`).
`multiline` and `smoothing` default to true, `letterSpacing` and `lineSpacing`
to zero. Negative letter spacing is allowed; line spacing must be nonnegative.
Horizontal alignment is left/center/right, vertical alignment top/middle/bottom.
Defaults stay omitted in authored XML. Scaling uses normal display transforms;
there is no independent font-size or automatic text-fit setting.

## Literal rich text

```xml
<RichLabel id="notice" width="240" size="20" stroke="1" textColor="#FFFFFF">
    <textFlow>
        <Span text="Balance: " />
        <Span text="100.80" bold="true" textColor="#FFCC00" />
        <Span text="&#10;Available now" italic="true" size="16" />
    </textFlow>
</RichLabel>
```

The semantic property contains plain data:

```ts
import type { UITextFlow } from '@kurot/ui-document';

const textFlow: UITextFlow = [
	{ text: 'Balance: ', style: { size: 20 } },
	{ text: '100.80', style: { bold: true, size: 20, textColor: 0xffcc00 } },
	{ text: '\nAvailable now', style: { italic: true, size: 16 } },
];
```

Every run requires string `text`, including empty strings. Optional `style`
accepts only `fontFamily`, `size`, `textColor`, `strokeColor`, `stroke`, `bold`
and `italic`. Font families are literal CSS names; colors are integer RGB values,
serialized as #RRGGBB. Sizes and outline widths must be finite and nonnegative.
Boolean false, numeric zero and empty text are retained. Style omission follows the matching
RichLabel component property, independently for each run. Component omission uses
native construction defaults. Explicit false/zero values override the component;
explicit values equal to its defaults remain explicit when those defaults change. Empty style objects have
the same meaning as omission and canonical XML omits them.

Span elements are data, never display nodes, skin parts or independent lines.
Adjacent runs participate in one layout even when their styles differ. Wrapping
defaults to Unicode boundaries (`wordWrap=true`, `multiline=true`). Turning
multiline off renders only the first hard line without automatic wrapping.
Geometry and automatic min/max measurement remain ordinary component behavior.

Canonical XML writes actual line breaks, CR and tabs as numeric entities so XML
whitespace normalization cannot destroy them. Leading/trailing spaces, XML
entities and literal backslashes survive round trips. A backslash followed by
`n` stays text; use an actual LF or `&#10;` for a hard line break.
No HTML, markup parser, hyperlinks, underline or Label presets are authored.
`textFlow` cannot be put in an attribute or mixed with plain Label text.

Component attributes use ordinary scalar property validation and XML syntax.
CSS font-family names are literal strings, including numeric/boolean-looking
names. Component colors accept the same color tokens as Label; Span colors remain
literal RGB values. Omitted properties stay omitted during XML round trips.
No new structured property format or semantic document version is introduced.
The component attributes require native UI 4.1, CLI 4.1 or ui-runtime 0.11.

## Optional outline spacing

`RichLabel.outlineLayout` accepts `render-only` or `reserve-space`. The catalog
advertises `render-only` as the standard default but never inserts it into old
skins. Omission preserves the native construction policy, including an explicit
application startup/context policy. An authored value overrides that policy.

```xml
<RichLabel id="notice" width="180" size="16" stroke="1"
           outlineLayout="reserve-space" outlineLayout.compact="render-only">
    <textFlow><Span text="Notice"/><Span text="local" stroke="0"/></textFlow>
</RichLabel>
```

The containing Skin must declare `compact`. This is a component layout property,
not a Span style. `reserve-space` uses Label's outline/italic-safe content frame;
for uniform size=16 and stroke=1 an outer width of 180 leaves 172 for text and
an automatic single-line height is 22. Reduced inner width can add wrapping and
increase automatic height. Native UI computes insets from effective run styles;
local stroke/italic overrides remain intact. No fixed padding is serialized.

Base and named-state choices use ordinary scalar properties, validation, XML
round trips and history. Removing a state override restores the base value;
omitted base values retain the actual native construction policy. Returning to
omission does not write an explicit default. Invalid enum values are rejected.

This KUI capability requires document >=0.15.0 with CLI >=5.2.0 for compiled
skins or runtime >=0.14.0 for materialization, plus native UI >=5.3.0.
Choose versions that meet the runtime's peer ranges. Semantic format 2 and
existing authored values remain compatible.

## States, clearing and history

```xml
<Skin xmlns="https://kurot.dev/ui/1" class="skins.NoticeSkin" states="disabled">
    <RichLabel id="notice">
        <textFlow><Span text="Ready" bold="true" /></textFlow>
        <textFlow.disabled />
    </RichLabel>
</Skin>
```

`<textFlow.stateName>` overrides the entire array in that declared Skin state.
An empty property element means `[]`, explicitly clearing the content, while
omission means inheritance. Duplicate flows and undeclared states are errors.
Returning to Default restores the base flow. Scalar overrides such as
`size.disabled="16"` and `bold.disabled="false"` restore independently, while
explicit Span values continue to win. Scalar overrides never rewrite the flow. Changes use the normal property/
state operations and atomic history; they do not create a second undo stack.
Custom RichLabel subclasses may use the same XML property element; validate
their inheritance against the project's component registry after parsing.

`isUITextFlow` and the `text-flow` property format validate the complete supported
run shape. Generic array schemas cannot bind to this constrained format. Use
`validateUIAssetRegistry` for project resources and named state overrides;
`validateUIDocumentComponents` checks the base node properties and child policies.
Parsing rejects malformed flow syntax and run styles immediately.

## Integration boundary

Use a matching native UI/CLI or materializer with these built-in registrations.
Project component definitions must not duplicate foundation types; duplicate
registration fails. Exhaustive `UIPropertyFormat` consumers must handle both
`text-flow` and `gradient-stops`. Project subclasses can opt into the same
property elements. Existing scalar `gradientStops` attributes on custom
components retain their original meaning.
The kernel validates data; Core/UI owns fonts, layout and borrowed resources.
