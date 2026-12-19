# videoSampling

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
get videoSampling(): "linear" | "prefilter";
set videoSampling(value: "linear" | "prefilter");
```

Opts an isolated, unpacked HTML video into shared WebGL downsampling.
Leave atlases and packed media on the default linear path. Canvas,
partial views and unsmoothed draws keep ordinary sampling.
