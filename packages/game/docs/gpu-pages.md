# Loading optional GPU pages

Use one loader per WebGL player and share the returned factory across instances
of the same animation set. The descriptor carries an optional ordered
`gpuPages` array. PNG and KTX2 use identical cut coordinates. Legacy and paged
MovieClips can use the same entry point.

```ts
import { GpuTextureLoader } from '@kurot/core/gpu';
import { MovieClipDataFactory } from '@kurot/game';

const gpu = new GpuTextureLoader(player.textureContext);
const lease = await MovieClipDataFactory.loadAtlas(descriptor, 'hero.png', {
    signal,
    png: file => acquirePng(resolveSibling(file)),
    release: (file, texture) => releasePng(resolveSibling(file), texture),
    gpu: page => gpu.load(page, async file => {
        const response = await fetch(resolveSibling(file), { signal });
        if (!response.ok) {
            throw new Error('Missing GPU page');
        }
        return response.arrayBuffer();
    }, signal),
    onFallback: (file, error) => console.warn(file, error),
});
```

The application supplies its normal sibling URL mapping and PNG cache hooks.
Include KTX2 siblings in any deployment manifest or URL hashing rules. An
unsupported page, missing variant or failed GPU load uses the PNG callback.
For Canvas or CPU alpha tests omit the GPU callback. Each lease owns its GPU
textures. Call `lease.dispose()` after all clips using the factory have stopped.
Failures and cancelled loads release acquired pages. Call `gpu.dispose()`
when the player shuts down. Existing constructors and loadPages remain valid.
