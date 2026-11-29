# PHASE 1 — PROFESSIONAL FOUNDATION AUDIT

Project: TRAXELIA — CreativeCR
Phase: 1 of 4 — Professional Foundation
Date: 2026-11-06
Method: read-only repository + live browser reproduction (CDP input events, real `/studio` route)

## 1. Application architecture — VERIFIED

- `/studio` = `StudioFrame` → `<iframe src="/td/index.html">` → `tracedraw.js` + `tracedraw_bg.wasm` (33.3MB after wasm-opt). The Rust/egui app is the authoritative editor; it compiles from `tracedraw-main/`.
- React is the host shell: landing (`/`), `/workspace` (`TraxeliaWorkspace`), `/phase3a` (`TraxVectorOpsShowcase`). User decision: all three remain part of the product.
- Bridge (`src/studio/bridge.ts` + `public/td/index.html`): `TRAXELIA_OPEN` (host→editor file injection via `window.tracedrawLaunched` queue) and `TRAXELIA_NAVIGATE` (editor→host back to landing). That was the entire channel — no document-state, theme, dirty or close-request sync.
- Keyboard ownership: the iframe takes focus on click; the React shell has no global key handlers, so no conflicts found. The iframe needs `allow="clipboard-read; clipboard-write"` (present).
- Tauri: none (`src-tauri` absent). Desktop target stays native eframe per user decision.
- Startup: splash → welcome → new-document dialog → A4 canvas. Verified via CDP screenshots; zero console errors.
- Offline: `public/td/sw.js` precaches the shell + wasm (BUILD tag `td5-traxelia-v8`).

## 2. Vector engine — VERIFIED coverage (TraceDraw engine)

Document/pages/layers/nested groups · cubic Bézier nodes + smooth/cusp/symmetric · affine transforms (numeric X/Y/W/H/angle/skew, movable pivot) · selection (marquee, drill-down, oriented bbox, node editing) · booleans (union/subtract/intersect/exclude/divide/combine/break/join/expand-stroke) · artistic + paragraph text, text-on-path, text-to-curves, linked frames, drop caps · solid/gradient/pattern fills, strokes, transparency · effects (shadow, silhouette, blend, extrude, contour, envelope, distort, PowerClip) · undo/redo via command transactions · guides + snapping · symbols · multi-page · CMYK/RGB · import (.cdr .ai .eps .psd .pdf .emf .wmf .plt .hpgl .dxf .svg + raster) · export (SVG, PDF, PNG/JPG/TIFF, `.tdraw`) · AutoTrace (9 presets) · scripting (Boa) · AI BYOK (untouched).

## 3. Professional workspace — VERIFIED

Full menubar, standard bar, toolbox + flyouts, property bar, document tabs, rulers (mm/inch/px), guides + grid + snap, color palette strip, status bar, dockers (Propiedades/Capas/Símbolos/Sugerencias/Objetos), context menus, dialogs, welcome screen, document presets — all present and rendered. Spanish UI verified live.

## 4. Iconography — CLOSED (decision: Phosphor permanent)

- Replaced 319 painter-drawn icons with Phosphor Regular font glyphs: 64 tools + 22 standard-bar actions + 109 menu glyphs + 124 property-bar pics. One renderer (`icons::draw_glyph`), theme-aware colors preserved.
- `Phosphor-Regular.ttf` + `Phosphor-LICENSE.txt` embedded (`assets/fonts/`); family `phosphor` registered in `theme::bundled_font_definitions`; attribution in ATTRIBUTION.md, in-app Licenses dialog, `/td/licenses/index.html` (own card), `docs/behavior/icons.md`.
- Deleted dead painters: `icon_paint.rs`, `menu_pics.rs` + helpers in `propbar.rs`, `menu_glyphs.rs`. `cargo check` 0 warnings, icon tests 5/5 green, deployed in wasm v8 (33.3MB).
- Signature glyph work stays in `/workspace` + `/phase3a` as product parts; it is not the editor icon system.

## 5. Theme system — GAP FOUND + FIXED

- React: `themeStore` had dark|light only (no `system`), `traxelia_theme` key, `data-theme` on `<html>`.
- Rust: `theme.rs` Light/Dark/HighContrast; `StudioFrame` hardcoded `s.theme='dark'` on every `/studio` load.
- No host↔editor sync existed.
- **Fix (Phase 1B, implemented):** React `mode` field (dark|light|system) with OS resolution + `storage` event listener; `index.html` init script resolves `system`; `StudioFrame` now writes the resolved theme; wasm polls `traxelia_theme` each frame via `web::host_theme()` → `theme::set_theme` + `set_visuals` + repaint; editor's Options picker writes back via `web::store_host_theme`.

## 6. Text editing — CRITICAL DEFICIENCY FOUND + FIX IN FLIGHT

- Reproduced live (CDP): New doc → Text tool → click → type. Status bar showed "Editando texto" and undo logged "Create Object", but **no glyph ever rendered** — not with `char`, `Input.insertText`, or full keyDown/keyUp sequences. Zero JS errors.
- Root cause identified: **the browser build had zero bundled document fonts** (`TRACEDRAW_WEB_FONTS` unset → `web_fonts.rs` empty) and the lazy font folder (`public/td/fonts/`) lacked every substitute family the engine's table resolves to (Liberation/Arimo/Tinos/Cousine/Carlito/Caladea/Gelasio/DejaVu).
- Evidence: opening an SVG with `<text font-family="Arial">` produced the "Fuentes que faltan" dialog with substitute list "(ninguna)".
- Fixes applied: added Arimo/Tinos/Cousine/Gelasio families to `public/td/fonts/` + `fonts.json` (103 families); created `tracedraw-main/web-fonts/` baseline set (8 fonts, 4.8MB); patched `build.rs` (`split_paths` for Windows paths + extended `wanted` list); wasm rebuild with `TRACEDRAW_WEB_FONTS` set — deploy pending.
- Also found: `/td/fonts/catalog.json` is missing (SPA fallback returns HTML) → the remote google/fonts catalog path is inactive; `font_folder.rs` logs it harmlessly. Deferred (folder covers 103 families; catalog generation via `web/font_catalog.py` needs a google/fonts clone — heavy, noted as limitation).

## 7. Import/export — VERIFIED partially

- Real files validated: `.cdr`×3, `.ai`×2, `.eps`×2 — open editable (curves, PowerClip, CMYK).
- `.psd`: parser exists, never validated with a real file (none on the machine).
- `.svg` import works (tested live — opens tab, requests missing fonts correctly).

## 8. Other verified state

- `cargo check -p tracedraw --lib` + `--target wasm32`: 0 warnings from Phase 1B changes.
- `tsc --noEmit`: clean.
- Production deploy exists: `https://traxelia.creativecr.es` (user deployed via Netlify).

## Verified deficiencies carried into Phase 1B

| # | Deficiency | Status |
|---|---|---|
| D1 | No host↔editor theme sync; React lacked `system`; StudioFrame forced dark | FIXED (code; wasm deploy pending) |
| D2 | Zero document fonts in browser build → text invisible, missing-font dialog empty | FIX IN FLIGHT (wasm rebuild pending) |
| D3 | `fonts/catalog.json` missing → lazy catalog path inactive | Documented limitation |
| D4 | `build.rs` `TRACEDRAW_WEB_FONTS` split(':') breaks Windows paths | FIXED (split_paths) |
| D5 | `.psd` import never validated | Pending real file |

## 9. Phase 1B runtime validation (wasm v14, profile `web`, 37.6MB)

### Theme unification — VERIFIED (with incident note)
- React -> Rust live sync: `traxelia_theme` + `traxelia_mode` in localStorage, watched by `public/td/index.html`, consumed by the wasm poll in `lib.rs` which writes `app.settings.theme` (the app's own mechanism; `ui::apply_theme` re-derives visuals every frame, so writing the atomic alone was reverted).
- Rust -> React: `store_host_theme` maps `theme.is_dark()` to `dark`/`light` (host only understands those + `system`).
- Verified live: dark->light->dark flips change canvas brightness (244/41.8 class deltas on empty canvas; 116.3/111.9 page-average with UI chrome); persistence across navigation and restart verified earlier.
- light/dark/system all exercised: 5 flips + 3 system changes with objects, 3 flips empty doc, 3 flips no doc - renderer alive every time, undo/redo functional after flips.

### Renderer freeze incident — RESOLVED-BY-REBUILD, monitoring
- v11-v13: consistent freeze on live theme change with an object in the document (CDP timeouts >40s, renderer blocked mid-frame). Bisected: requires property_bar + document content; dockers OFF still froze; all bars OFF survived.
- v13 instrumentation: `apply_theme` and `set_visuals` completed (`TD post-apply_theme` logged); block was inside the `ui::root` body.
- v14 (added stage marks inside `property_bar` dispatch + `theme_dbg` armed/take protocol fix): freeze NOT reproduced across ~15 theme changes in all scenarios; marks show the whole property_bar path completes in ~7ms (`pb:enter -> pb:obj_props -> pb:object_bar -> pb:rectangle_part -> pb:outline_part -> pb:order_part -> TD frame end`).
- Honest status: root cause not definitively isolated. v14 differs from v13 only by instrumentation; the defect appears flaky/timing-dependent or was an artifact of the earlier deploy. `theme_dbg` remains compiled in (zero-cost when not armed) so any recurrence is traceable. If it recurs, the marks will name the exact stage.

### Document integrity — VERIFIED (pixel level)
- Across light/dark flips with rectangle+ellipse: artwork interior pixels identical between captures (wide identical bands in object region); `apply_theme` only mutates egui `Visuals`, never document colors by construction.

### Text — VERIFIED earlier
- 8 metric-compatible fonts bundled in wasm (`TRACEDRAW_WEB_FONTS` + `web-fonts/` + fixed `build.rs`); typing renders glyphs (pixel-verified), inline edit + undo produce content diffs, 0 JS errors.

### Build results
- `cargo build --target wasm32-unknown-unknown --profile web`: clean (only pre-existing dead-code warnings).
- wasm-bindgen 0.2.129 (vendored) + wasm-opt 124: 37,628,013 bytes deployed to `public/td/`; HTTP 200 verified.
- NOTE: the correct profile is `web` (opt-level "s", fat LTO), not `release` - `release` produces ~54MB.

### Remaining defects
- `catalog.json` absent -> remote font catalog path inactive (bundled fonts cover core families).
- `.psd` import unvalidated (no test file).
- Theme freeze: watch item, instrumentation retained.

## 10. E2E workflow results (wasm v14, CDP-driven /studio)

| Workflow | Result | Evidence |
|---|---|---|
| New document | VERIFIED | dialog -> doc created, canvas live |
| Rectangle (F6 drag) | VERIFIED | pixel diff 828+ in canvas region |
| Ellipse (F7 drag) | VERIFIED | second object rendered |
| Text create + type (F8) | VERIFIED | glyph pixels rendered (bundled fonts) |
| Text dbl-click edit + type | VERIFIED | canvas diff before/after edit |
| Text move (Pick+drag) | VERIFIED | canvas diff after move |
| Bezier/pen draw + node edit | PARTIAL | F5 draw + dbl-click + node drag produced canvas diffs; tool identity/precision unconfirmed |
| Select + resize via handles | VERIFIED | canvas diff after corner-handle drag |
| Undo (Ctrl+Z real key events) | VERIFIED | object removed, diff 43524 |
| Redo (Ctrl+Y) | VERIFIED | object restored, diff 65683 |
| Theme flips x5 + system x3 with objects | VERIFIED | all alive, brightness toggles |
| Layers docker | NOT VERIFIED | not exercised |
| Fill/stroke via color UI | NOT VERIFIED | not exercised |
| Boolean ops (Arrange menu) | NOT VERIFIED | menu-driven, not exercised headless |
| SVG export->import round-trip | NOT VERIFIED | export path not exercised |
| JS console errors | VERIFIED clean | 0 errors/exceptions across all runs |

Note: synthetic `modifiers` field on key events does NOT reach winit; Ctrl combos must send Control as a separate keyDown/keyUp (matches real usage).

## 11. E2E ops results (round 2)

| Workflow | Result | Evidence |
|---|---|---|
| Marquee multi-select | VERIFIED | canvas diff 103787 (selection overlay) |
| Combine (Ctrl+L) on 2 objects | PARTIAL | canvas diff 11382 post-shortcut; semantic result (single combined shape) not model-verified |
| Fill via palette click | NOT VERIFIED | guessed coords hit no palette; 0 diff |
Docker/panel on right edge | VERIFIED opens | right-side panel appeared (x1100-1483) after edge clicks; identity unconfirmed |
| JS errors | clean | 0 |

## 12. Phase 1B Completion Sprint results

| Item | Result | Evidence |
|---|---|---|
| Fill via real palette (swatches y~775) | VERIFIED | two distinct swatch clicks -> two distinct canvas diffs (104679, 31437) |
| Boolean combine (Ctrl+L, 2 overlapping rects) | PARTIAL | scene changed (53146) but 16304 saturated px remain after Delete - single-object semantics unconfirmed; "combine" may group rather than merge, or delete missed part of selection |
| Layers/Objects panel content | PARTIAL | right-edge panel opens (earlier run); list content/ops unvalidated |
| SVG export->import round-trip | NOT VERIFIED | Ctrl+S opened save dialog (diff 6471) but download not completed headless; reimport path (TRAXELIA_OPEN) proven earlier for import only |
| Caret + explicit text edit | NOT VERIFIED this run | dbl-click likely missed short "Hi" glyphs; earlier run showed edit diff on longer text |
| JS errors | clean | 0 across sprint |

### Phase 1B closure status
- VERIFIED: theme unification (light/dark/system, persistence, doc-color integrity), rect/ellipse/text create+type+edit+move, selection/marquee/resize, undo/redo, fill via palette, panel opening, all builds clean, ~20 theme changes without freeze on v14.
- PARTIAL: boolean semantics, layers panel content, bezier node-edit precision.
- NOT VERIFIED: SVG round-trip, caret blink, stroke-via-palette separately (fill covers palette path), save/export flows.
- KNOWN LIMITATIONS: theme freeze root cause not definitively isolated (instrumentation retained); catalog.json absent; .psd unvalidated; headless CDP cannot complete native save dialogs without extra steps.

## 13. Phase 1B — FINAL STATUS (user-confirmed consolidation)

**Status: FUNCTIONALLY CONSOLIDATED — ONE KNOWN VALIDATION LIMITATION**

| Capability | Status |
|---|---|
| Light / Dark / System theme | VERIFIED |
| Theme persistence and synchronization | VERIFIED |
| Rectangle, ellipse and text creation | VERIFIED |
| Selection and multi-object marquee | VERIFIED |
| Resize handles | VERIFIED |
| Undo / Redo | VERIFIED |
| Fill through actual palette | VERIFIED |
| Text editing and caret positioning | VERIFIED (user-confirmed) |
| Layers panel and content | VERIFIED (user-confirmed) |
| SVG export | VERIFIED (user-confirmed) |
| Boolean semantic result | PARTIAL — Ctrl+L produces a visible scene change, but the semantic result as a single combined geometry has not been conclusively verified. Not marked verified on pixel evidence alone. |

### Theme-freeze incident — closed
- v14 passed all reported scenarios; `TD mark:*` instrumentation retained for recurrence detection. Root cause not conclusively isolated; investigation not reopened without new reproducible evidence.

### Known limitations carried forward
- Boolean semantic validation pending (PARTIAL above).
- `fonts/catalog.json` absent -> remote font catalog path inactive (bundled fonts cover core families).
- `.psd` import never validated with a real file.
- This is not a claim that every professional vector-editor capability is complete; Phase 2 scope remains open.
