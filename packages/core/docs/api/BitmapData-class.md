# BitmapData

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
class BitmapData
```

Pixel source shared by Texture views, with source-pixel dimensions and an
optional renderer upload. Canvas/video edits require invalidate() to refresh
uploads. Sharing does not coordinate ownership: dispose only after all users
have released the source.

## Members

| Member | Scope | Reference |
| --- | --- | --- |
| `constructor` | public | [open](BitmapData-class/constructor-constructor.md) |
| `compressedTextureData` | public | [open](BitmapData-class/compressedTextureData-property.md) |
| `contentVersion` | public | [open](BitmapData-class/contentVersion-property.md) |
| `debugCompressedTextureURL` | public | [open](BitmapData-class/debugCompressedTextureURL-property.md) |
| `deleteSource` | public | [open](BitmapData-class/deleteSource-property.md) |
| `etcAlphaMask` | public | [open](BitmapData-class/etcAlphaMask-property.md) |
| `format` | public | [open](BitmapData-class/format-property.md) |
| `height` | public | [open](BitmapData-class/height-property.md) |
| `premultipliedAlpha` | public | [open](BitmapData-class/premultipliedAlpha-property.md) |
| `webGLTexture` | public | [open](BitmapData-class/webGLTexture-property.md) |
| `width` | public | [open](BitmapData-class/width-property.md) |
| `minification` | public | [open](BitmapData-class/minification-accessor.md) |
| `packedVideoStats` | public | [open](BitmapData-class/packedVideoStats-accessor.md) |
| `source` | public | [open](BitmapData-class/source-accessor.md) |
| `videoSampling` | public | [open](BitmapData-class/videoSampling-accessor.md) |
| `clearCompressedTextureData` | public | [open](BitmapData-class/clearCompressedTextureData-method.md) |
| `dispose` | public | [open](BitmapData-class/dispose-method.md) |
| `getCompressed2dTextureData` | public | [open](BitmapData-class/getCompressed2dTextureData-method.md) |
| `hasCompressed2d` | public | [open](BitmapData-class/hasCompressed2d-method.md) |
| `setCompressed2dTextureData` | public | [open](BitmapData-class/setCompressed2dTextureData-method.md) |
| `static addDisplayObject` | public | [open](BitmapData-class/static-addDisplayObject-method.md) |
| `static create` | public | [open](BitmapData-class/static-create-method.md) |
| `static dispose` | public | [open](BitmapData-class/static-dispose-method.md) |
| `static fromPackedVideo` | public | [open](BitmapData-class/static-fromPackedVideo-method.md) |
| `static invalidate` | public | [open](BitmapData-class/static-invalidate-method.md) |
| `static removeDisplayObject` | public | [open](BitmapData-class/static-removeDisplayObject-method.md) |
