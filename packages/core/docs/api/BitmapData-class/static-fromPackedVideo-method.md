# static fromPackedVideo

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
static fromPackedVideo(video: HTMLVideoElement, mode?: "auto" | "cpu"): BitmapData;
```

Wraps a video with straight RGB above a red-channel opacity mask.
Each plane occupies half the decoded height. Texture views use
the dimensions of one plane. Recreate the wrapper if they change.

Share one wrapper across views and call BitmapData.invalidate(data)
once per new picture. The caller owns playback and frame callbacks.
Each WebGL context reuses its premultiplied result until invalidated.
Canvas rendering and alpha hit tests use a lazy CPU copy.

**throws**

RangeError if dimensions are missing or the height is odd.

**example**

```ts
import { BitmapData, SpriteSheet, Texture } from '@kurot/core';

function createSheet(video: HTMLVideoElement) {
    const data = BitmapData.fromPackedVideo(video);
    const page = new Texture();
    page.setBitmapData(data);
    const sheet = new SpriteSheet(page);
    return { sheet, onNewFrame: () => BitmapData.invalidate(data) };
}
```

**Parameter video:** A same-origin or CORS-enabled video with decoded dimensions.

**Parameter mode:** The default 'auto' uses GPU composition where supported.
Pass 'cpu' to force CPU composition for comparison.

**Default mode:** `'auto'`

Related types: [BitmapData](../BitmapData-class.md).
