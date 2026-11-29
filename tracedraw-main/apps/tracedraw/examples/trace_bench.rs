//! Isolated benchmark for the existing TraceDraw tracer (Milestone B).
//! Runs every Preset on the T1-T7 fixtures, prints stats + timing.
//! Dev-only example; not part of the shipped app.

use std::time::Instant;

fn main() {
    let dir = std::env::args().nth(1).map(std::path::PathBuf::from).unwrap_or_else(|| std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../proto/eval-assets"));
    let files: Vec<_> = std::fs::read_dir(&dir)
        .unwrap()
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| p.extension().is_some_and(|x| x == "png"))
        .collect();
    println!("fixture dir: {}", dir.display());
    for f in files {
        let name = f.file_name().unwrap().to_string_lossy().to_string();
        let img = image::open(&f).unwrap().to_rgba8();
        let (w, h) = img.dimensions();
        println!("\n=== {} ({}x{}) ===", name, w, h);
        for preset in tracedraw::trace::Preset::ALL {
            let s = preset.settings();
            let t0 = Instant::now();
            let traced = tracedraw::trace::trace(&img, &s);
            let ms = t0.elapsed().as_secs_f64() * 1000.0;
            let st = tracedraw::trace::stats(&traced);
            // render back for a fidelity proxy: RMSE vs source at same size
            let back = tracedraw::trace::render_traced(&traced, w, h, 1.0);
            let mut se = 0f64;
            let mut n = 0u64;
            for (a, b) in img.pixels().zip(back.pixels()) {
                for c in 0..3 {
                    let d = a[c] as f64 - b[c] as f64;
                    se += d * d;
                }
                n += 1;
            }
            let rmse = (se / (n * 3) as f64).sqrt();
            // coverage: share of canvas painted opaque in the render
            let cov = back.pixels().filter(|p| p[3] > 32).count() as f64
                / (w as f64 * h as f64) * 100.0;
            println!(
                "  {:<16} curves={:<5} nodes={:<6} colors={:<3} time={:>8.1}ms rmse={:.1} cov={:.1}%",
                format!("{:?}", preset),
                st.curves,
                st.nodes,
                st.colors,
                ms,
                rmse,
                cov
            );
        }
    }
}
