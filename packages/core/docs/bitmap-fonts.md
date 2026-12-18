# Bitmap fonts

A bitmap font is a descriptor plus a full image page. Core owns image loading and
rendering; @kurot/bitmap-font owns validation, parsing, serialization and layout.
See [the shared format](https://github.com/kurot-engine/kurot/blob/main/packages/bitmap-font/docs/format.md).

```ts
import { BitmapFont, BitmapText, resource } from '@kurot/core';

resource.addResource({
  name: 'number_font_fnt',
  type: 'font',
  url: 'resource/assets/font/number_font.fnt',
});
const font = await resource.load<BitmapFont>('number_font_fnt');
const text = new BitmapText();
text.font = font;
text.multiline = false;
text.text = '1,234.56';
stage.addChild(text);
```

`font` is a built-in ResourceType and FontAnalyzer. The descriptor's file is
resolved relative to the descriptor URL, including URLs with queries. Loading
resolves only after both descriptor and page are ready. Concurrent requests for
one font share the pending load. A separately configured PNG resource has
independent ownership; loading it is not required for the font.

Supported descriptors: native version-1 JSON, Egret frames JSON, single-page
unpacked BMFont text. XML/binary/multi-page/channel-packed fonts are unsupported.
Glyph coordinates must fit a complete, unrotated page texture.

## Direct texture injection and ownership

```ts
const font = new BitmapFont(pageTexture, descriptor, { ownsTexture: false });
```

Direct construction owns the page by default, retaining the SpriteSheet lifecycle
contract. Set ownsTexture=false for a page owned by a project asset cache. Font
dispose is idempotent, invalidates subsequent getTexture calls, and disposes only
owned page data. BitmapText borrows the font; removing text never disposes it.
FontAnalyzer owns its internal page cache and frees it on resource.destroy(name).
Do not destroy a font while text using it remains displayed.

Parsed `font.data` is a deeply frozen snapshot. Changes require a new font; render
layout caches assume data does not mutate. Glyph subtextures are borrowed views.

## Text metrics and rendering

BitmapText has text/font, lineSpacing/letterSpacing, smoothing, multiline,
left/center/right textAlign and top/middle/bottom verticalAlign. The default is
multiline=true. Core >= 2.5.3 defaults verticalAlign to middle; Core
2.5.2 and earlier default to top. BitmapLabel inherits its host BitmapText default.
Explicit top/bottom remain effective in either line mode. Core passes the selected
alignment into the unchanged headless kernel, whose standalone layout default
remains top. Centering uses the bitmap-font line frame and retains glyph offsets.
Font metrics, fallback spaces, kerning, wrapping and bounds come
from layoutBitmapText. `getLayout()` and `getGlyphs()` expose borrowed readonly
layout data, while textWidth/textHeight report admitted line metrics.
measureText(width?, height?) measures independently without mutating rendered
constraints or invalidating its cached layout. UI uses it for measurement.

Width and height are constraints, not scales; set scaleX/scaleY to resize font
art. NaN removes a dimension constraint. Height admits complete line boxes;
multiline=false draws the first hard-separated line without width wrapping.
Explicit zero height draws nothing. Default textureScaleFactor=1 is required for
font assets. Texture density keeps literal font metrics separate:
BitmapFont page textures require resolution=1. See [texture density](texture-density.md).

WebGL's BitmapTextPipe submits cropped glyph quads to ordinary texture batching,
with current transforms, alpha, tint, blend, clipping and filters. Canvas uses the
same layout and glyph geometry, including tint; cacheAsTexture and RenderTexture
use that Canvas path. Both honor font offsets without allocating child nodes.
Changing text/font/metrics invalidates layout and rendering, including an
existing WebGL instruction without a scene rebuild.

BitmapText.EMPTY_FACTOR is retained as a deprecated field; per-font spaceAdvance
controls fallback spaces. Line-height, trailing-advance and complete-line
clipping follow the shared format contract.

UI BitmapLabel adds native constraints and asynchronous configured-font loading.
CLI and semantic runtime integrations use registered font resources; see
[BitmapLabel](https://github.com/kurot-engine/kurot/blob/main/packages/ui/docs/bitmap-label.md) and the
[authoring contract](https://github.com/kurot-engine/kurot/blob/main/packages/ui-document/docs/text-components.md).

## Shared pages for dynamic numbers

Creating a SpriteSheet view, including first access to a bitmap glyph, leaves
the source `BitmapData.contentVersion` unchanged. After editing actual canvas
pixels, call `BitmapData.invalidate(page)` to upload the changes.

Core 3.10.0 provides a per-player WebGL cache for the optional `cacheDigits`
path in UI 5.5.0's Label and EffectLabel. It rasterizes a fixed alphabet at stage backing
scale, measures pair advances and creates a single resolution-1 BitmapFont
per active style. BitmapText scales the quads back to logical coordinates.
Ordinary TextField rendering and authored bitmap fonts keep their own paths.
No complete values or control callbacks are stored in the player cache.

The cache admits at most 32 active pages and 4,194,304 backing pixels per
player, subject to the WebGL texture size limit. This is up to 16 MiB for one
RGBA copy, excluding GPU storage and browser overhead. A new request over
budget uses whole-string painting. Pages are reference counted and the last
release drops the backing canvas and texture. Context restoration uploads a
live page again on demand. Destroying the player releases all remaining pages.
