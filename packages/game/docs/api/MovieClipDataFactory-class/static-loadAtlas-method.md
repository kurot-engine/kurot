# static loadAtlas

Package: `@kurot/game@3.3.0`. Generated from public declarations and JSDoc.

```ts
static loadAtlas(data: LegacyMovieClipDataSet | MovieClipAtlas, singlePng: string, options: { gpu?: (page: MovieClipGpuPage) => Promise<Texture | undefined>; onFallback?: (file: string, error: unknown) => void; png: (file: string) => Promise<Texture>; release: (file: string, texture: Texture) => void; signal?: AbortSignal }): Promise<{ dispose: () => void; factory: MovieClipDataFactory }>;
```

Load a legacy or paged descriptor. PNG handles follow the caller's cache
ownership. GPU textures are owned by this lease and retained until disposal.

Related types: [LegacyMovieClipDataSet](../LegacyMovieClipDataSet-interface.md), [MovieClipAtlas](../MovieClipAtlas-interface.md).
