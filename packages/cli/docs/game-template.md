# Game template startup and project services

The game template owns its style/font/language initialization, HTML, README and
AGENTS entry. The empty template stays Core-only. New scaffolds receive these
files; existing projects keep their own authored resources and instructions.
For UI organization and component/Skin pairing use
[standard authoring](../../ui/docs/ui-authoring.md) and the
[ScoreHUD recipe](../../ui/docs/recipes/score-hud.md).

## Files

- resource/config/style.json declares the primary font role and skin text colors.
- resource/assets/fonts contains unmodified Chakra Petch regular (400) and bold (700)
  files, with OFL.txt. Source: [Google Fonts](https://github.com/google/fonts/tree/main/ofl/chakrapetch).
- resource/config/locale.json enables English and selects en_US by default.
- resource/lang/lang_en_US.properties contains the scene title, button and descriptions.
- default.res.json registers locale_json and lang_en_US_properties in preload.
  style.json and fonts are read directly and need no manifest entries.

## Startup order

1. The page imports the entry module and starts its own particle splash in parallel.
2. The entry's `prepareGame(reveal)` calls StyleManager. It validates the stylesheet
   through ui-document and waits for every configured FontFace before registering
   the faces and publishing the default font family and numeric color palette.
3. Main sets TextField.default_fontFamily, attaches the project's `Preloader`
   and starts one Player on a hidden, sized game canvas.
4. The first post-render `ENTER_FRAME` calls the page's `reveal` callback.
   It finishes the splash and reveals the Player. In parallel, Main loads the
   manifest, theme and preload group, reporting progress to `Preloader`.
5. LocaleManager selects the language. Main replaces the Preloader with the
   translated scene and starts the sample tween once the canvas is visible.

On a fast load, the first visible frame can already contain the scene. If
resources are pending at reveal, the player sees their progress immediately.
The project can extend `src/Preloader.ts` for game-specific artwork, connection
status or other startup steps. Its initial view must work before theme loading.

If startup fails, the page removes the splash, displays a reload message and
logs the cause. A failed theme request also rejects startup.
Templates do not implement live font/theme/language replacement.

The game starter uses UI 5.2's DefaultAssetAdapter with the shared Core Resource;
it needs no project-specific adapter registration. Use Core >= 3.3.0 for complete
on-demand frame loading and shared URL/group requests. The manifest must precede
skins that use its names. See [image sources and cache ownership](../../ui/docs/asset-adapter.md).

## Stage defaults

Both starters use `createPlayer({ canvas })`. Configure width, height, scale mode,
orientation and frame rate in `kurot.config.ts`; the CLI writes canvas attributes.
This requires Core >= 2.6.0 within 2.x, documented in
[stage configuration](../../core/docs/stage-configuration.md). Explicit options
remain available for intentional overrides. In dev, save stage settings, wait
for the configuration update and refresh the browser with CLI >= 3.8.0 within
3.x; no dev restart is needed.

## Release resources

Both starters enable output.versionedAssets. Resource queries use the release
build number with Core >= 2.7.0 within 2.x and CLI >= 3.8.1 within 3.x. The game
starter resolves native style/font and Theme requests through resolveResourceUrl.
Font requests precede Player creation. See [release resources](release-assets.md).

## HTML brand splash

The `game` starter's `template/web/index.html` draws the Kurot bird and wordmark
from paths. The HTML overlay has no logo request, progress bar or pointer interaction.
The animation lasts about three seconds on a fast load. After two seconds
the assembled bird holds while the rain continues until the first Player frame
is ready. The particles then disperse over about one second.

The animation uses a separate WebGL 2 canvas. Hidden tabs pause its clock.
Reduced motion or unavailable WebGL 2 selects a static Canvas 2D bird with no
minimum delay. A lost splash context skips the remaining animation. Cleanup
cancels frame requests, removes listeners and releases the splash canvas.

To replace the splash, keep the entry import and call `prepareGame(reveal)`.
The async `reveal` callback clears `inert` once the transition ends. The game canvas
must retain layout dimensions while hidden. In the CLI source checkout,
`pnpm generate:splash` bundles `splash/` into the marked section of the HTML.
This step runs during template maintenance only. The CLI build checks that
the inline code matches its sources.

## Change fonts and colors

The [default KUI skins](default-ui-skins.md) use Kurot-owned textures under
resource/assets/ui/kui and a matching color palette. Skin state text colors compile from the
project stylesheet; texture colors are baked into the PNG, without live palette
switching. Templates inherit project fonts and retain the existing licensed files.

Font keys such as primary produce stable aliases such as kurot-primary. Replace
files and update style.json resource-relative paths, retaining weight 400 and
unique weights. Default skins inherit the configured font; explicit Label fontFamily
values still override it. Existing stylesheet files must contain valid font definitions.
Keep the font's applicable license with any replacement distribution.

Label state colors use textColor.disabled="@style:colors:disabled-text". The CLI
compiles these references into numbers. Dynamic application code reads the same
palette through StyleManager.getColor('disabled-text'); enabled state behavior and
restoration of a normal color remain application responsibilities.

## Add languages

Use the Editor's language window to add a code, create its properties file and
update locale.json/default.res.json together. Only English is initially enabled.
Manual additions must use lang_<code>_properties text resources in preload.

LocaleManager accepts the project default or URL ?lang=fr / ?lang=fr_FR / ?lang=fr-FR.
A full code match wins, then a matching base language, then the configured default.
The default may be empty. Absent configuration or an empty language list clears registrations;
enabled languages with unavailable text resources or an invalid default fail before
publishing the new set. The last successful set is retained on initialization failure.

getString(key, ...args) reads the current translation, then English, then the key.
An explicitly empty translation remains empty. The simple properties format uses
one key=value per line, #/! comments, common escapes including newline/Unicode,
and {0}, {1} placeholders. Continuation lines and Java properties' colon-only
separators are not supported. UI translation is explicit; it is not an engine binding.
