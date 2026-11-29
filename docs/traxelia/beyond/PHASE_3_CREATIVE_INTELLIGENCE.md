# TRAXELIA BEYOND — PHASE 3: CREATIVE INTELLIGENCE & ADVANCED DESIGN

Status: IN PROGRESS — Priorities 1-4 baselines functional
(boolean set complete, symbols CRUD+edit+replace+library, color
harmonies, parametric patterns linear/radial/grid); linked symbol
variants, non-destructive ops, constraints, Design DNA and Context
Engine remain.
Method: BUILD → INTEGRATE → COMPLETE → EVALUATE → FIX → EVOLVE.

## Verified existing systems (code evidence)

### Smart Geometry — already present in TraceDraw
- `apps/tracedraw/src/ops.rs` `Shaping` enum: **Weld, Trim, Intersect,
  Exclude (XOR), Simplify, FrontMinusBack, BackMinusFront, Boundary** —
  covers union, difference (both directions), intersection, exclusion
  and outline. Runs through `Command`/`Engine::run`, undo/redo native.
  Exclude exposed 2025: menu Object > Exclude, property-bar button,
  shaping docker; core `Op::Exclude` → `OverlayRule::Xor` already
  existed; semantic test `exclude_keeps_the_uncrowded_parts` verifies
  area (100 = 200 - 2*50 overlap) and disjoint-union behaviour.
- `Command::Combine` in `crates/core/src/command.rs` — merges paths.
- Node editing tools, smooth-path helpers (`tools2.rs`), snapping files
  (`canvas.rs`, `guides.rs`, `coords.rs`).
- **Divide implemented**: core `slice_closed` (closed cutter outlines
  split a region, test `closed_cutters_split_a_region` verifies 2 exact
  pieces + disjoint case) refactored out of `slice_open`/`slice_lines`;
  app `Shaping::Divide` cuts every selected closed object along the
  outlines of the others, each piece keeping source fill/stroke/opacity,
  originals replaced via one `run_batch` (undo native). Menu-only
  exposure for now: no `Shaping::ALL` entry, no dedicated icon.
- Snapping (§4.4) is already comprehensive: `snap_points.rs` SnapMode
  covers Node, Intersection, Midpoint, Quadrant, Tangent, Perpendicular,
  Edge, Center, TextBaseline plus Grid and Guideline; `snap.rs` adds
  dynamic/alignment guides, pivot snapping, move snapping; `live_guides.rs`
  renders them. Remaining audit item: coverage of every tool path, not
  new modes.
- Gap vs directive: boolean semantic result still PARTIAL from Phase 1B
  validation (Ctrl+L changes scene but single-geometry result unproven);
  no app-level E2E test of booleans yet (undo/redo/persistence/hole
  cases); non-destructive geometry ops and constraint system absent;
  compound paths handled implicitly via subpaths, not as a named op.

### Image Intelligence (Phase 2, in progress)
- `apps/tracedraw/src/image_intel/`: descriptors, availability,
  orchestrator `vectorize()` → `VectorOutput::{Traced,Svg}`.
- TraceDraw adapter: native, cancellable.
- VTracer adapter: visioncortex vtracer 1.0.0-alpha.4 (path dep to
  `engines/vtracer-real/`), wasm-safe, real `VTracerTuning` controls
  (preset/clustering/max_colors/simplify/precision/speckle).
- Apply path: `ops2.rs::vectorize_bitmaps_vtracer` — bg_remove prep →
  SVG → `svg_import::parse` → Group on bitmap rect (imported-SVG
  representation, not native BezPath).
- Measured on user illustrations: Photo+Watershed+c16 → ~31 paths vs
  ~9000 with defaults.
- Real-ESRGAN: registered Restorer kind; no sidecar wired; ncnn-vulkan
  binary validated in Milestone B (43MB, Vulkan GPU).

### Components & Symbols — foundation already present (verified)
- `Document::symbols: Vec<Symbol{name, shape}>` + `ShapeKind::SymbolInstance{index}`
  in `crates/core/src/document.rs`; instances expand through
  `expand`/`curves_kind` for render and export.
- App ops (`ops2.rs`): `create_symbol_from_selection`, `insert_symbol_instance`,
  `revert_symbol_instances` (linked update), symbol carried on paste to
  another document (`Command::AddSymbol`), Symbols docker (`Ctrl+F3`,
  `DockerTab::Symbols`), menu Object > Symbol (new/insert/revert/manager).
- Tests exist: undo removes symbol, cross-document paste brings symbol.
- Added 2025: `Command::UpdateSymbol` (replaces a symbol's definition,
  instances follow by index; undo via doc snapshot), `rename_symbol`,
  `update_symbol_from_selection` (instance + other shapes become the new
  master, sources deleted, master re-placed at origin), Symbols docker
  inline rename + per-symbol Update button. Tests:
  `renaming_a_symbol_keeps_its_instances`,
  `updating_a_symbol_replaces_its_master`.
- Added 2025 (continued): `Command::RemoveSymbol` — refuses with
  `Error::SymbolInUse` while any layer, master layer or other symbol
  still references the index; on success removes the definition and
  shifts later `SymbolInstance` indices down via `remap_symbol_indices`
  (instance shapes inside groups and clip frames covered by
  `shapes_use_symbol`/`shape_uses_symbol` traversal). App op
  `delete_symbol` + Symbols docker remove button (disabled with use
  count while instances exist). Test `deleting_a_symbol_reindexes_later_instances`.
  Symbol suite: 15/15 green.
- Added 2025 (edit-master): `App::symbol_edit` + `edit_symbol` /
  `finish_symbol_edit` / `cancel_symbol_edit` — the definition opens as
  an ordinary shape on the active layer; Finish commits via
  `Command::UpdateSymbol` + `DeleteShapes` in one `run_batch`, Cancel
  drops it. Symbols docker Edit/Finish/Cancel buttons, EN/ES i18n.
  Test `editing_a_symbol_commits_or_drops_the_master`.
- Added 2025 (replace): `replace_symbol_instances(from, to)` swaps the
  `SymbolInstance` index of selected instances via `Command::SetShapeKind`
  (transform/attributes kept, one undo step); Symbols docker Replace
  button with a pop-up of the other symbols. Test
  `replacing_instances_swaps_their_symbol`.
- Added 2025 (duplicate + library): `duplicate_symbol` copies the
  definition into an independent symbol (variant stepping stone);
  Shelf integration — `ShelfItem.symbols: Vec<Symbol>` (serde-compatible
  field), `make_symbol_item` expands nested instances so items never
  depend on the source drawing, `shelf_add_symbol` + `shelf_place_symbols`
  (AddSymbol + SymbolInstance in one undo step, centred on drop point),
  Symbols docker Shelf button, EN/ES i18n. Symbol suite: 18 tests.
- Gaps vs directive §5 remaining: linked variants (per-instance
  overrides need a `ShapeKind`/`expand` model change — design decision
  pending). Local libraries covered via the Shelf.

### Parametric Design — baseline implemented (Priority 4)
- `ShapeKind::Pattern { symbol, layout }` + `PatternLayout` enum
  (Linear/Radial/Grid with count/spacing/radius/rows/cols/dx/dy, mm,
  capped at `MAX_PATTERN_COPIES` = 4096) in `crates/core/src/document.rs`.
  Copies are materialised by `Shape::expand` at draw/export time: the
  document keeps only symbol + layout + transform, fully parametric.
- `expand` arms added in render (`crates/render`), all io exporters
  (svg/pdf/eps/ai/plt/emf/dxf), cdr write (as group), convert-to-curves
  (pattern becomes a group of curves per copy).
- `command.rs`: `shape_uses_symbol`/`remap_symbol_indices` cover
  `Pattern.symbol`, so `RemoveSymbol` refuses while a pattern uses the
  symbol and reindexes patterns on delete.
- `symbol_paste::bring` repoints pattern symbol refs on cross-document
  paste; `publish_pdf::renumber_symbols` and `object_thumbs::symbol_indices`
  cover patterns; `find.rs` gained `ObjectType::Pattern`.
- App ops (`ops2.rs`): `make_pattern` (instances of one symbol pattern
  it directly; any other selection first becomes a symbol via the shared
  `selection_as_symbol` helper, first copy at the selection's place) and
  `set_pattern_layout` (one undo step for all selected patterns).
- UI: Object > Pattern submenu (Linear/Radial/Grid, EN/ES i18n);
  Symbols docker Patterns section edits layout live; Document Info
  counts patterns; kind names/ids, hints and describe/json updated.
- Shelf `without_symbols` expands a pattern to its copies' objects.
- Tests (3, green): `a_pattern_repeats_its_symbol_and_relayouts`,
  `a_pattern_holds_its_symbol` (delete refused, master edit reaches
  copies), `an_instance_becomes_a_pattern_of_its_symbol`.
- Docs: `docs/behavior/patterns.md`, `docs/features.md` row,
  help page `objects/patterns` (133 help pages validate clean).
- Gaps vs directive: no pattern-along-path layout yet; per-copy
  overrides not applicable (copies share the symbol, like instances).

### Color Intelligence — substantial foundation already present
- `crates/core/src/icc.rs` (2596 lines): real ICC profile parse
  (`Profile::parse`), profile classes, color spaces, PCS, intents
  (perceptual/relative/saturation/absolute), tone curves, XYZ/Lab
  conversions, deltaE76.
- `crates/core/src/color.rs` (915): CMYK-first model, spot/named inks
  with tint and process stand-in, registration color.
- `crates/core/src/color_convert.rs`: model conversion honoring
  registration and spot rules.
- Also present: `Document::palette` + `SetDocumentPalette` command,
  Palettes docker (`palette_manager.rs`), color styles with `harmony`
  grouping field, `palette_from_document`/`palette_from_selection`,
  `delta_e` Lab distance.
- Added 2025: `Harmony` enum + `Color::harmonic` in `color.rs` — six
  schemes (Complementary, Analogous, Triadic, Tetradic,
  SplitComplementary, Monochromatic) as HSB hue rotations; achromatic
  bases fall back to a monochromatic shade/tint ramp that stays visible
  for black and white. App op `add_harmony_to_palette` (current colour
  as base, dedup, one undoable `SetDocumentPalette`), surfaced in the
  document palette's more-menu as "Add Harmony" submenu (EN/ES i18n).
  Tests: 4 core harmony tests + `adding_a_harmony_grows_the_document_palette`.
- Gaps vs directive §6 remaining: global colors shared across documents
  or libraries, ICC profile assignment per document (engine exists,
  `SetCmykProfile` command exists), separation/preview intents in UI.

## Implementation order (per directive §12)

1. **Smart Geometry** — verify/complete boolean semantics (XOR, Divide
   evaluation), node-editing depth, snapping coverage, geometry
   optimization (dedupe/simplify already partially exist via Simplify).
2. Components & Symbols — needs document-model inspection for instance
   linking strategy.
3. Color Intelligence — check existing color management first
   (`color_management` module exists in ui; core `color.rs`).
4. Parametric Design — DONE baseline (linear/radial/grid patterns);
   path-following layouts remain as an extension.
5. Design DNA — depends on 2+3.
6. Context Engine — depends on all; uses existing "Generar con IA"
   provider abstraction, never modifies artwork silently.

## Product surface additions (user-requested, 2025)

Beyond the six Phase 3 capabilities, the user added these plan items:

- **Help sections** — RESOLVED as already present: `apps/tracedraw/src/help.rs`
  maps every dialog, options page, docker and tool to contextual topics
  (F1, "?" buttons, Help menu) published at
  `https://creativecr.es/traxelia/help/`; `docs/help/` holds 132 pages
  in 18 languages built by `web/help_site.py` (validated: 0 errors).
  Updated 2025: `lines-shapes/shaping.md` documents Exclude and Divide;
  `objects/symbols.md` documents rename/update/delete. ES pages fall
  back to EN per `docs/behavior/help.md`.
- **Novedades / release notes** — a changelog surface inside the product.
- **GPU acceleration per OS** — the downloadable/installed desktop app
  must detect and use the installed GPU (Vulkan/WebGPU-class backend
  where feasible) for rendering/vector work speed. Milestone B already
  validated realesrgan-ncnn-vulkan on the user's RX 590; the editor
  render path is CPU (`crates/render`) today — GPU backend is a real
  architectural decision, not a flag.
- **Interactive landing page** — rebuild the marketing site to be more
  interactive using 21st.dev components; reference effect supplied by
  user: `ShutterGlyphFooter` (shutter-blade glyph animation in footer,
  bone-on-black ink, signup handler with error state), to be adapted to
  TRAXELIA branding rather than copied literally.

## Rules carried forward
- Everything is a `tracedraw_core::Command`; UI never mutates document.
- No second document model; engines stay internal adapters.
- i18n for all user strings; tests for every change; wasm32 must compile.
- No deploy/commit without authorization.

## Known limitations (honest)
- VTracer result = imported SVG group, not native BezPath.
- VTracer has no live preview in dialog yet; runs synchronously on apply.
- ESRGAN unavailable in browser (needs native sidecar).
- Production deploy currently carries an older wasm; v24 is local-only
  in `public/td` (v25 pending: shelf symbol library + patterns).
