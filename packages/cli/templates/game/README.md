# Kurot game project

This starter demonstrates resource loading, styled KUI controls, translations
and Tween animation. Extend `src/Main.ts` with your game's rules and interaction.

## Run and build

Use Node.js 22.x (22.12.0 or later) and pnpm. Run `nvm use` in this project if you use nvm:

```sh
pnpm install
pnpm dev
```

Open the URL printed by the server (default `http://localhost:3000`). Expect the
particle mascot followed by the translated starter interface and animated text.
If game resources are still loading when the mascot leaves, the game shows
its own progress bar until they are ready.
Refresh the browser manually after a successful rebuild.

```sh
pnpm build
pnpm exec tsc --noEmit --skipLibCheck false
pnpm release
```

Development output is `bin-debug/`; release output is
`bin-release/web/<timestamp>/`. Serve the generated directory over HTTP for
browser checks. `pnpm clean` removes both output trees.

The full declaration check requires CLI >= 3.6.1 for generated host skinParts;
rebuild after adopting it. Use the project's installed TypeScript compiler.
The CLI transpiles with esbuild; a successful build does not establish complete
TypeScript type correctness or gameplay behavior. Check console errors, resource
requests and the intended interactions in the browser.

## Project map

- [Project standards](docs/standards/project.md) cover game code, KUI layout and verification.
- `src/Main.ts` exports `prepareGame(reveal)`. It loads fonts, starts the Player
  with the Preloader and calls `reveal` after the first rendered frame. The
  sample tween waits for both the translated scene and the end of the splash.
- `src/Preloader.ts` shows loading phases and resource progress on the game
  stage. It can use project branding. Keep it independent of the theme and
  resources it helps load.
- `template/web/index.html` starts the inline mascot while importing Main.
  The bird holds until the Player can render. Reduced motion and browsers
  without WebGL 2 use a static bird. If you replace the splash, pass an async
  callback to `prepareGame` that reveals the game canvas by clearing `inert`.
- `src/StyleManager.ts`, `LocaleManager.ts` and `LifecycleHandler.ts` provide
  project styles, translations and lifecycle hooks.
- UI 5.2's default asset adapter uses the same Core `resource` loaded in Main.
  Use Core >= 3.3.0 for complete on-demand frame loading and shared requests.
  Use manifest names, sheet frames or image URLs as Image sources. See
  `node_modules/@kurot/ui/docs/asset-adapter.md` for cache ownership and custom adapters.
- `resource/default.res.json`: resource manifest; `resource/config/`: fonts,
  colors and language settings; `resource/lang/`: translation text.
- `resource/ui/skins/`: editable default KUI skins. For reusable controls, pair
  `src/components/<Name>.ts` with
  `resource/ui/components/<Name>Skin.kui.xml`; export the matching class name.
- `kurot.config.ts`: build/stage/component settings; `template/web/index.html`:
  authored HTML. Main uses `createPlayer({ canvas })` with the generated canvas
  attributes; edit stage defaults only in config. This requires Core >= 2.6.0
  within 2.x. With CLI >= 3.8.0 within 3.x, save stage edits, wait for the update
  and refresh the browser; structural build changes require restarting.
- `bin-debug/`, `bin-release/`, `.kurot/` and generated theme JSON: build outputs.
  Edit authored inputs; the CLI generates the Skin module and part declarations.

## Read only what the task needs

For UI creation, read [standard UI authoring](node_modules/@kurot/ui/docs/ui-authoring.md)
and the [complete ScoreHUD pair](node_modules/@kurot/ui/docs/recipes/score-hud.md).
They specify the project tree above, typed component/Skin pairing and caller-owned
cleanup, and ship since UI 3.6.2. If an older installation lacks them, use that
version's README/types or the engine checkout's `packages/ui/docs/` guides when
available; verify APIs against the installed version.
Keep any game-specific variations in this project's README/AGENTS rather than
re-reading engine source for ordinary UI tasks.

For gameplay, use Core's `docs/game-authoring.md` when available. In an engine
checkout, it links `examples/star-catcher`, a complete game with `pnpm check`.
The game guide ships since Core 2.5.5; Star Catcher is repository content.
Older installed packages retain the README/type-declaration fallback.

After installation, choose the relevant guide:

| Task | Installed documentation |
| --- | --- |
| Startup, display and input APIs | [Core README](node_modules/@kurot/core/README.md) |
| Resource loading | [Resource guide](node_modules/@kurot/core/docs/resource.md) |
| Tween/MovieClip | [Game README](node_modules/@kurot/game/README.md) |
| UI workflow, directories and cleanup | [UI authoring](node_modules/@kurot/ui/docs/ui-authoring.md) (UI >= 3.6.2) |
| Complete TS/Skin pair | [ScoreHUD](node_modules/@kurot/ui/docs/recipes/score-hud.md) (UI >= 3.6.2) |
| HUD, controls and skin lifecycle | [UI README](node_modules/@kurot/ui/README.md) |
| KUI/build commands | [CLI README](node_modules/@kurot/cli/README.md) |
| Fonts, colors and language startup | [Template guide](node_modules/@kurot/cli/docs/game-template.md) |

These links are project-relative and become available after installation.
Read package.json, pnpm-lock.yaml and `pnpm list --depth 0` for declared, locked
and installed versions. Use public `dist/index.d.ts` and re-exported declarations
to confirm APIs; older installations can lack newer guides. Published Game 2.0.0
has README/types but omits docs/. Use those before consulting versioned source.

The 2× default atlas needs Core >= 2.5.0 within 2.x; also satisfy the installed
UI's Core peer. ui-document supports this starter's stylesheet parsing.
CLI-compiled skins run through UI; add ui-runtime only for its materialization
features. Existing project dependencies remain project-owned.

## Release resource cache

This starter explicitly enables output.versionedAssets. Core >= 2.7.0 within
2.x and CLI >= 3.8.1 within 3.x version local resources with the release
build number; generated JS retains its filename hash. Development URLs are
unchanged. For native fetch/FontFace or Theme loading, use Core's
resolveResourceUrl. CDN cache keys must include v. See the installed CLI
[release guide](node_modules/@kurot/cli/docs/release-assets.md).
