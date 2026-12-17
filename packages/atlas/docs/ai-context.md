# @kurot/atlas — AI context map

Version 0.7.0. Independent build-time
atlas library; no Kurot package dependencies. Private tools/default-ui-assets
consumes registry 0.1.0 to generate the committed KUI default atlas. No published
SDK or browser runtime gains an atlas dependency.
Read README.md for input limits and the pixel/output contract.

## Directory map

```text
src/
  index.ts          Portable public entry point, no Node or PNG imports
  AtlasTypes.ts     Pixels, stable source names, options and flat sheet types
  AtlasError.ts     Error categories
  options.ts        Bounds and pixel/source validation
  trim.ts           Alpha crop, retained margins, transparent placeholder
  max-rects.ts      Nonrotated placement, split/prune free rectangles
  find-space.ts     First free rectangle on a fixed page, using a read-only occupancy mask
  layout.ts         Bounded MaxRects candidate search and deterministic sorting
  ranking.ts        Shape preference and bounded area shortlist
  deduplicate.ts    Optional exact rendered-pixel aliases after trimming
  render.ts         RGBA blit, edge/corner extrusion, frame serialization
  pack-atlas.ts     Pure pack pipeline
  encode/           Portable lossless PNG writer, exact palettes and row filters
  png/index.ts      Node-only static PNG decode/encode and batch adapter
test/
  helpers.ts        Synthetic RGBA sources and pixel access
  find-space.test.ts Fixed-page placement against exhaustive search and input limits
  pack-atlas.test.ts Pixel geometry, packing invariants, validation
  optimization.test.ts Search, constraints, deduplication and compression budgets
  encoding.test.ts      Sampled PNG selection and exact RGBA checks
  png.test.ts       Codec roundtrip, PNG contract and input limits
scripts/
  verify-reference.ts Read-only local sample validation with output/report in a new directory
  reference-checks.ts Independent crop, pixel, extrusion and overlap checks
```

## Public API

- `findAtlasSpace` checks a byte mask in row-major order. Callers reserve the result and account for extrusion and padding.
- `packEncodedAtlas` in `@kurot/atlas/encode` compares a bounded shortlist using real PNG byte counts. See README for goals and independent search/compression budgets.

- `packAtlasPages` and `packEncodedAtlasPages` return one or more page results. Input order is the playback order hint.
- `packAtlas(sources, options?)`: in-memory RGBA to AtlasResult (image and data).
- `AtlasError`, `AtlasErrorCode`: categorized failures.
- `AtlasImage`, `AtlasSource`, `AtlasOptions`, `AtlasFrame`, `AtlasData`, `AtlasResult`.
- Standard auto encoding can opt into sampleColorMode for a faster size estimate. Palette eligibility and pixels remain exact. The portable encoder also exports `encodePNG`, `Compression`, `EncodedAtlas`, `EncodedOptions`, `OptimizationGoal`, `PNGEncodeOptions` and `PNGColorMode`.
- Subpath `@kurot/atlas/png`: `decodePNG`, `encodePNG`, `packPNGAtlas`,
  `PNGAtlasSource`, `PNGAtlasResult`. All synchronous, Node.js >=20; no I/O.

Constrained exports use fitsAtlasSize, prepareEncodedAtlas and optional
output bounds. See the constrained export section in the README.

## Non-obvious invariants

- Name is the exact authored resource key, not a guessed filename. Duplicate names
  reject, duplicate pixels alias only with deduplicate enabled. Object member names are safe frame keys.
- Input buffers remain unchanged. Packed zero-alpha RGB is zero; alpha is straight.
- Extrusion is outside frames; offX/offY locate trimmed pixels in the source canvas.
  SourceW/sourceH are logical dimensions, not packing bounds.
- Fully transparent cropped images emit one clear pixel plus original logical size.
- Trimming is per source; no automatic nine-slice detection. Callers may disable
  trimming for a batch. No default-resource metadata is authored here.
- Compact dimensions are the default. Optional rounding supports multiples of four and powers of two. Packing is heuristic;
  output is deterministic but not identical to TexturePacker.
- Shape padding reserves right/bottom space even for an outermost item; extrusion
  is already included separately. Border padding is outside all placements.
- With power-of-two sizing, defaults match the observed sample's trim threshold/margin/extrusion and
  POT single-sheet profile. This is not a generic `.tps` compatibility promise.
- Errors and results never change files. Atomic project replacement, manifest
  preservation, cache invalidation and worker scheduling belong to the caller.
- PNG metadata/colorspace are not propagated or gamma-corrected; portable @kurot/atlas/encode selects lossless indexed or RGBA8 output. Use colorMode 'rgba' for fixed RGBA8.
- Public root exports must stay free of Node/pngjs imports. No runtime library may
  gain an atlas dependency just to load prebuilt sheets.

## Task routing

| Task | Files |
| --- | --- |
| Input/output contracts | AtlasTypes.ts, options.ts, README.md |
| Crop/empty-source behavior | trim.ts, render.ts, pixel tests |
| Packing density/determinism | max-rects.ts, layout.ts, packing tests |
| Extrusion/transparent RGB | render.ts, pixel tests |
| PNG safety/encoding | encode/, png/index.ts, png.test.ts |
| Reskin/Editor persistence | Consumer service; outside this package |
| Sample compatibility and repeatable verification | docs/reference-validation.md, scripts/ |
| CLI asset watching, validation and future packing | docs/cli-integration.md |

Build and test from packages/atlas with pnpm; tests typecheck separately.
Every new exported function has an explicit return type. Keep new source files
under 300 lines and follow root docs/code-rules.md. Tests must remain self-contained;
the local ui-tps directories are read-only reference material, not CI dependencies.

See [GPU pages](gpu.md) for the native offline encoder, block isolation and page metadata.
