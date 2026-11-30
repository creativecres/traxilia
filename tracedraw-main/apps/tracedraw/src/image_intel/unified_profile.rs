//! TRAXELIA Unified 8-Control Tracing Profile
//!
//! Maps 8 intuitive professional controls (0..=100) into coherent settings for
//! `TRAXELIA Trace` (`trace::Settings`), `VTracer` (`VTracerTuning`), and the
//! post-vectorization `VectorOptimizerConfig`.

use super::{
    image_classifier::{ImageAnalysis, ImageKind},
    vector_optimizer::VectorOptimizerConfig,
    vtracer::{VClustering, VPreset, VTracerTuning},
};
use crate::trace::{ColorMode, Remove, Settings};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum RegionMode {
    Auto,
    FlatRegions,
    Watershed,
    LineArt,
}

/// The 8 unified professional controls of TRAXELIA Advanced Tracing Engine.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct UnifiedTraceControls {
    /// 0..=100 — Controls palette size and colour grouping aggressiveness.
    pub color_intelligence: f32,
    /// 0..=100 — Controls fine contour detail preservation.
    pub detail_preservation: f32,
    /// 0..=100 — Controls micro-speckle and noise region removal.
    pub noise_reduction: f32,
    /// 0..=100 — Controls Bézier curve smoothing.
    pub curve_smoothing: f32,
    /// 0..=100 — Controls Vector Optimizer node reduction & primitive fitting.
    pub node_optimization: f32,
    /// 0..=100 — Controls corner/edge sharpness vs soft rounding.
    pub edge_precision: f32,
    /// Region segmentation strategy.
    pub region_detection: RegionMode,
    /// Preserve transparency & automatically remove solid background.
    pub transparency_preservation: bool,
}

impl Default for UnifiedTraceControls {
    fn default() -> Self {
        Self {
            color_intelligence: 65.0,
            detail_preservation: 65.0,
            noise_reduction: 40.0,
            curve_smoothing: 35.0,
            node_optimization: 60.0,
            edge_precision: 70.0,
            region_detection: RegionMode::Auto,
            transparency_preservation: true,
        }
    }
}

impl UnifiedTraceControls {
    /// Build an adaptive starting profile from [`ImageAnalysis`].
    pub fn from_analysis(a: &ImageAnalysis) -> Self {
        match a.kind {
            ImageKind::Logo => Self {
                color_intelligence: 85.0,
                detail_preservation: 75.0,
                noise_reduction: 55.0,
                curve_smoothing: 30.0,
                node_optimization: 80.0,
                edge_precision: 85.0,
                region_detection: RegionMode::FlatRegions,
                transparency_preservation: true,
            },
            ImageKind::LineArt => Self {
                color_intelligence: 95.0,
                detail_preservation: 80.0,
                noise_reduction: 45.0,
                curve_smoothing: 45.0,
                node_optimization: 70.0,
                edge_precision: 75.0,
                region_detection: RegionMode::LineArt,
                transparency_preservation: true,
            },
            ImageKind::Illustration => Self {
                color_intelligence: 60.0,
                detail_preservation: 75.0,
                noise_reduction: 35.0,
                curve_smoothing: 30.0,
                node_optimization: 55.0,
                edge_precision: 70.0,
                region_detection: RegionMode::Watershed,
                transparency_preservation: a.has_transparency,
            },
            ImageKind::Photo => Self {
                color_intelligence: 40.0,
                detail_preservation: 60.0,
                noise_reduction: 60.0,
                curve_smoothing: 40.0,
                node_optimization: 45.0,
                edge_precision: 55.0,
                region_detection: RegionMode::Watershed,
                transparency_preservation: a.has_transparency,
            },
        }
    }

    /// Translate into native `TRAXELIA Trace` settings.
    pub fn to_tracedraw_settings(&self, base: &Settings) -> Settings {
        let mut s = base.clone();
        // Higher color_intelligence = cleaner, tighter palette (4..=64)
        let color_t = (100.0 - self.color_intelligence.clamp(0.0, 100.0)) / 100.0;
        s.colors = (4.0 + color_t * 60.0).round() as u32;
        s.detail = self.detail_preservation.clamp(5.0, 100.0) as f64;
        s.smoothing = self.curve_smoothing.clamp(0.0, 100.0) as f64;
        s.corner_smoothness = ((100.0 - self.edge_precision.clamp(0.0, 100.0)) * 0.6) as f64;
        s.remove = if self.transparency_preservation {
            Remove::Background
        } else {
            Remove::None
        };
        if self.region_detection == RegionMode::LineArt {
            s.mode = ColorMode::BlackWhite;
            s.colors = 2;
        } else {
            s.mode = ColorMode::Rgb;
        }
        s
    }

    /// Translate into `VTracerTuning`.
    pub fn to_vtracer_tuning(&self) -> VTracerTuning {
        let color_t = (100.0 - self.color_intelligence.clamp(0.0, 100.0)) / 100.0;
        let max_colors = (4.0 + color_t * 44.0).round() as u32;
        let filter_speckle = (1.0 + (self.noise_reduction.clamp(0.0, 100.0) / 100.0) * 15.0).round() as usize;
        let simplify = ((self.curve_smoothing.clamp(0.0, 100.0) / 100.0) * 2.5) as f64;
        let color_precision = (4.0 + (self.detail_preservation.clamp(0.0, 100.0) / 100.0) * 4.0).round() as i32;

        let (preset, clustering) = match self.region_detection {
            RegionMode::LineArt => (VPreset::Bw, VClustering::Binary),
            RegionMode::FlatRegions => (VPreset::Poster, VClustering::ColorCluster),
            RegionMode::Watershed | RegionMode::Auto => (VPreset::Photo, VClustering::Watershed),
        };

        VTracerTuning {
            preset,
            max_colors,
            simplify,
            color_precision,
            filter_speckle,
            clustering,
        }
    }

    /// Translate into `VectorOptimizerConfig`.
    pub fn to_optimizer_config(&self) -> VectorOptimizerConfig {
        let opt = self.node_optimization.clamp(0.0, 100.0) / 100.0;
        let noise = self.noise_reduction.clamp(0.0, 100.0) / 100.0;
        let color = self.color_intelligence.clamp(0.0, 100.0) / 100.0;

        VectorOptimizerConfig {
            enabled: opt > 0.01,
            min_area_px2: 1.0 + (noise as f64) * 11.0,
            collinear_tol: 0.15 + (opt as f64) * 0.75,
            dedup_tol: 0.35 + (opt as f64) * 0.9,
            merge_color_delta_e: 1.5 + (color as f64) * 6.5,
            fit_primitives: opt >= 0.45 && self.region_detection != RegionMode::Watershed,
            primitive_tol: 0.03 + (opt as f64) * 0.03,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::image_intel::image_classifier::classify_image;
    use image::{Rgba, RgbaImage};

    #[test]
    fn maps_logo_analysis_to_clean_low_color_high_opt_profile() {
        let img = RgbaImage::from_pixel(200, 200, Rgba([0, 214, 230, 255]));
        let analysis = classify_image(&img);
        let controls = UnifiedTraceControls::from_analysis(&analysis);
        let opt = controls.to_optimizer_config();
        let vt = controls.to_vtracer_tuning();
        assert!(opt.enabled);
        assert!(opt.fit_primitives);
        assert!(vt.max_colors <= 16);
    }
}
