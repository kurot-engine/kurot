# Inline video textures and shared playback

Core 3.11.0 adds [VideoSource](api/VideoSource-class.md) and
[VideoPool](api/VideoPool-class.md). Both own inline browser video elements
and work with Bitmap, SpriteSheet, Canvas 2D and WebGL 1/2. Use the existing
[Video](api/Video-class.md) display object for a built-in poster, fullscreen
DOM playback or its existing event contract. Applications that already own
a video element can keep [manual frame invalidation](render-quality.md#restore-packed-video-alpha).

## One clock with playback controls

```ts
import { Bitmap, VideoSource } from '@kurot/core';

const image = new Bitmap();
const clip = new VideoSource({
    url: 'resource/video/loop.webm',
    loop: true,
    muted: true,
    videoSampling: 'prefilter',
});

async function start(): Promise<void> {
    if (await clip.play()) {
        image.texture = clip.texture;
    }
}

function leave(): void {
    image.texture = undefined;
    clip.dispose();
}

void start();
```

Mount the bitmap in your display tree and call `leave()` when leaving the scene.
A source preloads one URL. Relative resource URLs use the release version
resolver. Serve cross-origin files with anonymous CORS access. The element
plays inline, muted by default. Looping defaults to false. Use fixed dimensions
for the lifetime of each clip and create a new source to switch renditions.

- `play()` and `resume()` return a promise of a boolean. True means playback
  started and the first texture is available. False covers a blocked or failed
  attempt, an interrupted request, a newer attempt, pause, page suspension or
  disposal. Check `state` and `error` before choosing a fallback. A late promise
  cannot override a newer request. A successful attempt does not guarantee
  uninterrupted playback.
- The source can be `loading`, `ready` (preloaded), `playing`, `buffering`,
  `paused`, `blocked`, `ended`, `failed` or `disposed`. Use a poster while
  `texture` is undefined. To handle autoplay denial, retry `start()` directly
  in a user gesture. A failed source is terminal. Dispose it before trying
  a different file. A blocked source may already have an image.
- Set `startTimeout` in milliseconds to bound the wait for playback and the first
  image on each attempt. The default zero leaves that decision to the browser.
  A timeout fails the attempt and pauses the media. Later buffering retains
  the image and waits for the browser. The application selects the deadline
  for switching files or falling back to a poster.
- `pause()` preserves the last image. Set `position` in seconds for a seek,
  including while paused. `playbackRate` takes a positive multiplier subject to
  browser support. Hidden pages suspend playback. Restoring the page resumes
  requested playback and respects an explicit pause. A start requested while
  hidden resolves false and remains requested. Read `texture` again on return.
- `dispose()` is idempotent. Detach all views first. The caller owns the
  playback lifetime independently of stage attachment and player destruction.

## Share within a scene

Acquire once per consumer and keep the handle while that view needs the clock.
An active key must use matching URL, rate hint, loop, mute, start timeout,
sampling and packed options. Conflicting requests throw. Give separately
timed instances different keys, even when the URL is identical. For independent
seek or speed control use separate VideoSource instances.

```ts
import { Bitmap, VideoPool } from '@kurot/core';

const pool = new VideoPool({ maxIdle: 2, idleTimeout: 1600 });
const options = { url: 'resource/video/icon.webm', loop: true, frameRate: 30 };

function attach(icon: Bitmap) {
    const lease = pool.acquire('icon-idle', options);
    return {
        update(): void {
            const texture = lease.texture;
            if (texture && icon.texture !== texture) {
                icon.texture = texture;
            }
        },
        release(): void {
            icon.texture = undefined;
            lease.release();
        },
    };
}
```

Call `update()` in the existing view refresh until the texture is bound. Two
calls to `attach` share the same source. Each handle has read-only `texture`,
`state` and `error`. A lease starts automatically on first demand unless the
pool or page is suspended. In a batch of replacements, acquire the new leases,
rebind the views, then release the obsolete leases. A released handle reads
as disposed and releasing twice is safe. A lease is a reference to a shared
timeline. Never dispose its borrowed texture, its SpriteSheet page, its
BitmapData or its underlying element.

- `pool.pause()` pauses this group and flushes retained sources. `pool.resume()`
  resumes the group and can be called directly in a gesture to retry blocked
  sources. Ended one-shots stay ended until their last lease is released.
- By default the final release closes the source immediately. Set **both**
  `maxIdle` and `idleTimeout` (milliseconds) above zero to opt into warm reuse.
  The example values describe one workload. Only playing sources are parked.
  They retain the last image and playback position. Use immediate release for
  effects that must always restart. Oldest idle entries are evicted first.
  Expiry runs independently of stage rendering and is checked at acquisition
  even if a browser delayed its timer. An incompatible idle entry is replaced.
- Page suspension discards idle entries. Call `pool.clearIdle()` on a quality or
  asset group change. Active leases are never evicted to satisfy the idle limit.
  Call `pool.dispose()` on scene exit to close every source, including outstanding
  leases. Acquiring after disposal throws. If a cleanup hook fails the pool
  attempts all releases before reporting an AggregateError.
- `pool.stats` returns a snapshot. `active` counts referenced clocks including
  paused, blocked and pending sources. `idle` counts parked clocks. `peak`
  measures the largest simultaneous active plus idle count, including transient
  overlap. `created` counts opened sources and `reused` counts idle revivals.
  These are element counts. Measure browser drops, stage intervals and GPU
  work separately with the [measurement guide](render-quality.md#measure-a-change).

## Rendering and frame delivery

Each source drives one BitmapData revision stream. The browser's video frame
callback is preferred. When callbacks are missing or stop arriving, the clock
polls available frame counters or estimates from media time. Supply `frameRate`
only for known constant-rate media to estimate frame indices. It does not
change playback speed. Do not call BitmapData.invalidate on a managed source.
Each WebGL context shares its upload across the page's views and rebuilds
missing resources on demand after context restoration.

- Ordinary clips default to linear sampling. Use [prefilter](render-quality.md#downsample-a-standalone-video)
  only for complete, isolated pictures. Keep ordinary video atlases linear.
- For [packed alpha](render-quality.md#restore-packed-video-alpha) use
  `{ url: 'resource/video/page.mp4', packedAlpha: 'auto', loop: true }`.
  Packed input needs two equal vertical planes. Prefilter is rejected. Build a
  SpriteSheet from the borrowed page once it is ready. The application owns
  the frame rectangles and atlas order. Drop references to the sheet before
  releasing the page.
- `source.setPackedMode('cpu')` and `pool.setPackedMode(key, 'cpu')` change
  composition for the entire clock. Pass `'auto'` to restore GPU selection.
  Existing views keep the same texture, BitmapData and playback position.
  New acquisitions of that key must match the new mode. Canvas uses CPU
  reconstruction. Mode changes release old composition resources and reset
  their counters. A pool switch only affects an active key.

## Verify changes

Run `pnpm test` and `pnpm test:visual video-pool.spec.ts video-sampling.spec.ts`
inside packages/core. The browser cases use local WebM fixtures for shared
uploads, independent playback, paused seeks, idle revival and cleanup. The
sampling suite also covers packed composition, context restoration and the
existing Video display object.
