# TRAXELIA Image Intelligence — Engine Adapter Contract

Status: PROPOSED CONTRACT DRAFT. No production adapters implemented.
Purpose: engines are replaceable without changing the user-facing
experience. TRAXELIA controls the experience; engines provide technology.

Every interface element is labelled [PROPOSED] unless marked [EXISTS]
where the current codebase already provides an equivalent.

## 1. Scope

An **engine adapter** wraps one processing engine (TraceDraw tracer,
VTracer, Real-ESRGAN, future engines) behind a uniform contract. The
Creative Orchestrator talks only to adapters; the UI talks only to the
orchestrator. Adapters never surface their own UI, file dialogs or
formats to the user.

## 2. Engine identity and availability

```text
EngineDescriptor {
    id:            string        // stable id, e.g. "tracedraw-trace", "vtracer", "realesrgan"
    name:          string        // TRAXELIA-facing display name (not vendor UI)
    version:       string        // engine/code version actually running
    kind:          enum { Vectorizer, Restorer, Preprocessor }
    license:       LicenseInfo   // code license + model-weight license, verified separately
    availability:  Availability  // see below
    capabilities:  CapabilitySet // see below
    resource_req:  ResourceReq   // disk, RAM, GPU/CPU notes, model files
}

Availability =
    | Ready                          // installed, runnable now
    | Missing { reason, install_size } // not installed; user-facing install action
    | Unsupported { platform_reason }
```

Rules:
- Availability is probed at workspace open and after any install action;
  the UI shows honest status (Motores locales section).
- No silent downloads: `Missing` always carries `install_size` and an
  explicit user-confirmed install step.
- License metadata is data, not prose: code license and weight license
  are separate fields, both required before `Ready` can be offered for
  distribution builds.

## 3. Capabilities

```text
CapabilitySet {
    input_formats:     [Png, Jpeg, WebP, ...]   // what the engine accepts
    output_kind:       VectorPaths | Raster     // what it produces
    color_modes:       [Rgb, Grayscale, BlackWhite]   // vectorizer only
    modes:             [Color, Shape, Silhouette, Line] // subset per engine
    controls:          [ColorCount, CurveSmoothing, NodeSimplification,
                        ScaleFactor, Denoise, Detail, ...] // ONLY what is real
    max_input:         Option<{w,h,bytes}>     // documented limits
    deterministic:     bool
}
```

Hard rule: the UI renders only controls present in `controls`. An
adapter must never advertise a capability it does not implement
[PROPOSED — mirrors the directive].

## 4. Job contract

```text
VectorizeRequest {
    source:        RasterHandle          // immutable reference to prepared raster
    engine:        EngineId
    config:        EngineConfig          // validated against CapabilitySet
    prepare_hint:  Option<PrepProfile>   // which preparation already ran
}

RestoreRequest {
    source:        RasterHandle
    engine:        EngineId              // e.g. realesrgan
    config:        { scale, model, denoise, detail, preserve_color }
}

JobHandle {
    id:            JobId
    progress:      Progress              // 0..1 + stage label, when available
    cancel:        CancellationToken
}

JobResult =
    | VectorPaths { objects: Vec<VectorObject>, stats: TraceStats }
    | Raster      { image: RasterHandle, stats: RestoreStats }
    | Error       { kind: ErrorKind, message, recoverable }

VectorObject {
    paths:     Vec<BezPath>              // native curve data, NOT svg-string-only
    style:     FillStroke
    layer_hint: Option<LayerName>
    meta:      { engine, preset, params } // provenance for history
}
```

Notes:
- Output prefers native `BezPath` data over SVG strings so document
  integration skips a parse round-trip [PROPOSED — see architecture §5].
- `TraceStats` { curves, nodes, colors } mirrors the existing
  `trace::stats` shape [EXISTS as `trace::Stats`].
- Every result carries provenance (engine id, version, params) for the
  Historial section and reproducibility.

## 5. Progress, cancellation, errors

- `Progress` reports stage (decode/prepare/restore/segment/trace/
  optimize) + fraction when the engine exposes it; indeterminate flag
  otherwise. Long stages (TraceDraw on complex art measured up to ~52 s
  in debug builds) REQUIRE cancellation to be responsive.
- `CancellationToken` is cooperative; adapters must check it inside
  loops. TraceDraw already supports this pattern internally
  (`trace_unless` with `Cancel`) [EXISTS].
- `ErrorKind`: InvalidInput, UnsupportedConfig, OutOfMemory,
  EngineUnavailable, EngineCrashed, Cancelled, LicenseMissing.
  Errors surface as workspace messages, never panics (golden rule 2).

## 6. Resource and execution rules

- Heavy work never on the renderer main thread: worker (wasm) or
  sidecar (desktop) [PROPOSED boundary — DECISION pending per platform].
- Memory caps declared in `resource_req`; orchestrator enforces or warns.
- CPU fallback required where the engine supports it; GPU optional.
- Offline: once `Ready`, zero network. Install-time downloads are the
  only network use, always explicit.

## 7. What already exists vs proposed

| Contract element | Status |
|---|---|
| Trace capability + presets + cancel + stats | EXISTS (`trace.rs`) |
| Before/After preview UI | EXISTS (`trace_dialog.rs`) |
| Background removal prep | EXISTS (`bg_remove.rs`) |
| Bitmap as document object + non-destructive fx | EXISTS (`ShapeKind::Bitmap`, `BitmapFxStack`) |
| Uniform adapter trait | PROPOSED |
| Orchestrator/job lifecycle | PROPOSED |
| Engine availability/install manager | PROPOSED |
| VTracer/Real-ESRGAN adapters | PROPOSED (prototypes in Milestone B) |
| Native path output (no SVG round-trip) | PROPOSED |

## 8. Replacement guarantee

Swapping engines = implementing the contract for a new adapter and
registering it. The UI, pipeline stages, document integration, history
and offline rules do not change. Engine-specific controls appear only
when that engine is selected and only if advertised in `controls`.
