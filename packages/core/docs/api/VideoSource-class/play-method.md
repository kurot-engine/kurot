# play

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
play(): Promise<boolean>;
```

Starts or retries playback. Resolves true when both playback and the first
image are ready. Rejection, cancellation or page suspension resolves false.
