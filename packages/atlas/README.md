# @kurot/atlas

**0.7.0** · Deterministic packing, fixed-page placement, lossless PNG and optional native ASTC pages.

Existing 0.2 and 0.3 callers can keep their options. Search can produce new coordinates,
so regenerate PNG and JSON together. Identical sprites retain independent
placements unless you enable `deduplicate`.

When migrating from 0.1.x, use `sizeMode: 'power-of-two'` and `colorMode: 'rgba'`
if your consumer requires those formats. Regenerate the sheet JSON together
with the PNG because placement can change even with these options.

Independent, deterministic sprite-atlas tooling. Packs straight-alpha RGBA pixels
and outputs the flat `file`/`frames` sheet format consumed by Kurot. No dependency
on Core, UI, ui-document, ui-runtime or CLI; none of those packages depend on atlas.
It can be called by Reskin, Editor, a separate atlas tool or build automation.

## Entry points

- `@kurot/atlas`: pixel-only packing, portable ES2022, no Node or PNG imports.
- `@kurot/atlas/encode` provides portable synchronous PNG encoding for workers and Node.
- `@kurot/atlas/png` adds Node.js >=20 decoding via pngjs and re-exports the encoder.

This subpath's runtime minimum is independent of the repository build tools;
use Node 22.x (22.12.0 or later) when developing Kurot.

The package performs no filesystem I/O. Callers own reading, source-image storage,
project-path validation, resource manifests, worker scheduling and atomic saves.
The PNG functions are synchronous; run larger batches in your tool's worker.

## PNG example

After installing/linking the package into a tool:

```ts
import { readFile, writeFile } from 'node:fs/promises';
import { packPNGAtlas } from '@kurot/atlas/png';

const result = packPNGAtlas([
	{ name: 'r_btn_bet', png: await readFile('src/basis/r_btn_bet.png') },
	{ name: 'r_prg_thumb', png: await readFile('src/basis/r_prg_thumb.png') },
], { file: 'r_basis.png' });

// Demonstration only: a project editor must stage and commit the pair together.
await writeFile('export/r_basis.png', result.png);
await writeFile('export/r_basis.json', JSON.stringify(result.data, undefined, 2) + '\n');
```

Frame names are supplied explicitly and remain stable; the library does not
derive names from filesystem paths. Names start with an ASCII letter or digit,
followed by letters, digits, underscores, hyphens or dots. Duplicates are errors.
The `file` option is a PNG basename, resolved relative to the JSON by the consumer.

## Lossless PNG output

`encodePNG(image, { colorMode: 'auto' })` accepts straight RGBA8 and returns PNG
bytes. Pass the same option to `packPNGAtlas`. By default auto compares complete RGBA8 and
indexed files when possible, including palette overhead, and keeps the smaller.
Use `rgba` to force RGBA8 or `indexed` to require an exact palette. Indexed mode
fails with `palette-overflow` above 256 distinct RGBA values. It uses 1, 2, 4 or 8 bits per index and
retains partial alpha. The default compression compares plain and adaptive row filtering with
DEFLATE level 6. `compression: 'fast'` uses unfiltered level 1. `'best'`
keeps both standard streams and tries level 9 with plain, adaptive and Up
filtering. These budgets change CPU cost and byte count without quantization.

For interactive exports, opt into `sampleColorMode: true`. Standard auto mode
still checks every RGBA value for palette eligibility. On large eligible pages
it compresses four evenly spaced bands and accounts for palette overhead.
If indexed bytes are clearly smaller it skips the full RGBA trial. Small,
sparse or ambiguous samples fall back to both files. This deterministic
estimate may miss a smaller RGBA file on atypical artwork and can change the
winning layout. Leave it off for exhaustive color comparison, including when
testing tight file budgets. Forced formats, fast and best retain their previous behavior.

Direct encoding preserves all sample bytes, including hidden RGB. Packing first
clears RGB under zero alpha. Neither path copies source PNG metadata.

## Comparing encoded layouts

```ts
import { packEncodedAtlas } from '@kurot/atlas/encode';

const { png, data, width, height, trials } = packEncodedAtlas(sources, {
    goal: 'balanced', quality: 'standard', compression: 'standard',
    maxWidth: 2048, maxHeight: 2048, deduplicate: true,
});
```

Omitting `goal` preserves the shape preference of `packAtlas`. Explicit
`area` takes the smallest area found, even for very long strips. `balanced`
minimizes area times PNG bytes. `file` minimizes PNG bytes. The latter two
encode a shortlist of small layouts, at most 2, 3 or 6 for fast, standard
and best search respectively. Equal scores prefer smaller area and then
shorter sides. Deep search retains the standard finalists. The result
reports actual encodes in `trials`. These goals compare newly rendered
pages. Callers with an existing sheet can also compare the original bytes.

Search tries short-side, area, long-side, bottom-left and contact-point
placement, reducing trials for larger batches. Search and PNG compression
budgets are independent. Each trial renders one page. A previous winning
PNG can remain live while the next page is encoded.

With `deduplicate`, equal visible RGBA rectangles after trimming share a
placement. An exact comparison follows hashing. All names and individual
logical offsets survive. Downstream editors should replace shared images
by repacking independent sources. Leave this disabled for consumers that
write pixels in place or require non-overlapping frame records.

## Constrained export (development)

Set `maxArea` to limit output pixels independently of the decoded source budget.
`maxAspectRatio` bounds the long side divided by the short side. Search may pad
the short axis and reserves space on the shortlist for a shape-friendly layout.
`fitsAtlasSize(width, height, options)` applies the same geometry rules to an
existing page. Callers must check its encoded size separately.

The encoder accepts `maxBytes` and rejects the request if no shortlisted PNG fits.
For repeated compression previews, call `prepareEncodedAtlas(sources, options)`
once and invoke the returned function with different compression or byte limits.
Keep source buffers immutable while the plan lives. Release the plan to free them.
On overflow, inspect `AtlasError.reason` for `oversized-source`, `insufficient-area`,
`search-exhausted` or `byte-limit`. Only the first two prove geometric infeasibility.
Search is bounded and can miss feasible layouts.

## Pixel example

```ts
import { packAtlas } from '@kurot/atlas';

const result = packAtlas([
	{ name: 'red', width: 1, height: 1, pixels: new Uint8Array([255, 0, 0, 255]) },
]);
// result.image contains width, height and RGBA pixels; result.data contains the sheet JSON.
```

Pixel input is row-major, four bytes per pixel, straight alpha, 8-bit channels.
Uint8Array and Uint8ClampedArray are accepted. Source arrays and buffers are not
modified. RGB in fully transparent output pixels is cleared; semitransparent
colors and alpha are retained without premultiplication or gamma correction.

## Packing contract

One sheet, no rotation. The default compact mode uses the occupied bounds,
including extrusion and padding. MaxRects tries several widths, orders and
placement rules. Larger batches use fewer trials. Aspect ratios above 4:1 incur a
score penalty of 2% per extra unit, capped at 8%. Within 2% of the lowest
area-based score the shorter maximum side wins. For ordinary rounded dimensions the previous POT search provides an area ceiling when it succeeds. Selection is deterministic.
Use `sizeMode: 'power-of-two'` for consumers that require POT textures.
This is heuristic packing, not proof of an optimal layout; an overflow means
these searches did not fit within the requested limits. It does not reproduce
TexturePacker's exact placement or compressed PNG bytes.

| Option | Default | Contract |
| --- | --- | --- |
| `file` | `atlas.png` | PNG basename |
| `maxWidth`, `maxHeight` | 2048 | Integer 1–16384, checked after rounding |
| `sizeMode` | `compact` | `compact`, `multiple-of-four`, or `power-of-two` per axis |
| `quality` | standard | Deterministic search budget, fast / standard / best |
| `deduplicate` | false | Share identical rendered rectangles |
| `square` | false | Round both dimensions to the same side within both limits |
| `fixedSize` | omitted | Exact width and height, subject to size mode, square and allocation limits |
| `trim` | true | Crop transparent borders |
| `alphaThreshold` | 1 | Content alpha threshold, integer 1–255 |
| `trimMargin` | 1 | Retained source-pixel margin, clamped to original bounds |
| `extrude` | 1 | Copies nearest edge pixels, including corners, outside the frame |
| `shapePadding` | 0 | Empty right/bottom gap after each extruded rectangle |
| `borderPadding` | 0 | Empty outer sheet margin |
| `maxPixels` | 16777216 | Limits total decoded source area and output area |

Margin, extrusion and padding are integers 0–1024. maxPixels is an integer
1–67108864. Batches contain 1–4096 sources. PNG input has a 32 MiB per-file limit;
dimensions and a unique IHDR are checked before decoding a batch; interlaced image data is also checked against its pixel budget before the codec expands it. Static PNG input is normalized to
RGBA8; APNG is rejected. The input buffers, decoder intermediates and output may
coexist, so maxPixels is not a process-wide memory quota.

Trimming tests alpha >= alphaThreshold, retains trimMargin around that bounding
box, then stores source offsets and original dimensions. Pixels below the
threshold inside the retained rectangle are preserved. An empty cropped source
becomes a clear 1×1 frame at source offset 0, retaining original logical dimensions.
Set trim=false when retaining the original canvas is required.

```json
{
	"file": "r_basis_icon.png",
	"frames": {
		"r_icon_bars": {
			"x": 1, "y": 1, "w": 56, "h": 43,
			"offX": 6, "offY": 11, "sourceW": 64, "sourceH": 64
		}
	}
}
```

Reported rectangles exclude extrusion and padding. Uncropped frames omit offset
and original-size fields. Sheet metadata does not include TexturePacker ownership,
smartupdate, pivots, rotation or multipack links.

## Errors and integration boundary

`AtlasError.code` is `invalid-input`, `invalid-options`, `invalid-png` or
`atlas-overflow`. Decode failures retain their cause. Overflow never produces a
partial result or automatically enables rotation/multipack.

Resource keys and logical sprite sizes, rather than packed coordinates, connect
the output to skins. Keep source files as project-owned authoring assets. Preserve
manifest object-form `subkeys`, groups and resource-default nine-slice metadata
when replacing a sheet; validate grids against original dimensions. The library
does not edit these records, KUI XML, style.json or game code. A caller must commit
PNG/JSON and any changed resource metadata consistently and refresh its caches.

Not included: source-folder scanning, `.tps` parsing, GUI, filesystem transactions,
sprite deduplication, multiple pages, rotation, JPEG/WebP output, polygon meshes,
automatic scaling or CLI integration.

## Development and validation

```sh
pnpm --dir packages/atlas install
pnpm --dir packages/atlas build
pnpm --dir packages/atlas test
```

Unit tests use synthetic images and do not require the local game checkout.
Reference verification checks frame geometry, retained pixels, extrusion and
input-order determinism against supplied read-only assets. Format compatibility
does not promise identical packing to TexturePacker or establish game acceptance.

To repeat local reference verification, provide the sample project root and a new
output directory outside that project:

```sh
pnpm --dir packages/atlas verify:reference /path/to/kurot-project-kui /tmp/atlas-new
```

See [reference results and checks](docs/reference-validation.md),
[CLI integration and optimization proposals](docs/cli-integration.md), and
[architecture and API context](docs/ai-context.md).

### Multiple pages

Use `packAtlasPages(sources, options)` or `packEncodedAtlasPages` from
`@kurot/atlas/encode`. Both return arrays of the existing per-sheet result.
A fitting sheet keeps its original name and layout. Overflow produces siblings
such as `hero_p0.png` and `hero_p1.png`. Each frame belongs to exactly one page
and its rectangle is local to that page. There is no resizing or rotation.

Supply sources in playback order. The bounded search compares contiguous runs
with large-first groups, prioritizing fewer pages and then estimated area.
Within 1% it prefers playback order. This is a heuristic. Deduplication keeps
aliases together. The total source pixel guard still applies, size constraints
apply to each page, and maxBytes covers the combined PNGs. A sprite that cannot
fit on its own fails the export. Existing single-sheet APIs still reject overflow.

GPU page encoding and optional block isolation are documented in [GPU pages](docs/gpu.md).

### Place one edit on a fixed page

`findAtlasSpace(mask, stride, width, height)` returns the first free top-left coordinate
in row-major order, or `undefined` when the rectangle does not fit. The stride is the
page width in pixels. Use one byte per pixel and mark all reserved pixels with nonzero
bytes, including transparent areas of existing frames, extrusion and padding.

```ts
import { findAtlasSpace } from '@kurot/atlas';

const mask = new Uint8Array(8 * 4);
mask.fill(1, 0, 8); // Reserve the top row.
const position = findAtlasSpace(mask, 8, 4, 3); // { x: 0, y: 1 }
```

Include extrusion and padding in the requested size. The mask stays unchanged, so
reserve each result before placing another edit. Invalid input throws `AtlasError`.
Each dimension must be an integer from 1 to 16,384. The mask may contain up to
67,108,864 bytes and must hold a whole number of rows.
