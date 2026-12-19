# source

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
get source(): ArrayBuffer | HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap | undefined;
set source(value: ArrayBuffer | HTMLVideoElement | HTMLCanvasElement | HTMLImageElement | ImageBitmap | undefined);
```

Underlying pixels or encoded data. Replacement does not dispose the previous
source or update dimensions. Replacing a video detaches its GPU resources.
