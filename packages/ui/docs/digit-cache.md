# Frequently changing numbers

UI 5.5.0 adds `cacheDigits` on native `Label` and `EffectLabel` instances in
TypeScript. The shared WebGL path requires Core 3.10.0 or later in 3.x.
Both controls default to `false`. A large multiplier that changes on most frames is a good
candidate. Keep ordinary text, infrequent balances and animated styles on
the default path. Use [BitmapLabel](bitmap-label.md) if a designer already
supplies a bitmap font.

```ts
import { EffectLabel, Label } from '@kurot/ui';

const multiplier = new Label('1.00x');
multiplier.multiline = false;
multiplier.size = 80;
multiplier.width = 420;
multiplier.height = 120;
multiplier.textAlign = 'center';
multiplier.cacheDigits = true;

const winnings = new EffectLabel('0.00');
winnings.size = 56;
winnings.fontWeight = 700;
winnings.stroke = 2;
winnings.depth = 3;
winnings.gradientStops = [
    { offset: 0, color: 0xffffff },
    { offset: 1, color: 0xffbd30 },
];
winnings.cacheDigits = true;
```

Add the labels to your layer and update `multiplier.text = '9.71x'` or
`winnings.text = '1,234.56'` normally. For a skin part set the flag on the
existing instance in `onSkinReady()`. KUI has no attribute for this option.

## What changes

The control keeps measuring the complete string. It still owns the text
property event, alignment, baseline, preferred size, hit frame, shrink
policy, `renderedSize` and `textFitOverflow`. Only the paint pass can switch.
On WebGL 1 and 2 the player creates a page of glyphs for the resolved style
and stage density. It measures pair spacing and batches the glyphs through
Core's bitmap text renderer. Changing the number at a fixed style can then
reuse the same texture, including previously unseen digits. Other controls
with matching paint can share it. Each character still costs a quad.
Antialiasing, subpixel positioning and overlapping outlines can differ
slightly from painting the complete string.

The first draw pays for measurement, rasterization and texture upload.
Load the font first and draw the actual label under the loading cover if
the first gameplay frame is sensitive. Keep it mounted. Removing the last
user releases the page. Call `invalidateSize()` after a late font load as
for normal labels. Stage density changes select new pixels. Repeated changes
of font size (including shrink) or paint use whole strings until a style
repeats. Size the frame for the largest expected value.

## Whole-string fallback

- Use a single fitting line of at most 64 characters with at least one ASCII
  digit. The alphabet is `0123456789.,+-x%`. Spaces, localized separators,
  currency symbols, `×`, other letters and hard breaks keep the entire string
  on the original path. Formatting and rounding belong to the game.
- Passwords, italic Label text, overflow, glow, negative tracking and a
  mismatch of more than half a backing pixel in measured advance use the
  original paint. EditableText ignores the flag. RichLabel is unchanged.
- Canvas players, Core builds without the digit cache, unavailable fonts,
  unsupported texture scale or an exhausted page budget also fall back.
  The existing Core peer range still works. The flag records the request
  even when a string falls back.
- Turn the flag off to release the shared page and resume ordinary painting.
  Leaving the stage also releases it. The player bounds all live pages to
  32 pages and 4,194,304 pixels in total. GPU storage is additional.

## Verify

Build Core and UI. From the repository root, run
`pnpm --dir packages/ui exec playwright test test/browser/digit-cache.spec.ts --workers=1`.
The fixture compares adjacent cached and uncached rows on WebGL 1, WebGL 2
and Canvas, and measures actual Canvas paints and texture transfers.
Compare a warmed scene with identical text changes and backing resolution
before enabling the option across a game. Record startup separately.
