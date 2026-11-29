//! Engine evaluation bench (Milestone G): both vectorizers over the
//! T1-T7 fixtures with the same fidelity proxy — `render_traced` back
//! to pixels, RMSE vs source — plus curve/node/colour counts and time.
//! VTracer results now come back as native Traced curves, so both
//! engines render through the same proxy (comparable). Timing across
//! build profiles is NOT comparable (this example builds against the
//! profile cargo picks); counts and RMSE are.
//!
//! Usage: cargo run --example engine_eval [fixture-dir] [--release]

use std::time::Instant;

/// RMSE of `src` against the vector result, both composited over
/// white: what the user sees on paper. Unfilled pixels are paper, not
/// black (an engine that emits no background path must not be punished
/// for alpha=0 looking black), and the source's own alpha flattens the
/// same way.
fn rmse(src: &image::RgbaImage, back: &image::RgbaImage) -> f64 {
    let flat = |px: &image::Rgba<u8>, c: usize| {
        let a = px[3] as f64 / 255.0;
        px[c] as f64 * a + 255.0 * (1.0 - a)
    };
    let mut se = 0f64;
    let mut n = 0u64;
    for (p, q) in src.pixels().zip(back.pixels()) {
        for c in 0..3 {
            let d = flat(p, c) - flat(q, c);
            se += d * d;
        }
        n += 1;
    }
    (se / (n * 3) as f64).sqrt()
}

fn main() {
    let dir = std::env::args()
        .nth(1)
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| {
            std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../proto/eval-assets")
        });
    let mut files: Vec<_> = std::fs::read_dir(&dir)
        .expect("fixture dir")
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "png"))
        .collect();
    files.sort();
    println!("fixture dir: {}", dir.display());
    println!("{:<20} {:<22} {:>6} {:>6} {:>7} {:>10} {:>7}", "fixture", "engine", "curves", "nodes", "colors", "time(ms)", "rmse");
    for f in files {
        let name = f.file_name().unwrap().to_string_lossy().to_string();
        let img = image::open(&f).unwrap().to_rgba8();
        let (w, h) = img.dimensions();

        // TraceDraw: the best-RMSE outline preset per fixture, matching
        // the evaluation matrix's method.
        let mut best: Option<(f64, String, usize, usize, usize, f64)> = None;
        for preset in tracedraw::trace::Preset::ALL {
            let s = preset.settings();
            if s.centerline {
                continue;
            }
            let t0 = Instant::now();
            let traced = tracedraw::trace::trace(&img, &s);
            let ms = t0.elapsed().as_secs_f64() * 1000.0;
            let st = tracedraw::trace::stats(&traced);
            let r = rmse(&img, &tracedraw::trace::render_traced(&traced, w, h, 1.0));
            let row = (r, format!("{:?}", preset), st.curves, st.nodes, st.colors, ms);
            if best.as_ref().is_none_or(|b| r < b.0) {
                best = Some(row);
            }
        }
        if let Some((r, preset, curves, nodes, colors, ms)) = best {
            println!("{name:<20} {:<22} {curves:>6} {nodes:>6} {colors:>7} {ms:>10.1} {r:>7.1}", format!("tracedraw/{preset}"));
        }

        // VTracer: default tuning through the native Traced path.
        let tuning = tracedraw::image_intel::vtracer::VTracerTuning::default();
        let t0 = Instant::now();
        match tracedraw::image_intel::vtracer::vectorize_traced(&img, &tuning) {
            Ok(traced) => {
                let ms = t0.elapsed().as_secs_f64() * 1000.0;
                let st = tracedraw::trace::stats(&traced);
                let r = rmse(&img, &tracedraw::trace::render_traced(&traced, w, h, 1.0));
                println!("{name:<20} {:<22} {:>6} {:>6} {:>7} {ms:>10.1} {r:>7.1}", "vtracer/default", st.curves, st.nodes, st.colors);
            }
            Err(e) => println!("{name:<20} vtracer/default        ERROR {e}"),
        }
        println!();
    }
}
