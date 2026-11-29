//! Dumps render_traced output of both engines for eyeball checks.
//! Usage: eval_dump <fixture.png> <out-dir>

fn main() {
    let src = std::env::args().nth(1).expect("fixture path");
    let out = std::env::args().nth(2).expect("out dir");
    let img = image::open(&src).unwrap().to_rgba8();
    let (w, h) = img.dimensions();
    let stem = std::path::Path::new(&src)
        .file_stem()
        .unwrap()
        .to_string_lossy()
        .to_string();

    // TraceDraw best outline preset (LowQualityImage won T1 before).
    for preset in tracedraw::trace::Preset::ALL {
        let s = preset.settings();
        if s.centerline {
            continue;
        }
        let traced = tracedraw::trace::trace(&img, &s);
        let back = tracedraw::trace::render_traced(&traced, w, h, 1.0);
        back.save(format!("{out}/{stem}_td_{preset:?}.png")).unwrap();
    }

    let tuning = tracedraw::image_intel::vtracer::VTracerTuning::default();
    let traced = tracedraw::image_intel::vtracer::vectorize_traced(&img, &tuning).expect("vtracer");
    let back = tracedraw::trace::render_traced(&traced, w, h, 1.0);
    back.save(format!("{out}/{stem}_vtracer.png")).unwrap();
    println!("dumped to {out}");
}
