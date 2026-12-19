# Output density, texture sampling and frame measurements

## Choose a backing size

Existing games keep the startup device pixel ratio (DPR) capped at 2.
A numeric `resolution` stays fixed. To follow changes in device density, pass
`resolutionPolicy` instead. Supplying both throws before player creation.

```ts
import { createPlayer } from '@kurot/core';

const canvas = document.querySelector('canvas')!;
const app = createPlayer({
    canvas,
    contentWidth: 1536,
    contentHeight: 864,
    resolutionPolicy: { maxResolution: 3, maxPixels: 3_000_000, maxDimension: 4096 },
});
app.start();
```

The adapter fits the stage to CSS space first. It then scales both backing
axes together, using the device ratio and the tightest limit. Each limit is
optional. The ratio must be finite and positive. Pixel area and side limits
must be positive safe integers. Rounding respects the area budget, which can
reduce effective density below 1. WebGL also caps both axes using the smallest
texture, renderbuffer and viewport limit. Canvas 2D has no portable hardware
limit query. Leave memory headroom for intermediate surfaces. A size limit
cannot guarantee allocation under memory pressure.

A 768 × 432 CSS canvas uses 1536 × 864 backing pixels at 2× and 2304 × 1296
at 3×. That costs 2.25 times as many pixels per full-screen pass. Logical
layout, touch coordinates and [source density](texture-density.md) stay
independent. Higher density cannot recover missing source detail.

```ts
app.screenAdapter.resolutionPolicy = {};          // Track native DPR within hardware limits.
app.screenAdapter.resolutionPolicy = undefined;   // Restore the capped startup rule using today's DPR.
app.screenAdapter.resolution = 1.5;              // Stop tracking and set a fixed ratio.
```

The adapter copies the policy and reevaluates on resize and supported DPR
media-query changes. Read `screenAdapter.resolution` for the scale before
integer rounding and `canvas.width` and `canvas.height` for the actual size.
Call `app.destroy()` when leaving the view to detach listeners.

### Rasterizing a stage-sized surface

In Core 3.7.1 or later, read these values on attachment and on `Event.RESIZE`.
The player updates the backing buffer and render transform before dispatch,
including changes that leave the logical stage unchanged.

| Stage property | Value | Typical use |
| --- | --- | --- |
| `renderScaleX` | Backing width / logical stage width | Width of a horizontal span in pixels |
| `renderScaleY` | Backing height / logical stage height | Height of a vertical span in pixels |
| `renderScale` | Larger of the two scales | Uniform density for a text or graphics surface |

For example, a 320 × 180 logical stage fitted into 640 × 361 backing pixels
has scales 2 and 361/180. A 100-unit horizontal span covers 200 pixels.
Stage adaptation and pixel rounding are included. Apply local transforms
separately when estimating an object's footprint. Multiplying by device DPR
again would count display density twice. A standalone Stage starts at 1
on each axis. Logical-only resizes preserve the last supplied scales.

## Reduce aliasing on small static images

Set `texture.bitmapData!.minification = 'trilinear'` on an isolated image
after loading it. Every view of that BitmapData shares the setting.

| Mode | WebGL sampling with smoothing enabled |
| --- | --- |
| `linear` (default) | Bilinear filtering at the base level |
| `mipmap` | Bilinear filtering at the nearest mip level |
| `trilinear` | Blend bilinear samples from adjacent levels |

Magnification stays linear. Disabling bitmap smoothing selects nearest
sampling. Canvas 2D retains browser sampling. Static mipmaps exclude video
elements and WebGL 1 pages with either dimension outside powers of two.

The renderer builds a full chain on demand and reuses it across views and
filter changes. Replacing the GL handle after context loss rebuilds it on use.
For an edited canvas call `BitmapData.invalidate(data)`. Repeated edits incur
repeated uploads and chain builds. Keep frequently updated pages linear.
A square power-of-two texture needs about one third more texel storage with
a full chain. Returning to linear retains that allocation until texture release.

Levels cover the entire page. Adjacent atlas frames can bleed together.
Prefer separate images or pages designed for mip filtering. Check transparent
edges against both light and dark backgrounds. Source matte fringes may need
asset cleanup.

## Choose a video owner

Use [VideoSource or VideoPool](video-playback.md) for managed clocks and
shared scene textures. They handle decoded-frame invalidation and can select
packed composition or standalone prefiltering. The manual examples below
apply when your application owns the media element and its clock.

## Restore packed video alpha

Core 3.9.0 and later support a single video with two equally sized planes stacked
vertically. The upper plane holds straight RGB. The lower plane holds
opacity in red. Wait for decoded dimensions, then create **one** wrapper
per playback clock. A 1024 × 1536 video yields a 1024 × 768 texture.

```ts
import { BitmapData, SpriteSheet, Texture } from '@kurot/core';

// The owner already drives playback and receives decoded-frame callbacks.
function packedAtlas(video: HTMLVideoElement) {
    const data = BitmapData.fromPackedVideo(video);
    const page = new Texture();
    page.setBitmapData(data);
    const sheet = new SpriteSheet(page);
    const icon = sheet.createTexture('icon', 0, 0, 256, 256);
    return {
        sheet, icon,
        onNewFrame: () => BitmapData.invalidate(data),
        stats: () => data.packedVideoStats,
        dispose: () => sheet.dispose(),
    };
}
```

Create the atlas once after the decoder reports valid dimensions. Missing
dimensions or an odd video height cause a `RangeError`. The factory does
not start playback or install frame callbacks. Call `onNewFrame` once per
new picture from your existing media clock, including after a seek. A
second sprite can use the same `icon` or another region of the same sheet.
All regions use coordinates within the **upper plane**. Creating another
view leaves the media revision unchanged.

Stop callbacks and detach all views before disposing the sheet. In this
example the page owns its `BitmapData`, so disposal also clears the video
element's `src`. Recreate the wrapper if decoded dimensions change.
Destroying just the player releases its own uploads and leaves the video
element available to its owner.

WebGL 1 and 2 upload the packed video and draw into a premultiplied target
in the same context. Each consumed revision costs at most one input upload
and one composition per live context in normal operation. Paused redraws
reuse the result. A restored context rebuilds on first use. Budget about
9 MiB for the example input and output at four bytes per pixel, plus
browser decoder surfaces. Neither mipmaps nor standalone video reductions
are applied to the assembled atlas.

### Compare the two paths

The optional `mode` argument to [`fromPackedVideo`](api/BitmapData-class/static-fromPackedVideo-method.md)
defaults to `'auto'`. To compare CPU and GPU costs, run the same scene again
with `BitmapData.fromPackedVideo(video, 'cpu')`. Keep the source, playback
rate, backing size and background unchanged. Use same-origin or CORS-enabled
video. Canvas and explicit [alpha tests](texture-density.md#texture-alpha-testing)
can build a CPU copy on demand even when WebGL is available.

Compare two [`packedVideoStats`](api/BitmapData-class/packedVideoStats-accessor.md)
snapshots from the same wrapper. Counters accumulate across contexts.

| Field | Meaning |
| --- | --- |
| `uploads` | Transfers to WebGL, including uploads of CPU-composited frames |
| `composites` | GPU passes restoring opacity |
| `cpuFrames` | Frame reconstructions on the CPU, including those triggered by alpha tests |
| `fallback` | Most recent WebGL setup reason, if present. `cpu` indicates an explicit choice. `precision`, `input-size`, `shader` and `allocation` select a CPU copy. For `output-size`, supply a smaller video. |

In one WebGL context, expect one upload and one composition per consumed
new revision on the GPU path. Without explicit pixel access, `cpuFrames`
should stay at zero. A paused redraw with the same live resources leaves
all three counts unchanged. Measure decoder drops separately. A browser
reporting zero total frames provides no drop rate.

## Downsample a standalone video

Core 3.8.0 or later supports `videoSampling` on `Video` and `BitmapData`.
Both default to `'linear'`. Setting `'prefilter'` declares that the video is
one complete, unpacked picture. The engine cannot identify the encoding or
atlas layout from a URL. Never opt in for a packed RGB/mask stream, an atlas
or an unknown page. The static `minification` setting still excludes videos.

```ts
import { Event, Video } from '@kurot/core';

const clip = new Video();
clip.fullscreen = false;
clip.muted = true;
clip.videoSampling = 'prefilter';
clip.width = clip.height = 134;
stage.addChild(clip);
clip.once(Event.COMPLETE, () => clip.play(0, true));
clip.load('media/icon.webm');
// When the owner leaves the scene, remove the clip and call clip.close().
```

`Video` keeps its selection across loads. Posters and DOM fullscreen output
use their existing paths. A video frame callback advances the shared
`BitmapData.contentVersion`. Without that callback, the player polls playback
counters minus reported drops, then the decoded frame count where available.
These counters can lead presentation. If neither exists, a change in media
time is an estimate and may overcount on fast displays. Paused seeks can
advance the version without starting playback.

For a custom player, keep its existing decoder, frame callbacks and teardown.
Create one `BitmapData` after a frame is available and reuse it across views.

```ts
import { Bitmap, BitmapData, Texture } from '@kurot/core';

const data = new BitmapData(element);
data.width = element.videoWidth;
data.height = element.videoHeight;
data.videoSampling = 'prefilter';
const texture = new Texture();
texture.setBitmapData(data);
const first = new Bitmap(texture);
const second = new Bitmap(texture);
// In the owner's existing new-frame callback, once per frame:
BitmapData.invalidate(data);
```

No second clock is installed on the element. Two wrappers or two decoders
with identical URLs have independent revisions. The renderer uploads the
latest revision on demand, once per context. A replacement handle, input size
or alpha declaration can require a new upload. Keep source dimensions and
texture views up to date when replacing a stream. Remove all views and
cancel callbacks before disposing an owning texture. `BitmapData.dispose()`
clears a video element's `src`. The `deleteSource` switch controls ImageBitmap
ownership only. Destroying a player releases its own GL resources and leaves
the element and other contexts alive.

### Choosing the level

WebGL uses the current render buffer's transform, including backing scale
and local axes. Offscreen draws use the raster size of that surface. The
renderer compares each projected edge with the decoded dimensions and uses
the smaller reduction ratio. It halves both dimensions at most three times,
stopping before either edge would be smaller than its projection or an odd
edge would need splitting. Each pass averages a 2×2 footprint in premultiplied
RGBA using a bilinear sample at its center. UVs, trim, anchor and geometry
remain unchanged. The final draw samples the chosen level linearly.

For a 512 × 512 frame shown at 134 × 134 backing pixels, all views share
one 256 × 256 RGBA8 target (256 KiB). A 100 × 100 view adds the 128 × 128
level (64 KiB). A full-size view still samples the original. These figures
exclude the upload, decoder surfaces, driver overhead and framebuffer metadata.
Each required level refreshes once per source revision. Unused levels remain
allocated but idle. Switching to `'linear'` retires them on next use.

| Draw condition | Effective behavior |
| --- | --- |
| `Bitmap.smoothing = false` | Nearest on the original video, even alongside filtered views |
| Small reduction, magnification, rotated atlas frame, partial UVs or mesh | Original upload |
| WebGL 1 with non-power-of-two dimensions | Original upload |
| Canvas 2D | Browser sampling with the existing smoothing flag |
| Incomplete or unavailable reduction target | Original upload for that render, retry on later demand |
| Restored WebGL context | Rebuild visible uploads and requested levels lazily |

Changing only the display scale can request another level while paused.
This may add one pass per missing level and does not re-upload the video.
Switching levels is discrete. Check slow zooms for visible transitions.
Prefer a suitable pre-sized source when available. Downsampling cannot
reduce decoding cost. Measure the target hardware before enabling it.

## Measure a change

```ts
app.player.setFrameStatsWindow(180);
// Read periodically, for example once a second.
const snapshot = app.player.getFrameStats();
// When finished, disable interval collection.
app.player.setFrameStatsWindow(0);
```

Collection starts disabled and the getter returns undefined. Each nonzero
setting starts a fresh window of 1–3600 render-start intervals. The snapshot
sorts a copy and returns nearest-rank p50Ms, p95Ms and p99Ms, samples and
longFrames (strictly over 50 ms). Empty timings are zero. Pause and stage
activation changes interrupt the interval spanning the transition. Earlier
samples remain until replaced. Intervals include scheduling and game work.
Measure video decoder drops separately.

Width and height are backing pixels. textureUploads and mipmapBuilds count
WebGL source submissions and chain builds over the renderer lifetime,
including periods when interval collection is disabled. Canvas reports zero.
Subtract snapshots to compare equal periods. These counts exclude framebuffer
allocation and do not measure GPU completion, byte volume or decoder activity.
