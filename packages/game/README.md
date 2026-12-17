# @kurot/game

Game extensions for [@kurot/core](https://github.com/kurot-engine/kurot/tree/main/packages/core): chainable Tween animation, externally scheduled MovieClip playback, and common UI/network helpers.

> **Package version: 3.3.0.** Requires `@kurot/core@^3.0.0`. Targets ES2022 + evergreen browsers, same as core.

See [GPU pages](docs/gpu-pages.md) for MovieClipDataFactory.loadAtlas and PNG fallback. The optional native ASTC loader requires Core 3.7 or later.

## Callback ownership

Game 3 removes Tween.call receiver arguments and receiver options; callbacks run
without an implicit target receiver. The argument array is the second call
parameter. See [Tween callbacks](docs/tween-callbacks.md).

When URLLoader completes a SOUND request, the application owns the returned Sound. Reusing or closing the loader does not stop its channels or close its data; stop channels and close the Sound when the application is done with them.

## Installation

```bash
pnpm add @kurot/game@^3.1.0 @kurot/core@^3.0.0
```

`@kurot/game` declares `@kurot/core` as a peer dependency. Install both packages explicitly so the application controls the resolved core version.

Game 3 requires Core 3.x. The recommended installation includes nested/rotated
WebGL scroll clipping support (Core >= 2.1.1). Game has no dependency on UI,
ui-document or CLI and does not interpret KUI XML or project style.json.

Install Core 3 together with Game 3. Refresh old sheet manifests with
string-valued `subkeys` in Kurot Editor before launch. See the
[resource migration guide](../ui-document/docs/resource-nine-slice.md).

For the full list of changes in this release, see [CHANGELOG.md](./CHANGELOG.md).

## Documentation

For API lookup, open [capability topics](docs/api/topics.md) or the
[symbol index](docs/api/index.md), then read only the needed member pages.
[Coverage](docs/api/coverage.md) records signatures and remaining comment gaps
separately. The package distributes these references and the public guides in
`docs/`. Use the docs and declarations from the same installed version.

Start with the usage examples below. For scheduling, ownership and module
details, read [architecture](docs/architecture.md); contributors can use the
[AI context map](docs/ai-context.md) before exploring source. Installed packages
provide public signatures through `dist/index.d.ts` and its re-exported types.
Source paths in the context map refer to the engine repository.

## Tween

`Tween` owns its ticker registration automatically. Create a tween with
`Tween.get(target)` and append steps. All active tweens share one registration;
the first tick after registration captures the timestamp, and advancement
begins on the following tick.

### Basic animation

```ts
import { Ease, Tween } from '@kurot/game';

Tween.get(sprite)
	.to({ x: 320, alpha: 0.5 }, 400, Ease.cubicOut)
	.wait(120)
	.to({ x: 40, alpha: 1 }, 300, Ease.sineInOut)
	.call(() => console.log('animation finished'));
```

All durations are milliseconds. `to()` captures the target's current values when its step starts; `from()` applies the provided starting values and animates back to the captured values.

```ts
Tween.get(panel)
	.from({ alpha: 0, y: panel.y + 24 }, 220, Ease.cubicOut)
	.set({ visible: true });
```

### Repeat and yoyo

`repeat` is the number of **additional** playback cycles. `repeat: 0` plays once, `repeat: 2` plays three times in total, and `repeat: -1` repeats forever. With `yoyo`, every alternate cycle plays in reverse.

```ts
// Infinite pulse: 1 → 1.12 → 1 → ...
Tween.get(icon, { repeat: -1, yoyo: true, ease: Ease.sineInOut }).to({ scaleX: 1.12, scaleY: 1.12 }, 180);

// `loop: true` remains available as the compatibility alias for repeat: -1.
Tween.get(cursor, { loop: true }).to({ alpha: 0.2 }, 300).to({ alpha: 1 }, 300);
```

`call()` and `set()` run only during the forward pass; yoyo does not invoke them again while reversing.

### Await completion

A Tween is thenable. Await it when sequencing asynchronous game/UI work:

```ts
async function closeDialog(dialog: { alpha: number }): Promise<void> {
	await Tween.get(dialog).to({ alpha: 0 }, 180, Ease.quadIn);
}
```

The promise resolves when the tween completes or is removed, so teardown code does not need a separate completion path.

### Pause, seek, and cleanup

```ts
const tween = Tween.get(card, { paused: true }).to({ x: 300 }, 500).wait(100).to({ rotation: 15 }, 150);

// Start or pause one tween.
tween.resume();
tween.pause();

// Apply the sequence as if 275ms had elapsed. Callbacks are not run while seeking.
tween.setPosition(275);

// Manage every active tween targeting an object.
Tween.pauseTweens(card);
Tween.resumeTweens(card);
Tween.removeTweens(card);

// Manage all active tweens.
Tween.pauseAll();
Tween.resumeAll();
Tween.removeAllTweens();
```

### Tween options

| Option                             | Description                                                       |
| ---------------------------------- | ----------------------------------------------------------------- |
| `repeat?: number`                  | Additional cycles; `-1` repeats forever.                          |
| `yoyo?: boolean`                   | Reverse every alternate cycle.                                    |
| `loop?: boolean`                   | Compatibility alias for infinite repeat when `repeat` is omitted. |
| `ease?: EaseFunction`              | Default easing for property steps.                                |
| `paused?: boolean`                 | Create the tween paused.                                          |
| `position?: number`                | Apply this forward-sequence position on the first active tick.    |
| `ignoreGlobalPause?: boolean`      | Continue while `Tween.pauseAll()` is active.                      |
| `onChange?: (tween) => void`       | Runs after each update, including the final one.                  |
| `onLoopComplete?: (tween) => void` | Runs after each cycle that will repeat.                           |

Common easing functions include `Ease.linear`, `Ease.sineInOut`, `Ease.cubicOut`, `Ease.backOut`, `Ease.elasticOut`, `Ease.bounceOut`, and `Ease.cubicBezier(...)`.

## MovieClip

`MovieClip` is a display object for sequence-frame animation. It **does not own a ticker or calculate elapsed time**. Your game loop decides when a logical animation frame has elapsed, then calls `advanceFrame()` once for each active clip.

This keeps the engine's animation clock centralized and makes frame stepping explicit.

### Simple texture array

For a simple fixed-rate sequence, build data directly from textures:

```ts
import { MovieClip, MovieClipData } from '@kurot/game';

const data = MovieClipData.fromTextureArray([idle1, idle2, idle3, idle4], 12);
const clip = new MovieClip(data);
clip.play(-1);
```

`data.frameRate` is timing metadata for your external scheduler. `MovieClipData.addFrame()` is the lower-level API used by resource adapters or dynamically assembled animations.

### Kurot MovieClip

For a [`MovieClipAtlas` descriptor](docs/api/MovieClipAtlas-interface.md),
pass borrowed textures in page order to `MovieClipDataFactory.fromPages(descriptor, textures)`
or acquire them through the resource owner with `loadPages`.

```ts
import { MovieClip, MovieClipDataFactory } from '@kurot/game';

const asset = await MovieClipDataFactory.loadPages(
    descriptor,
    file => acquireTexture(directory + file),
    file => releaseTexture(directory + file),
);
const clip = new MovieClip(asset.factory.generateMovieClipData());
// After all clips using this asset have stopped and been detached:
asset.dispose();
```

The callbacks own reference counting. Failed loads release every successfully
acquired page, including late arrivals. Regions select a zero-based page.
Offsets, durations, labels and events use the existing MovieClip conventions.
A paged factory has no single texture or spriteSheet. Create a new factory to
replace its atlas. Legacy mc/res files still use the single-texture constructor.

The factory reads `descriptor.clips` and `descriptor.regions` directly. Its
`atlas` getter returns the borrowed descriptor. Keep it unchanged for the
lifetime of the factory. Reading `mcDataSet` creates a compatibility view
of those two tables. For optional GPU pages use [loadAtlas](docs/gpu-pages.md).

### Legacy single-page imports

For an existing `mc/res` file, pass a `LegacyMovieClipDataSet` and its texture to the constructor.

```ts
import { MovieClip, MovieClipDataFactory } from '@kurot/game';

const factory = new MovieClipDataFactory(egretMovieClipDataSet, atlasTexture);
const data = factory.generateMovieClipData('hero_run');
if (!data) {
    throw new Error('MovieClip "hero_run" was not found');
}

const clip = new MovieClip(data);
clip.play(-1);
```

The factory handles atlas regions, per-frame `x`/`y` offsets, frame `duration`, labels, frame events, and generated-data caching.

```ts
factory.enableCache = false; // Generate fresh data on each request.
factory.clearCache();
```

### External frame scheduler

Call `advanceFrame()` from one centralized scheduler. The example below drives clips at 12 logical frames per second even if `ENTER_FRAME` runs at a different frequency or a render frame stalls.

```ts
import { Event, getTimer } from '@kurot/core';

const playingClips = new Set<MovieClip>([clip]);
const frameDuration = 1000 / data.frameRate;
let elapsed = 0;
let lastTime = getTimer();

stage.addEventListener(Event.ENTER_FRAME, () => {
	const now = getTimer();
	elapsed += now - lastTime;
	lastTime = now;

	while (elapsed >= frameDuration) {
		elapsed -= frameDuration;
		for (const movieClip of playingClips) {
			movieClip.advanceFrame();
		}
	}
});
```

Use a separate accumulator when clips intentionally have different frame rates, or normalize exported animations to a shared logical frame rate.

### Playback, labels, and events

```ts
import { MovieClipEvent } from '@kurot/game';

clip.addEventListener(MovieClipEvent.FRAME_CHANGE, () => {
	console.log('current frame:', clip.currentFrame);
});
clip.addEventListener(MovieClipEvent.LOOP_COMPLETE, () => console.log('cycle complete'));
clip.addEventListener(MovieClipEvent.COMPLETE, () => console.log('playback complete'));

// -1 loops forever; a positive number is the total number of plays.
clip.play(3);

// MovieClip labels play their inclusive start/end range.
clip.gotoAndPlay('attack', 2);

// Numeric frames are 1-based. Manual navigation always stops playback.
clip.gotoAndStop(5);
clip.prevFrame();
clip.nextFrame();
```

For programmatically assembled data, label ranges and frame events use 0-based indices:

```ts
const data = new MovieClipData();
data.addFrame(attackStart, 1000 / 12);
data.addFrame(attackHit, 1000 / 12);
data.addFrame(attackEnd, 1000 / 12);
data.setFrameLabel('attack', 0, 2);
data.setFrameEvent(1, 'hit');
```

| MovieClip member                        | Description                                                                                                 |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `play(playTimes?)`                      | Start/resume playback. `-1` loops forever; a positive number is total plays; `0` keeps the current setting. |
| `advanceFrame()`                        | Advance one externally scheduled logical frame.                                                             |
| `stop()`                                | Stop on the current frame.                                                                                  |
| `gotoAndPlay(frameOrLabel, playTimes?)` | Jump and start a new playback session; a label uses its declared range.                                     |
| `gotoAndStop(frameOrLabel)`             | Jump and stop.                                                                                              |
| `prevFrame()` / `nextFrame()`           | Manual one-frame navigation; both stop playback.                                                            |
| `currentFrame`                          | Current 1-based frame number.                                                                               |
| `currentFrameLabel` / `currentLabel`    | Exact or nearest preceding label.                                                                           |

## Other modules

| Export                                     | Purpose                                                                       |
| ------------------------------------------ | ----------------------------------------------------------------------------- |
| `TweenGroup`                               | Manage a named group of Tweens with `pause()`, `resume()`, and `removeAll()`. |
| `ScrollView` / `ScrollPolicy`              | Inertial scroll container and policy enum.                                    |
| `URLLoader` / `URLRequest`                 | Resource loading and request helpers.                                         |
| `ParticleSystem` / `GravityParticleSystem` | Particle effect display systems.                                              |

## License

MIT
