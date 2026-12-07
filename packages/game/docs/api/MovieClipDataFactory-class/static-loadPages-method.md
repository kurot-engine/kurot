# static loadPages

Package: `@kurot/game@3.2.0`. Generated from public declarations and JSDoc.

```ts
static loadPages(atlas: MovieClipAtlas, load: (file: string) => Promise<Texture>, release: (file: string, texture: Texture) => void, parser?: MovieClipTextureParser): Promise<{ dispose: () => void; factory: MovieClipDataFactory }>;
```

Load all sibling pages before playback. Release acquired handles on failure or explicit disposal.

Related types: [MovieClipAtlas](../MovieClipAtlas-interface.md), [MovieClipTextureParser](../MovieClipTextureParser-interface.md).
