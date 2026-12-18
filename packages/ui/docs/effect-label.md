# EffectLabel

Use `EffectLabel` for one line of styled text in TypeScript or KUI. It needs
no default skin. Keep the heading and amount separate when only the amount
changes.

```ts
import { EffectLabel, Group } from '@kurot/ui';

const row = new Group();
row.width = 480;
row.height = 100;
const heading = new EffectLabel('HEIST');
const amount = new EffectLabel('0.30');
for (const label of [heading, amount]) {
    label.width = 232;
    label.height = 100;
    label.size = 56;
    label.fontWeight = 900;
    label.letterSpacing = 1;
    label.stroke = 1;
    label.strokeColor = 0x77460a;
    label.depth = 3;
    label.depthColor = 0x77460a;
    row.addChild(label);
}
heading.textAlign = 'right';
heading.gradientStops = [
    { offset: 0, color: 0xfff4ae },
    { offset: 0.68, color: 0xffbd30 },
    { offset: 1, color: 0xe89715 },
];
amount.x = 248;
amount.textColor = 0xeaf6ff;
amount.textFit = 'shrink';
amount.minFontSize = 20;
```

Add the row to a layer. The game chooses number formatting, alignment of the
pair and animation timing. To add a halo, set `heading.glow = 8`,
`heading.glowColor = 0xffb000` and `heading.glowAlpha = 0.5`.

## KUI

```xml
<EffectLabel id="heading" text="HEIST" size="56" fontWeight="900"
             stroke="1" strokeColor="#77460A" depth="3" depthColor="#77460A">
    <gradientStops>
        <ColorStop offset="0" color="#FFF4AE" />
        <ColorStop offset="0.68" color="#FFBD30" />
        <ColorStop offset="1" color="#E89715" />
    </gradientStops>
</EffectLabel>
```

Use `declare heading: EffectLabel;` on the host. Set `heading.text` as usual.
For a solid state, use `<gradientStops.disabled />` and `textColor.disabled`
inside a skin with a `disabled` state. See the [KUI contract](../../ui-document/docs/text-components.md#effectlabel)
for state restoration and project references. Use UI 5.4 or later with CLI 5.5
for compilation or ui-runtime 0.15 for runtime materialization. Both use
ui-document 0.16. Native TypeScript use only needs UI and Core.

## Text and layout

- The original `text` is retained. Only the first line is measured and painted.
  Empty text measures zero. A changed string sends one text property event.
- The font stack comes from the UI context or Core defaults unless explicitly
  set. CSS weights from 1 through 1000 select the closest face available.
  Call `invalidateSize()` after a web font loads. Measurement and drawing
  use the same Canvas 2D font and tracking. Hosts without Canvas letter spacing
  ignore tracking in both paths to preserve native shaping.
- Each stop has a finite `offset` from 0 to 1 and a 24-bit RGB integer
  `color`. Supply two or more in nondecreasing order. Equal offsets form hard
  edges. The getter and setter copy the stops. Assign `undefined` to restore
  `textColor`. The vertical ramp and baseline use a stable font frame.
- Stroke radius, downward depth and glow radius default to zero. All dimensions
  use logical pixels. Automatic bounds include effects. Fixed frames align and
  clip the result. Use left/center/right and top/middle/bottom. For equal
  baselines keep font metrics, rendered size, depth and frame height equal.
- `textFit` defaults to `none`. With `shrink`, the largest fitting size is
  sought down to `minFontSize` (default 12) without increasing the authored
  size. Read `renderedSize` and `textFitOverflow` after validation.

## Rendering and lifetime

For rapidly updating amounts, set `amount.cacheDigits = true` in TypeScript
to opt into [shared WebGL digit glyphs](digit-cache.md). Vertical gradients,
outlines and depth can be cached. Glow keeps the original paint pass.

By default Canvas 2D paints the text to a private surface on both backends. WebGL draws
the resulting Core bitmap. The raster follows `Stage.renderScale` on
Core 3.7.1 or later and uses 1× on earlier supported hosts. The raster policy limits large allocations
to 4096 pixels per side and targets four megapixels before block rounding.
Changing the stage density can replace the backing texture. Local movement,
alpha and scale reuse pixels, so a large zoom can magnify the existing raster.

Changed text or effects invalidate only the affected instance. Capacity grows
in blocks. WebGL uploads changed bitmap pixels even when capacity is unchanged.
Remove the component from the stage to release its texture and canvas.
Reattaching paints it again. Call `dispose()` to release private pixels
explicitly when discarding a detached component.

## Verify

Run `pnpm build` and `pnpm exec playwright test test/browser/effect-label.spec.ts --workers=1`
inside `packages/ui`. The fixture exercises Canvas 2D, WebGL 1 and WebGL 2.
It compares real pixels and counts raster passes, texture uploads, allocations
and deletions. Timings cover repeated renders with a synchronization read at
the end of each batch. They include browser and driver work and do not measure
the frame rate of a running game.

Run `pnpm exec playwright test test/browser/effect-label-kui.spec.ts --workers=1`
in the same directory in a full checkout. It compiles one skin with the source
CLI and compares the pixels of native, compiled and runtime labels through a
state cycle at 1×, 2× and 3×.
