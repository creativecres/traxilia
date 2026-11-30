//! Job orchestration for Image Intelligence engines.
//!
//! Engine work runs off the interface thread on native builds and inline
//! on wasm (the browser is single-threaded anyway), the same pattern
//! `trace_preview` uses. Results come back through a channel the app
//! polls each frame; cancellation is cooperative through an
//! [`AtomicBool`] the worker checks between items.

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Receiver};
use std::sync::Arc;

use tracedraw_core::SharedBytes;

use super::vtracer::VTracerTuning;
use super::{JobError, JobErrorKind};

/// One raster the job vectorizes: its index into the job's item list and
/// the encoded PNG the document holds.
#[derive(Debug)]
pub struct VtracerItem {
    pub index: usize,
    pub png: SharedBytes,
    /// Bitmap pixel size; traced curves come back in this space.
    pub w: u32,
    pub h: u32,
}

/// What the worker reports for one item.
#[derive(Debug)]
pub enum ItemResult {
    /// The engine produced native traced curves for the item, in image
    /// pixel space (`w` x `h`), ready for `trace::to_rect` placement.
    /// `stroke_px` is the stroke width the engine fitted open curves
    /// at, captured on the worker thread (`last_stroke_width_px` is
    /// thread-local: reading it on the interface thread would give a
    /// stale value). Unused by engines that only emit closed curves.
    Traced {
        index: usize,
        traced: Vec<crate::trace::Traced>,
        w: u32,
        h: u32,
        stroke_px: f64,
        opt_report: Option<super::vector_optimizer::OptimizationReport>,
    },
    /// The item failed; the job continues with the next one.
    Failed { index: usize, error: JobError },
    /// A restoration produced a new PNG for the item (`w` x `h` pixels),
    /// replacing the bitmap's picture in place.
    Restored {
        index: usize,
        png: Vec<u8>,
        w: u32,
        h: u32,
    },
}

/// A running (or finished, not yet drained) vectorize job.
pub struct Job {
    /// Cooperative cancellation: the worker checks it between items.
    /// VTracer itself has no mid-image cancel hook, so a cancel lands
    /// before the next image starts.
    pub cancel: Arc<AtomicBool>,
    /// Item results, in completion order. The channel closes when the
    /// worker finishes every item or is cancelled; the app learns the
    /// job is done when `try_recv` reports `Disconnected`.
    pub rx: Receiver<ItemResult>,
    /// How many items the job was started with.
    pub total: usize,
}

/// Where a finished engine result lands in the document: the bitmap it
/// came from (for `delete_original`), its rect and transform.
#[derive(Debug)]
pub struct PendingItem {
    pub shape: tracedraw_core::ShapeId,
    pub rect: tracedraw_core::geometry::Rect,
    pub transform: tracedraw_core::geometry::Affine,
}

/// What kind of work a [`State`] runs, for status messages and the
/// provenance it records.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum JobKind {
    Vectorize,
    Restore,
}

/// App-side state of a running job: the worker channel plus the
/// document metadata needed to place each result when it arrives.
pub struct State {
    pub job: Job,
    /// Vectorize or restore: picks the status wording and provenance.
    pub kind: JobKind,
    /// One entry per job item, indexed by `VtracerItem::index`; `None`
    /// once the item has been applied or failed.
    pub items: Vec<Option<PendingItem>>,
    /// The layer results are added to.
    pub layer: tracedraw_core::LayerId,
    /// Whether each result deletes its source bitmap.
    pub delete_original: bool,
    /// Group the curves of each colour in a group of their own (the
    /// TraceDraw Group by color choice); engines whose results are
    /// already colour-keyed leave it off.
    pub group_by_color: bool,
    /// The undo-batch label results are applied under.
    pub label: &'static str,
    /// Recorded into `App::last_vectorize` when the job completes.
    pub provenance: super::Provenance,
    /// Group ids produced so far, for the final selection.
    pub produced: Vec<tracedraw_core::ShapeId>,
    /// Item failures seen, for the final status message.
    pub failures: usize,
}

/// Spawn a VTracer vectorize job over `items`.
///
/// `bg` is the background-removal settings already resolved by the
/// caller (the same decision `vectorize_bitmaps_vtracer` makes from the
/// trace settings); `None` traces the image as it is.
pub fn spawn_vtracer(
    items: Vec<VtracerItem>,
    bg: Option<crate::bg_remove::BgSettings>,
    tuning: VTracerTuning,
    optimizer_cfg: super::vector_optimizer::VectorOptimizerConfig,
) -> Job {
    let total = items.len();
    let cancel = Arc::new(AtomicBool::new(false));
    let (tx, rx) = mpsc::channel();
    let flag = cancel.clone();
    let work = move || {
        for item in items {
            if flag.load(Ordering::Relaxed) {
                break;
            }
            let result = run_one(
                item.index,
                &item.png,
                item.w,
                item.h,
                bg.as_ref(),
                &tuning,
                &optimizer_cfg,
            );
            if tx.send(result).is_err() {
                break;
            }
        }
    };
    #[cfg(not(target_arch = "wasm32"))]
    std::thread::spawn(work);
    #[cfg(target_arch = "wasm32")]
    work();
    Job { cancel, rx, total }
}

/// Spawn a TraceDraw vectorize job over `items`: the native
/// `trace::trace` engine, off the interface thread like
/// [`spawn_vtracer`]. The settings carry every choice (background
/// removal included: the engine applies it inside `trace::trace`).
pub fn spawn_tracedraw(
    items: Vec<VtracerItem>,
    settings: crate::trace::Settings,
    optimizer_cfg: super::vector_optimizer::VectorOptimizerConfig,
) -> Job {
    let total = items.len();
    let cancel = Arc::new(AtomicBool::new(false));
    let (tx, rx) = mpsc::channel();
    let flag = cancel.clone();
    let work = move || {
        for item in items {
            if flag.load(Ordering::Relaxed) {
                break;
            }
            let result = tracedraw_one(
                item.index,
                &item.png,
                item.w,
                item.h,
                &settings,
                &optimizer_cfg,
            );
            if tx.send(result).is_err() {
                break;
            }
        }
    };
    #[cfg(not(target_arch = "wasm32"))]
    std::thread::spawn(work);
    #[cfg(target_arch = "wasm32")]
    work();
    Job { cancel, rx, total }
}

/// Spawn a Real-ESRGAN restore job over `items` (same item shape as
/// [`spawn_vtracer`]: encoded PNG plus pixel size). Each result is a
/// new PNG at the model's upscale, applied in place by the app.
pub fn spawn_restore(items: Vec<VtracerItem>, model: String) -> Job {
    let total = items.len();
    let cancel = Arc::new(AtomicBool::new(false));
    let (tx, rx) = mpsc::channel();
    let flag = cancel.clone();
    let work = move || {
        for item in items {
            if flag.load(Ordering::Relaxed) {
                break;
            }
            let result = restore_one(item.index, &item.png, &model);
            if tx.send(result).is_err() {
                break;
            }
        }
    };
    #[cfg(not(target_arch = "wasm32"))]
    std::thread::spawn(work);
    #[cfg(target_arch = "wasm32")]
    work();
    Job { cancel, rx, total }
}

fn restore_one(index: usize, png: &[u8], model: &str) -> ItemResult {
    let fail = |message: String| ItemResult::Failed {
        index,
        error: JobError {
            kind: JobErrorKind::Failed,
            message,
            recoverable: true,
        },
    };
    let Some(img) = crate::bitmap_fx::decode(png) else {
        return fail("could not decode the bitmap".to_string());
    };
    match super::realesrgan::restore(&img, model) {
        Ok(out) => {
            let (w, h) = out.dimensions();
            match crate::bitmap_fx::encode(&out) {
                Some(png) => ItemResult::Restored { index, png, w, h },
                None => fail("could not encode the restored image".to_string()),
            }
        }
        Err(e) => fail(e),
    }
}

fn tracedraw_one(
    index: usize,
    png: &[u8],
    w: u32,
    h: u32,
    settings: &crate::trace::Settings,
    optimizer_cfg: &super::vector_optimizer::VectorOptimizerConfig,
) -> ItemResult {
    let Some(img) = crate::bitmap_fx::decode(png) else {
        return ItemResult::Failed {
            index,
            error: JobError {
                kind: JobErrorKind::Failed,
                message: "could not decode the bitmap".to_string(),
                recoverable: true,
            },
        };
    };
    let raw_traced = crate::trace::trace(&img, settings);
    let (traced, opt_report) = if optimizer_cfg.enabled {
        let (out, report) = super::vector_optimizer::optimize_traced(raw_traced, optimizer_cfg);
        (out, Some(report))
    } else {
        (raw_traced, None)
    };
    // The width the engine fitted open curves at lives in a
    // thread-local: it is captured here, on the thread that traced.
    let stroke_px = crate::trace::last_stroke_width_px();
    ItemResult::Traced {
        index,
        traced,
        w,
        h,
        stroke_px,
        opt_report,
    }
}

fn run_one(
    index: usize,
    png: &[u8],
    w: u32,
    h: u32,
    bg: Option<&crate::bg_remove::BgSettings>,
    tuning: &VTracerTuning,
    optimizer_cfg: &super::vector_optimizer::VectorOptimizerConfig,
) -> ItemResult {
    let Some(img) = crate::bitmap_fx::decode(png) else {
        return ItemResult::Failed {
            index,
            error: JobError {
                kind: JobErrorKind::Failed,
                message: "could not decode the bitmap".to_string(),
                recoverable: true,
            },
        };
    };
    let img = match bg {
        Some(bs) => crate::bg_remove::remove_background(&img, bs, 1.0),
        None => img,
    };
    match super::vtracer::vectorize_traced(&img, tuning) {
        Ok(raw_traced) => {
            let (traced, opt_report) = if optimizer_cfg.enabled {
                let (out, report) =
                    super::vector_optimizer::optimize_traced(raw_traced, optimizer_cfg);
                (out, Some(report))
            } else {
                (raw_traced, None)
            };
            ItemResult::Traced {
                index,
                traced,
                w,
                h,
                // Every VTracer curve is closed: the stroke width is unused.
                stroke_px: 1.0,
                opt_report,
            }
        }
        Err(e) => ItemResult::Failed {
            index,
            error: JobError::failed(e),
        },
    }
}
