# packed_video_frag

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
readonly packed_video_frag: "precision highp float;\nuniform sampler2D uSampler;\nuniform vec2 uPackedSize;\nvoid main(void) {\n\tvec2 uv = gl_FragCoord.xy / uPackedSize;\n\tvec3 rgb = texture2D(uSampler, uv).rgb;\n\tfloat alpha = texture2D(uSampler, uv + vec2(0.0, 0.5)).r;\n\tgl_FragColor = vec4(rgb * alpha, alpha);\n}";
```

Samples matching pixel centers in the RGB and opacity planes and emits premultiplied RGBA.
