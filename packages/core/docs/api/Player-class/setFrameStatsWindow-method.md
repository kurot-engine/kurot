# setFrameStatsWindow

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
setFrameStatsWindow(samples: number): void;
```

Starts a fresh rolling interval window (1–3600 samples). Pass zero to
disable it. Sampling is off by default. Explicit pause and stage
deactivation skip the gap before the next render.
