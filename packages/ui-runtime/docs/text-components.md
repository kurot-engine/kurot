# Native text materialization

Runtime 0.15.0 requires Core `^3.0.0`, UI `^5.4.0` and document `^0.16.0`.
It materializes BitmapLabel and RichLabel with their real native constructors;
both remain independent of Label. RichLabel exposes seven component typography
properties; Label presets, fitting and plain text remain separate contracts.

```ts
import { parseUIDocument, UIAssetRegistry } from '@kurot/ui-document';
import { createKurotUI } from '@kurot/ui-runtime';

const assets = new UIAssetRegistry();
assets.registerResource({ key: 'score_font', resourceType: 'font' });
const document = parseUIDocument(`
<Skin xmlns="https://kurot.dev/ui/1" class="TextSkin">
    <BitmapLabel id="score" font="score_font" text="100.80" />
    <RichLabel id="notice" width="240" size="20" stroke="1">
        <textFlow>
            <Span text="Balance: " />
            <Span text="100.80" bold="true" textColor="#FFCC00" />
        </textFlow>
    </RichLabel>
</Skin>`);

// The application configures Core's resource loader and owns its Stage.
const result = createKurotUI(document, { assets });
stage.addChild(result.root);
```

The default font adapter returns the resource key. BitmapLabel uses Core's
configured font analyzer to load the descriptor and page. Applications can
instead supply `resourceAdapters.font` returning a ready BitmapFont. Other
resolved objects fail with invalid-property at the exact property path.
Semantic resource registration validates identity/type; it does not replace
Core loader configuration or load bytes. Disposal removes runtime listeners;
the caller/cache retains ownership of fonts, textures and the stage root.

RichLabel textFlow uses the shared isUITextFlow contract, and the native setter
copies every run and style. The runtime preserves literal content and applies
fontFamily, size, textColor, stroke, strokeColor, bold and italic, plus multiline,
lineSpacing, textAlign, verticalAlign and wordWrap alongside normal geometry.
Omitted run fields follow the corresponding component value; explicit false/zero
values win. Typography never modifies raw flow snapshots. Native measurement
follows font and width/maxWidth changes. TextFit, textStyle, baseStyle and plain
text are not RichLabel properties.

`outlineLayout` is an optional RichLabel scalar: `render-only` preserves the
standard content frame; `reserve-space` delegates outline/italic-safe insets to
native UI >=5.3.0. Omission never assigns a catalog default, so the constructor's
startup/context policy survives. All supported UI 5.4 hosts provide this option.
State restoration uses the native captured value and never rewrites textFlow.
This support requires document >=0.15.0 and runtime >=0.14.0. Existing 0.x
consumers must explicitly adopt the new minor ranges.
See [outline authoring](../../ui-document/docs/text-components.md#optional-outline-spacing).

Appearance states use native SetProperty. Reusable component states and data
bindings use the existing atomic transaction path. Flow overrides replace the
whole array; [] clears, omission inherits. Leaving a state restores owned
copies, and absent font/content restore to undefined/[] respectively. A later
adapter failure rolls back earlier flow/font writes and preserves the previous
state or data-controller value.

Declare a bound data field with `{ valueType: 'array', format: 'text-flow' }`.
An unconstrained array schema is insufficient because every supported run must
be validated before assignment. Plain malformed values and unsupported native
properties fail instead of being attached as arbitrary object fields.

Use the runtime's declared peer ranges and the chosen UI's Core requirements.
Editor-specific font controls and rich-text editing belong to consumer tooling.

## EffectLabel

The runtime imports `EffectLabel` from UI 5.4 and `isUIGradientStops` from
ui-document 0.16. Use the [KUI example](../../ui-document/docs/text-components.md#effectlabel).
Given KUI text `xml` and a parsed project stylesheet `style`, prepare each
root and each registered appearance or component before materialization.

```ts
import { parseUIDocument, resolveUILabelStyles, resolveUIStyleColors } from '@kurot/ui-document';
import { createKurotUI } from '@kurot/ui-runtime';

const authored = parseUIDocument(xml);
const prepared = resolveUIStyleColors(resolveUILabelStyles(authored, style), style.colors);
const result = createKurotUI(prepared);
// Mount result.root in the application. Dispose the result during teardown.
```

Keep `authored` for save and history. As an alternative to expanding the
palette, register color tokens in `UIAssetRegistry` and pass `{ assets }` to
`createKurotUI`. Project font roles still require `resolveUILabelStyles`.

For live states, register the prepared skin as an appearance with the host's
`contract.targetType` (for example `kui.Button`) and mount the host. A state
replaces all stops or clears them with `[]`. The adapter translates a clear
to `undefined`. Exiting restores the previous list or solid fill. Programmatic
numeric transitions on `textColor`, `strokeColor`, `depthColor` and `glowColor`
interpolate rounded RGB channels separately. Gradient lists switch as a unit.
