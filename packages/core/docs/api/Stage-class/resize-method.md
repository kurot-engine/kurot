# resize

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
resize(width: number, height: number, renderScaleX?: number, renderScaleY?: number): void;
```

Stores logical viewport dimensions and dispatches Event.RESIZE, even if
the dimensions are unchanged. Omitted scales preserve the previous fit.
A single supplied scale applies to both axes. Invalid scales fall back to 1.
