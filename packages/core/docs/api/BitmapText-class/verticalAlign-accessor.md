# verticalAlign

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
get verticalAlign(): "bottom" | "middle" | "top";
set verticalAlign(value: "bottom" | "middle" | "top");
```

Bitmap-font line-block alignment inside the logical height, initially
'middle'. Invalid values throw RangeError; glyph/line metrics come from the font.
