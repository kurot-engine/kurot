# EgretMovieClipTextureParser

Package: `@kurot/game@3.3.0`. Generated from public declarations and JSDoc.

```ts
class EgretMovieClipTextureParser implements MovieClipTextureParser
```

Converts frame metadata from native and legacy MovieClip descriptors.

Frame x/y values are registration-point-relative drawing offsets, not
transparent padding. The cropped bitmap dimensions therefore remain the
frame's drawable dimensions even when either offset is negative.

Related types: [MovieClipTextureParser](MovieClipTextureParser-interface.md).

## Members

| Member | Scope | Reference |
| --- | --- | --- |
| `constructor` | public | [open](EgretMovieClipTextureParser-reference/constructor-constructor.md) |
| `createFrameTexture` | public | [open](EgretMovieClipTextureParser-reference/createFrameTexture-method.md) |
