# start

Package: `@kurot/core@3.11.0`. Generated from public declarations and JSDoc.

```ts
start(): void;
```

Registers the timer with the shared ticker; repeated starts are harmless.
Preserves currentCount and restarts the elapsed interval. Does not independently
start requestAnimationFrame; the owning application must run the ticker.
