# renderScale

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
get renderScale(): number;
```

Backing pixels per logical stage unit, defaulting to 1. Uses the larger
axis after stage adaptation and pixel rounding, before display transforms.
Read during RESIZE to refresh density-dependent raster content.
