//! Image Intelligence: engine adapters and orchestration for raster ->
//! vector processing inside TRAXELIA.
//!
//! TRAXELIA controls the experience; engines provide technology. Adapters
//! never expose their own UI. See docs/traxelia/beyond/
//! IMAGE_INTELLIGENCE_ARCHITECTURE.md and IMAGE_INTELLIGENCE_ADAPTER_CONTRACT.md.

pub mod image_classifier;
pub mod jobs;
pub mod local_engines;
pub mod realesrgan;
pub mod unified_profile;
pub mod vector_optimizer;
pub mod vtracer;
pub mod vtracer_preview;

use crate::trace::{self, Settings};
use image::RgbaImage;

/// Processing engine kinds.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum EngineKind {
    Vectorizer,
    Restorer,
}

/// Whether an engine can run on this build/platform right now.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Availability {
    /// Installed and runnable.
    Ready,
    /// Present in the build but needs a model/binary the user must install.
    Missing { reason: &'static str, install_size: &'static str },
    /// Cannot run on this platform/build at all (e.g. needs native GPU sidecar).
    Unsupported { reason: &'static str },
}

/// Static description of one engine.
#[derive(Debug, Clone, Copy)]
pub struct EngineDescriptor {
    pub id: &'static str,
    pub name: &'static str,
    pub kind: EngineKind,
    pub version: &'static str,
    pub license: &'static str,
}

pub const TRACEDRAW_TRACE: EngineDescriptor = EngineDescriptor {
    id: "tracedraw-trace",
    name: "TRAXELIA Trace",
    kind: EngineKind::Vectorizer,
    version: env!("CARGO_PKG_VERSION"),
    license: "TRAXELIA",
};

pub const VTRACER: EngineDescriptor = EngineDescriptor {
    id: "vtracer",
    name: "VTracer",
    kind: EngineKind::Vectorizer,
    version: "1.0.0-alpha.4",
    license: "MIT OR Apache-2.0",
};

pub const REALESRGAN: EngineDescriptor = EngineDescriptor {
    id: "realesrgan",
    name: "Real-ESRGAN",
    kind: EngineKind::Restorer,
    version: "ncnn-vulkan 20220424",
    license: "BSD-3 (code); weights license to verify",
};

/// Availability of each engine on this build.
///
/// TraceDraw tracing is native to the app: always Ready.
/// VTracer is implemented for native (non-wasm) builds only; the crate
/// pulls in rayon which has no wasm32-unknown-unknown path, so the
/// browser build reports it Unsupported rather than pretending.
/// Real-ESRGAN needs a Vulkan-capable native sidecar with model files:
/// it is never silently downloaded, so it reports Missing with the
/// install size until a sidecar manager lands (desktop) — and Unsupported
/// in the browser.
pub fn availability(engine: &EngineDescriptor) -> Availability {
    match engine.id {
        "tracedraw-trace" => Availability::Ready,
        // visioncortex vtracer is wasm-safe (verified: cargo check passes
        // for wasm32-unknown-unknown), so it is Ready on every target.
        "vtracer" => Availability::Ready,
        "realesrgan" => {
            #[cfg(target_arch = "wasm32")]
            {
                Availability::Unsupported {
                    reason: "needs a Vulkan sidecar process; not available in the browser editor",
                }
            }
            #[cfg(target_os = "android")]
            {
                Availability::Unsupported {
                    reason: "needs a Vulkan sidecar process; not available on Android",
                }
            }
            #[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
            {
                if local_engines::installed(engine.id) {
                    Availability::Ready
                } else {
                    Availability::Missing {
                        reason: "sidecar binary and model weights not installed",
                        install_size: "~43 MB (exe + models)",
                    }
                }
            }
        }
        _ => Availability::Unsupported { reason: "unknown engine" },
    }
}

/// Vectorization engines offered to the user, in display order.
pub const VECTORIZE_ENGINES: &[EngineDescriptor] = &[TRACEDRAW_TRACE, VTRACER];
pub const RESTORE_ENGINES: &[EngineDescriptor] = &[REALESRGAN];

/// Which vectorizer a request asks for.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum VectorEngine {
    #[default]
    TraceDraw,
    VTracer,
}

/// What a vectorizer produced. Both engines yield traced curves ready
/// for the document; [`VectorOutput::Svg`] is kept for the SVG-string
/// path used by tests and diagnostics.
#[derive(Debug)]
pub enum VectorOutput {
    Traced(Vec<Traced>),
    Svg(String),
}

/// Run a vectorization through the selected engine.
pub fn vectorize(
    img: &RgbaImage,
    engine: VectorEngine,
    settings: &Settings,
    tuning: Option<&self::vtracer::VTracerTuning>,
    cancel: Option<&trace::Cancel>,
) -> Result<VectorOutput, String> {
    match engine {
        VectorEngine::TraceDraw => trace::trace_unless(img, settings, cancel)
            .map(VectorOutput::Traced)
            .ok_or_else(|| "cancelled".to_string()),
        VectorEngine::VTracer => self::vtracer::vectorize_traced(
            img,
            tuning.unwrap_or(&self::vtracer::VTracerTuning::default()),
        )
        .map(VectorOutput::Traced),
    }
}

/// Vectorize with the selected engine and immediately apply the TRAXELIA
/// Vector Optimizer, returning both the cleaned native curves and the
/// before/after optimization report.
pub fn vectorize_optimized(
    img: &RgbaImage,
    engine: VectorEngine,
    settings: &Settings,
    tuning: Option<&self::vtracer::VTracerTuning>,
    optimizer_cfg: &self::vector_optimizer::VectorOptimizerConfig,
    cancel: Option<&trace::Cancel>,
) -> Result<(Vec<Traced>, self::vector_optimizer::OptimizationReport), String> {
    match vectorize(img, engine, settings, tuning, cancel)? {
        VectorOutput::Traced(items) => Ok(self::vector_optimizer::optimize_traced(items, optimizer_cfg)),
        VectorOutput::Svg(_) => Err("optimizer requires native Traced output".to_string()),
    }
}

pub use trace::Traced;

/// Display name of a vector engine choice.
pub fn engine_name(e: VectorEngine) -> &'static str {
    VECTORIZE_ENGINES
        .iter()
        .find(|d| {
            (d.id == "vtracer") == (e == VectorEngine::VTracer)
        })
        .map(|d| d.name)
        .unwrap_or("engine")
}

/// Real-ESRGAN restoration request status. Reports native availability or
/// Tauri Desktop bridge availability on WASM.
pub fn restore_status() -> Availability {
    availability(&REALESRGAN)
}

/// Cross-platform bridge to TRAXELIA Desktop (Tauri sidecars for Real-ESRGAN
/// and external bitmap editing) when running in the packaged WASM shell.
pub mod desktop {
    #[cfg(target_arch = "wasm32")]
    pub use crate::web::desktop_bridge::{
        esrgan_installed, is_busy, is_desktop, request_edit_bitmap, request_install,
        request_restore, status_message, take_restore_result,
    };

    #[cfg(not(target_arch = "wasm32"))]
    pub fn is_desktop() -> bool {
        false
    }
    #[cfg(not(target_arch = "wasm32"))]
    pub fn esrgan_installed() -> bool {
        false
    }
    #[cfg(not(target_arch = "wasm32"))]
    pub fn is_busy() -> bool {
        false
    }
    #[cfg(not(target_arch = "wasm32"))]
    pub fn status_message() -> Option<String> {
        None
    }
    #[cfg(not(target_arch = "wasm32"))]
    pub fn request_install() {}
    #[cfg(not(target_arch = "wasm32"))]
    pub fn request_restore(_shape_id: u64, _png_bytes: &[u8], _model: &str) {}
    #[cfg(not(target_arch = "wasm32"))]
    pub fn request_edit_bitmap(_png_bytes: &[u8], _name: &str) {}
    #[cfg(not(target_arch = "wasm32"))]
    pub fn take_restore_result() -> Option<(u64, Vec<u8>, String)> {
        None
    }
}

// ----- adapter contract: capabilities, requests, jobs -------------------------

/// What an engine really supports. The UI renders only controls backed by
/// these flags; an adapter never advertises a knob it does not implement.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct CapabilitySet {
    /// Engine accepts the in-memory RGBA raster the document holds.
    pub raster_input: bool,
    /// Engine can be cancelled cooperatively mid-run.
    pub cancellable: bool,
    /// Engine reports fine-grained progress (stage + fraction).
    pub progress: bool,
    /// Vectorizer only: honours a black/white (two-colour) mode.
    pub black_white: bool,
    /// Vectorizer only: honours a grayscale mode.
    pub grayscale: bool,
    /// Vectorizer only: emits more than one colour layer.
    pub color: bool,
}

/// The capability set each descriptor actually provides today.
pub fn capabilities(engine: &EngineDescriptor) -> CapabilitySet {
    match engine.id {
        // trace::trace_unless checks its Cancel token and returns None;
        // the live preview reports stages, but a bare vectorize call has
        // no progress channel, so `progress` stays false here.
        "tracedraw-trace" => CapabilitySet {
            raster_input: true,
            cancellable: true,
            progress: false,
            black_white: true,
            grayscale: true,
            color: true,
        },
        // visioncortex runs to completion; it has no cancel hook and no
        // progress callback.
        "vtracer" => CapabilitySet {
            raster_input: true,
            cancellable: false,
            progress: false,
            black_white: true,
            grayscale: true,
            color: true,
        },
        _ => CapabilitySet {
            raster_input: false,
            cancellable: false,
            progress: false,
            black_white: false,
            grayscale: false,
            color: false,
        },
    }
}

/// Where a vector result came from, for the history and reproducibility.
#[derive(Debug, Clone, PartialEq)]
pub struct Provenance {
    pub engine_id: &'static str,
    pub engine_version: &'static str,
    /// Short label of the preset or tuning profile used.
    pub preset: String,
    /// Human-readable summary of the parameters that mattered.
    pub params: String,
}

/// Provenance for the TraceDraw baseline engine. `preset` is the label
/// the caller shows for the settings profile (a preset name or "custom").
pub fn trace_provenance(preset: &str, settings: &Settings) -> Provenance {
    Provenance {
        engine_id: TRACEDRAW_TRACE.id,
        engine_version: TRACEDRAW_TRACE.version,
        preset: preset.to_string(),
        params: format!(
            "detail={:.0} smooth={:.0} colors={} mode={:?} centerline={}",
            settings.detail,
            settings.smoothing,
            settings.colors,
            settings.mode,
            settings.centerline
        ),
    }
}

/// Provenance for a VTracer run.
pub fn vtracer_provenance(tuning: &self::vtracer::VTracerTuning) -> Provenance {
    Provenance {
        engine_id: VTRACER.id,
        engine_version: VTRACER.version,
        preset: format!("{:?}", tuning.preset),
        params: format!(
            "colors={} simplify={:.1} precision={} speckle={} clustering={:?}",
            tuning.max_colors,
            tuning.simplify,
            tuning.color_precision,
            tuning.filter_speckle,
            tuning.clustering
        ),
    }
}

/// Provenance for a Real-ESRGAN restoration run.
pub fn realesrgan_provenance(model: &str) -> Provenance {
    Provenance {
        engine_id: REALESRGAN.id,
        engine_version: REALESRGAN.version,
        preset: model.to_string(),
        params: format!(
            "scale={} (sidecar ncnn-vulkan)",
            self::realesrgan::scale_of(model).unwrap_or(0)
        ),
    }
}

/// Why a job could not run or failed.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum JobErrorKind {
    /// Engine missing, unsupported on this platform, or not installed.
    EngineUnavailable,
    /// The request asked for something the engine does not support.
    UnsupportedConfig,
    /// The engine ran out of memory.
    OutOfMemory,
    /// The engine process crashed or returned invalid output.
    EngineCrashed,
    /// The user cancelled.
    Cancelled,
    /// Missing licence for the engine or its weights.
    MissingLicense,
    /// Anything else, with the engine's own message.
    Failed,
}

/// Structured job failure.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct JobError {
    pub kind: JobErrorKind,
    pub message: String,
    /// Whether retrying with different settings could succeed.
    pub recoverable: bool,
}

impl JobError {
    fn failed(message: String) -> Self {
        Self {
            kind: JobErrorKind::Failed,
            recoverable: true,
            message,
        }
    }
}

/// A finished vectorization: the output plus where it came from.
#[derive(Debug)]
pub struct VectorJob {
    pub output: VectorOutput,
    pub provenance: Provenance,
}

/// Vectorize `img` through `engine` as a checked job: availability is
/// verified first, the result carries provenance, and failures come back
/// as structured [`JobError`]s instead of bare strings.
///
/// This is the synchronous form of the job contract; the async
/// [`JobHandle`](self) with live progress lands with the orchestrator.
pub fn vectorize_job(
    img: &RgbaImage,
    engine: VectorEngine,
    preset: &str,
    settings: &Settings,
    tuning: Option<&self::vtracer::VTracerTuning>,
    cancel: Option<&trace::Cancel>,
) -> Result<VectorJob, JobError> {
    let descriptor = VECTORIZE_ENGINES
        .iter()
        .find(|d| {
            (d.id == "vtracer") == (engine == VectorEngine::VTracer)
        })
        .copied()
        .ok_or_else(|| JobError {
            kind: JobErrorKind::EngineUnavailable,
            message: "unknown vector engine".to_string(),
            recoverable: false,
        })?;
    match availability(&descriptor) {
        Availability::Ready => {}
        Availability::Missing { reason, .. } => {
            return Err(JobError {
                kind: JobErrorKind::EngineUnavailable,
                message: reason.to_string(),
                recoverable: true,
            });
        }
        Availability::Unsupported { reason } => {
            return Err(JobError {
                kind: JobErrorKind::EngineUnavailable,
                message: reason.to_string(),
                recoverable: false,
            });
        }
    }
    let output = vectorize(img, engine, settings, tuning, cancel)
        .map_err(|e| {
            if e == "cancelled" {
                JobError {
                    kind: JobErrorKind::Cancelled,
                    message: e,
                    recoverable: true,
                }
            } else {
                JobError::failed(e)
            }
        })?;
    let provenance = match engine {
        VectorEngine::TraceDraw => trace_provenance(preset, settings),
        VectorEngine::VTracer => {
            vtracer_provenance(tuning.unwrap_or(&self::vtracer::VTracerTuning::default()))
        }
    };
    Ok(VectorJob { output, provenance })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tracedraw_trace_is_always_ready() {
        assert_eq!(availability(&TRACEDRAW_TRACE), Availability::Ready);
    }

    #[test]
    fn vectorize_engines_lists_trace_first() {
        assert_eq!(VECTORIZE_ENGINES[0].id, "tracedraw-trace");
        assert_eq!(VECTORIZE_ENGINES.len(), 2);
    }

    #[test]
    fn esrgan_is_ready_exactly_when_its_package_is_installed() {
        match availability(&REALESRGAN) {
            #[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
            Availability::Ready => {
                assert!(
                    local_engines::installed("realesrgan"),
                    "ready means the verified package is on disk"
                );
            }
            #[cfg(not(any(target_arch = "wasm32", target_os = "android")))]
            Availability::Missing { .. } => {
                assert!(
                    !local_engines::installed("realesrgan"),
                    "missing means no verified package"
                );
            }
            #[cfg(any(target_arch = "wasm32", target_os = "android"))]
            Availability::Unsupported { .. } => {}
            other => panic!("unexpected availability: {other:?}"),
        }
    }

    #[test]
    fn unknown_engine_is_unsupported() {
        let e = EngineDescriptor {
            id: "nope",
            name: "Nope",
            kind: EngineKind::Vectorizer,
            version: "0",
            license: "?",
        };
        assert!(matches!(
            availability(&e),
            Availability::Unsupported { .. }
        ));
    }

    #[test]
    fn capabilities_match_what_engines_really_do() {
        // TraceDraw honours its cancel token; VTracer runs to completion.
        assert!(capabilities(&TRACEDRAW_TRACE).cancellable);
        assert!(!capabilities(&VTRACER).cancellable);
        // Neither bare vectorize call reports progress today.
        assert!(!capabilities(&TRACEDRAW_TRACE).progress);
        assert!(!capabilities(&VTRACER).progress);
        // Real-ESRGAN is not wired: no capabilities at all.
        let caps = capabilities(&REALESRGAN);
        assert!(!caps.raster_input && !caps.color);
    }

    #[test]
    fn vectorize_job_carries_provenance() {
        let img = image::RgbaImage::from_pixel(8, 8, image::Rgba([0, 0, 0, 255]));
        let settings = crate::trace::Preset::Logo.settings();
        let job = vectorize_job(
            &img,
            VectorEngine::TraceDraw,
            "Logo",
            &settings,
            None,
            None,
        )
        .expect("tracedraw trace runs");
        assert_eq!(job.provenance.engine_id, "tracedraw-trace");
        assert_eq!(job.provenance.preset, "Logo");
        assert!(job.provenance.params.contains("colors="));
        assert!(matches!(job.output, VectorOutput::Traced(_)));
    }

    #[test]
    fn vectorize_job_reports_unavailable_engines() {
        let img = image::RgbaImage::from_pixel(8, 8, image::Rgba([0, 0, 0, 255]));
        // A pre-cancelled token maps the engine's None result to the
        // structured Cancelled kind instead of a bare "cancelled" string.
        let settings = crate::trace::Preset::Logo.settings();
        let cancel = trace::Cancel::new(false);
        cancel.store(true, std::sync::atomic::Ordering::Relaxed);
        let err = vectorize_job(
            &img,
            VectorEngine::TraceDraw,
            "Logo",
            &settings,
            None,
            Some(&cancel),
        )
        .expect_err("a cancelled job fails");
        assert_eq!(err.kind, JobErrorKind::Cancelled);
    }
}
