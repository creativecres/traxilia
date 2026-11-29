# TRAXELIA Image Intelligence — Architecture Specification

Status: PROPOSED ARCHITECTURE. No production implementation authorized.
Principle: **TRAXELIA controls the experience. External engines provide
technology.**

Every statement below is labelled:
- **[VERIFIED]** — confirmed in the current codebase.
- **[PROPOSED]** — architecture to build.
- **[NOT TESTED]** — requires measurement before claims.
- **[DECISION]** — open technical decision.

## 1. Product definition

Image Intelligence is a native TRAXELIA capability that turns raster
images into improved resources and professional-quality vector results,
editable inside the native document:

- Raster image preparation (background, cleanup, normalization).
- Optional restoration (denoise, super-resolution).
- Multicolor vectorization.
- Vector geometry optimization.
- Native document integration.

The user experiences one coherent TRAXELIA workflow — not external
applications. No engine UI is ever exposed. No second document model.
The existing "Generar con IA" panel is untouched.

## 2. What already exists in the codebase [VERIFIED]

TraceDraw already contains the core of this capability:

- `apps/tracedraw/src/trace.rs` — bitmap-to-vector tracer with **9
  presets** in two modes: centreline (`Technical`, `LineDrawing`) and
  outline (`LineArt`, `Logo`, `DetailedLogo`, `Clipart`,
  `LowQualityImage`, `HighQualityImage`, `Optimized`). Includes an
  `optimize` preset that picks the detail level drawing the picture most
  faithfully in the fewest nodes. Documented in
  `docs/behavior/bitmap-tracing.md`.
- `apps/tracedraw/src/ui/trace_dialog.rs` — existing Trace Bitmap dialog
  with Before/After preview columns (stacked and side by side), settings
  column, presets, drag interaction. This is the direct ancestor of the
  Image Intelligence workspace.
- `apps/tracedraw/src/bg_remove.rs` — local background removal: k-means
  clustering in Lab on border colours, per-colour tolerance, contiguous
  flood fill, edge decontamination ("clean edge colours"), opacity ramp,
  speck removal, edge softness. No AI service, fully local.
  Documented in `docs/behavior/remove-background.md`.
- `ShapeKind::Bitmap` in `crates/core/src/document.rs` — raster is a
  first-class document object with `BitmapFxStack` (non-destructive
  bitmap effects). Documented in `docs/behavior/bitmap-effects.md`.
- `crates/io/src/svg.rs` — SVG import/export; traced vectors are
  `BezPath` curves with fill/stroke — natively editable.
- Image codecs via the `image` crate inside the wasm build.

**Consequence [VERIFIED]:** the "TraceDraw Adapter" is not a future
adapter — it is the existing tracer. Image Intelligence is primarily an
orchestration, preparation, comparison and integration layer AROUND this
capability, plus optional external engines evaluated side by side.

## 3. Target architecture [PROPOSED]

```
TRAXELIA Image Intelligence UI        (native, editor design system)
        |
Creative Orchestrator                (job lifecycle: plan, run, cancel,
        |                               progress, history)
Image Preparation Pipeline            (decode, normalize, bg removal,
        |                               optional restoration)
Engine Adapter Layer                  (uniform contract, swappable)
        |-- TraceDraw Adapter         (existing trace.rs + presets)
        |-- VTracer Adapter           (candidate, isolated prototype)
        |-- Real-ESRGAN Adapter       (optional raster restore stage)
TRAXELIA Vector Optimizer             (colour quantization, curve
        |                               simplification, node reduction,
        |                               topology cleanup)
Native Document Integration           (shapes/groups into Document,
                                        undo/redo, persistence)
```

### 3.1 Processing pipeline stages [PROPOSED]

`Raster Input -> Image Preparation -> Optional Restoration ->
Color Intelligence -> Segmentation -> Vectorization -> Curve/Topology
Optimization -> Native Document Integration`

| Stage | Responsibility | Input -> Output |
|---|---|---|
| Raster Input | Accept bitmap objects, files, clipboard; preserve original untouched | any raster -> normalized `RgbaImage` + provenance record |
| Image Preparation | Decode, orientation, alpha handling, background removal (existing `bg_remove`), crop/trim | raster -> prepared raster |
| Optional Restoration | Denoise/deblur/super-res ONLY when it measurably helps vectorization; never mandatory | raster -> raster (or passthrough) |
| Color Intelligence | Palette extraction, quantization preview, colour count control | raster -> colour plan (count, swatches, mapping) |
| Segmentation | Region/colour separation feeding the tracer | raster + colour plan -> labelled regions |
| Vectorization | Engine-specific raster->vector (trace.rs presets, or VTracer modes) | regions -> `BezPath` set + style table |
| Curve/Topology Optimization | Node reduction, smoothing, self-intersection cleanup, region merge | raw paths -> optimized paths |
| Native Document Integration | Insert as native shapes/groups on a layer; keep original bitmap available | paths -> `Document` commands |

Stages map onto existing code where possible: preparation reuses
`bg_remove` and `image` decoding; vectorization reuses `trace.rs`;
integration reuses `Command`/`Engine::run` (golden rule: everything is a
command).

## 4. Engine candidates

### 4.1 TraceDraw (existing) [VERIFIED]

- Implementation: `apps/tracedraw/src/trace.rs` — own code, no external
  tracer dependency. Modes: centreline (technical drawing, line art as
  strokes) and outline (filled colour regions).
- Controls already present: presets, detail level, the `Optimized`
  preset auto-tuning fidelity vs node count.
- UI already present: `trace_dialog.rs` Before/After preview.
- Integration: produces native `BezPath` objects directly — deepest
  possible document integration.
- Limitations to verify [NOT TESTED]: behaviour on photos, very high
  colour counts, transparent PNGs with soft alpha, very large images;
  node-count growth on complex art.

### 4.2 VTracer [PROPOSED, NOT TESTED]

- Candidate for multicolor raster-to-vector; known for colour
  quantization + curve fitting producing compact SVG path output.
- Evaluate: exact version and license (verify before any distribution),
  supported modes (colour/curve/silhouette/line), output format, wasm
  feasibility or sidecar process, performance and memory on the common
  test set.
- [DECISION] Execution boundary: wasm module vs local sidecar process
  (Tauri) vs worker-thread native binary. Heaviest processing must NOT
  run on the renderer main thread.

### 4.3 Real-ESRGAN [PROPOSED, NOT TESTED]

- Optional raster restoration/super-resolution BEFORE vectorization.
- Evaluate: whether restoration actually improves trace quality on the
  test set (low-res/compressed rasters), model sizes, RAM/VRAM needs,
  CPU fallback feasibility, license of code and weights.
- Never forced: pipeline offers it as an optional "Mejorar" stage with
  visible before/after; user decides.

### 4.4 Non-goals

- No engine replacement before the evaluation matrix produces data.
- No claims of superiority without measurements.
- TraceDraw remains baseline regardless of outcome.

## 5. Native document integration [PROPOSED]

- Result enters the document as native editable objects: filled/stroked
  `BezPath` shapes, grouped hierarchically, on a dedicated or current
  layer, through `Command`s so undo/redo and persistence work unchanged.
- The original raster stays as a `ShapeKind::Bitmap` object (possibly
  hidden/locked or on a reference layer) — never destructively
  overwritten; user can discard the vector result via undo or deletion.
- [DECISION] Importing grouped SVG is NOT assumed equivalent to native
  editability — verify whether the SVG path preserves node-level
  editability or needs a migration path through the trace pipeline's
  direct `BezPath` output (preferred: emit paths natively, skip SVG
  round-trip entirely).
- Properties panel, selection, layers and history all work unchanged
  because the result is ordinary document content.

## 6. Offline-first and local processing [PROPOSED]

- All essential processing local; no mandatory remote API; no recurring
  cloud dependency; no silent downloads.
- Engine/model management is explicit: installer reports sizes, user
  confirms; after install, zero connectivity required.
- CPU fallback where feasible; GPU acceleration only where the platform
  supports it (Tauri sidecar or wasm SIMD — [DECISION]).
- Heavy inference never on the renderer main thread: worker threads
  (wasm) or sidecar process (desktop/Tauri).
- Cancellation, memory caps, structured error reporting, progress
  reporting through the orchestrator.
- License verification required separately for: engine code, each
  dependency, and every model weight, before distribution.
- [DECISION] Tauri sidecar vs pure-wasm: evaluate binary size, GPU access
  and platform coverage. Current product ships wasm-in-browser and a
  Tauri desktop shell — Image Intelligence must define its execution
  boundary per platform without forking the experience.

## 7. Experience definition (functional reference)

The conceptual reference defines WHAT; the existing TRAXELIA editor
defines HOW (see `IMAGE_INTELLIGENCE_VISUAL_SPEC.md`).

Functional structure:

- **Three-stage workflow**: Mejorar -> Vectorizar -> Optimizar, one
  unified pipeline with visible stage state, not three apps.
- **Main comparison workspace**: original raster vs processed result,
  interactive comparison divider, zoom and fit controls, clear visual
  distinction raster vs vector.
- **Processing navigation**: Procesamiento / Ajustes avanzados /
  Motores locales / Historial as sections of the native workspace.
- **Controls** (only what engines actually support):
  - Restauración: model selection, scale factor, noise reduction,
    detail restoration, colour preservation.
  - Vectorización: engine selection, mode (colour/shape/silhouette/
    line when supported), colour count, curve smoothing, node
    simplification.
  - Optimización: geometry optimization, node reduction, curve
    refinement, region/object cleanup.
- **Document integration**: result lands in the existing document as
  editable content; original raster preserved; result discardable.
- **Local status**: engine/model availability and readiness shown
  honestly (installed / missing / size required).

## 8. Implementation milestones and dependency map

| Milestone | Content | Depends on |
|---|---|---|
| A — Current system understanding | DONE (this doc §2): trace.rs, bg_remove, Bitmap object, SVG io | — |
| B — Isolated engine prototypes | VTracer + Real-ESRGAN standalone runs on test set, no production changes | test image set |
| C — Adapter contracts | Stable interfaces: inputs, outputs, errors, progress, cancellation | B results |
| D — Orchestration + preparation | Pipeline, job lifecycle, local resource management | C |
| E — Native experience | Image Intelligence UI in editor design system | D + visual spec |
| F — Native document integration | Paths -> Document commands, layers, undo | E |
| G — Evaluation and selection | Benchmark matrix, engine/profile selection | B + F |

Recommended FIRST implementation milestone: **B** (isolated prototypes)
plus the test image set, because every later decision (adapter contract,
UI controls, engine selection) depends on measured engine behaviour.
Before that, **C-contract drafting** can start in parallel since the
contract shape is engine-independent.

## 9. Risks that genuinely affect implementation

- wasm feasibility of VTracer/Real-ESRGAN may force the Tauri sidecar
  path — affects packaging, offline story and platform parity. [DECISION]
- Model weight sizes may conflict with "no silent downloads" UX — needs
  an explicit engine-manager surface. [PROPOSED]
- Trace quality on photos may be poor for ALL candidates — evaluation
  must include photographs, not only logos.
- Node-count explosion on complex art could hurt editor performance —
  optimization stage is not optional polish, it is a requirement.
- License verification (code + weights) is a hard gate before any
  distribution.
