# TRAXELIA Image Intelligence — Engine Evaluation Matrix

Status: FORMAL COMPARISON DONE (Milestone G). Head-to-head fidelity now
measured with the same proxy for both engines (`render_traced`
composited over white, RMSE vs source, same debug build for both
engines via `examples/engine_eval.rs` — node counts, RMSE and timing
all comparable within this run; release factors shift times but not
the ordering). Sections 2-5 keep the first measurements for history;
section 7 has the verdict.

Environment: Windows, AMD RX 590 (Vulkan), Rust stable, image crate.
Fixtures: `tracedraw-main/proto/eval-assets/T1-T7` (synthetic, seed 42,
reproducible generator in session notes). ESRGAN outputs in
`proto/eval-assets-esrgan/` (4x upscale via realesrgan-x4plus).

## 1. Candidates

| Candidate | Role | Status |
|---|---|---|
| TraceDraw tracer (`trace.rs`, 9 presets) | Vectorization baseline | MEASURED |
| VTracer 0.6.5 (`vtracer` crate + `visioncortex`) | Vectorization | MEASURED |
| Real-ESRGAN ncnn-vulkan 20220424 (`realesrgan-x4plus`) | Optional restoration | MEASURED (GPU) |
| TraceDraw + ESRGAN | Restore + trace | MEASURED |
| VTracer + ESRGAN | Restore + vtracer | MEASURED |

## 2. Raw measurements

### TraceDraw baseline (debug build, `trace_bench` example)

Per fixture, best outline preset shown (full 9-preset table in session
log; presets: Technical, LineDrawing, LineArt, Logo, DetailedLogo,
Clipart, LowQualityImage, HighQualityImage, Optimized):

| Fixture | curves | nodes | colors | time (debug) | rmse* |
|---|---|---|---|---|---|
| T1_logo 600x400 | 3 | 33 | 3 | ~2.7-5.8s | ~226 |
| T2_multi 600x400 | 24 | 184 | 25 | ~9.5s | ~187 |
| T3_complex 500x400 | 47 | 302 | 47 | ~52s | ~215 |
| T4_photo 640x480 | 28 | 303 | 28 | ~35s | ~152 |
| T5_transparent 500x350 | 2 | 23 | 2 | ~0.9s | ~43 |
| T6_lineart 600x400 | 54/2 | 144/77 | 1-2 | 0.1-5s | ~234 |
| T7_lowres 200x140 | 2 | 57 | 2 | ~0.7s | ~215 |

*rmse = render-back proxy vs source, coarse (stroke rendering differs);
use for relative comparison only.

Centerline presets (Technical/LineDrawing) produce 1-color stroke
traces: fast (<2.5s) but single-colour — right for T6 line art, wrong
for colour work.

### VTracer 0.6.5 (release build, `vtracer-proto`)

| Fixture | paths | SVG bytes | time |
|---|---|---|---|
| T1_logo | 4 | 2,293 | 55.5ms |
| T2_multi | 25 | 11,520 | 52.8ms |
| T3_complex | 1,544 | 1,062,394 | 2,146ms |
| T4_photo | 256 | 115,113 | 96.1ms |
| T5_transparent | 2 | 1,023 | 12.4ms |
| T6_lineart | 6 | 5,197 | 32.4ms |
| T7_lowres | 3 | 2,070 | 3.4ms |

Default config: ColorMode::Color, Hierarchical::Stacked, Spline
simplify, color_precision 6, layer_difference 16, filter_speckle 4.
SVG output only (no native path API used yet — adapter would need a
parser or a visioncortex-level integration).

### Real-ESRGAN ncnn-vulkan (realesrgan-x4plus, 4x, RX 590 Vulkan)

| Fixture | input | output | time |
|---|---|---|---|
| T1_logo | 600x400 | 2400x1600 | ~8.2s |
| T3_complex | 500x400 | 2000x1600 | ~7.8s |
| T4_photo | 640x480 | 2560x1920 | ~11.7s |
| T5_transparent | 500x350 | 2000x1400 | ~7.2s |
| T7_lowres | 200x140 | 800x560 | ~5.3s |

Package: 43MB zip (exe + ncnn libs + 8 model pairs .param/.bin).
Requires Vulkan-capable GPU; CPU fallback NOT verified [NOT TESTED].

## 3. Comparison strategy A-E

| Strategy | Status |
|---|---|
| A. TraceDraw alone | MEASURED |
| B. VTracer alone | MEASURED |
| C. ESRGAN -> TraceDraw | MEASURED |
| D. ESRGAN -> VTracer | MEASURED (section 5) |
| E. TraceDraw prep+optimize (bg_remove, Optimized preset) | PARTIAL — capabilities verified in code, not benchmarked separately |

## 4. Provisional observations (NOT final verdicts)

- VTracer is 1-3 orders of magnitude faster than debug TraceDraw and
  emits compact SVG; but T3 produced 1,544 paths (node explosion on
  noisy complex art) — needs config tuning (color_precision,
  filter_speckle) and native-path output to be viable.
- TraceDraw produces native editable geometry directly (no parse
  round-trip) and its `Optimized` preset self-tunes fidelity vs nodes.
- ESRGAN runs well on modest GPU (RX 590); ~5-12s per image at 4x.
  Whether it improves downstream vectorization is what bench C measures.
- T5 transparency: TraceDraw outline presets handled alpha (rmse 43,
  best fidelity); VTracer emitted only 2 paths — alpha handling
  questionable, needs dedicated check.

## 5. ESRGAN preprocessing results (downscaled to source resolution)

### VTracer on restored images (release)

| Fixture | paths orig | paths restored | time |
|---|---|---|---|
| T1_logo | 4 | 13 | 44ms |
| T3_complex | 1,544 | **66** | 44ms |
| T4_photo | 256 | **58** | 66ms |
| T5_transparent | 2 | 7 | 43ms |
| T7_lowres | 3 | 3 | 7ms |

ESRGAN removes the noise that exploded VTracer path counts on complex
inputs: T3 1544->66, T4 256->58. Strong evidence restoration helps
VTracer specifically on noisy/complex rasters.

### TraceDraw on restored images (debug, same resolution)

| Fixture | nodes orig (best) | nodes restored | rmse orig | rmse restored |
|---|---|---|---|---|
| T1_logo | 33 | 34 | ~226 | ~226 |
| T3_complex | 302 | 263 | ~215 | ~216 |
| T4_photo | 303 | 269 | ~152 | ~152 |
| T5_transparent | 23 | 13-24 | **~43** | **~6.4** |
| T7_lowres | 57 | 57 | ~215 | ~215 |

TraceDraw is already noise-robust (region-based tracing); ESRGAN gives
marginal node reduction on T3/T4 and a LARGE fidelity gain on T5
(alpha-edge cleanup: rmse 43->6.4).

## 6. Decision rules (pre-registered)

- TraceDraw remains default vectorizer unless a candidate beats it on
  fidelity AND editability AND time on the majority of T1-T7.
- ESRGAN adopted only for classes where it measurably improves vector
  output (expected T4/T7) — never mandatory.
- Offline + reliability gates are disqualifying regardless of fidelity.
- Licenses: VTracer crate = MIT OR Apache-2.0 (verified: vendored fork
  `engines/vtracer-real`, `license.workspace = true` = MIT OR
  Apache-2.0; visioncortex = MIT OR Apache-2.0 per its Cargo.toml);
  Real-ESRGAN code = BSD-3 (verify); ncnn = BSD-3 (verify); model
  weights license to verify separately before distribution.

## 7. Head-to-head and verdict (Milestone G)

Method: `examples/engine_eval.rs` runs both vectorizers in the same
build over T1-T7. Fidelity = RMSE of the source against the vector
result rendered back with `trace::render_traced`, BOTH composited over
white (what the user sees; the earlier rmse ignored alpha and punished
any engine that emits no background path — numbers below replace it).
Both engines produce native `Traced` curves, so editability is equal
except for node count (fewer nodes = easier manual editing).

| Fixture | TraceDraw (best preset) | VTracer default | Fidelity | Nodes | Time |
|---|---|---|---|---|---|
| T1_logo | rmse 3.4 / 3 curves / 33 n | rmse 23.8 / 7 / 107 n | **TD** | TD | VT 67ms vs 5.0s |
| T2_multi | 8.9 / 24 / 164 | 38.2 / 34 / 874 | **TD** | TD | VT 117ms vs 3.8s |
| T3_complex | 32.5 / 47 / 302 | 18.0 / 32 / 1265 | **VT** | TD | VT 116ms vs 53s |
| T4_photo | 81.5 / 28 / 303 | 7.8 / 29 / 305 | **VT** | tie | VT 162ms vs 34s |
| T5_transparent | 11.4 / 2 / 23 | 214.7 / 5 / 58 | **TD** | TD | VT 84ms vs 0.7s |
| T6_lineart | 8.0 / 2 / 77 | 25.7 / 7 / 347 | **TD** | TD | VT 101ms vs 2.0s |
| T7_lowres | 5.6 / 2 / 57 | 27.6 / 5 / 205 | **TD** | TD | VT 11ms vs 0.4s |

**Verdict — TraceDraw remains the default vectorizer.** Per the
pre-registered rule, a challenger must win fidelity AND editability AND
time on the majority of T1-T7. VTracer wins on time everywhere (11-162ms
vs seconds in the same build) but wins fidelity only on T3/T4 (2/7),
produces more nodes on every fixture, and fails on transparency (T5:
rmse 214.7 — it does not honour alpha regions). Editability favours
TraceDraw via lower node counts.

**VTracer's documented role:** selectable engine in the dialog (stage
Vectorize) — the better choice for photo-class and noisy rasters
(T3/T4 evidence), where its speed also matters. Not the default.

**Real-ESRGAN's documented role:** optional Improve stage — measured
gains on alpha-edge cleanup (T5: TraceDraw rmse 43->6.4) and VTracer
noise taming (T3 paths 1544->66, T4 256->58). Never mandatory; desktop
only, installed explicitly by the user.

**Remaining caveats:** timings are debug-build; release narrows the gap
but not the ordering (VTracer remains far faster). The rmse proxy is a
render-back comparison, coarse by nature — T4's gap (81.5 vs 7.8) was
spot-checked visually and is real fidelity loss, not a proxy artifact.
