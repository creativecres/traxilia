//! Import real PSD files (created by a third-party editor, kept as
//! testdata): the importer must open them without panic and produce
//! bitmap shapes whose pixels decode.

use tracedraw_core::{id::IdSource, ShapeKind};
use tracedraw_io::psd;

const ONE_LAYER: &[u8] = include_bytes!("../testdata/real-1layer.psd");
const TWO_LAYERS: &[u8] = include_bytes!("../testdata/real-2layers.psd");

#[test]
fn real_psd_imports_as_bitmaps() {
    for (name, bytes, min_shapes) in [
        ("1layer", ONE_LAYER, 1usize),
        ("2layers", TWO_LAYERS, 2usize),
    ] {
        assert!(psd::is_psd(bytes), "{name}");
        let mut ids = IdSource::default();
        let imp = psd::parse(bytes, &mut ids)
            .unwrap_or_else(|e| panic!("{name}: {e}"));
        assert!(
            imp.shapes.len() >= min_shapes,
            "{name}: {} shapes",
            imp.shapes.len()
        );
        assert!(imp.size.width > 0.0 && imp.size.height > 0.0, "{name}");
        for shape in &imp.shapes {
            match &shape.kind {
                ShapeKind::Bitmap { png, width_px, height_px, .. } => {
                    assert!(*width_px > 0 && *height_px > 0, "{name}");
                    let pm = tiny_skia::Pixmap::decode_png(png)
                        .unwrap_or_else(|_| panic!("{name}: bad png"));
                    assert!(
                        pm.pixels().iter().any(|p| p.alpha() > 0),
                        "{name}: fully transparent"
                    );
                }
                other => panic!("{name}: {other:?}"),
            }
        }
    }
}
