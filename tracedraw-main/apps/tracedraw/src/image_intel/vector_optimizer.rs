//! TRAXELIA Vector Optimizer — Post-vectorization geometry cleaner.
//!
//! Operates directly on native [`Traced`] curves produced by either
//! `TRAXELIA Trace` or `VTracer`, delivering cleaner Bézier geometry:
//! - Collinear / redundant node reduction
//! - Micro-noise region removal by area threshold
//! - Duplicate / overlapping path elimination
//! - Perceptual CIE Lab color unification
//! - Clean circle / ellipse / rectangle primitive fitting
//! - Full preservation of compound subpaths (holes / even-odd topology)

use crate::trace::Traced;
use std::f64::consts::FRAC_PI_2;
use tracedraw_core::{
    geometry::{BezPath, PathEl, Point, Rect, Shape},
    Color,
};

/// Tuning parameters for the post-vectorization optimizer.
#[derive(Debug, Clone, Copy, PartialEq)]
pub struct VectorOptimizerConfig {
    pub enabled: bool,
    /// Closed regions with absolute area smaller than this (in px²) are dropped.
    pub min_area_px2: f64,
    /// Perpendicular distance tolerance (px) for merging collinear LineTo nodes.
    pub collinear_tol: f64,
    /// Bounding-box tolerance (px) for detecting duplicate paths of the same colour.
    pub dedup_tol: f64,
    /// Perceptual CIE76 ΔE threshold for unifying nearly identical traced colours.
    pub merge_color_delta_e: f64,
    /// Replace noisy multi-node polygons that accurately match circles/ellipses/rects.
    pub fit_primitives: bool,
    /// Relative radial/edge tolerance (0.01..0.10) for primitive detection.
    pub primitive_tol: f64,
}

impl Default for VectorOptimizerConfig {
    fn default() -> Self {
        Self {
            enabled: true,
            min_area_px2: 4.0,
            collinear_tol: 0.45,
            dedup_tol: 0.75,
            merge_color_delta_e: 4.5,
            fit_primitives: true,
            primitive_tol: 0.045,
        }
    }
}

impl VectorOptimizerConfig {
    /// Aggressive profile tuned for flat brand logos and icons.
    pub fn logo_profile() -> Self {
        Self {
            enabled: true,
            min_area_px2: 6.0,
            collinear_tol: 0.6,
            dedup_tol: 1.0,
            merge_color_delta_e: 6.0,
            fit_primitives: true,
            primitive_tol: 0.055,
        }
    }

    /// Gentle profile that preserves fine details in complex illustrations.
    pub fn detail_profile() -> Self {
        Self {
            enabled: true,
            min_area_px2: 2.0,
            collinear_tol: 0.25,
            dedup_tol: 0.5,
            merge_color_delta_e: 2.5,
            fit_primitives: false,
            primitive_tol: 0.03,
        }
    }
}

/// Before/after metrics produced by [`optimize_traced`].
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq)]
pub struct OptimizationReport {
    pub paths_before: usize,
    pub paths_after: usize,
    pub nodes_before: usize,
    pub nodes_after: usize,
    pub noise_removed: usize,
    pub duplicates_removed: usize,
    pub primitives_fitted: usize,
    pub colors_unified: usize,
}

impl OptimizationReport {
    pub fn node_reduction_pct(&self) -> f32 {
        if self.nodes_before == 0 || self.nodes_after >= self.nodes_before {
            return 0.0;
        }
        ((self.nodes_before - self.nodes_after) as f32 / self.nodes_before as f32) * 100.0
    }

    pub fn path_reduction_pct(&self) -> f32 {
        if self.paths_before == 0 || self.paths_after >= self.paths_before {
            return 0.0;
        }
        ((self.paths_before - self.paths_after) as f32 / self.paths_before as f32) * 100.0
    }
}

/// Count editable anchor nodes in a `BezPath`.
pub fn count_nodes(path: &BezPath) -> usize {
    path.elements()
        .iter()
        .filter(|el| !matches!(el, PathEl::ClosePath))
        .count()
}

/// Run the full TRAXELIA Vector Optimizer pipeline on traced curves.
pub fn optimize_traced(
    items: Vec<Traced>,
    cfg: &VectorOptimizerConfig,
) -> (Vec<Traced>, OptimizationReport) {
    let paths_before = items.len();
    let nodes_before: usize = items.iter().map(|t| count_nodes(&t.path)).sum();

    if !cfg.enabled || items.is_empty() {
        return (
            items,
            OptimizationReport {
                paths_before,
                paths_after: paths_before,
                nodes_before,
                nodes_after: nodes_before,
                ..Default::default()
            },
        );
    }

    let mut report = OptimizationReport {
        paths_before,
        nodes_before,
        ..Default::default()
    };

    // 1. Noise removal + collinear node simplification + primitive fitting
    let mut cleaned: Vec<Traced> = Vec::with_capacity(items.len());
    for mut item in items {
        let abs_area = item.path.area().abs();
        if item.closed && abs_area < cfg.min_area_px2 {
            report.noise_removed += 1;
            continue;
        }

        // Simplify collinear LineTo runs while preserving compound subpaths (holes)
        if cfg.collinear_tol > 0.0 {
            item.path = simplify_collinear(&item.path, cfg.collinear_tol);
        }

        // Fit clean primitives on single closed subpaths (never touch paths with holes)
        if cfg.fit_primitives && item.closed && subpath_count(&item.path) == 1 {
            if let Some(fitted) = try_fit_primitive(&item.path, cfg.primitive_tol) {
                item.path = fitted;
                report.primitives_fitted += 1;
            }
        }

        if count_nodes(&item.path) >= 2 {
            cleaned.push(item);
        } else {
            report.noise_removed += 1;
        }
    }

    // 2. Perceptual CIE Lab color unification
    if cfg.merge_color_delta_e > 0.0 {
        report.colors_unified = unify_similar_colors(&mut cleaned, cfg.merge_color_delta_e);
    }

    // 3. Duplicate / overlapping path elimination
    let mut deduped: Vec<Traced> = Vec::with_capacity(cleaned.len());
    let mut signatures: Vec<([u8; 3], bool, Rect, f64)> = Vec::with_capacity(cleaned.len());
    for item in cleaned {
        let rgb = item.color.to_rgb8();
        let bbox = item.path.bounding_box();
        let area = item.path.area().abs();

        let is_dup = signatures.iter().any(|(s_rgb, s_closed, s_bbox, s_area)| {
            *s_rgb == rgb
                && *s_closed == item.closed
                && (s_bbox.x0 - bbox.x0).abs() <= cfg.dedup_tol
                && (s_bbox.y0 - bbox.y0).abs() <= cfg.dedup_tol
                && (s_bbox.x1 - bbox.x1).abs() <= cfg.dedup_tol
                && (s_bbox.y1 - bbox.y1).abs() <= cfg.dedup_tol
                && (s_area - area).abs() <= (area.max(1.0) * 0.03)
        });

        if is_dup {
            report.duplicates_removed += 1;
        } else {
            signatures.push((rgb, item.closed, bbox, area));
            deduped.push(item);
        }
    }

    report.paths_after = deduped.len();
    report.nodes_after = deduped.iter().map(|t| count_nodes(&t.path)).sum();
    (deduped, report)
}

fn subpath_count(path: &BezPath) -> usize {
    path.elements()
        .iter()
        .filter(|el| matches!(el, PathEl::MoveTo(_)))
        .count()
}

/// Remove redundant intermediate `LineTo` points that lie within `tol` of the
/// chord between their neighbours. Leaves curves and holes untouched.
fn simplify_collinear(path: &BezPath, tol: f64) -> BezPath {
    let mut out = BezPath::new();
    let elems = path.elements();
    let mut i = 0;

    while i < elems.len() {
        match elems[i] {
            PathEl::MoveTo(start) => {
                out.move_to(start);
                let mut line_run: Vec<Point> = vec![start];
                i += 1;
                while i < elems.len() {
                    match elems[i] {
                        PathEl::LineTo(pt) => {
                            if line_run
                                .last()
                                .map(|prev| prev.distance(pt) > 1e-4)
                                .unwrap_or(true)
                            {
                                line_run.push(pt);
                            }
                            i += 1;
                        }
                        other => {
                            flush_line_run(&mut out, &line_run, tol);
                            line_run.clear();
                            match other {
                                PathEl::MoveTo(_) => break,
                                PathEl::QuadTo(c, p) => {
                                    out.quad_to(c, p);
                                    line_run.push(p);
                                    i += 1;
                                }
                                PathEl::CurveTo(c1, c2, p) => {
                                    out.curve_to(c1, c2, p);
                                    line_run.push(p);
                                    i += 1;
                                }
                                PathEl::ClosePath => {
                                    out.close_path();
                                    i += 1;
                                    break;
                                }
                                PathEl::LineTo(_) => unreachable!(),
                            }
                        }
                    }
                }
                if !line_run.is_empty() {
                    flush_line_run(&mut out, &line_run, tol);
                }
            }
            other => {
                out.push(other);
                i += 1;
            }
        }
    }
    out
}

fn flush_line_run(out: &mut BezPath, pts: &[Point], tol: f64) {
    if pts.len() <= 1 {
        return;
    }
    let simplified = rdp_simplify(pts, tol);
    for &p in simplified.iter().skip(1) {
        out.line_to(p);
    }
}

fn rdp_simplify(pts: &[Point], tol: f64) -> Vec<Point> {
    if pts.len() <= 2 {
        return pts.to_vec();
    }
    let first = pts[0];
    let last = pts[pts.len() - 1];
    let mut max_dist = 0.0;
    let mut max_idx = 0;

    for (idx, &p) in pts.iter().enumerate().skip(1).take(pts.len() - 2) {
        let d = point_to_segment_dist(p, first, last);
        if d > max_dist {
            max_dist = d;
            max_idx = idx;
        }
    }

    if max_dist > tol {
        let mut left = rdp_simplify(&pts[..=max_idx], tol);
        let right = rdp_simplify(&pts[max_idx..], tol);
        left.pop();
        left.extend(right);
        left
    } else {
        vec![first, last]
    }
}

fn point_to_segment_dist(p: Point, a: Point, b: Point) -> f64 {
    let dx = b.x - a.x;
    let dy = b.y - a.y;
    let len_sq = dx * dx + dy * dy;
    if len_sq <= 1e-12 {
        return p.distance(a);
    }
    let t = (((p.x - a.x) * dx + (p.y - a.y) * dy) / len_sq).clamp(0.0, 1.0);
    let proj = Point::new(a.x + t * dx, a.y + t * dy);
    p.distance(proj)
}

/// Attempt to recognize an axis-aligned rectangle or circle/ellipse on a
/// single closed subpath with >= 8 nodes and replace it with a clean 4-node curve.
fn try_fit_primitive(path: &BezPath, rel_tol: f64) -> Option<BezPath> {
    let nodes: Vec<Point> = path
        .elements()
        .iter()
        .filter_map(|el| match *el {
            PathEl::MoveTo(p) | PathEl::LineTo(p) => Some(p),
            PathEl::QuadTo(_, p) | PathEl::CurveTo(_, _, p) => Some(p),
            PathEl::ClosePath => None,
        })
        .collect();

    if nodes.len() < 8 {
        return None;
    }

    let bbox = path.bounding_box();
    let w = bbox.width();
    let h = bbox.height();
    if w < 4.0 || h < 4.0 {
        return None;
    }

    // Check ellipse / circle fit
    let cx = (bbox.x0 + bbox.x1) * 0.5;
    let cy = (bbox.y0 + bbox.y1) * 0.5;
    let rx = w * 0.5;
    let ry = h * 0.5;

    let mut max_radial_err = 0.0_f64;
    for p in &nodes {
        let nx = (p.x - cx) / rx;
        let ny = (p.y - cy) / ry;
        let r = (nx * nx + ny * ny).sqrt();
        max_radial_err = max_radial_err.max((r - 1.0).abs());
    }

    let expected_ellipse_area = std::f64::consts::PI * rx * ry;
    let actual_area = path.area().abs();
    let area_err = (actual_area - expected_ellipse_area).abs() / expected_ellipse_area.max(1.0);

    if max_radial_err <= rel_tol && area_err <= rel_tol * 1.5 {
        return Some(build_canonical_ellipse(cx, cy, rx, ry));
    }

    // Check axis-aligned rectangle fit
    let rect_area = w * h;
    let rect_area_err = (actual_area - rect_area).abs() / rect_area.max(1.0);
    let edge_tol = w.min(h) * rel_tol;
    let all_on_rect_border = nodes.iter().all(|p| {
        let dx = (p.x - bbox.x0).abs().min((p.x - bbox.x1).abs());
        let dy = (p.y - bbox.y0).abs().min((p.y - bbox.y1).abs());
        dx <= edge_tol || dy <= edge_tol
    });

    if all_on_rect_border && rect_area_err <= rel_tol {
        let mut rect_path = BezPath::new();
        rect_path.move_to(Point::new(bbox.x0, bbox.y0));
        rect_path.line_to(Point::new(bbox.x1, bbox.y0));
        rect_path.line_to(Point::new(bbox.x1, bbox.y1));
        rect_path.line_to(Point::new(bbox.x0, bbox.y1));
        rect_path.close_path();
        return Some(rect_path);
    }

    None
}

fn build_canonical_ellipse(cx: f64, cy: f64, rx: f64, ry: f64) -> BezPath {
    // 4-segment cubic Bézier approximation of an ellipse (kappa = 4/3 * tan(pi/8))
    let k = (4.0 / 3.0) * (FRAC_PI_2 * 0.25).tan();
    let kx = rx * k;
    let ky = ry * k;

    let mut p = BezPath::new();
    p.move_to(Point::new(cx + rx, cy));
    p.curve_to(
        Point::new(cx + rx, cy + ky),
        Point::new(cx + kx, cy + ry),
        Point::new(cx, cy + ry),
    );
    p.curve_to(
        Point::new(cx - kx, cy + ry),
        Point::new(cx - rx, cy + ky),
        Point::new(cx - rx, cy),
    );
    p.curve_to(
        Point::new(cx - rx, cy - ky),
        Point::new(cx - kx, cy - ry),
        Point::new(cx, cy - ry),
    );
    p.curve_to(
        Point::new(cx + kx, cy - ry),
        Point::new(cx + rx, cy - ky),
        Point::new(cx + rx, cy),
    );
    p.close_path();
    p
}

fn unify_similar_colors(items: &mut [Traced], max_delta_e: f64) -> usize {
    let mut palette: Vec<([u8; 3], [f64; 3])> = Vec::new();
    let mut unified_count = 0;

    for item in items.iter_mut() {
        let rgb = item.color.to_rgb8();
        let lab = rgb_to_lab(rgb);
        if let Some((rep_rgb, _)) = palette.iter().find(|(_, p_lab)| delta_e(lab, *p_lab) <= max_delta_e) {
            if *rep_rgb != rgb {
                item.color = Color::rgb8(rep_rgb[0], rep_rgb[1], rep_rgb[2]);
                unified_count += 1;
            }
        } else {
            palette.push((rgb, lab));
        }
    }
    unified_count
}

fn rgb_to_lab(rgb: [u8; 3]) -> [f64; 3] {
    let lin = |c: u8| {
        let v = c as f64 / 255.0;
        if v <= 0.04045 {
            v / 12.92
        } else {
            ((v + 0.055) / 1.055).powf(2.4)
        }
    };
    let r = lin(rgb[0]);
    let g = lin(rgb[1]);
    let b = lin(rgb[2]);

    let x = (r * 0.4124564 + g * 0.3575761 + b * 0.1804375) / 0.95047;
    let y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750;
    let z = (r * 0.0193339 + g * 0.1191920 + b * 0.9503041) / 1.08883;

    let f = |t: f64| {
        if t > 0.008856 {
            t.cbrt()
        } else {
            7.787 * t + 16.0 / 116.0
        }
    };
    let fx = f(x);
    let fy = f(y);
    let fz = f(z);
    [116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)]
}

fn delta_e(a: [f64; 3], b: [f64; 3]) -> f64 {
    let dl = a[0] - b[0];
    let da = a[1] - b[1];
    let db = a[2] - b[2];
    (dl * dl + da * da + db * db).sqrt()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn make_noisy_circle(cx: f64, cy: f64, r: f64, steps: usize) -> BezPath {
        let mut p = BezPath::new();
        for i in 0..steps {
            let angle = (i as f64 / steps as f64) * std::f64::consts::TAU;
            let pt = Point::new(cx + r * angle.cos(), cy + r * angle.sin());
            if i == 0 {
                p.move_to(pt);
            } else {
                p.line_to(pt);
            }
        }
        p.close_path();
        p
    }

    #[test]
    fn fits_noisy_polygon_circle_into_4_node_bezier() {
        let circle = Traced {
            path: make_noisy_circle(50.0, 50.0, 25.0, 48),
            color: Color::rgb8(0, 214, 230),
            closed: true,
        };
        let (out, rep) = optimize_traced(vec![circle], &VectorOptimizerConfig::logo_profile());
        assert_eq!(out.len(), 1);
        assert_eq!(rep.primitives_fitted, 1);
        assert!(rep.nodes_after <= 6, "expected <= 6 nodes, got {}", rep.nodes_after);
        assert!(rep.node_reduction_pct() > 80.0);
    }

    #[test]
    fn removes_micro_noise_and_duplicates_and_unifies_colors() {
        let mut rect = BezPath::new();
        rect.move_to(Point::new(0.0, 0.0));
        rect.line_to(Point::new(20.0, 0.0));
        rect.line_to(Point::new(40.0, 0.0)); // collinear redundant node
        rect.line_to(Point::new(40.0, 20.0));
        rect.line_to(Point::new(0.0, 20.0));
        rect.close_path();

        let mut speck = BezPath::new();
        speck.move_to(Point::new(5.0, 5.0));
        speck.line_to(Point::new(6.0, 5.0));
        speck.line_to(Point::new(6.0, 6.0));
        speck.close_path();

        let items = vec![
            Traced { path: rect.clone(), color: Color::rgb8(0, 214, 230), closed: true },
            Traced { path: rect, color: Color::rgb8(1, 215, 231), closed: true }, // near-identical color + duplicate
            Traced { path: speck, color: Color::rgb8(255, 62, 199), closed: true },
        ];

        let (out, rep) = optimize_traced(items, &VectorOptimizerConfig::default());
        assert_eq!(out.len(), 1);
        assert_eq!(rep.noise_removed, 1);
        assert_eq!(rep.duplicates_removed, 1);
        assert_eq!(rep.colors_unified, 1);
    }
}
