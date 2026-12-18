# resolutionPolicy

Package: `@kurot/core@3.10.0`. Generated from public declarations and JSDoc.

```ts
get resolutionPolicy(): ResolutionPolicy | undefined;
set resolutionPolicy(value: ResolutionPolicy | undefined);
```

Active immutable device policy, or undefined when density is fixed.

Applies device-relative limits immediately. Assign undefined to restore
the createPlayer default (current device ratio capped at two, then fixed).

Related types: [ResolutionPolicy](../ResolutionPolicy-interface.md).
