# @kurot/cli — AI context map

[`@kurot/cli@5.5.1`](https://www.npmjs.com/package/@kurot/cli/v/5.5.1)
runs on Node.js >= 22.12.0 and depends on `@kurot/ui-document@^0.16.0`.
Projects supply their own Core/UI runtime.
Read [architecture](architecture.md) for the plugin pipeline; the source and
configuration exports establish current behavior. For TypeScript configs, the CLI ships its own loader; consumers on Node 22 do not install one. Dev reloads only the edited root, not imported helpers.

RichLabel `outlineLayout` is an optional component enum, never a Span style
or inserted default. KUI support requires document >=0.15.0, CLI >=5.2.0 or
runtime >=0.14.0, and native UI >=5.3.0. See [text components](text-components.md).

For optional Core GPU imports, shared constructors, worker packaging and deployment, read [GPU textures](gpu-textures.md).

## Directory map

```text
src/
├── index.ts                       Commander entry
├── define.ts                      public configuration type exports
├── commands/                      build, dev, create, clean
├── core/
│   ├── config.ts                  configuration loading and validation
│   ├── project.ts                 resolved paths, dependencies, namespaces
│   ├── pipeline.ts                BuildContext and ordered plugin runner
│   ├── dev-server.ts              build and resource watchers
│   ├── static-server.ts           loopback output server, HEAD and single byte ranges
│   ├── output-path.ts             shared build, dev and clean directory validation
│   ├── resource-watcher.ts        recursive resource + shallow parent watch/reconnect
│   ├── resource-asset-sync.ts     content comparison, staged writes and deletion reconciliation
│   ├── diagnostics/               stable codes and JSON/JSONL output
│   ├── components/                reusable component discovery
│   ├── kui/                       UIDocument → SkinIR → ESM compiler
│   └── plugins/                   build stages
└── utils/
```

Project templates are under `templates/game` and `templates/empty`.
`src/core/template.ts` fetches the three game standards from
[kurot-engine/standards](https://github.com/kurot-engine/standards) on `main`
when creating a project. Maintain the shared rules there. Keep the
[bundled standards](standards/project.md) available for offline creation.
Template README and AGENTS links resolve from the generated project root. The game
template supplies paired KUI/TS components, default skins, a 2× atlas, palette,
fonts, translations and splash HTML. In the CLI source checkout, edit the
particle renderer in `splash/` and run `pnpm generate:splash` to refresh the
inline script. See [template startup](game-template.md) and
[default skins](default-ui-skins.md).

## Native text compilation

The compiler registers BitmapLabel, EffectLabel and RichLabel through
ui-document. `kui/validate-text-components.ts` validates their properties and
states before palette expansion. Project classes keep their own contracts.
`Span` and `ColorStop` are data. Only component IDs become parts. Explicit
empty gradients emit `undefined`, empty text flows remain arrays. Only
width/height use percent conversion. EffectLabel requires document 0.16 and UI 5.4
or later. See [native text](text-components.md).

## KUI compilation

`ui.skinRegistration: "module"` exports `skinFactories` without global writes.
Both modes export the map; the default global mode retains Theme registration.
Read [module skins](module-skins.md) for loading the generated defaults and hashed
module into a local UIContext. The current field-binding workflow uses UI 4.
The CLI mode does not require
upgrading existing global applications or add a Core/UI dependency to CLI.

`.kui.xml` is the only authored UI format. `compile-kui.ts` recursively scans
`ui.sourceDir` and parses every document with `@kurot/ui-document`. Appearance
assets are adapted by `kui/kui-parser.ts` to the compiler-private `SkinIR`,
then `skin-module-builder.ts` bundles generated factories.

A Skin document root declares `class`, the generated skin registration name,
and may declare `states`. The native Skin is nonvisual: root dimensions
configure its size metadata, and its direct visual children become
`skin.elementsContent` on the host Component without an extra Group. Display
transforms such as `flipX`/`flipY` belong on those children. Overrides use local
`property.state` attributes. Storage IDs and runtime mapping metadata are not
authored XML fields. Visual children use [includeIn](state-children.md) for actual state membership, independent of visibility.

The compiler validates centered-flip booleans on display nodes and named-state
overrides, including CLI-only controls. Malformed values and flags on the
nonvisual Skin root fail compilation. Negative scales are preserved.

The CLI requires `@kurot/ui-document@^0.16.0`. Schema-defined strings, including
numeric/boolean-looking text and state text, are literal attributes without
backslash type escaping. Old synthetic prefixes become literal characters;
do not migrate them silently. Numeric/boolean properties and schema-free
collection fields retain their existing rules.

The theme JSON at `resource/default.thm.json` is fixed generated output. It is
derived from built-in naming conventions and configured project component
pairs, and contains `skins` plus `skinsJs`; it is never read as an authored
input. Duplicate conventional mappings are errors.

`SkinIR` is intentionally smaller than `UIDocument`. It contains resolved
runtime classes, assignments, visual children, layout descriptor children,
and native `SetProperty` and `AddItems` state overrides. Reuse, data contracts, actions, and editor
transactions stay in `@kurot/ui-document` and `@kurot/ui-runtime`.

Successful compilation writes `.kurot/skin-parts.d.ts` from the same IR. Every
explicitly identified node inside the Skin is a skin part, with its `id`
as the part name. Internal nodes can omit `id`; the declaration augments
`SkinPartsMap` and narrows matching exported
component classes. The file is development metadata and is excluded from
runtime output.

The generator narrows otherwise untyped host `skinParts` through a getter signature,
preserving explicit generic Skin types and Component's accessor kind under `skipLibCheck=false`. Regenerate after
authored Skin changes; keep generated declarations out of manual edits.

Application classes use type-only `declare` fields and direct access. The CLI
uses TypeScript as a Node-side runtime dependency to resolve actual SDK/project
types, inherited fields, optional variants and native `@skinPart` slots. Syntax
analysis discovers host associations without regex or project execution. Validation
runs before output installation and on application/namespace watch rebuilds.
Failed watch builds retain last good JS/declarations; corrected KUI retries them.
See [field checks](skin-part-fields.md).

## Typed native data fields

`skin-part-data-types.ts` handles only unknown item arguments of actual SDK
constructors during field validation. `skin-host-generic-names.ts` keeps SDK data
arguments out of Skin association discovery, retaining ItemRenderer TSkin first.
Do not replace these with blanket generic erasure or short-name identity checks.
The generated XML/factory format remains unchanged. Typed list fields require
UI 4.2.x or 5.x and CLI >= 4.1.1 within 4.x; other UI 4
contracts retain their existing requirements. See [field checks](skin-part-fields.md).

## Reusable components

With `ui.components`, `<Name>.ts` under `sourceDir` pairs with
`<Name>Skin.kui.xml` at the same relative path under `skinDir`. The source must
export `<Name>`; the paired Skin supplies its own `class`. Discovery creates the
namespace entry, skin association, and development component catalog. Component
names must be unique inside the configured namespace.

Manual `ui.namespaces` entries remain available for project barrel files. A
manual prefix cannot conflict with `ui.components.namespace`.

## Non-obvious behavior

- `--watch` uses development mode even when `--release` is also supplied.
- Real KUI parse or code-generation failures abort the current build. Dev watch
  keeps the last successful bundle and retries on the next edit.
- Unknown KUI tags are warnings in normal development, and errors under
  `--strict` or release policy.
- Machine diagnostic modes own stdout: build emits one JSON result; dev emits
  JSONL lifecycle events.
- Dev watches all resource assets even without UI, emits
  resource-change for copy-only batches, retains KUI requirements across mixed
  batches, and reconciles deletions. Browser refresh remains manual; HTTP is
  no-store. Per-file staging/rename is not an atomic atlas pair transaction.
  See [resource watching](dev-resource-watching.md) and
  [media requests](dev-resource-watching.md#media-requests) for range handling.
- `compileSource` builds application and namespace entries together. Relative
  paths, tsconfig aliases and the Skin import map share the same implementation;
  a barrel's private imports are not exports of its public specifier.
- Engine and custom namespace chunks share `ctx.outputs.engine` because the
  import-map writer treats both as external specifier mappings.
- Engine and reusable namespace bundles preserve class names in both modes.
  Self-referencing classes retain stable names in both modes because Theme
  fallback uses constructor names.
- The Skin module builder stages output in a temporary directory and installs a
  bundle only after every Skin succeeds.
- `cleanOutput` wipes the active output directory at the start of each build.
  The standalone `clean` command removes both development and release output.
- `create` queries npm for SDK versions and downloads standards in parallel.
  Failed registry lookups fall back to `latest`. The standards share a three-second
  timeout and fall back as a set. Local write failures propagate to the command.
- Release output is timestamped and `manifest.json` exists only in release.
- Asset copying omits empty runtime directory trees,
  including skin-only `resource/ui`. Runtime files under UI directories remain
  eligible; generated theme JSON and the compiled Skin module remain required.
  Template copies still preserve empty directories.

## Plugin order

`defaultPlugins()` currently runs:

1. clean output;
2. compile KUI;
3. compile engine packages;
4. write the development component catalog;
5. compile application source and namespace entries;
6. generate HTML;
7. write the release manifest;
8. copy runtime assets;
9. optionally version release assets with `output.versionedAssets`.

`namespace-entries.ts` handles explicit public namespace imports and discovered
component entries. Ordinary imports retain esbuild's native resolution.

CLI >= 3.8.1 within 3.x with Core >= 2.7.0 within 2.x supports resource
queries. `version-resources.ts` runs last and
stamps each HTML page with the release directory's timestamp. HTML/CSS local
assets receive a `v` query; Core transports version local resource/ requests.
Generated JS, import maps, manifest paths and output directories stay unchanged.
`resource-version-html.ts` preserves script bytes and owns metadata validation;
`resource-version-css.ts` owns CSS URL parsing. Native fetch/FontFace/Theme calls
use Core's resolveResourceUrl; new starters enable the flag explicitly. See
[release resources](release-assets.md) for the protocol and deployment limits.

Since CLI 3.8.0, root ESM config stage changes regenerate HTML in `kurot dev` without
restarting dev; `core/config-watcher.ts` owns this path. See
[development watching](dev-resource-watching.md). Core canvas-attribute startup
requires Core >= 2.6.0 within 2.x; explicit overrides remain supported.

## Configuration lookup

| Task                             | File                                                                |
| -------------------------------- | ------------------------------------------------------------------- |
| Add or validate a config field   | `src/core/config.ts`                                                |
| Resolve an absolute project path | `src/core/project.ts`                                               |
| Change KUI scanning/theme output | `src/core/plugins/compile-kui.ts`                                   |
| Change KUI node code generation  | `src/core/kui/kui-parser.ts`, `codegen.ts`                          |
| Add a built-in component tag     | `src/core/kui/registry.ts`                                          |
| Change generated part types      | `src/core/kui/skin-parts-declaration.ts`                            |
| Change component pairing         | `src/core/components/discover-components.ts`                        |
| Change watch behavior            | `src/core/dev-server.ts`                                            |
| Change output HTML/import maps   | `src/core/plugins/generate-html.ts`                                 |
| Change scaffolding               | `src/core/template.ts`, `templates/`                                |
| Change project style/locale boot | `templates/game/src/StyleManager.ts`, `LocaleManager.ts`, `Main.ts` |
| Add a diagnostic code            | `src/core/diagnostics/codes.ts`                                     |

## Verification

Run commands from this package directory:

```bash
pnpm build
pnpm test
```

CLI end-to-end tests bind localhost and may require permission in a restricted
execution environment.

## Resource configuration

KUI builds validate object subkeys, resolve resource nine-slice defaults, and
watch the manifest during development. See
[the resource-default contract](../../ui-document/docs/resource-nine-slice.md)
for conversion and compilation boundaries.

## Label text compilation

The compiler consumes the shared ui-document catalog and emits Label `textFit`,
`minFontSize`, authored `size` and state-size overrides unchanged. Runtime
observations are not authoring inputs, and fitting never becomes a build-time
measurement. Rendering uses the application's UI >= 3.1.0 and Core >= 2.1.0
within their respective majors. Neither engine is a CLI runtime dependency.
See [text compilation](label-text-layout.md) and
[native Label text layout](../../ui/docs/label-text-layout.md) for the boundary.

## Project styles

Read [project styles](../../ui-document/docs/project-styles.md). buildSkinsModule
reads the optional fixed config/style.json once per build and forwards its numeric
colors to parseKUISkin before IR conversion. The resource watcher also observes
config/style.json; missing referenced colors fail with the Skin path and property.
Base and state colors use @style:colors:<key>; reject the previous color prefix
without migrating files. Fonts are validated but not loaded; the application owns
font loading and rendering. Build/preview copies resolve references while authored
XML retains them. No live runtime palette switching is introduced.

## Label presets

skin-module-builder.ts reads the entire stylesheet once per build and passes it
through parseToIR/parseKUISkin. Resolve resource defaults, then Label presets, then colors before
native emission; retain XML references and local/state precedence. compileKUI
accepts an optional styleSheet. style.json changes already trigger whole-Skin
rebuilds. Invalid presets retain the last successful bundle. textStyle is
Default-only; individual named-state fields can still override preset properties.

## RichLabel component typography

RichLabel accepts seven component defaults: fontFamily (literal CSS string), size,
textColor, stroke, strokeColor, bold and italic. Explicit Span fields win; omitted
fields follow the component. Raw runs remain snapshots. Scalar state restoration
and XML attribute codecs are reused. No baseStyle, new property format, Label
presets or fitting is added. Use UI 4.1 / document 0.14 / CLI 4.1 / runtime 0.11.
