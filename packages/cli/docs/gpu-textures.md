# Native ASTC in a CLI game

Install Core 3.7.0 or later as a direct application dependency. Import
`GpuTextureLoader` from `@kurot/core/gpu` in the application or a namespace
entry. No build flag, hand-written import map or worker URL is required.
Game 3.2.0 adds the optional MovieClip page loader.

## Loading

Create one loader per player with `new GpuTextureLoader(app.player.textureContext)`.
Pass its load method through the GPU callback of `MovieClipDataFactory.loadAtlas`.
Use the normal PNG cache for the PNG callback. For binary requests, resolve each
sibling relative to its descriptor, apply `resolveResourceUrl`, check HTTP status
and return the response as an ArrayBuffer. Keep PNG available for unsupported
devices, failed requests and CPU pixel access.

Share the factory across instances. Release the returned lease when the last
clip stops using it. Dispose the loader when its player shuts down. The caller
owns PNG cache references. Avoid destroying a shared PNG on the first release.

The repository example in `examples/gpu-textures` demonstrates these hooks,
including cancellation and PNG fallback. Installed Core and Game packages
include `docs/gpu-textures.md` and `docs/gpu-pages.md` respectively.

## What the CLI emits

The application build reports surviving static and literal dynamic imports.
A type-only import needs no worker. Development emits every application source
entry, so even a separately importable debug tool can enable the GPU module.
Release follows the application and namespace entry graphs. Use a literal module
specifier so the compiler can discover it.

Core and its GPU entry share one ESM graph. This preserves constructor identity
for Texture, BitmapData and compressed upload checks. The page import map names
both entries. The CLI bundles the SDK's exported worker independently, including
the Zstd decoder. Do not import the worker into the page.

- Development places the entries, shared chunks and worker in `js/gpu/`.
  Adding or removing the last runtime import updates the page during watch.
  Refresh the browser after an edit. Restart dev after changing SDK dependencies.
- Release places these files in `js/gpu-<worker digest>/`. Entry and shared module
  names also carry content hashes. A worker-only edit changes the directory.
  The SDK resolves the sibling `worker.js` relative to its module, including
  when the game runs under a nested URL.
- Release `manifest.json` keeps the page entries in `initial`. When GPU output
  is present, `assets` lists the worker and shared modules for deployment.
  Copy these files at their original relative paths. Never execute the worker
  as a page script. Deploy the full output tree when possible.
- KTX2 files under `resource/` follow normal copy and watch rules. The dev
  server serves them as `image/ktx2`. They remain application resources.

Building the GPU module does not initiate a texture request. The default loader
starts its worker on demand. Serve over HTTPS or localhost and permit same-origin
module workers, WebAssembly compilation and the bundled decoder's data URL
under the site's CSP. Verify the real deployed page with browser developer
tools. A working PNG fallback can otherwise hide a worker deployment error.
