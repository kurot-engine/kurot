# CLI architecture

`@kurot/cli` is a project-local Node.js tool. Commander owns the command layer,
esbuild owns transpilation and bundle output, TypeScript checks Skin field contracts,
and ordered `BuildPlugin` instances
share a `BuildContext` through `core/pipeline.ts`.

## Build pipeline

`defaultPlugins()` runs these stages:

```text
clean output
  → compile KUI
  → write development component catalog
  → compile application and namespace entries
  → compile engine packages using the emitted runtime imports
  → generate HTML
  → write release manifest
  → copy runtime assets
  → optionally version release assets
```

KUI compilation runs first because skin factories can import project namespace
components. The Skin bundle imports public barrels as `#ns/<prefix>`. The
application and namespace barrels are entry points of one esbuild graph. The
bundler resolves project aliases, relative imports and package internals in
their original modules and emits shared chunks as needed. Only the barrel’s own
exports are exposed via the import map; private dependencies are not redirected
to the public barrel. Engine packages remain external across these bundles.

## KUI boundary

The CLI does not define a second UI document format. It parses `.kui.xml`
through `@kurot/ui-document`, then adapts appearance documents to the private
`SkinIR` used by the ESM code generator:

```text
KUI XML → UIDocument → SkinIR → skin factory → theme bundle
```

`SkinIR` contains runtime code-generation details only: resolved imports,
factory variables, property assignments, semantic layout children, and state
property and [child membership](state-children.md) overrides. Document contracts, reusable instances, data bindings, and
actions remain `UIDocument` concepts.

The CLI uses `@kurot/ui-document` ^0.16.0 to retain Label text-fitting metadata. The
compiler emits `textFit`, `minFontSize`, base font sizes and state overrides;
native UI owns measurement and derives drawing sizes after layout validation.
See [Label compilation](label-text-layout.md). The application supplies UI
4.x or 5.x and its compatible Core. UI 5.2 requires Core ^3.2.1; its complete
default asset adapter behavior requires Core >= 3.3.0 within 3.x.

Host-field validation uses compiler syntax and installed declarations before
installing the Skin bundle or tooling declarations. The shared application/namespace
watch context repeats the checks and writes successful in-memory build outputs
only. Failed source builds retain their last good output. See
[declared fields](skin-part-fields.md).

Each build also reads optional `resource/config/style.json` through the shared
parser. Resource nine-slice defaults, Label presets and named color references
resolve in that order into a disposable document before SkinIR conversion;
authored Skin XML is never rewritten. Default-only `@style:labels:<key>` expands
to native properties, with state fields taking priority over local and preset
fields. Invalid configurations and unknown preset/color references fail before
a new Skin bundle is installed.

The authored `Skin` root supplies its generated `class` and optional state
names. State values live on their target nodes as `property.state`. The compiler
derives the theme map from built-in naming conventions and configured project
component pairs, and rejects duplicate conventional mappings. The generated
theme JSON is an output artifact, never an authored source.

The Skin bundle exports a frozen `skinFactories` map keyed by full class names.
`ui.skinRegistration` defaults to global registration for Theme loading; module
mode exports the same factories without registering them. Applications load the
module through the generated theme's `skinsJs`, then supply factories and default
mappings to their own runtime registry. See [module skins](module-skins.md) for
the UIContext integration and its UI prerequisite. Namespace externalization and
constructor identity are unchanged by this option.

The source metafile determines whether Core needs a shared GPU entry and a dedicated Worker. See [GPU textures](gpu-textures.md) for watch behavior and release assets.

## Output ownership

`BuildContext.outputs` carries generated filenames between plugins. Important
entries include the application entry, theme script, namespace chunks, engine
chunks, and `.kurot/skin-parts.d.ts`.

Development builds preserve application source module structure under
`bin-debug/`. Release builds create a timestamped directory under
`bin-release/web/`, minify bundles, add content hashes, and write
`manifest.json`. Static resources retain stable paths because application code
addresses them by key or URL.

With CLI >= 3.8.1 within 3.x and Core >= 2.7.0 within 2.x,
`output.versionedAssets: true` writes the release directory timestamp to HTML
metadata and appends it as `v` to static HTML/CSS assets. Core transports use that
metadata for local resource/ files, including secondary atlas/font pages. Native
fetch/FontFace/Theme callers use Core's resolveResourceUrl. Generated JS hashes,
manifest paths and BuildContext outputs remain unchanged. No files move and no
HTML base is inserted. See [release resources](release-assets.md).

Asset copying creates directories only when an accepted runtime file needs them.
KUI source files and source theme JSON are excluded when UI compilation is enabled,
so a skin-only `resource/ui` tree is absent from output. Mixed directories retain
their runtime images/JSON and generated theme output is preserved. Template
scaffolding keeps its separate empty-directory behavior.

## Development watchers

The dev server has separate rebuild paths for application source, KUI XML, and
convention-based reusable components. A component change can affect its source
namespace, paired skin, generated type declaration, and editor catalog, so that
path refreshes all four outputs as one operation. The server preserves the last
successful output after an invalid edit.
The resource watcher synchronizes all runtime assets even without UI,
and reconciles additions, deletions and directory replacement. Runtime-only
changes do not recompile skins. The fixed style.json and default.res.json paths
still trigger KUI compilation; font loading remains an application responsibility.
Changes are debounced and queued, with changed bytes staged before publication.
A shallow root configuration watcher re-evaluates ESM config after stage edits
and publishes complete HTML through an atomic rename. Invalid values retain the
last successful page; structural build changes require restarting dev. This path
shares the resource build queue and does not mutate the immutable Project.
Browser refresh remains manual and HTTP responses use no-store. Individual
renames do not form an atomic multi-file transaction. See
[resource watching](dev-resource-watching.md).

## Diagnostics

Plugins report stable diagnostics to the collector rather than throwing on the
first recoverable problem. Strict policy promotes supported warnings. Build
JSON emits one final result; dev JSONL emits lifecycle events suitable for a
long-running editor or agent process.

## Main source areas

```text
src/core/config.ts                 project configuration
src/core/project.ts                resolved project paths and namespaces
src/core/pipeline.ts               build context and plugin runner
src/core/kui/                      UIDocument-to-SkinIR compiler
src/core/components/               reusable component discovery
src/core/plugins/compile-kui.ts    KUI scan, theme derivation, bundle output
src/core/plugins/                  remaining ordered build stages
src/core/dev-server.ts             file watching and static server
```
