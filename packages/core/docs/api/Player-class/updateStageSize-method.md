# updateStageSize

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
updateStageSize(width: number, height: number, renderWidth: number, renderHeight: number): void;
```

Updates the backing buffer and stage transform before dispatching RESIZE.
Physical dimensions round up to whole pixels, with a minimum of one.

**Default renderWidth:** `width`

**Default renderHeight:** `height`
