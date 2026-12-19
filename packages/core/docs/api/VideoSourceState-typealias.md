# VideoSourceState

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
type VideoSourceState = "loading" | "ready" | "playing" | "buffering" | "paused" | "blocked" | "ended" | "failed" | "disposed";
```

A blocked source can retry in a user gesture. Failed and disposed sources are terminal.
