# lineSpacing

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
get lineSpacing(): number;
set lineSpacing(value: number);
```

Extra logical pixels between text rows, initially 0. Negative values are
stored without validation and may overlap rows. Does not alter the font size.
