# getFrameStats

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
getFrameStats(): FrameStats | undefined;
```

Returns a snapshot or undefined when disabled. Percentiles are computed
on demand, so query at HUD cadence. Intervals include browser scheduling
and game work. They do not measure GPU completion or video drops.

Related types: [FrameStats](../FrameStats-interface.md).
