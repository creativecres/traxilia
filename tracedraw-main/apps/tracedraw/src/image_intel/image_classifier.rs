//! TRAXELIA Smart Image Analysis — Fast automatic image classification
//! (Logo / Illustration / Line Art / Photo) for adaptive vectorization.
//!
//! Runs in < 20 ms on any resolution by subsampling to a 128x128 grid;
//! 100% WASM-safe and zero external ML dependencies.

use super::{vector_optimizer::VectorOptimizerConfig, VectorEngine};
use crate::trace;
use image::RgbaImage;
use std::collections::HashSet;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ImageKind {
    Logo,
    Illustration,
    LineArt,
    Photo,
}

impl ImageKind {
    pub fn label_es(self) -> &'static str {
        match self {
            ImageKind::Logo => "Logotipo / Marca",
            ImageKind::Illustration => "Ilustración Vectorial",
            ImageKind::LineArt => "Line Art / Boceto",
            ImageKind::Photo => "Fotografía / Raster Complejo",
        }
    }
}

#[derive(Debug, Clone, PartialEq)]
pub struct ImageAnalysis {
    pub kind: ImageKind,
    pub confidence: f32,
    pub quantized_colors: usize,
    pub edge_density: f32,
    pub monochrome_ratio: f32,
    pub has_transparency: bool,
    pub is_low_resolution: bool,
    pub recommended_engine: VectorEngine,
    pub recommended_preset: trace::Preset,
    pub recommend_esrgan: bool,
    pub optimizer_config: VectorOptimizerConfig,
}

/// Analyze a raster image and recommend the optimal TRAXELIA tracing workflow.
pub fn classify_image(img: &RgbaImage) -> ImageAnalysis {
    let (w, h) = img.dimensions();
    let is_low_resolution = w.min(h) < 512;

    if w == 0 || h == 0 {
        return ImageAnalysis {
            kind: ImageKind::Logo,
            confidence: 0.5,
            quantized_colors: 0,
            edge_density: 0.0,
            monochrome_ratio: 1.0,
            has_transparency: false,
            is_low_resolution: true,
            recommended_engine: VectorEngine::TraceDraw,
            recommended_preset: trace::Preset::Logo,
            recommend_esrgan: false,
            optimizer_config: VectorOptimizerConfig::logo_profile(),
        };
    }

    let sample_w = w.min(128) as usize;
    let sample_h = h.min(128) as usize;
    let mut luma = vec![0.0_f32; sample_w * sample_h];
    let mut palette: HashSet<u16> = HashSet::new();

    let mut opaque_count = 0usize;
    let mut transparent_count = 0usize;
    let mut monochrome_count = 0usize;

    for sy in 0..sample_h {
        let y = ((sy as u64 * h as u64) / sample_h as u64).min(h as u64 - 1) as u32;
        for sx in 0..sample_w {
            let x = ((sx as u64 * w as u64) / sample_w as u64).min(w as u64 - 1) as u32;
            let p = img.get_pixel(x, y).0;
            if p[3] < 240 {
                transparent_count += 1;
                luma[sy * sample_w + sx] = 255.0;
                continue;
            }
            opaque_count += 1;
            let r = p[0];
            let g = p[1];
            let b = p[2];
            let max_c = r.max(g).max(b);
            let min_c = r.min(g).min(b);
            if max_c - min_c <= 18 {
                monochrome_count += 1;
            }
            // 4-bit per channel quantization (4096 bins)
            let bin = (((r >> 4) as u16) << 8) | (((g >> 4) as u16) << 4) | ((b >> 4) as u16);
            palette.insert(bin);
            luma[sy * sample_w + sx] = 0.299 * r as f32 + 0.587 * g as f32 + 0.114 * b as f32;
        }
    }

    // Simple Sobel edge density
    let mut strong_edges = 0usize;
    let mut edge_samples = 0usize;
    for sy in 1..sample_h.saturating_sub(1) {
        for sx in 1..sample_w.saturating_sub(1) {
            let tl = luma[(sy - 1) * sample_w + (sx - 1)];
            let tc = luma[(sy - 1) * sample_w + sx];
            let tr = luma[(sy - 1) * sample_w + (sx + 1)];
            let ml = luma[sy * sample_w + (sx - 1)];
            let mr = luma[sy * sample_w + (sx + 1)];
            let bl = luma[(sy + 1) * sample_w + (sx - 1)];
            let bc = luma[(sy + 1) * sample_w + sx];
            let br = luma[(sy + 1) * sample_w + (sx + 1)];

            let gx = -tl + tr - 2.0 * ml + 2.0 * mr - bl + br;
            let gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
            let mag = (gx * gx + gy * gy).sqrt();
            if mag > 110.0 {
                strong_edges += 1;
            }
            edge_samples += 1;
        }
    }

    let quantized_colors = palette.len();
    let monochrome_ratio = monochrome_count as f32 / opaque_count.max(1) as f32;
    let edge_density = strong_edges as f32 / edge_samples.max(1) as f32;
    let has_transparency = transparent_count > (sample_w * sample_h) / 50;

    let (kind, confidence, recommended_engine, recommended_preset, optimizer_config) =
        if monochrome_ratio >= 0.88 && quantized_colors <= 28 {
            (
                ImageKind::LineArt,
                0.90,
                VectorEngine::TraceDraw,
                trace::Preset::LineArt,
                VectorOptimizerConfig::logo_profile(),
            )
        } else if quantized_colors <= 36 {
            (
                ImageKind::Logo,
                0.92,
                VectorEngine::TraceDraw,
                trace::Preset::Logo,
                VectorOptimizerConfig::logo_profile(),
            )
        } else if quantized_colors <= 180 {
            (
                ImageKind::Illustration,
                0.84,
                VectorEngine::VTracer,
                trace::Preset::Clipart,
                VectorOptimizerConfig::default(),
            )
        } else {
            (
                ImageKind::Photo,
                0.86,
                VectorEngine::VTracer,
                trace::Preset::HighQualityImage,
                VectorOptimizerConfig::detail_profile(),
            )
        };

    let recommend_esrgan = is_low_resolution && !matches!(kind, ImageKind::Photo);

    ImageAnalysis {
        kind,
        confidence,
        quantized_colors,
        edge_density,
        monochrome_ratio,
        has_transparency,
        is_low_resolution,
        recommended_engine,
        recommended_preset,
        recommend_esrgan,
        optimizer_config,
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use image::Rgba;

    #[test]
    fn classifies_flat_brand_logo() {
        let mut img = RgbaImage::from_pixel(256, 256, Rgba([0, 0, 0, 0]));
        for y in 40..216 {
            for x in 40..216 {
                let c = if x < 128 {
                    Rgba([0, 214, 230, 255])
                } else {
                    Rgba([168, 85, 247, 255])
                };
                img.put_pixel(x, y, c);
            }
        }
        let res = classify_image(&img);
        assert_eq!(res.kind, ImageKind::Logo);
        assert!(res.has_transparency);
        assert!(res.recommend_esrgan);
    }

    #[test]
    fn classifies_monochrome_line_art() {
        let mut img = RgbaImage::from_pixel(600, 600, Rgba([255, 255, 255, 255]));
        for i in 50..550 {
            img.put_pixel(i, i, Rgba([15, 15, 15, 255]));
            img.put_pixel(i, 600 - i, Rgba([15, 15, 15, 255]));
        }
        let res = classify_image(&img);
        assert_eq!(res.kind, ImageKind::LineArt);
        assert!(!res.is_low_resolution);
    }

    #[test]
    fn classifies_rich_gradient_photo() {
        let mut img = RgbaImage::new(600, 600);
        for y in 0..600 {
            for x in 0..600 {
                let r = ((x * 255) / 600) as u8;
                let g = ((y * 255) / 600) as u8;
                let b = (((x + y) * 255) / 1200) as u8;
                img.put_pixel(x, y, Rgba([r, g, b, 255]));
            }
        }
        let res = classify_image(&img);
        assert_eq!(res.kind, ImageKind::Photo);
        assert_eq!(res.recommended_engine, VectorEngine::VTracer);
    }
}
