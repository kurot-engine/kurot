# acquire

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
acquire(key: string, options: VideoSourceOptions): VideoLease;
```

Borrow one clock and start it on first use. Keep the lease across renders.
A live key requires matching URL and options. Use distinct keys for independent start times.

Related types: [VideoLease](../VideoLease-interface.md), [VideoSourceOptions](../VideoSourceOptions-interface.md).
