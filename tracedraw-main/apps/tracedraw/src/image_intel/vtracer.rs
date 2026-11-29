//! VTracer adapter (visioncortex vtracer, MIT OR Apache-2.0).
//!
//! The library is wasm-safe: it runs in the browser build too. Its vector
//! document IR converts straight into native [`Traced`] curves
//! ([`vectorize_traced`]); [`vectorize_svg`] remains for the SVG-string
//! path used by tests.

use image::RgbaImage;
use vtracer::{Clustering, ColorImage, Config, FitMode, Hierarchical, Preset};

/// VTracer's own tuning, exposed in the dialog when VTracer is the
/// selected engine. Every field maps to a real `vtracer::Config` knob.
#[derive(Debug, Clone, PartialEq)]
pub struct VTracerTuning {
    /// Starting preset: Bw (line art), Poster (flat color), Photo
    /// (photographic, heavier speckle filtering).
    pub preset: VPreset,
    /// Auto-quantize target color count; 0 = off.
    pub max_colors: u32,
    /// Curve simplification tolerance in px; 0 = off.
    pub simplify: f64,
    /// Significant bits per RGB channel (1..=8).
    pub color_precision: i32,
    /// Speckle filter side length in px.
    pub filter_speckle: usize,
    /// Region forming: color clustering, watershed, or binary threshold.
    pub clustering: VClustering,
}

/// VTracer preset choices shown in the UI.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum VPreset {
    #[default]
    Bw,
    Poster,
    Photo,
}

/// VTracer clustering choices shown in the UI.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Default)]
pub enum VClustering {
    #[default]
    ColorCluster,
    Watershed,
    Binary,
}

impl Default for VTracerTuning {
    /// Defaults measured on detailed ChatGPT-style illustrations: the
    /// watershed cut keeps region count low where color clustering
    /// explodes into thousands of paths.
    fn default() -> Self {
        Self {
            preset: VPreset::Photo,
            max_colors: 16,
            simplify: 1.0,
            color_precision: 6,
            filter_speckle: 4,
            clustering: VClustering::Watershed,
        }
    }
}

/// Vectorize `img` through VTracer and return the SVG document.
pub fn vectorize_svg(img: &RgbaImage, tuning: &VTracerTuning) -> Result<String, String> {
    let (w, h) = img.dimensions();
    let ci = ColorImage {
        pixels: img.as_raw().clone(),
        width: w as usize,
        height: h as usize,
    };
    let cfg = config_for(tuning);
    let pipeline = cfg.build().map_err(|e| e.to_string())?;
    pipeline.to_svg(&ci).map_err(|e| e.to_string())
}

/// Vectorize `img` through VTracer and return native traced curves: each
/// output shape becomes a [`Traced`] whose path lives in image pixel
/// space, ready for `trace::to_rect` placement — no SVG round-trip.
/// Every VTracer shape is a filled region, so `closed` is always true.
pub fn vectorize_traced(
    img: &RgbaImage,
    tuning: &VTracerTuning,
) -> Result<Vec<crate::trace::Traced>, String> {
    let (w, h) = img.dimensions();
    let ci = ColorImage {
        pixels: img.as_raw().clone(),
        width: w as usize,
        height: h as usize,
    };
    let cfg = config_for(tuning);
    let pipeline = cfg.build().map_err(|e| e.to_string())?;
    let doc = pipeline.run(&ci).map_err(|e| e.to_string())?;
    Ok(doc_to_traced(&doc))
}

/// Convert the engine's vector document into traced curves. Path
/// commands map one to one onto `BezPath` elements; subpaths become
/// `move_to`/`close_path` runs inside the same path, which the document's
/// fill rule resolves (outer ring plus holes).
fn doc_to_traced(doc: &vtracer::ir::VectorDoc) -> Vec<crate::trace::Traced> {
    use vtracer::ir::PathCmd;
    doc.shapes
        .iter()
        .filter_map(|s| {
            let mut path = tracedraw_core::geometry::BezPath::new();
            for sub in &s.path.subpaths {
                for cmd in &sub.commands {
                    match *cmd {
                        PathCmd::MoveTo(p) => path.move_to((p.x, p.y)),
                        PathCmd::LineTo(p) => path.line_to((p.x, p.y)),
                        PathCmd::CubicTo(c1, c2, p) => {
                            path.curve_to((c1.x, c1.y), (c2.x, c2.y), (p.x, p.y))
                        }
                        PathCmd::Close => path.close_path(),
                    }
                }
            }
            if path.elements().is_empty() {
                return None;
            }
            let c = s.paint.color();
            Some(crate::trace::Traced {
                path,
                color: tracedraw_core::Color::rgb8(c.r, c.g, c.b),
                closed: true,
            })
        })
        .collect()
}

/// Turn the UI tuning into a VTracer config. The preset supplies the
/// base; the explicit knobs override it so every control is real.
fn config_for(t: &VTracerTuning) -> Config {
    let mut cfg = match t.preset {
        VPreset::Bw => Config::from_preset(Preset::Bw),
        VPreset::Poster => Config::from_preset(Preset::Poster),
        VPreset::Photo => Config::from_preset(Preset::Photo),
    };
    cfg.max_colors = (t.max_colors > 0).then_some(t.max_colors as usize);
    cfg.color_precision = t.color_precision.clamp(1, 8);
    cfg.filter_speckle = t.filter_speckle.max(1);
    cfg.simplify = (t.simplify > 0.0).then_some(t.simplify);
    cfg.clustering = match t.clustering {
        VClustering::ColorCluster => Clustering::ColorCluster,
        VClustering::Watershed => Clustering::Watershed,
        VClustering::Binary => Clustering::Binary,
    };
    cfg.hierarchical = Hierarchical::Stacked;
    cfg.mode = FitMode::Spline;
    cfg
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A two-tone square must vectorize to an SVG with at least one path.
    #[test]
    fn vectorizes_a_simple_image() {
        let mut img = RgbaImage::new(32, 32);
        for y in 0..32 {
            for x in 0..32 {
                let c = if (8..24).contains(&x) && (8..24).contains(&y) {
                    [200, 30, 30, 255]
                } else {
                    [250, 250, 250, 255]
                };
                img.put_pixel(x, y, image::Rgba(c));
            }
        }
        let svg = vectorize_svg(&img, &VTracerTuning::default()).unwrap();
        assert!(svg.contains("<svg"), "not an svg document: {:.80}", svg);
        assert!(svg.contains("<path"), "no paths in svg: {:.120}", svg);
    }

    /// The native path skips the SVG round-trip: the same picture comes
    /// back as traced curves in image pixel space with the region's
    /// colour, all inside the image bounds.
    #[test]
    fn vectorize_traced_gives_native_curves_in_pixel_space() {
        use kurbo::Shape as _;
        let mut img = RgbaImage::new(32, 32);
        for y in 0..32 {
            for x in 0..32 {
                let c = if (8..24).contains(&x) && (8..24).contains(&y) {
                    [200, 30, 30, 255]
                } else {
                    [250, 250, 250, 255]
                };
                img.put_pixel(x, y, image::Rgba(c));
            }
        }
        let traced = vectorize_traced(&img, &VTracerTuning::default()).unwrap();
        assert!(!traced.is_empty(), "no traced curves");
        for t in &traced {
            assert!(t.closed, "VTracer shapes are filled regions");
            let bb = t.path.bounding_box();
            // Spline control points overshoot the pixels they fit by a
            // few px; the bound only catches a real coordinate bug.
            assert!(
                bb.x0 >= -10.0 && bb.y0 >= -10.0 && bb.x1 <= 42.0 && bb.y1 <= 42.0,
                "path outside the image: {bb:?}"
            );
        }
        // The red square's colour shows up among the traced fills.
        assert!(traced.iter().any(|t| {
            let [r, g, b] = t.color.to_rgb8();
            r > 120 && g < 120 && b < 120
        }));
    }
}
