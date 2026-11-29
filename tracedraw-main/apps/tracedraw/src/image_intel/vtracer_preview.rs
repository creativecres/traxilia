//! Live VTracer preview for the Trace dialog: the selected bitmap is
//! vectorized off the interface thread as the tuning changes, and the
//! traced curves are shown next to the picture — the same Before/After
//! the TraceDraw preview gives, for the VTracer engine.
//!
//! Mirrors `trace_preview`'s shape: a request spawns a worker that sends
//! results through a channel; [`Live::poll`] drains it each frame and
//! [`Live::shown`] gives the latest curves for `trace::render_traced`.

use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::mpsc::{self, Receiver};
use std::sync::Arc;

use image::RgbaImage;

use super::vtracer::VTracerTuning;
use crate::bg_remove::BgSettings;

/// What the worker sends back: the traced curves, or nothing when the
/// request was cancelled or the engine failed.
struct Outcome {
    /// Identifies the request the curves answer (see [`Live::want`]).
    key: u64,
    traced: Option<Arc<Vec<crate::trace::Traced>>>,
}

/// The newest result ready for the After pane: its texture, the image
/// size it was rendered at and the trace stats for the counts line.
pub struct Shown {
    pub key: u64,
    pub tex: egui::TextureHandle,
    /// Rendered image size in pixels (the pane's `size`).
    pub size: egui::Vec2,
    pub stats: crate::trace::Stats,
}

/// One preview in flight.
struct Job {
    key: u64,
    cancel: Arc<AtomicBool>,
    rx: Receiver<Outcome>,
    /// The request was superseded or cleared; its result is dropped.
    stale: bool,
    /// Image size the result renders at.
    w: u32,
    h: u32,
}

/// The VTracer live preview state held by the app.
#[derive(Default)]
pub struct Live {
    job: Option<Job>,
    /// The newest result, rendered for display.
    shown: Option<Shown>,
    /// Key of the last request accepted, so identical `want` calls do
    /// not restart the engine every frame.
    last_key: Option<u64>,
    /// How many vectorizations were started (tests, diagnostics).
    pub started: u64,
}

impl Live {
    /// Ask for the vectorization of `img` under `tuning` (with `bg`
    /// background removal applied first, like the real job), replacing
    /// any request in flight. `key` identifies the request: the caller
    /// derives it from the bitmap, the tuning and the background
    /// settings, and identical keys are ignored so calling every frame
    /// is cheap. Results for superseded requests are dropped by
    /// [`Live::poll`].
    pub fn want(
        &mut self,
        ctx: &egui::Context,
        key: u64,
        img: Arc<RgbaImage>,
        tuning: VTracerTuning,
        bg: Option<BgSettings>,
    ) {
        if self.last_key == Some(key) {
            return;
        }
        self.last_key = Some(key);
        if let Some(job) = self.job.as_mut() {
            job.cancel.store(true, Ordering::Relaxed);
            job.stale = true;
        }
        let req_key = key;
        let (w, h) = img.dimensions();
        let cancel = Arc::new(AtomicBool::new(false));
        let (tx, rx) = mpsc::channel();
        let flag = cancel.clone();
        let repaint = ctx.clone();
        let work = move || {
            // VTracer has no mid-image cancel hook: the flag is checked
            // before the run, so a superseded request still finishes its
            // image but its result is dropped as stale.
            let traced = if flag.load(Ordering::Relaxed) {
                None
            } else {
                // The same background removal the real job applies, so
                // the preview matches what OK will place.
                let img = match &bg {
                    Some(bs) => Arc::new(crate::bg_remove::remove_background(
                        &img, bs, 1.0,
                    )),
                    None => img,
                };
                super::vtracer::vectorize_traced(&img, &tuning)
                    .ok()
                    .map(Arc::new)
            };
            let _ = tx.send(Outcome {
                key: req_key,
                traced,
            });
            repaint.request_repaint();
        };
        #[cfg(not(target_arch = "wasm32"))]
        std::thread::spawn(work);
        #[cfg(target_arch = "wasm32")]
        work();
        self.job = Some(Job {
            key: req_key,
            cancel,
            rx,
            stale: false,
            w,
            h,
        });
        self.started += 1;
    }

    /// Drain finished results. Returns true while a request is in
    /// flight (the caller keeps polling).
    pub fn poll(&mut self, ctx: &egui::Context) -> bool {
        let Some(job) = self.job.as_mut() else {
            return false;
        };
        match job.rx.try_recv() {
            Ok(outcome) => {
                if !job.stale && outcome.key == job.key {
                    if let Some(t) = outcome.traced {
                        // Render once, here: the pane only uploads
                        // the texture. Full pixel size, like the
                        // bitmap it replaces.
                        let rgba = crate::trace::render_traced(
                            &t,
                            job.w,
                            job.h,
                            crate::trace::last_stroke_width_px(),
                        );
                        let pixels = egui::ColorImage::from_rgba_unmultiplied(
                            [job.w as usize, job.h as usize],
                            &rgba.into_raw(),
                        );
                        let tex = ctx.load_texture(
                            "vtracer_preview",
                            pixels,
                            egui::TextureOptions::LINEAR,
                        );
                        self.shown = Some(Shown {
                            key: outcome.key,
                            tex,
                            size: egui::vec2(job.w as f32, job.h as f32),
                            stats: crate::trace::stats(&t),
                        });
                    }
                }
                self.job = None;
                ctx.request_repaint();
                false
            }
            Err(std::sync::mpsc::TryRecvError::Empty) => {
                ctx.request_repaint_after(std::time::Duration::from_millis(50));
                true
            }
            Err(std::sync::mpsc::TryRecvError::Disconnected) => {
                self.job = None;
                false
            }
        }
    }

    /// The newest result, when it answers request `key`.
    pub fn shown(&self, key: u64) -> Option<&Shown> {
        self.shown.as_ref().filter(|s| s.key == key)
    }

    /// The newest result regardless of which request made it.
    pub fn latest(&self) -> Option<&Shown> {
        self.shown.as_ref()
    }

    /// Whether a vectorization is in flight.
    pub fn busy(&self) -> bool {
        self.job.is_some()
    }

    /// Forget everything: running request cancelled, shown curves gone.
    pub fn clear(&mut self) {
        if let Some(job) = self.job.take() {
            job.cancel.store(true, Ordering::Relaxed);
        }
        self.shown = None;
        self.last_key = None;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn tuning() -> VTracerTuning {
        VTracerTuning::default()
    }

    fn img() -> Arc<RgbaImage> {
        Arc::new(RgbaImage::from_fn(48, 48, |x, y| {
            if (12..36).contains(&x) && (12..36).contains(&y) {
                image::Rgba([220, 40, 40, 255])
            } else {
                image::Rgba([255, 255, 255, 255])
            }
        }))
    }

    fn wait(ctx: &egui::Context, live: &mut Live) {
        for _ in 0..2000 {
            if !live.poll(ctx) {
                return;
            }
            std::thread::sleep(std::time::Duration::from_millis(2));
        }
        panic!("the preview never finished");
    }

    #[test]
    fn a_request_gives_the_rendered_result() {
        let ctx = crate::theme::ui_context();
        let mut live = Live::default();
        live.want(&ctx, 1, img(), tuning(), None);
        wait(&ctx, &mut live);
        let shown = live.shown(1).expect("result for the request");
        assert!(shown.stats.curves > 0, "the render has curves");
        assert_eq!(shown.size, egui::vec2(48.0, 48.0));
        assert!(live.shown(2).is_none(), "other keys see nothing");
    }

    #[test]
    fn a_newer_request_supersedes_the_old_one() {
        let ctx = crate::theme::ui_context();
        let mut live = Live::default();
        live.want(&ctx, 1, img(), tuning(), None);
        // A different tuning is a different request.
        let other = VTracerTuning {
            max_colors: 8,
            ..VTracerTuning::default()
        };
        live.want(&ctx, 2, img(), other, None);
        wait(&ctx, &mut live);
        // Only the newest request's result is kept.
        assert!(live.shown(1).is_none());
        assert!(live.shown(2).is_some());
    }

    #[test]
    fn an_identical_request_is_not_restarted() {
        let ctx = crate::theme::ui_context();
        let mut live = Live::default();
        live.want(&ctx, 1, img(), tuning(), None);
        live.want(&ctx, 1, img(), tuning(), None);
        assert_eq!(live.started, 1);
    }

    #[test]
    fn clear_drops_the_result() {
        let ctx = crate::theme::ui_context();
        let mut live = Live::default();
        live.want(&ctx, 1, img(), tuning(), None);
        live.clear();
        wait(&ctx, &mut live);
        assert!(live.shown(1).is_none());
        assert!(!live.busy());
    }
}
