# TRAXELIA Image Intelligence — Visual Integration Specification

Status: SPECIFICATION. The conceptual reference image defines the
functional experience and workspace organization ONLY. It is NOT a visual
identity. The current TRAXELIA editor is the visual authority.

## 1. Authority rule

The reference establishes WHAT the experience contains (three-stage
pipeline, comparison workspace, processing sections, engine controls,
local status). The existing editor establishes HOW it looks: colour
system, themes, typography, panels, iconography, spacing, states.
Image Intelligence must look designed-in from the start — same surfaces,
same controls, same density, same hover/selection behaviour, light and
dark themes alike. No neon, glow, decorative gradients or unrelated
theme. No editor-wide redesign to accommodate the feature.

## 2. Existing TRAXELIA design conventions to reuse [VERIFIED]

| Convention | Where it lives | Reuse in Image Intelligence |
|---|---|---|
| Theme tokens (`Tokens::` surfaces, text, borders, accents) | `apps/tracedraw/src/theme.rs` | All panels, workspace, controls — never hardcode colours |
| Light/dark/system themes | `theme.rs`, `settings.theme`, host sync | Workspace inherits automatically; verify both themes |
| Signature iconography (Phosphor mapping, `icons.rs`, `menu_glyphs.rs`) | `apps/tracedraw/src/ui/` | Pipeline stages, engine status, compare/zoom controls get Signature-consistent glyphs; extend the icon table, don't invent a second set |
| Property bar contextual pattern | `ui/propbar.rs`, `ui/toolbar.rs` | Processing controls follow the same contextual-bar pattern: controls appear per stage/selection, not a static wall of widgets |
| Docker/tab-strip workspace | `ui/dockers.rs`, `ui/bars.rs` | "Procesamiento / Ajustes avanzados / Motores locales / Historial" map to native docker tabs or sections, not a separate window |
| Dialog + preview pattern | `ui/trace_dialog.rs` (Before/After columns, settings column) | Direct ancestor of the comparison workspace: reuse its layout grammar (preview column + controls column) inside the editor chrome rather than a fixed dialog if the flow is long-running |
| Fields, steppers, separators | `ui/propbar.rs` (`NumField`, `sep`, `pic_button`) | Numeric controls (scale, colour count, smoothing) use the same field widgets and units conventions |
| Status/hint line conventions | `ui/status.rs` | Processing progress, engine availability and errors surface through the existing status/hint mechanisms plus an in-workspace progress affordance |
| Command architecture | `tracedraw_core::Command` + `Engine::run` | "Aplicar al documento" is a command; result insertion participates in undo/history natively |

## 3. Mapping the reference structure onto TRAXELIA

| Reference element | TRAXELIA-native realization |
|---|---|
| A. Three-stage workflow (Mejorar / Vectorizar / Optimizar) | A segmented stage control at the top of the Image Intelligence workspace, consistent with existing tab/segmented patterns; each stage shows its own controls in the contextual area; the pipeline state is visible at a glance |
| B. Main comparison workspace | Canvas-region-style split view inside the workspace: original raster left, result right (or divider drag), reusing the trace dialog's Before/After grammar but as a persistent workspace surface; zoom/fit controls reuse existing zoom conventions |
| C. Processing navigation | Sections inside the right-side docker strip or a left nav column matching existing docker proportions — "Procesamiento", "Ajustes avanzados", "Motores locales", "Historial" as first-class sections |
| D. Processing controls | Grouped in the contextual property area per stage; only controls the active engine actually supports are shown (progressive disclosure, same convention as tool-dependent propbar content) |
| E. Document integration | "Aplicar" commits through commands into the open document; the workspace closes or docks, result is ordinary editable content; original bitmap remains in the document/layers |
| F. Local processing status | Engine/model readiness shown as compact status items (installed / missing / size) in "Motores locales"; no silent downloads — install actions are explicit user commands with size shown |

## 4. Visual rules specific to this feature

- Raster vs vector distinction must be legible without colour alone:
  badge/label treatment ("Original" / "Vector") plus the existing
  surface language — not a new visual metaphor.
- Progress and cancellation use the editor's existing progress/status
  vocabulary; long operations show determinate progress where the engine
  reports it, indeterminate otherwise.
- Errors and missing engines are stated plainly with the remediation
  (install action + size), matching the app's existing dialog/message
  tone — no scary modals for routine states.
- History section lists pipeline runs as undoable operations, consistent
  with document history conventions.
- The workspace must respect the current window layout system: it lives
  inside the editor frame (dockable panel or workspace mode), never as a
  separate always-on-top window that breaks the single-document model.
- Themes: every surface, border, text and state token-driven; verify
  light, dark and system before acceptance.
- Density: match the editor's compact professional density; the
  comparison workspace gets the space a canvas-adjacent tool deserves,
  controls stay in propbar/docker proportions.

## 5. What must NOT happen

- No literal copy of the reference image's palette, typography, cards,
  glows or layout chrome.
- No second icon family; extend Signature icons consistently.
- No modal-only flow that hides the document context — the user must
  see their document while processing.
- No exposure of engine names as separate products; engines appear as
  processing options inside TRAXELIA's own controls ("Motor" selector),
  with TRAXELIA naming for presets/profiles.
- No UI for engine capabilities the implementation does not have.

## 6. Open visual decisions [DECISION]

- Workspace form factor: modal dialog (like trace_dialog, simplest) vs
  dockable workspace panel (better for long-running jobs and document
  context). Recommendation: start dialog-grade for Milestone E, evolve
  to dockable if evaluation shows the flow is long-running.
- Whether "Historial" is a workspace section or rides the existing
  document undo history (preferred: both — pipeline runs are commands,
  the section is a filtered view).
- Placement of the entry point: Image/Bitmaps menu next to existing
  "Trace Bitmap" (natural) plus possible toolbox affordance later.
