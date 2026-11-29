# PHASE 1B — IMPLEMENTATION PLAN (executed)

Approved scope: Professional Foundation only. No Phase 2+ features, no production deploy, no commits.

## Changes implemented

### 1. Theme unification (P1B-1)

| File | Change |
|---|---|
| `src/store/themeStore.ts` | Added `mode` ('dark'\|'light'\|'system') + resolved `theme`; `setMode`/`toggleTheme` cycle; `storage` event listener applies editor-side writes (incl. `tracedraw.settings` fallback); OS `prefers-color-scheme` re-resolves `system`. |
| `index.html` (host) | Early theme init understands `system` mode. |
| `src/studio/StudioFrame.tsx` | Was hardcoding `s.theme='dark'` on every `/studio` load; now writes `useThemeStore.getState().theme` (resolved). |
| `tracedraw-main/apps/tracedraw/src/web.rs` | `host_theme()` reads shared `traxelia_theme` (light/dark/system→matchMedia); `store_host_theme()` writes back mapped to host vocabulary (`is_dark()`→dark/light). |
| `tracedraw-main/apps/tracedraw/src/lib.rs` | Per-frame wasm poll: on host theme change writes `app.settings.theme` + `request_repaint` (apply_theme re-reads settings each frame; direct set_theme was reverted by it). |
| `tracedraw-main/apps/tracedraw/src/ui/options.rs` | Editor Options theme picker calls `web::store_host_theme` (wasm only). |
| `public/td/index.html` | `watchHostTheme()` interval (400ms) + `storage` listener + `prefers-color-scheme` listener: syncs `tracedraw.settings.theme` and pokes one synthetic frame (pointermove+resize) because egui only runs update() when a frame is requested. |

Root cause of first failed attempt: `ui::apply_theme` runs every frame from `app.settings.theme`, reverting direct `theme::set_theme`; and egui renders on demand, so an in-update poll never ran while idle. Fixed by writing the app's own setting and adding the JS wake-up poke.

### 2. Document fonts / text stabilization (P1B-2)

| File | Change |
|---|---|
| `public/td/fonts/` | Added Arimo (VF×2), Tinos (×4), Cousine (×4), Gelasio (VF×2) from google/fonts; `fonts.json` now lists 103 families. These are the metric-compatible families the engine's `substitutes()` table resolves Arial/Times/Courier/Georgia to. |
| `tracedraw-main/web-fonts/` | New baseline bundle dir: Arimo-VF, Arimo-Italic-VF, Tinos-Regular, Cousine-Regular, Carlito-Regular, Caladea-Regular, Gelasio-VF, NotoSans-VF (8 fonts, 4.8MB). |
| `tracedraw-main/apps/tracedraw/build.rs` | `TRACEDRAW_WEB_FONTS` parsing `split(':')`→`std::env::split_paths` (Windows `;`/drive-letter safe); `wanted` list extended with the TRAXELIA baseline names. |

Root cause: browser build had `WEB_FONTS` empty (env unset + Windows path split bug + `wanted` list mismatch + fonts copied one directory too deep, found via empty generated `web_fonts.rs`). With zero document fonts, typed text shaped to nothing and missing-font dialogs listed "(ninguna)".

### 3. Verified but unchanged

- Iconography: Phosphor (previous session) — deployed in wasm v8/v9/v10.
- Bridge: `TRAXELIA_OPEN`/`TRAXELIA_NAVIGATE` unchanged; theme now flows via shared localStorage (same origin), no new postMessage needed.

## Build results

- `cargo check -p tracedraw --lib`: clean (pre-existing `rows` warning in tracedraw-render only).
- `cargo build -p tracedraw --target wasm32-unknown-unknown --profile web`: OK, `web_fonts.rs` now embeds 8 fonts (verified generated file).
- wasm-bindgen 0.2.129 → wasm-opt -Os: 44.27MB → 37.94MB.
- Deployed to `public/td/` (local dev only): `tracedraw_bg.wasm` 37,936,957B, `sw.js` BUILD `td5-traxelia-v10`, `data-wasm-size` updated.
- `tsc --noEmit`: clean. `vite build`: clean (PWA, 45 precache entries).

## Runtime evidence

- Theme React→Rust: localStorage `traxelia_theme` light→dark→light while `/studio` open; canvas brightness 244.0→41.8→244.0 (measured PNG luminance). 0 console errors.
- Text: type "TRAXELIA" via real CDP key events → glyph pixels appear in canvas region (22-row glyph band, ~41px/row max); inline double-click edit changes pixels; undo removes object.
- E2E: new doc dialog → F6 rectangle drag → marquee select → arrow nudge → Ctrl+Z/Ctrl+Y: canvas diffs 828/6508/177/6404/4877 sampled pixels respectively; 0 JS exceptions.
- Fonts: `fonts.json`+TTF HTTP 200; bundled fonts inside wasm (8 entries in generated `web_fonts.rs`).

## Remaining defects / limitations

- `fonts/catalog.json` still absent → remote Google-Fonts lazy catalog inactive; the 103-family local folder + 8 bundled families cover core needs. Generation needs `web/font_catalog.py` + google/fonts clone (deferred, documented).
- `.psd` import path unverified with a real file.
- Editor→host theme write for medium_*/high_contrast mapped to dark/light (host vocabulary); fine themes remain editor-local.
- `catalog.json` SPA-fallback returns HTML — `parse_catalog` rejects it harmlessly (log only).

## Regression assessment

- No engine/document-model changes; all edits are UI-shell, settings plumbing, build script, and additive font assets.
- `apply_theme` per-frame behavior preserved; poll writes through the same setting the Options UI uses.
- wasm size +4.7MB vs pre-font build (37.9MB vs 33.3MB) — accepted for offline essential text editing.
