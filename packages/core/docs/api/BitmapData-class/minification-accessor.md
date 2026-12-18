# minification

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
get minification(): "linear" | "mipmap" | "trilinear";
set minification(value: "linear" | "mipmap" | "trilinear");
```

WebGL minification for the entire shared page. The default is linear.
Mipmap selects the nearest level with bilinear sampling. Trilinear blends
adjacent levels. Only opt in for isolated images or mip-safe pages.
Unsmoothed draws still use nearest. Canvas, video and non-power-of-two
WebGL 1 sources retain their ordinary sampling. Invalidate edited canvases.
