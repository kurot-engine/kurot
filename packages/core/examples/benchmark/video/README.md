# Video sampling benchmark

Use a clean browser window, keep it foregrounded, and fix the viewport,
device scale, display rate and power mode. Run from `packages/core` with Node 22.
The fixtures require VP9 with alpha. The timing runner needs video frame
callbacks and WebGL 2. The pixel tests also cover WebGL 1, Canvas playback
and a simulated callback fallback.

```sh
pnpm test:visual video-sampling
pnpm benchmark --host 127.0.0.1 --port 4174
```

Open [the WebGL 2 harness](http://127.0.0.1:4174/visual-regression/filter-tests.html?backend=webgl2)
on the Vite development server. The normal player ticker is stopped. Run the
following in the console. Keep screenshots and pixel comparisons outside timing
windows. A trial warms up for 10 seconds, then measures 60 seconds. The whole
matrix takes about 18 minutes.

```js
const { measure } = await import('/benchmark/video/VideoBenchmark.ts');
const cases = [
  ['linear', 512, false],
  ['prefilter', 512, false],
  ['mip-control', 512, false],
  ['linear', 256, false],
  ['prefilter', 512, true],
];
const results = [];
for (let round = 0; round < 3; round++) {
  for (const args of cases) {
    const result = await measure(...args);
    results.push(result);
    console.log(JSON.stringify(result));
  }
  cases.reverse();
}
```

Each render moves thirty 134 px tiles in a 900 × 750 backing store. The third
argument selects one independent player per tile. Otherwise all tiles share
one source. Only the isolated 512 px POT fixture can use `mip-control`. It
builds a full trilinear chain in the benchmark without changing SDK eligibility.
The optional sixth argument is a local same-origin standalone clip URL. Its
size must match the second argument. Never opt a packed or atlas file in.

- `frame` measures animation callback intervals, including delayed callbacks.
  `over50` counts intervals strictly above 50 ms. This is a foreground
  render-per-callback scenario. Record the actual display rate.
- `submit` and `repeated` are main-thread render submission times in ms for
  updates and reused frames. The GPU timer covers the full render on update
  frames, including uploads and reductions. Read results asynchronously.
  Missing `gpu` means no usable samples. Check `disjoint` and sample counts.
- `sources` reports deltas of each element's total and dropped video frames.
  These are browser playback counters. They do not measure render stalls.
- `updates` counts source revisions observed by the render loop. `uploads`
  counts renderer submissions, `passes` counts actual half-size draws and
  `mipBuilds` counts full experimental chains. Compare equal windows. A seek,
  loop or temporarily unavailable frame can shift processing across boundaries.

For a same-frame check, open a fresh harness and run the following. Change
`backend` in the URL to `webgl1` for the other backend. The fourth argument
retains PNG data URLs for inspection. The black and white metrics composite
the same premultiplied capture. Motion error is the mean absolute difference
between consecutive signed alpha errors against the moving master.

```js
const { compare } = await import('/visual-regression/video/quality.ts');
for (const source of [512, 256, 128]) {
  const captures = await compare(134, source, 16, true);
  console.log(captures);
}
```

The [original RGBA master](../../visual-regression/video/master.ts) generates
the reference and all three 30 FPS inputs. To regenerate the WebMs, install
ffmpeg with libvpx, then run `node --experimental-strip-types generate.mts`
from `examples/visual-regression/video`. Record file hashes and encoder
version. Compare 512 → 134 and 138 against the same timestamps before varying
source size, encoding or frame rate.

The [packed experiment](packed.ts) is separate. Run `await packed(packedCard())`
after importing both functions from `/benchmark/video/packed.ts`. With a local
seekable MP4 paused on a decoded frame, `await packed(video, 100)` checks CPU
and same-context GPU unpacking, then times 100 paired submissions after 20
warmups. This assumes RGB above a red-channel alpha plane of equal dimensions.
It measures host submission cost and does not establish GPU completion time
or continuous playback performance. No client media ships with this runner.
