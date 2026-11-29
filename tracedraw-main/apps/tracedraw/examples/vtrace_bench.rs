//! Isolated check for the VTracer adapter (Image Intelligence).
//! Runs bg removal (as the dialog does) + VTracer on each image in a
//! directory and prints SVG size and path count.

fn main() {
    let dir = std::env::args()
        .nth(1)
        .map(std::path::PathBuf::from)
        .unwrap_or_else(|| std::path::Path::new("C:/tmp").to_path_buf());
    let files: Vec<_> = std::fs::read_dir(&dir)
        .unwrap()
        .filter_map(|e| e.ok())
        .map(|e| e.path())
        .filter(|p| {
            p.file_name()
                .is_some_and(|n| n.to_string_lossy().starts_with("img"))
        })
        .collect();
    use tracedraw::image_intel::vtracer::{VClustering, VTracerTuning, VPreset};
    let tunings = [
        ("default/poster", VTracerTuning::default()),
        (
            "photo/ws/c16",
            VTracerTuning {
                preset: VPreset::Photo,
                clustering: VClustering::Watershed,
                max_colors: 16,
                simplify: 1.0,
                ..Default::default()
            },
        ),
        (
            "poster/c8/s2",
            VTracerTuning {
                preset: VPreset::Poster,
                max_colors: 8,
                simplify: 2.0,
                filter_speckle: 8,
                ..Default::default()
            },
        ),
    ];
    for f in files {
        let name = f.file_name().unwrap().to_string_lossy().to_string();
        let img = image::open(&f).unwrap().to_rgba8();
        let (w, h) = img.dimensions();
        let t0 = std::time::Instant::now();
        // Same preparation the dialog applies when Remove != None.
        let prepared = tracedraw::bg_remove::remove_background(
            &img,
            &tracedraw::bg_remove::BgSettings::default(),
            1.0,
        );
        let prep_ms = t0.elapsed().as_secs_f64() * 1000.0;
        for (label, tuning) in &tunings {
            let t1 = std::time::Instant::now();
            match tracedraw::image_intel::vtracer::vectorize_svg(&prepared, tuning) {
                Ok(svg) => {
                    let ms = t1.elapsed().as_secs_f64() * 1000.0;
                    let paths = svg.matches("<path").count();
                    println!(
                        "{name} ({w}x{h}) [{label}]: prep={prep_ms:.0}ms vtracer={ms:.0}ms svg={}KB paths={paths}",
                        svg.len() / 1024
                    );
                }
                Err(e) => println!("{name} [{label}]: ERROR {e}"),
            }
        }
    }
}
