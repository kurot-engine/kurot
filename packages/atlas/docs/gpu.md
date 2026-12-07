# Optional GPU pages

The npm package includes a Rust crate at `native/Cargo.toml` for offline hosts.
It statically builds Arm astcenc via ctt-astcenc and Zstandard. Browser imports
contain neither encoder. Call `kurot_atlas_gpu::encode(png, block, preview)`
or build its `encode` example for a command-line adapter. The optional last
argument is a path for decoded premultiplied RGBA8 inspection pixels.

The output is one 2D KTX2 level with native ASTC UNORM 4×4, 5×5 or 6×6,
Zstd, linear sampling and premultiplied alpha. Dimensions and row order match
the source. Encode the final PNG page once. Keep PNG available for editing
and fallback. Emit the ordered `gpuPages` sibling metadata described by
`GpuPage`, with a lowercase SHA-256 of the complete KTX2 bytes.

Use `astcBytes` for resident block bytes and `sharedAstcBlocks` to flag
adjacent cuts sharing a block. Set `blockAlignment` on packing options to
isolate each padded rectangle on that grid. This can increase area or page
count. Use the resulting geometry for both variants.

Node build tools can import `encodeGpuPage` from `@kurot/atlas/gpu`. Pass PNG
bytes and options containing the built encoder executable path, a sibling
`file` ending in .ktx2 and optional `block`, `preview` and `signal`. Write the
returned `ktx` bytes under that filename and append `page` to the descriptor.
The adapter uses a private temporary directory and leaves publication to the
caller. Convert 16-bit and ICC-tagged sources to untagged 8-bit sRGB first.
