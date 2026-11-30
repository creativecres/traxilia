//! Image > Trace Bitmap: a window the user sizes, with the picture and
//! its trace large at the left (the shared Before and After preview of
//! `before_after.rs`, with the wireframe over the picture as a view of
//! its own; zoom and pan), the counts of the trace under them, and the
//! Settings and Colors tabs at the right. The trace follows every change
//! by itself (see `trace_preview.rs`): no Preview button. See
//! docs/behavior/bitmap-tracing.md.

use crate::app::App;
use crate::i18n::{tr, trf};
use crate::theme::Tokens;
use crate::trace::{ColorMode, Preset, Remove, Settings};
use crate::trace_preview::Request;
use crate::ui::before_after::{self, mark, Pictures, View, ViewState};
use crate::ui::bitmap_preview::{copy_of, selected_bitmap, settings_key, Source};
use crate::ui::tips::RichTip;
use egui::{Context, Pos2, Rect, Sense, Stroke, Ui, Vec2};

/// The longest side of the copy the preview shows, pixels.
pub const PREVIEW_SIDE: u32 = 1024;

/// The window's first size and its smallest.
const DEFAULT_SIZE: Vec2 = Vec2::new(1040.0, 700.0);
const MIN_SIZE: Vec2 = Vec2::new(780.0, 540.0);
/// The settings column's width.
const RIGHT_W: f32 = 320.0;

/// The workflow stage the dialog's right column is on: Improve the
/// raster first (a local restorer), Vectorize it (the trace controls),
/// then Optimize the placed curves (fewer nodes). The order is a
/// guide, not a gate: every stage is reachable at any time.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Stage {
    Improve,
    Vectorize,
    Optimize,
}

/// The dialog's state.
#[derive(Debug, Clone, PartialEq)]
pub struct TraceState {
    pub preset: Preset,
    pub settings: Settings,
    /// How the preview is looked at (the view, zoom and place).
    pub view: ViewState,
    /// 0 Settings, 1 Colors.
    pub tab: usize,
    /// A click on the preview picks the background colour.
    pub picking: bool,
    /// Every settings state passed through, for the undo and redo arrows;
    /// `cursor` is the one in use.
    pub history: Vec<Settings>,
    pub cursor: usize,
    /// The colours ticked in the Colors tab.
    pub selected_colors: Vec<[u8; 3]>,
    /// Image Intelligence: which vectorizer the OK button runs.
    pub engine: crate::image_intel::VectorEngine,
    /// VTracer's own controls, used when `engine` is VTracer.
    pub vtracer: crate::image_intel::vtracer::VTracerTuning,
    /// The last local-engine install or remove result, shown under the
    /// engines list.
    pub install_msg: Option<String>,
    /// The Real-ESRGAN model the Improve button runs.
    pub restore_model: String,
    /// The workflow stage shown; starts at Vectorize, the stage this
    /// dialog exists for.
    pub stage: Stage,
    /// The node-thinning tolerance the Optimize stage asks for, in the
    /// interface units (converted to mm when it runs); 0 asks for the
    /// selection's own tolerance on first show.
    pub optimize_tolerance: f64,
    /// TRAXELIA Unified 8-Control Intelligent Profile.
    pub unified: crate::image_intel::unified_profile::UnifiedTraceControls,
    /// Latest Smart Image Analysis result for the selected bitmap.
    pub analysis: Option<crate::image_intel::image_classifier::ImageAnalysis>,
    /// Whether Vector Optimizer runs automatically after tracing.
    pub auto_optimize_vectors: bool,
    /// Outward/inward CutContour offset in millimetres (`+2.0` default for stickers/DTF).
    pub cut_offset_mm: f64,
    /// Cached before/after preview optimization report keyed by `(trace_key, cfg_hash)`.
    pub opt_preview: Option<(u64, crate::image_intel::vector_optimizer::OptimizationReport)>,
}

impl TraceState {
    /// The Trace dialog on `preset`, with the choices every trace starts
    /// with (Options > Global > Bitmap Tracing).
    pub fn new(preset: Preset, prefs: &crate::prefs::TracePrefs) -> Self {
        Self::with_settings(preset, prefs.settings(preset))
    }

    /// The dialog on `preset` showing `settings` (the last trace's).
    pub fn with_settings(preset: Preset, settings: Settings) -> Self {
        TraceState {
            preset,
            history: vec![settings.clone()],
            settings,
            view: ViewState::default(),
            tab: 0,
            picking: false,
            cursor: 0,
            selected_colors: Vec::new(),
            engine: crate::image_intel::VectorEngine::TraceDraw,
            vtracer: crate::image_intel::vtracer::VTracerTuning::default(),
            install_msg: None,
            restore_model: "realesrgan-x4plus".to_string(),
            stage: Stage::Vectorize,
            optimize_tolerance: 0.0,
            unified: crate::image_intel::unified_profile::UnifiedTraceControls::default(),
            analysis: None,
            auto_optimize_vectors: true,
            cut_offset_mm: 2.0,
            opt_preview: None,
        }
    }

    /// Remember the settings as they stand when they changed since the
    /// last step; a step after an undo drops the steps undone.
    pub fn commit(&mut self) {
        if self.history.get(self.cursor) == Some(&self.settings) {
            return;
        }
        self.history.truncate(self.cursor + 1);
        self.history.push(self.settings.clone());
        self.cursor = self.history.len() - 1;
    }

    pub fn can_undo(&self) -> bool {
        self.cursor > 0
    }
    pub fn can_redo(&self) -> bool {
        self.cursor + 1 < self.history.len()
    }
    pub fn undo(&mut self) {
        if self.can_undo() {
            self.cursor -= 1;
            self.settings = self.history[self.cursor].clone();
        }
    }
    pub fn redo(&mut self) {
        if self.can_redo() {
            self.cursor += 1;
            self.settings = self.history[self.cursor].clone();
        }
    }

    /// Back to the preset's settings (with the choices every trace starts
    /// with), as a step the arrows can undo.
    pub fn reset(&mut self, prefs: &crate::prefs::TracePrefs) {
        self.settings = prefs.settings(self.preset);
        self.selected_colors.clear();
        self.picking = false;
    }

    /// Switch to `preset`: its settings, the trace type following.
    pub fn choose_preset(&mut self, preset: Preset, prefs: &crate::prefs::TracePrefs) {
        self.preset = preset;
        self.settings = prefs.settings(preset);
        self.selected_colors.clear();
    }

    /// The key of the trace the settings ask for on the copy `copy_key`
    /// of `shape`: only the settings that change the traced curves
    /// count, so ticking Group by color or Delete original image, or
    /// editing a colour, traces nothing again.
    fn request_key(&self, shape: tracedraw_core::ShapeId, copy_key: u64) -> u64 {
        settings_key(&self.settings.traced_part())
            ^ copy_key.rotate_left(13)
            ^ shape.raw().rotate_left(29)
    }
}

/// The views the Trace dialog offers: Before and After (stacked, and side
/// by side), Before, Large Preview (the trace alone, taking the whole
/// preview) and Wireframe Overlay (the curves over the picture, which
/// shows through at the Overlay slider's strength).
pub const VIEWS: [View; 5] = [
    View::Stacked,
    View::SideBySide,
    View::Before,
    View::Large,
    View::Overlay,
];

#[cfg(test)]
pub use crate::ui::before_after::rects;

/// A slider with the label above it, a colon after the label, tick marks
/// under the rail, a slim upright thumb and the value box at the right.
fn slider(ui: &mut Ui, name: &'static str, key: &str, v: &mut f64) {
    ui.label(format!("{}:", tr(key)));
    crate::ui::tips::tip_over(ui, crate::ui::tips::keyed(key), |ui| {
        ui.horizontal(|ui| {
            ui.spacing_mut().slider_width = (ui.available_width() - 70.0).max(100.0);
            let resp = ui.add(crate::ui::Rail(
                egui::Slider::new(v, 0.0..=100.0)
                    .show_value(true)
                    .step_by(1.0)
                    .max_decimals(0)
                    .handle_shape(egui::style::HandleShape::Rect { aspect_ratio: 0.4 }),
            ));
            let rail = Rect::from_min_size(
                resp.rect.left_top(),
                Vec2::new(ui.spacing().slider_width, resp.rect.height()),
            );
            mark(ui, name, rail);
            let p = ui.painter();
            let y = rail.bottom() - 1.0;
            let inset = 6.0;
            for i in 0..=10 {
                let x = rail.left() + inset + (rail.width() - 2.0 * inset) * i as f32 / 10.0;
                let h = if i % 5 == 0 { 4.0 } else { 2.5 };
                p.line_segment(
                    [Pos2::new(x, y), Pos2::new(x, y + h)],
                    Stroke::new(1.0, Tokens::text_dim()),
                );
            }
        });
    });
    ui.add_space(4.0);
}

fn combo<T: PartialEq + Copy>(
    ui: &mut Ui,
    id: &'static str,
    width: f32,
    value: &mut T,
    all: &[T],
    name: impl Fn(T) -> String,
) -> bool {
    let mut changed = false;
    let resp = egui::ComboBox::from_id_salt(id)
        .selected_text(name(*value))
        .width(width)
        .show_ui(ui, |ui| {
            for v in all {
                if ui.selectable_value(value, *v, name(*v)).clicked() {
                    changed = true;
                }
            }
        })
        .response;
    mark(ui, id, resp.rect);
    changed
}

/// The Trace Bitmap dialog.
pub fn trace_dialog(app: &mut App, ctx: &Context, st: &mut TraceState, close: &mut bool) {
    let before = st.settings.clone();
    // The undo and redo arrows move the cursor (nothing else does in a
    // frame): their settings are a step already taken, kept as they are.
    let cursor = st.cursor;
    let mut ok = false;
    let mut help = false;
    let mut options = false;
    let mut best = false;
    let dragging = ctx.input(|i| i.pointer.any_down());
    // Best optimization's settings, once found: the detail it chose, as
    // a step of its own the arrows undo. Only while the picture and the
    // settings are still the ones it searched for: a detail found for
    // other settings (another image type, a detail set by hand, Reset or
    // a step undone meanwhile) would undo what the user did since.
    if let Some(found) = app.trace_live.optimized() {
        let same = selected_bitmap(app).is_some_and(|(shape, _, _)| shape == found.shape)
            && found.from == st.settings;
        if same {
            st.settings.detail = found.best.detail;
            st.settings.optimize = false;
        }
    }
    let optimizing = app.trace_live.optimizing();
    let can_optimize = !st.settings.centerline && selected_bitmap(app).is_some();
    super::dialogs::window(ctx, tr("dialog.trace"))
        .resizable(DEFAULT_SIZE, MIN_SIZE)
        .show(ctx, |ui| {
            before_after::columns(ui, RIGHT_W, before_after::BOTTOM_H, |left, right| {
                preview_column(app, left, st, dragging);
                settings_column(app, right, st);
            });
            ui.horizontal(|ui| {
                help = ui
                    .add_sized([27.0, 27.0], egui::Button::new("?"))
                    .rich_tip(crate::ui::tips::keyed("dialog.help_button"))
                    .clicked();
                let r = ui
                    .add_sized([100.0, 27.0], egui::Button::new(tr("dialog.trace_options")))
                    .rich_tip(crate::ui::tips::keyed("dialog.trace_options"));
                mark(ui, "options", r.rect);
                options = r.clicked();
                let label = if optimizing {
                    tr("dialog.trace_optimizing")
                } else {
                    tr("dialog.trace_optimize")
                };
                let r = ui
                    .add_enabled(
                        can_optimize && !optimizing,
                        egui::Button::new(label).min_size(Vec2::new(140.0, 27.0)),
                    )
                    .rich_tip(crate::ui::tips::keyed("dialog.trace_optimize"));
                mark(ui, "optimize", r.rect);
                best = r.clicked();
                if optimizing {
                    ui.spinner();
                }
                ok = super::dialogs::ok_cancel_at_right(ui, close);
            });
        });
    // Settings the user changes (not a slider mid-drag) are steps the
    // arrows undo; a change to what is traced forgets the colours merged
    // or edited on the Colors tab, which belonged to the trace before.
    let retraced = |a: &Settings, b: &Settings| {
        (
            a.detail,
            a.smoothing,
            a.corner_smoothness,
            a.colors,
            a.mode,
            a.centerline,
            a.optimize,
        ) != (
            b.detail,
            b.smoothing,
            b.corner_smoothness,
            b.colors,
            b.mode,
            b.centerline,
            b.optimize,
        )
    };
    let arrowed = st.cursor != cursor;
    if !arrowed && retraced(&before, &st.settings) {
        st.settings.merged.clear();
        st.settings.recolored.clear();
        st.selected_colors.clear();
    }
    // A step of the arrows is in the history already: committing nothing
    // keeps the steps to redo.
    if !dragging && !arrowed {
        st.commit();
    }
    // Enter on the focused Best optimization button presses it, not OK
    // too: the dialog stays open for the search.
    if best && ok {
        ok = false;
        *close = false;
    }
    if best && can_optimize {
        if let Some((shape, _, png)) = selected_bitmap(app) {
            if let Some(image) = app.trace_live.image(shape, &png) {
                app.trace_live
                    .optimize(ctx, shape, image, st.settings.clone());
            }
        }
    }
    if help {
        app.open_dialog_help();
    }
    if options {
        // Options > Global > Bitmap Tracing, then back here.
        app.options_page = crate::ui::options::OptionsPage::BitmapTracing;
        app.dialog_return = Some(Box::new(super::dialogs::Dialog::Trace(st.clone())));
        app.dialog = super::dialogs::Dialog::Options;
        *close = true;
        return;
    }
    if ok {
        let settings = st.settings.clone();
        let opt_cfg = if st.auto_optimize_vectors {
            st.unified.to_optimizer_config()
        } else {
            crate::image_intel::vector_optimizer::VectorOptimizerConfig {
                enabled: false,
                ..Default::default()
            }
        };
        // Both engines vectorize through the job pipeline: the engine
        // runs off the interface thread and results are applied by
        // poll_image_jobs while the live preview above shows the same
        // vectorization as it tunes. The dialog stays open so its
        // stages show the progress and the Cancel button while
        // results land.
        if st.engine == crate::image_intel::VectorEngine::VTracer {
            app.vectorize_bitmaps_vtracer_async_with_opt(ctx, &settings, &st.vtracer, opt_cfg);
        } else {
            let prov = crate::image_intel::trace_provenance(
                &format!("{:?}", st.preset),
                &settings,
            );
            app.vectorize_bitmaps_tracedraw_async_with_opt(ctx, &settings, prov, opt_cfg);
        }
        app.last_trace = Some((st.preset, settings));
        *close = false;
    }
}

/// The key identifying a VTracer preview request: the bitmap, the
/// tuning and the background-removal inputs hashed together, so any
/// change asks the engine again and nothing else restarts it.
fn vt_request_key(st: &TraceState, shape: tracedraw_core::ShapeId, copy_key: u64) -> u64 {
    use std::hash::{Hash, Hasher};
    let mut h = std::collections::hash_map::DefaultHasher::new();
    st.request_key(shape, copy_key).hash(&mut h);
    let t = &st.vtracer;
    std::mem::discriminant(&t.preset).hash(&mut h);
    t.max_colors.hash(&mut h);
    t.simplify.to_bits().hash(&mut h);
    t.color_precision.hash(&mut h);
    t.filter_speckle.hash(&mut h);
    std::mem::discriminant(&t.clustering).hash(&mut h);
    st.settings.removes_background().hash(&mut h);
    st.settings.background.hash(&mut h);
    h.finish()
}

/// The background-removal settings the VTracer job and its live
/// preview share, resolved from the trace settings the same way
/// `vectorize_bitmaps_vtracer_async` does.
fn vtracer_bg(settings: &crate::trace::Settings) -> Option<crate::bg_remove::BgSettings> {
    if !settings.removes_background() {
        return None;
    }
    Some(match settings.background {
        Some(c) => crate::bg_remove::BgSettings {
            colors: vec![crate::bg_remove::BgPick::color(c)],
            ..Default::default()
        },
        None => crate::bg_remove::BgSettings::default(),
    })
}

/// The preview's row of controls, the view and the counts.
fn preview_column(app: &mut App, ui: &mut Ui, st: &mut TraceState, dragging: bool) {
    let ctx = ui.ctx().clone();
    let id = egui::Id::new("trace_preview");
    let vtracer = st.engine == crate::image_intel::VectorEngine::VTracer;
    let bar = before_after::toolbar(
        ui,
        id,
        &mut st.view,
        &VIEWS,
        app.trace_live.busy() || app.vtracer_live.busy(),
        st.picking,
        |_, _| {},
    );
    if bar.pan {
        st.picking = false;
    }
    let area = before_after::pane_area(ui, true);
    let Some((shape, _dpi, png)) = selected_bitmap(app) else {
        before_after::no_bitmap(ui, area);
        return;
    };
    let Some(copy) = copy_of(app, &ctx, &Source::Shown, PREVIEW_SIDE) else {
        return;
    };
    // The trace of these settings, asked for once; results come in as
    // they are ready. VTracer vectorizes off the interface thread the
    // same way, keyed by its own tuning and background inputs.
    let key = st.request_key(shape, copy.key);
    if let Some(image) = app.trace_live.image(shape, &png) {
        if vtracer {
            app.vtracer_live.want(
                &ctx,
                vt_request_key(st, shape, copy.key),
                image,
                st.vtracer.clone(),
                vtracer_bg(&st.settings),
            );
        } else {
            app.trace_live.want(
                &ctx,
                Request {
                    shape,
                    key,
                    look: crate::trace_preview::look_key(&st.settings),
                    settings: st.settings.clone(),
                    image,
                    copy_scale: copy.scale,
                },
                dragging,
            );
        }
    }
    app.trace_live.poll(&ctx);
    app.vtracer_live.poll(&ctx);
    let shown = app
        .trace_live
        .shown
        .as_ref()
        .filter(|s| s.shape == shape)
        .cloned();
    let vt = if vtracer {
        app.vtracer_live.latest()
    } else {
        None
    };
    let pics = Pictures {
        before: Some(copy.tex.id()),
        after: if vtracer {
            vt.map(|s| s.tex.id())
        } else {
            shown.as_ref().map(|s| s.after.id())
        },
        overlay: if vtracer {
            None
        } else {
            shown.as_ref().map(|s| s.wire.id())
        },
        size: Vec2::new(copy.img.width() as f32, copy.img.height() as f32),
    };
    let out = before_after::view(ui, id, &mut st.view, area, &pics, st.picking);
    if let Some(at) = out.picked {
        let (w, h) = copy.img.dimensions();
        let x = ((at.x * w as f32) as u32).min(w.saturating_sub(1));
        let y = ((at.y * h as f32) as u32).min(h.saturating_sub(1));
        let c = copy.img.get_pixel(x, y).0;
        st.settings.background = Some([c[0], c[1], c[2]]);
        if st.settings.remove == Remove::None {
            st.settings.remove = Remove::Background;
        }
        st.picking = false;
    }
    // The counts, of the whole picture's trace; the quick look's while it
    // is being made. VTracer reports the same stats once its render is
    // in, with an ellipsis while the engine works.
    ui.horizontal(|ui| {
        if vtracer {
            match app.vtracer_live.latest() {
                Some(s) => {
                    let text = trf(
                        "dialog.trace_stats",
                        &[
                            ("curves", &s.stats.curves.to_string()),
                            ("nodes", &s.stats.nodes.to_string()),
                            ("colors", &s.stats.colors.to_string()),
                        ],
                    );
                    let text = if app.vtracer_live.busy() {
                        format!("{text} \u{2026}")
                    } else {
                        text
                    };
                    ui.label(text);
                }
                None => {
                    ui.label(tr("dialog.trace_tracing"));
                }
            }
        } else {
            match &shown {
                Some(s) => {
                    let text = trf(
                        "dialog.trace_stats",
                        &[
                            ("curves", &s.stats.curves.to_string()),
                            ("nodes", &s.stats.nodes.to_string()),
                            ("colors", &s.stats.colors.to_string()),
                        ],
                    );
                    let text = if s.done {
                        text
                    } else {
                        format!("{text} \u{2026}")
                    };
                    ui.label(text);
                    // Where the quick look is all the preview shows (the browser,
                    // a large picture), say so: the trace placed on OK is the
                    // whole picture's, finer than the preview.
                    if s.done && s.stage == crate::trace_preview::Stage::Quick {
                        let red = ui.visuals().error_fg_color;
                        ui.label(
                            egui::RichText::new(tr("dialog.trace_reduced_preview"))
                                .color(red),
                        )
                        .rich_tip(crate::ui::tips::keyed("dialog.trace_reduced_preview"));
                    }
                }
                None => {
                    ui.label(tr("dialog.trace_tracing"));
                }
            }
        }
    });
}

/// The workflow stepper at the top of the right column: Improve,
/// Vectorize, Optimize. The stage picked shows its controls; the
/// order is a guide, not a gate.
fn stage_bar(ui: &mut Ui, st: &mut TraceState) {
    const STAGES: [(Stage, &str, &str, &str); 3] = [
        (
            Stage::Improve,
            "stage_improve",
            "dialog.intel_stage_improve",
            "dialog.intel_stage_improve_desc",
        ),
        (
            Stage::Vectorize,
            "stage_vectorize",
            "dialog.intel_stage_vectorize",
            "dialog.intel_stage_vectorize_desc",
        ),
        (
            Stage::Optimize,
            "stage_optimize",
            "dialog.intel_stage_optimize",
            "dialog.intel_stage_optimize_desc",
        ),
    ];
    ui.horizontal(|ui| {
        for (stage, name, key, desc) in STAGES {
            let r = ui
                .selectable_label(st.stage == stage, tr(key))
                .rich_tip(crate::ui::tips::pair(key, desc));
            mark(ui, name, r.rect);
            if r.clicked() {
                st.stage = stage;
            }
        }
    });
    before_after::rule(ui);
}

/// The Settings and Colors tabs, and Reset with the undo and redo arrows.
fn settings_column(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    stage_bar(ui, st);
    match st.stage {
        Stage::Improve => {
            before_after::panel(ui, "trace_improve_scroll", before_after::STEPS_H, |ui| {
                improve_section(app, ui, st);
            });
            return;
        }
        Stage::Optimize => {
            before_after::panel(ui, "trace_optimize_scroll", before_after::STEPS_H, |ui| {
                optimize_section(app, ui, st);
            });
            return;
        }
        Stage::Vectorize => {}
    }
    let labels = [
        tr("dialog.trace_tab_settings"),
        tr("dialog.trace_tab_colors"),
    ];
    crate::ui::color_management::tab_header(ui, &mut st.tab, &labels);
    let tabs = ui.min_rect();
    mark(
        ui,
        "tab_settings",
        Rect::from_min_size(
            tabs.left_bottom() - Vec2::new(0.0, 26.0),
            Vec2::new(80.0, 26.0),
        ),
    );
    mark(
        ui,
        "tab_colors",
        Rect::from_min_size(
            tabs.left_bottom() - Vec2::new(-80.0, 26.0),
            Vec2::new(80.0, 26.0),
        ),
    );
    before_after::panel(ui, "trace_settings_scroll", before_after::STEPS_H, |ui| {
        if st.tab == 0 {
            settings_tab(app, ui, st);
        } else {
            colors_tab(app, ui, st);
        }
    });
    // The history is the dialog's own (a step keeps the Colors tab's
    // merges and edits, see `trace_dialog`): the shared row only draws.
    let steps = before_after::steps_row(
        ui,
        st.can_undo(),
        st.can_redo(),
        &crate::ui::tips::pair("dialog.reset", "dialog.trace_reset_desc"),
    );
    if steps.reset {
        st.reset(&app.settings.tracing);
    }
    if steps.undo {
        st.undo();
    }
    if steps.redo {
        st.redo();
    }
}

fn preset_name(p: Preset) -> String {
    tr(p.key())
        .trim_end_matches("...")
        .trim_end_matches('\u{2026}')
        .to_string()
}

/// A job in flight (vectorize or restore): how many images are done
/// of the total and a way to stop it. Results already applied stay.
fn job_progress(app: &mut App, ui: &mut Ui) {
    let running = app.image_job.as_ref().map(|j| {
        (
            j.job.total,
            j.items.iter().filter(|i| i.is_none()).count(),
        )
    });
    if let Some((total, done)) = running {
        ui.horizontal(|ui| {
            ui.spinner();
            ui.label(trf(
                "dialog.intel_job_progress",
                &[("done", &done.to_string()), ("total", &total.to_string())],
            ));
            if ui.button(tr("dialog.cancel")).clicked() {
                app.cancel_image_jobs();
            }
        });
    }
}

/// Where raster results came from: engine, preset and parameters, for
/// reproducibility. Newest first.
fn history_block(app: &mut App, ui: &mut Ui) {
    use crate::image_intel;
    if app.image_history.is_empty() {
        return;
    }
    let history = egui::CollapsingHeader::new(tr("dialog.intel_history"))
        .id_salt("intel_history")
        .default_open(false)
        .show(ui, |ui| {
            for prov in app.image_history.iter().rev().take(20) {
                let engine = image_intel::VECTORIZE_ENGINES
                    .iter()
                    .chain(image_intel::RESTORE_ENGINES.iter())
                    .find(|d| d.id == prov.engine_id)
                    .map(|d| d.name)
                    .unwrap_or(prov.engine_id);
                ui.weak(trf(
                    "dialog.intel_last",
                    &[("engine", engine), ("preset", &prov.preset)],
                ));
                ui.weak(format!("  {}", prov.params));
            }
        });
    history.header_response.rich_tip(crate::ui::tips::pair(
        "dialog.intel_history",
        "dialog.intel_history_desc",
    ));
}

/// Improve the raster before vectorizing (stage 1): the local engines
/// that can be installed and run, the model the Improve button uses,
/// the job's progress and what was already done to images.
fn improve_section(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    use crate::image_intel::{self, Availability};
    job_progress(app, ui);
    // Local engines: sidecar packages the user installs explicitly,
    // from a folder or .zip they pick. Nothing downloads on its own;
    // the package is verified before it counts as installed.
    ui.label(tr("dialog.intel_local"));
    for e in image_intel::RESTORE_ENGINES
        .iter()
        .chain(image_intel::VECTORIZE_ENGINES.iter())
    {
        if image_intel::local_engines::spec(e.id).is_none() {
            continue;
        }
        let on_disk = image_intel::local_engines::installed(e.id);
        ui.horizontal(|ui| {
            ui.label(e.name);
            let state = if on_disk {
                let size =
                    crate::ui::save_as::size_text(image_intel::local_engines::installed_size(e.id));
                trf("dialog.intel_installed", &[("size", &size)])
            } else {
                match image_intel::availability(e) {
                    Availability::Ready => tr("dialog.intel_engine_ready"),
                    Availability::Missing { .. } => tr("dialog.intel_engine_missing"),
                    Availability::Unsupported { .. } => tr("dialog.intel_engine_unsupported"),
                }
            };
            ui.weak(format!("{} - {} - {}", e.version, state, e.license));
            if on_disk {
                if ui.button(tr("dialog.intel_remove")).clicked() {
                    st.install_msg = match image_intel::local_engines::uninstall(e.id) {
                        Ok(()) => Some(trf("dialog.intel_removed", &[("name", e.name)])),
                        Err(err) => Some(trf(
                            "dialog.intel_install_failed",
                            &[("name", e.name), ("err", &err)],
                        )),
                    };
                }
            } else {
                match crate::files::FolderUse::EnginePackage.action() {
                    crate::files::FolderAction::PickFolder(token) => {
                        let can_install = !matches!(
                            image_intel::availability(e),
                            Availability::Unsupported { .. }
                        );
                        if ui
                            .add_enabled(
                                can_install,
                                egui::Button::new(tr("dialog.intel_install")),
                            )
                            .rich_tip(crate::ui::tips::keyed("dialog.intel_install_pick"))
                            .clicked()
                        {
                            if let Some(dir) = crate::files::pick_folder(token) {
                                st.install_msg =
                                    Some(match image_intel::local_engines::install_from_pick(
                                        e.id, &dir,
                                    ) {
                                        Ok(files) => trf(
                                            "dialog.intel_install_done",
                                            &[("name", e.name), ("files", &files)],
                                        ),
                                        Err(err) => trf(
                                            "dialog.intel_install_failed",
                                            &[("name", e.name), ("err", &err)],
                                        ),
                                    });
                            }
                        }
                    }
                    crate::files::FolderAction::Unavailable(key) => {
                        ui.add_enabled(false, egui::Button::new(tr("dialog.intel_install")))
                            .rich_tip(crate::ui::tips::keyed(key));
                    }
                    _ => {}
                }
            }
        });
        ui.end_row();
        // A ready restorer gets its Improve row: model choice and the
        // button that runs the sidecar job on the selected bitmaps.
        if image_intel::availability(e) == Availability::Ready {
            let models: Vec<&str> = image_intel::realesrgan::MODELS
                .iter()
                .map(|(name, _)| *name)
                .collect();
            ui.horizontal(|ui| {
                ui.label(tr("dialog.intel_model"));
                let mut model = st.restore_model.as_str();
                if !models.contains(&model) {
                    model = models[0];
                }
                if combo(ui, "restore_model", 180.0, &mut model, &models, |m| m.to_string()) {
                    st.restore_model = model.to_string();
                }
                if ui
                    .add_enabled(
                        app.image_job.is_none(),
                        egui::Button::new(tr("dialog.intel_improve")),
                    )
                    .rich_tip(crate::ui::tips::keyed("dialog.intel_improve_pick"))
                    .clicked()
                {
                    let ctx = ui.ctx().clone();
                    app.restore_bitmaps_async(&ctx, &st.restore_model);
                }
            });
            ui.end_row();
        }
    }
    if let Some(msg) = st.install_msg.clone() {
        ui.weak(msg);
    }

    // TRAXELIA Desktop (Tauri sidecar bridge for WASM Studio): Real-ESRGAN
    // on-demand installer, GPU restore, and external bitmap editor.
    if crate::image_intel::desktop::is_desktop() {
        before_after::rule(ui);
        ui.label(
            egui::RichText::new("TRAXELIA Desktop · Real-ESRGAN (GPU)")
                .strong()
                .color(egui::Color32::from_rgb(0, 214, 230)),
        );
        let installed = crate::image_intel::desktop::esrgan_installed();
        let busy = crate::image_intel::desktop::is_busy();
        if busy {
            ui.horizontal(|ui| {
                ui.spinner();
                ui.weak("Procesando tarea nativa en TRAXELIA Desktop...");
            });
        }
        if !installed {
            ui.weak("Paquete Real-ESRGAN no instalado (~43 MB bajo demanda).");
            if ui
                .add_enabled(!busy, egui::Button::new("Instalar Real-ESRGAN (~43 MB)"))
                .clicked()
            {
                crate::image_intel::desktop::request_install();
            }
        } else {
            let models: Vec<&str> = crate::image_intel::realesrgan::MODELS
                .iter()
                .map(|(name, _)| *name)
                .collect();
            ui.horizontal(|ui| {
                ui.label(tr("dialog.intel_model"));
                let mut model = st.restore_model.as_str();
                if !models.contains(&model) {
                    model = models[0];
                }
                if combo(ui, "desktop_restore_model", 160.0, &mut model, &models, |m| m.to_string()) {
                    st.restore_model = model.to_string();
                }
            });
            ui.horizontal(|ui| {
                if ui
                    .add_enabled(!busy, egui::Button::new("⚡ Mejorar con Real-ESRGAN"))
                    .clicked()
                {
                    if let Some((shape, _rot, png)) = selected_bitmap(app) {
                        crate::image_intel::desktop::request_restore(
                            shape.raw(),
                            &png,
                            &st.restore_model,
                        );
                    }
                }
                if ui.button("Editar Externo").clicked() {
                    app.edit_selected_bitmap_external();
                }
            });
        }
        if let Some(msg) = crate::image_intel::desktop::status_message() {
            ui.weak(msg);
        }
    }

    before_after::rule(ui);
    history_block(app, ui);
}

/// Optimize the placed result (stage 3): thin the curves of the
/// selected vector object to fewer nodes, live like the Reduce Nodes
/// dialog (one undo step, asking again replaces the tolerance).
fn optimize_section(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    job_progress(app, ui);
    ui.label(tr("dialog.intel_optimize_hint"))
        .rich_tip(crate::ui::tips::pair(
            "dialog.intel_optimize_hint",
            "dialog.intel_optimize_hint_desc",
        ));
    ui.add_space(4.0);
    if app.selected_shapes().is_empty() {
        ui.weak(tr("dialog.intel_optimize_none"));
        return;
    }
    if st.optimize_tolerance <= 0.0 {
        st.optimize_tolerance = app
            .selected_decimate()
            .map(|t| app.units.from_mm(t))
            .unwrap_or(0.5);
    }
    let u = app.units;
    ui.horizontal(|ui| {
        ui.label(tr("dialog.reduce_nodes_tolerance"));
        ui.add(
            crate::ui::field::NumField::new(&mut st.optimize_tolerance)
                .speed(0.1)
                .range(0.0..=100.0)
                .suffix(format!(" {}", u.short())),
        )
        .rich_tip(crate::ui::tips::pair(
            "dialog.reduce_nodes_tolerance",
            "dialog.reduce_nodes_desc",
        ));
    });
    if ui
        .button(tr("dialog.reduce_nodes"))
        .rich_tip(crate::ui::tips::keyed("dialog.reduce_nodes"))
        .clicked()
    {
        app.reduce_nodes(u.to_mm(st.optimize_tolerance));
    }
}

/// Image Intelligence vectorizer status: what can vectorize on this
/// build, honestly reported. Only engines that run are selectable;
/// the rest show why they are unavailable.
fn engines_section(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    use crate::image_intel::{self, Availability};
    let engines = egui::CollapsingHeader::new(tr("dialog.intel_engines"))
        .id_salt("intel_engines")
        .default_open(true)
        .show(ui, |ui| {
            job_progress(app, ui);
            // The vectorizer the OK button runs; only engines that report
            // Ready are selectable.
            let engines: Vec<crate::image_intel::VectorEngine> =
                image_intel::VECTORIZE_ENGINES
                    .iter()
                    .filter(|e| image_intel::availability(e) == Availability::Ready)
                    .map(|e| {
                        if e.id == "vtracer" {
                            crate::image_intel::VectorEngine::VTracer
                        } else {
                            crate::image_intel::VectorEngine::TraceDraw
                        }
                    })
                    .collect();
            let mut engine = st.engine;
            crate::ui::tips::tip_over(
                ui,
                crate::ui::tips::keyed("dialog.intel_engine"),
                |ui| {
                    if combo(ui, "intel_engine", 180.0, &mut engine, &engines, |e| {
                        image_intel::engine_name(e).to_string()
                    }) && engine != st.engine
                    {
                        st.engine = engine;
                    }
                },
            );
            ui.end_row();
            // VTracer's own controls, only while it is the selected engine.
            if st.engine == crate::image_intel::VectorEngine::VTracer {
                use crate::image_intel::vtracer::{VClustering, VPreset};
                let mut t = st.vtracer.clone();
                let mut changed = false;
                crate::ui::tips::tip_over(
                    ui,
                    crate::ui::tips::keyed("dialog.vt_preset"),
                    |ui| {
                        ui.label(tr("dialog.vt_preset"));
                        let presets = [VPreset::Bw, VPreset::Poster, VPreset::Photo];
                        if combo(ui, "vt_preset", 180.0, &mut t.preset, &presets, |p| {
                            tr(match p {
                                VPreset::Bw => "dialog.vt_preset_bw",
                                VPreset::Poster => "dialog.vt_preset_poster",
                                VPreset::Photo => "dialog.vt_preset_photo",
                            })
                        }) {
                            changed = true;
                        }
                    },
                );
                ui.end_row();
                crate::ui::tips::tip_over(
                    ui,
                    crate::ui::tips::keyed("dialog.vt_clustering"),
                    |ui| {
                        ui.label(tr("dialog.vt_clustering"));
                        let clusters = [
                            VClustering::ColorCluster,
                            VClustering::Watershed,
                            VClustering::Binary,
                        ];
                        if combo(ui, "vt_clustering", 180.0, &mut t.clustering, &clusters, |c| {
                            tr(match c {
                                VClustering::ColorCluster => "dialog.vt_cluster_colors",
                                VClustering::Watershed => "dialog.vt_cluster_watershed",
                                VClustering::Binary => "dialog.vt_cluster_binary",
                            })
                        }) {
                            changed = true;
                        }
                    },
                );
                ui.end_row();
                let mut max_colors = t.max_colors as f64;
                slider(ui, "vt_max_colors", "dialog.vt_max_colors", &mut max_colors);
                let mc = max_colors.round().clamp(0.0, 256.0) as u32;
                if mc != t.max_colors {
                    t.max_colors = mc;
                    changed = true;
                }
                let mut simplify = t.simplify;
                slider(ui, "vt_simplify", "dialog.vt_simplify", &mut simplify);
                let sm = simplify.clamp(0.0, 10.0);
                if sm != t.simplify {
                    t.simplify = sm;
                    changed = true;
                }
                let mut precision = t.color_precision as f64;
                slider(ui, "vt_precision", "dialog.vt_precision", &mut precision);
                let pr = precision.round().clamp(1.0, 8.0) as i32;
                if pr != t.color_precision {
                    t.color_precision = pr;
                    changed = true;
                }
                let mut speckle = t.filter_speckle as f64;
                slider(ui, "vt_speckle", "dialog.vt_speckle", &mut speckle);
                let sp = speckle.round().clamp(1.0, 32.0) as usize;
                if sp != t.filter_speckle {
                    t.filter_speckle = sp;
                    changed = true;
                }
                if changed {
                    st.vtracer = t;
                }
            }
        });
    engines.header_response.rich_tip(crate::ui::tips::pair(
        "dialog.intel_engines",
        "dialog.intel_engines_desc",
    ));
}

/// TRAXELIA Smart Image Analysis + Unified 8-Control Intelligent Panel.
fn traxelia_smart_section(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    use crate::image_intel::image_classifier::classify_image;
    use crate::image_intel::unified_profile::{RegionMode, UnifiedTraceControls};

    egui::CollapsingHeader::new(
        egui::RichText::new("TRAXELIA Smart Analysis & 8 Controles")
            .strong()
            .color(egui::Color32::from_rgb(0, 214, 230)),
    )
    .id_salt("traxelia_smart_8_controls")
    .default_open(true)
    .show(ui, |ui| {
        ui.horizontal(|ui| {
            if ui
                .button("Analizar y Auto-Configurar")
                .on_hover_text(
                    "Detecta automáticamente si es Logo, Ilustración, Line Art o Fotografía y ajusta los 8 controles + motor óptimo.",
                )
                .clicked()
            {
                if let Some((_id, _rot, bytes)) = selected_bitmap(app) {
                    if let Some(img) = crate::bitmap_fx::decode(&bytes) {
                        let res = classify_image(&img);
                        let controls = UnifiedTraceControls::from_analysis(&res);
                        st.engine = res.recommended_engine;
                        st.preset = res.recommended_preset;
                        st.unified = controls;
                        st.settings = controls.to_tracedraw_settings(&st.settings);
                        st.vtracer = controls.to_vtracer_tuning();
                        st.analysis = Some(res);
                        st.commit();
                    }
                }
            }
            ui.checkbox(&mut st.auto_optimize_vectors, "Vector Optimizer");
        });

        ui.horizontal(|ui| {
            ui.label(egui::RichText::new("Offset corte:").size(11.0));
            ui.add(
                crate::ui::field::NumField::new(&mut st.cut_offset_mm)
                    .speed(0.1)
                    .range(-10.0..=25.0)
                    .suffix(" mm"),
            )
            .on_hover_text("Desplazamiento exterior (+2 mm para stickers/DTF) o 0 mm corte exacto");
            if ui
                .button(
                    egui::RichText::new("✂ CutContour")
                        .size(11.0)
                        .color(egui::Color32::from_rgb(255, 62, 199)),
                )
                .on_hover_text("Crea un Contorno de Corte exterior (#FF00FF · 0.1 mm) con este offset para vinilo, DTF o láser")
                .clicked()
            {
                app.create_cut_contour_with_offset(st.cut_offset_mm);
            }
        });

        // Compute or read Vector Optimizer before/after metrics for the current trace preview.
        if st.auto_optimize_vectors {
            let opt_cfg = st.unified.to_optimizer_config();
            if let Some(shown) = app.trace_live.shown.as_ref() {
                use std::hash::{Hash, Hasher};
                let mut h = std::collections::hash_map::DefaultHasher::new();
                shown.key.hash(&mut h);
                st.unified.node_optimization.to_bits().hash(&mut h);
                st.unified.noise_reduction.to_bits().hash(&mut h);
                st.unified.color_intelligence.to_bits().hash(&mut h);
                let cache_key = h.finish();
                let need_recompute = st
                    .opt_preview
                    .as_ref()
                    .map(|(k, _)| *k != cache_key)
                    .unwrap_or(true);
                if need_recompute {
                    let (_, rep) = crate::image_intel::vector_optimizer::optimize_traced(
                        shown.raw.as_ref().clone(),
                        &opt_cfg,
                    );
                    st.opt_preview = Some((cache_key, rep));
                }
            }
            if let Some(rep) = app
                .last_optimizer_report
                .as_ref()
                .or_else(|| st.opt_preview.as_ref().map(|(_, r)| r))
            {
                ui.label(
                    egui::RichText::new(format!(
                        "⚡ Optimizer: {} → {} nodos (-{:.0}%) · {} → {} rutas · {} ruido · {} prim.",
                        rep.nodes_before,
                        rep.nodes_after,
                        rep.node_reduction_pct(),
                        rep.paths_before,
                        rep.paths_after,
                        rep.noise_removed,
                        rep.primitives_fitted,
                    ))
                    .size(10.5)
                    .color(egui::Color32::from_rgb(0, 214, 230)),
                );
            }
        }

        if let Some(a) = &st.analysis {
            ui.horizontal(|ui| {
                ui.label(
                    egui::RichText::new(format!(
                        "Detectado: {} ({:.0}%) · {} colores",
                        a.kind.label_es(),
                        a.confidence * 100.0,
                        a.quantized_colors,
                    ))
                    .size(11.0)
                    .color(egui::Color32::from_rgb(168, 85, 247)),
                );
                if a.recommend_esrgan && crate::image_intel::desktop::is_desktop() {
                    if !crate::image_intel::desktop::esrgan_installed() {
                        if ui.small_button("Instalar Real-ESRGAN").clicked() {
                            crate::image_intel::desktop::request_install();
                        }
                    } else if ui
                        .add_enabled(
                            !crate::image_intel::desktop::is_busy(),
                            egui::Button::new("⚡ Mejorar IA").small(),
                        )
                        .clicked()
                    {
                        if let Some((shape, _rot, png)) = selected_bitmap(app) {
                            crate::image_intel::desktop::request_restore(
                                shape.raw(),
                                &png,
                                &st.restore_model,
                            );
                        }
                    }
                }
            });
        }

        let mut changed = false;
        let mut s_row = |ui: &mut Ui, label: &str, val: &mut f32| {
            ui.horizontal(|ui| {
                ui.label(egui::RichText::new(label).size(11.0));
                if ui.add(egui::Slider::new(val, 0.0..=100.0).show_value(true)).changed() {
                    changed = true;
                }
            });
        };

        s_row(ui, "1. Color Intelligence", &mut st.unified.color_intelligence);
        s_row(ui, "2. Detail Preservation", &mut st.unified.detail_preservation);
        s_row(ui, "3. Noise Reduction", &mut st.unified.noise_reduction);
        s_row(ui, "4. Curve Smoothing", &mut st.unified.curve_smoothing);
        s_row(ui, "5. Node Optimization", &mut st.unified.node_optimization);
        s_row(ui, "6. Edge Precision", &mut st.unified.edge_precision);

        ui.horizontal(|ui| {
            ui.label(egui::RichText::new("7. Region Detection").size(11.0));
            let modes = [
                RegionMode::Auto,
                RegionMode::FlatRegions,
                RegionMode::Watershed,
                RegionMode::LineArt,
            ];
            if combo(ui, "trax_region_mode", 130.0, &mut st.unified.region_detection, &modes, |m| {
                match m {
                    RegionMode::Auto => "Auto",
                    RegionMode::FlatRegions => "Regiones Planas",
                    RegionMode::Watershed => "Watershed",
                    RegionMode::LineArt => "Line Art",
                }
                .to_string()
            }) {
                changed = true;
            }
        });

        if ui
            .checkbox(
                &mut st.unified.transparency_preservation,
                "8. Transparency Preservation",
            )
            .changed()
        {
            changed = true;
        }

        if changed {
            st.settings = st.unified.to_tracedraw_settings(&st.settings);
            st.vtracer = st.unified.to_vtracer_tuning();
        }
    });
    before_after::rule(ui);
}

fn settings_tab(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    let prefs = app.settings.tracing.clone();
    let w = 180.0;
    traxelia_smart_section(app, ui, st);
    engines_section(app, ui, st);
    egui::Grid::new("trace_type_grid")
        .num_columns(2)
        .spacing([8.0, 6.0])
        .show(ui, |ui| {
            ui.label(tr("dialog.trace_type"));
            let mut centerline = st.settings.centerline;
            crate::ui::tips::tip_over(ui, crate::ui::tips::keyed("dialog.trace_type"), |ui| {
                if combo(ui, "trace_type", w, &mut centerline, &[false, true], |c| {
                    tr(if c {
                        "dialog.trace_type_centerline"
                    } else {
                        "dialog.trace_type_outline"
                    })
                }) && centerline != st.settings.centerline
                {
                    // The first image type of the other kind.
                    if let Some(p) = Preset::of_type(centerline).first() {
                        st.choose_preset(*p, &prefs);
                    }
                }
            });
            ui.end_row();
            ui.label(tr("dialog.trace_image_type"));
            let mut preset = st.preset;
            crate::ui::tips::tip_over(
                ui,
                crate::ui::tips::keyed("dialog.trace_image_type"),
                |ui| {
                    if combo(
                        ui,
                        "image_type",
                        w,
                        &mut preset,
                        Preset::of_type(st.settings.centerline),
                        preset_name,
                    ) && preset != st.preset
                    {
                        st.choose_preset(preset, &prefs);
                    }
                },
            );
            ui.end_row();
        });
    before_after::rule(ui);
    // The Optimized image type chooses the detail for each picture: the
    // slider is greyed (Best optimization puts the detail it finds in).
    ui.add_enabled_ui(!st.settings.optimize, |ui| {
        slider(ui, "detail", "dialog.detail", &mut st.settings.detail);
    });
    if st.settings.optimize && !st.settings.centerline {
        ui.label(
            egui::RichText::new(tr("dialog.trace_detail_chosen"))
                .color(Tokens::text_dim())
                .size(11.0),
        );
    }
    slider(
        ui,
        "smoothing",
        "dialog.smoothing",
        &mut st.settings.smoothing,
    );
    // A centreline trace reads the detail and the smoothing only: the
    // other controls are shown greyed, as they do not apply.
    let outline = !st.settings.centerline;
    ui.add_enabled_ui(outline, |ui| {
        slider(
            ui,
            "corner",
            "dialog.corner_smoothness",
            &mut st.settings.corner_smoothness,
        );
    });
    before_after::rule(ui);
    ui.add_enabled_ui(outline, |ui| {
        ui.horizontal(|ui| {
            ui.label(tr("dialog.trace_remove"));
            crate::ui::tips::tip_over(ui, crate::ui::tips::keyed("dialog.trace_remove"), |ui| {
                combo(
                    ui,
                    "remove",
                    w,
                    &mut st.settings.remove,
                    &Remove::ALL,
                    |r| tr(r.key()),
                );
            });
        });
        if st.settings.remove != Remove::None {
            ui.horizontal(|ui| {
                ui.add_space(12.0);
                let auto = st.settings.background.is_none();
                let r = ui
                    .radio(auto, tr("dialog.trace_remove_auto"))
                    .rich_tip(crate::ui::tips::keyed("dialog.trace_remove_auto"));
                mark(ui, "remove_auto", r.rect);
                if r.clicked() {
                    st.settings.background = None;
                    st.picking = false;
                }
                let r = ui
                    .radio(!auto, tr("dialog.trace_remove_specify"))
                    .rich_tip(crate::ui::tips::keyed("dialog.trace_remove_specify"));
                mark(ui, "remove_specify", r.rect);
                if r.clicked() && auto {
                    st.settings.background = Some([255, 255, 255]);
                }
            });
            if let Some(mut bg) = st.settings.background {
                ui.horizontal(|ui| {
                    ui.add_space(30.0);
                    let r = ui
                        .color_edit_button_srgb(&mut bg)
                        .rich_tip(crate::ui::tips::keyed("dialog.trace_background_swatch"));
                    if r.changed() {
                        st.settings.background = Some(bg);
                    }
                    mark(ui, "background_swatch", r.rect);
                    let (rect, resp) = ui.allocate_exact_size(Vec2::splat(24.0), Sense::click());
                    crate::ui::propbar::frame(ui, rect, resp.hovered(), st.picking);
                    crate::ui::icons::draw(
                        ui.painter(),
                        Rect::from_center_size(rect.center(), Vec2::splat(16.0)),
                        crate::tools::Tool::ColorEyedropper,
                        Tokens::icon(),
                    );
                    mark(ui, "eyedropper", rect);
                    if resp
                        .rich_tip(crate::ui::tips::keyed("dialog.trace_pick_background"))
                        .clicked()
                    {
                        st.picking = !st.picking;
                    }
                    ui.label(
                        egui::RichText::new(format!("#{:02X}{:02X}{:02X}", bg[0], bg[1], bg[2]))
                            .color(Tokens::text_dim())
                            .size(11.0),
                    );
                });
            }
        }
    });
    before_after::rule(ui);
    ui.label(tr("dialog.trace_objects"));
    ui.add_enabled_ui(outline, |ui| {
        let r = ui
            .checkbox(
                &mut st.settings.merge_adjacent,
                tr("dialog.trace_merge_adjacent"),
            )
            .rich_tip(crate::ui::tips::keyed("dialog.trace_merge_adjacent"));
        mark(ui, "merge_adjacent", r.rect);
        let r = ui
            .checkbox(
                &mut st.settings.remove_overlap,
                tr("dialog.trace_remove_overlap"),
            )
            .rich_tip(crate::ui::tips::keyed("dialog.trace_remove_overlap"));
        mark(ui, "remove_overlap", r.rect);
    });
    // With every region of a colour one curve, a group per colour would
    // hold one curve: the box is greyed and the grouping left out.
    ui.add_enabled_ui(outline && !st.settings.merge_adjacent, |ui| {
        let r = ui
            .checkbox(
                &mut st.settings.group_by_color,
                tr("dialog.trace_group_by_color"),
            )
            .rich_tip(crate::ui::tips::keyed("dialog.trace_group_by_color"));
        mark(ui, "group_by_color", r.rect);
    });
    before_after::rule(ui);
    ui.label(tr("dialog.trace_image"));
    let r = ui
        .checkbox(
            &mut st.settings.delete_original,
            tr("dialog.delete_original"),
        )
        .rich_tip(crate::ui::tips::keyed("dialog.delete_original"));
    mark(ui, "delete_original", r.rect);
}

fn colors_tab(app: &mut App, ui: &mut Ui, st: &mut TraceState) {
    let w = 160.0;
    if st.settings.centerline {
        ui.label(tr("dialog.trace_colors_centerline"));
        return;
    }
    egui::Grid::new("trace_colors_grid")
        .num_columns(2)
        .spacing([8.0, 6.0])
        .show(ui, |ui| {
            ui.label(tr("dialog.color_mode"));
            crate::ui::tips::tip_over(
                ui,
                crate::ui::tips::keyed("dialog.trace_color_mode"),
                |ui| {
                    combo(
                        ui,
                        "color_mode",
                        w,
                        &mut st.settings.mode,
                        &ColorMode::ALL,
                        |m| tr(m.key()),
                    );
                },
            );
            ui.end_row();
            if st.settings.mode != ColorMode::BlackWhite {
                ui.label(tr("dialog.trace_number_of_colors"));
                crate::ui::tips::tip_over(
                    ui,
                    crate::ui::tips::pair(
                        "dialog.trace_number_of_colors",
                        "dialog.trace_colors_desc",
                    ),
                    |ui| {
                        let r = ui.add(
                            crate::ui::field::NumField::new(&mut st.settings.colors).range(2..=256),
                        );
                        mark(ui, "number_of_colors", r.rect);
                    },
                );
                ui.end_row();
            }
        });
    ui.separator();
    let shown = app.trace_live.shown.as_ref();
    let Some(shown) = shown else {
        ui.label(tr("dialog.trace_tracing"));
        return;
    };
    // Worked out once with the trace, not every frame.
    let counts = shown.colors.clone();
    ui.label(trf(
        "dialog.trace_colors_in_trace",
        &[("n", &counts.len().to_string())],
    ));
    // The colours and their curves; a tick picks, the swatch edits.
    let mut edit: Option<([u8; 3], [u8; 3])> = None;
    egui::ScrollArea::vertical()
        .id_salt("trace_colors_list")
        .max_height(220.0)
        .show(ui, |ui| {
            for (i, (c, n)) in counts.iter().enumerate() {
                ui.horizontal(|ui| {
                    let mut on = st.selected_colors.contains(c);
                    let r = ui.checkbox(&mut on, "");
                    if i == 0 {
                        mark(ui, "color_0", r.rect);
                    } else if i == 1 {
                        mark(ui, "color_1", r.rect);
                    }
                    if r.changed() {
                        if on {
                            st.selected_colors.push(*c);
                        } else {
                            st.selected_colors.retain(|k| k != c);
                        }
                    }
                    let mut rgb = *c;
                    if ui
                        .color_edit_button_srgb(&mut rgb)
                        .rich_tip(crate::ui::tips::keyed("dialog.trace_edit_color"))
                        .changed()
                        && rgb != *c
                    {
                        edit = Some((*c, rgb));
                    }
                    ui.label(format!("#{:02X}{:02X}{:02X}", c[0], c[1], c[2]));
                    ui.label(
                        egui::RichText::new(trf("dialog.trace_curves_n", &[("n", &n.to_string())]))
                            .color(Tokens::text_dim()),
                    );
                });
            }
        });
    if let Some((from, to)) = edit {
        // The list shows the colours as drawn: an edited colour's key is
        // the colour it was traced as.
        let key = st
            .settings
            .recolored
            .iter()
            .find(|(_, shown)| *shown == from)
            .map(|(k, _)| *k)
            .unwrap_or(from);
        st.settings.recolored.retain(|(k, _)| *k != key);
        if to != key {
            st.settings.recolored.push((key, to));
        }
    }
    ui.add_space(4.0);
    let can_merge = st.selected_colors.len() >= 2;
    let r = ui
        .add_enabled(
            can_merge,
            egui::Button::new(tr("dialog.trace_merge_colors")),
        )
        .rich_tip(crate::ui::tips::keyed("dialog.trace_merge_colors"));
    mark(ui, "merge_colors", r.rect);
    if r.clicked() && can_merge {
        // In the list's order: the first stays, the others join it.
        let group: Vec<[u8; 3]> = counts
            .iter()
            .map(|(c, _)| *c)
            .filter(|c| st.selected_colors.contains(c))
            .map(|c| {
                // Colours shown as another colour merge as what they
                // were traced as.
                st.settings
                    .recolored
                    .iter()
                    .find(|(_, s)| *s == c)
                    .map(|(k, _)| *k)
                    .unwrap_or(c)
            })
            .collect();
        st.settings.merged.push(group);
        st.selected_colors.clear();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The dialog opens on Vectorize, the stage it exists for; Improve
    /// and Optimize are reached through the stepper.
    #[test]
    fn the_dialog_starts_on_the_vectorize_stage() {
        let st = TraceState::with_settings(Preset::Logo, Preset::Logo.settings());
        assert_eq!(st.stage, Stage::Vectorize);
        assert_eq!(st.optimize_tolerance, 0.0);
    }

    /// Only the settings that change the traced curves change the
    /// request's key: grouping, deleting the original, a colour edit and
    /// the background of a trace that removes none trace nothing again.
    #[test]
    fn only_settings_that_change_the_trace_change_its_key() {
        let st = TraceState::with_settings(Preset::Logo, Preset::Logo.settings());
        let id = tracedraw_core::ShapeId(3);
        let key = st.request_key(id, 11);
        let mut same = st.clone();
        same.settings.delete_original = !same.settings.delete_original;
        same.settings.group_by_color = !same.settings.group_by_color;
        same.settings.recolored = vec![([0, 0, 0], [10, 20, 30])];
        same.settings.remove = Remove::None;
        let key_none = same.request_key(id, 11);
        same.settings.background = Some([1, 2, 3]);
        assert_eq!(same.request_key(id, 11), key_none);
        same.settings.remove = st.settings.remove;
        same.settings.background = st.settings.background;
        assert_eq!(same.request_key(id, 11), key);
        for change in [
            |s: &mut Settings| s.detail += 5.0,
            |s: &mut Settings| s.colors += 1,
            |s: &mut Settings| s.merge_adjacent = !s.merge_adjacent,
            |s: &mut Settings| s.merged.push(vec![[0, 0, 0], [9, 9, 9]]),
        ] {
            let mut other = st.clone();
            change(&mut other.settings);
            assert_ne!(other.request_key(id, 11), key);
        }
        assert_ne!(st.request_key(id, 12), key, "another copy");
        assert_ne!(st.request_key(tracedraw_core::ShapeId(4), 11), key);
    }
}
