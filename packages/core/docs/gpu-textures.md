# Optional native ASTC pages

Import `GpuTextureLoader` from `@kurot/core/gpu` and construct one for
`player.textureContext`. Canvas players return undefined for that context.
The loader checks ASTC support on the actual context before requesting bytes.
It serializes reads, verifies the full file SHA-256 using Web Crypto, checks
the single-level KTX2 profile, decompresses Zstd in a reusable module Worker
and uploads native blocks before resolving. The returned Texture owns its
BitmapData. Dispose it when its last consumer stops, then dispose the loader
on player shutdown. CPU block bytes remain available for context restoration.

The default worker URL is relative to the compiled module. Run the package
build before distribution. Bundlers that relocate workers can copy the built
`@kurot/core/gpu/worker` file and pass an explicit Worker factory as the second
constructor argument. Passing false decodes on the calling thread. Serve over
HTTPS or localhost. Allow the worker, WASM compilation and the decoder's data
URL under CSP. A denied worker, digest failure, invalid page or upload rejection
rejects the load. Unsupported targets resolve undefined without downloading.

Only use these pages for WebGL sampling. Keep PNG for CPU pixel hit testing,
Canvas drawing or export. Compressed pages use premultiplied UNORM samples,
linear or nearest filtering and no generated mipmaps. Restore re-enables the
extension and reuses retained blocks. If the restored device loses ASTC support,
reacquire the asset through the fallback path.
