# source

Package: `@kurot/core@3.8.0`. Generated from public declarations and JSDoc.

```ts
get source(): ArrayBuffer | HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap | undefined;
set source(value: ArrayBuffer | HTMLImageElement | HTMLCanvasElement | HTMLVideoElement | ImageBitmap | undefined);
```

Underlying pixels or encoded data. Replacement does not dispose the previous
source or update dimensions. Replacing a video detaches its GPU resources.
