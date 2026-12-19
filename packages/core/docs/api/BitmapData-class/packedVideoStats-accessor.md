# packedVideoStats

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
get packedVideoStats(): Readonly<{ composites: number; cpuFrames: number; fallback?: string; uploads: number }> | undefined;
```

Returns a snapshot for a packed source, or undefined for ordinary sources.
Counts accumulate across contexts. Uploads count source transfers to
WebGL, composites count GPU passes, and cpuFrames counts CPU reconstructions,
including those requested by alpha hit tests. A fallback reason describes
the most recent WebGL setup. These counters do not measure decoder drops.
