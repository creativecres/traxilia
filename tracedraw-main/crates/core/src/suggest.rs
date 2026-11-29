//! Context Engine: rule-based suggestions about what the selection (or
//! the drawing) could do next. Each suggestion names the objects it is
//! about and an id the interface maps to an action; applying one is an
//! ordinary undoable operation, never a silent change.

use crate::document::{Document, ShapeKind};
use crate::style::Fill;
use crate::{Color, ShapeId};

/// One suggestion: `id` keys its title and description in the i18n
/// tables (`suggest.<id>`, `suggest.<id>_desc`), `shapes` are the
/// objects it concerns and `count` a number for its description (open
/// paths, colours, instances).
#[derive(Debug, Clone, PartialEq)]
pub struct Suggestion {
    pub id: &'static str,
    pub shapes: Vec<ShapeId>,
    pub count: usize,
}

/// At most this many objects a suggestion lists; the rest are counted.
const MAX_LISTED: usize = 64;

/// The suggestions for `selection` in `doc`: only what the selected
/// objects suggest, so an empty selection suggests nothing.
pub fn analyze(doc: &Document, selection: &[ShapeId]) -> Vec<Suggestion> {
    let mut out = Vec::new();
    if selection.is_empty() {
        return out;
    }
    let shapes: Vec<_> = selection
        .iter()
        .filter_map(|id| doc.find_shape(*id))
        .collect();
    if shapes.is_empty() {
        return out;
    }
    // Open paths that could join into fewer curves.
    let open: Vec<ShapeId> = shapes
        .iter()
        .filter(|s| matches!(s.kind, ShapeKind::Path { closed: false, .. }))
        .map(|s| s.id)
        .take(MAX_LISTED)
        .collect();
    if open.len() >= 2 {
        out.push(Suggestion {
            id: "join_open",
            count: open.len(),
            shapes: open,
        });
    }
    // Fill and outline colours the document palette does not know.
    let stray = stray_colors(doc, &shapes);
    if !stray.is_empty() {
        out.push(Suggestion {
            id: "palette_colors",
            count: stray.len(),
            shapes: shapes.iter().map(|s| s.id).take(MAX_LISTED).collect(),
        });
    }
    // Three or more instances of one symbol could be a pattern.
    let mut counts: Vec<(usize, Vec<ShapeId>)> = Vec::new();
    for s in &shapes {
        if let ShapeKind::SymbolInstance { index } = s.kind {
            match counts.iter_mut().find(|(i, _)| *i == index) {
                Some((_, ids)) => ids.push(s.id),
                None => counts.push((index, vec![s.id])),
            }
        }
    }
    if let Some((_, ids)) = counts.into_iter().filter(|(_, ids)| ids.len() >= 3).max_by_key(|(_, ids)| ids.len()) {
        out.push(Suggestion {
            id: "pattern_candidate",
            count: ids.len(),
            shapes: ids.into_iter().take(MAX_LISTED).collect(),
        });
    }
    // Three or more identical objects (same kind and local geometry,
    // positions aside) could be one symbol in a pattern. Instances and
    // patterns are skipped: the instance rule above covers them.
    let mut groups: Vec<(ShapeKind, Vec<ShapeId>)> = Vec::new();
    for s in &shapes {
        if matches!(
            s.kind,
            ShapeKind::SymbolInstance { .. }
                | ShapeKind::Pattern { .. }
                | ShapeKind::Group { .. }
                | ShapeKind::Table(_)
                | ShapeKind::ClipFrame { .. }
        ) {
            continue;
        }
        match groups.iter_mut().find(|(k, _)| *k == s.kind) {
            Some((_, ids)) => ids.push(s.id),
            None => groups.push((s.kind.clone(), vec![s.id])),
        }
    }
    if let Some((_, ids)) = groups
        .into_iter()
        .filter(|(_, ids)| ids.len() >= 3)
        .max_by_key(|(_, ids)| ids.len())
    {
        out.push(Suggestion {
            id: "repeated_shapes",
            count: ids.len(),
            shapes: ids.into_iter().take(MAX_LISTED).collect(),
        });
    }
    // Text objects could be converted to curves for output that must
    // not depend on the font.
    let texts: Vec<ShapeId> = shapes
        .iter()
        .filter(|s| matches!(s.kind, ShapeKind::Text { .. }))
        .map(|s| s.id)
        .take(MAX_LISTED)
        .collect();
    if !texts.is_empty() {
        out.push(Suggestion {
            id: "convert_text",
            count: texts.len(),
            shapes: texts,
        });
    }
    out
}

/// The fill and outline colours of `shapes` that neither the document
/// palette, a colour style nor the drawing's own object defaults know,
/// each once: colours every new object gets are not "stray".
pub fn stray_colors(doc: &Document, shapes: &[&crate::Shape]) -> Vec<Color> {
    let mut known: Vec<Color> = Vec::new();
    for d in [
        &doc.defaults.graphic,
        &doc.defaults.artistic_text,
        &doc.defaults.paragraph_text,
    ] {
        if let Fill::Solid(c) = d.fill {
            known.push(c);
        }
        if let Some(st) = &d.stroke {
            known.push(st.color);
        }
    }
    let mut stray: Vec<Color> = Vec::new();
    for s in shapes {
        let mut add = |c: Color| {
            if !doc.palette.contains(&c)
                && !doc.color_styles.iter().any(|st| st.color == c)
                && !known.contains(&c)
                && !stray.contains(&c)
            {
                stray.push(c);
            }
        };
        if let Fill::Solid(c) = s.fill {
            add(c);
        }
        if let Some(st) = &s.stroke {
            add(st.color);
        }
    }
    stray
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::document::{ColorStyle, Symbol};
    use crate::geometry::{Point, Rect};
    use crate::{Document, Shape, Size};

    fn plain(mut s: Shape) -> Shape {
        s.stroke = None;
        s
    }

    fn path(id: ShapeId, closed: bool) -> Shape {
        let mut p = crate::BezPath::new();
        p.move_to(Point::new(0.0, 0.0));
        p.line_to(Point::new(10.0, 0.0));
        p.line_to(Point::new(10.0, 10.0));
        if closed {
            p.close_path();
        }
        plain(Shape::new(id, ShapeKind::Path { path: p, closed }))
    }

    fn rect(id: ShapeId, fill: Option<Color>) -> Shape {
        let mut s = Shape::new(
            id,
            ShapeKind::Rect {
                rect: Rect::new(0.0, 0.0, 10.0, 10.0),
                radius: 0.0,
                corners: None,
            },
        );
        s.fill = fill.map_or(Fill::None, Fill::Solid);
        s.stroke = None;
        s
    }

    fn doc_with(shapes: Vec<Shape>) -> Document {
        let mut doc = Document::new("t", Size::new(100.0, 100.0));
        doc.pages[0].layers[0].shapes = shapes;
        doc
    }

    #[test]
    fn open_paths_suggest_joining() {
        let a = path(ShapeId(1), false);
        let b = path(ShapeId(2), false);
        let c = path(ShapeId(3), true);
        let doc = doc_with(vec![a, b, c]);
        let got = analyze(&doc, &[ShapeId(1), ShapeId(2), ShapeId(3)]);
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].id, "join_open");
        assert_eq!(got[0].count, 2);
        // One open path alone suggests nothing.
        assert!(analyze(&doc, &[ShapeId(1)]).is_empty());
        assert!(analyze(&doc, &[]).is_empty());
    }

    #[test]
    fn colours_outside_the_palette_are_suggested() {
        let red = Color::rgb8(200, 0, 0);
        let blue = Color::rgb8(0, 0, 200);
        let mut doc = doc_with(vec![rect(ShapeId(1), Some(red)), rect(ShapeId(2), Some(blue))]);
        doc.palette.push(blue);
        doc.color_styles.push(ColorStyle {
            name: "s".into(),
            color: red,
            harmony: None,
        });
        // Both colours are known (palette and style): nothing to add.
        assert!(analyze(&doc, &[ShapeId(1), ShapeId(2)]).is_empty());
        doc.color_styles.clear();
        let got = analyze(&doc, &[ShapeId(1), ShapeId(2)]);
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].id, "palette_colors");
        assert_eq!(got[0].count, 1);
    }

    #[test]
    fn repeated_instances_suggest_a_pattern() {
        let mut doc = Document::new("t", Size::new(100.0, 100.0));
        let inner = rect(doc.ids_mut().shape(), Some(Color::rgb8(1, 2, 3)));
        doc.symbols.push(Symbol {
            name: "s".into(),
            shape: inner,
        });
        let inst = |i: u64| {
            plain(Shape::new(
                ShapeId(i),
                ShapeKind::SymbolInstance { index: 0 },
            ))
        };
        doc.pages[0].layers[0].shapes = vec![inst(1), inst(2), inst(3), inst(4)];
        let got = analyze(&doc, &[ShapeId(1), ShapeId(2), ShapeId(3)]);
        assert_eq!(got.len(), 1);
        assert_eq!(got[0].id, "pattern_candidate");
        assert_eq!(got[0].count, 3);
        // Two instances are not enough.
        assert!(analyze(&doc, &[ShapeId(1), ShapeId(2)]).is_empty());
    }

    /// Three identical objects (same kind and local geometry) suggest a
    /// pattern; two, or three that differ, do not.
    #[test]
    fn identical_objects_suggest_a_pattern() {
        let at = |id: ShapeId, x: f64| {
            let mut s = rect(id, Some(Color::rgb8(9, 9, 9)));
            s.transform = kurbo::Affine::translate((x, 0.0));
            s
        };
        let doc = doc_with(vec![at(ShapeId(1), 0.0), at(ShapeId(2), 20.0), at(ShapeId(3), 40.0)]);
        let got = analyze(&doc, &[ShapeId(1), ShapeId(2), ShapeId(3)]);
        assert!(got.iter().any(|s| s.id == "repeated_shapes" && s.count == 3));
        // A different size (different local geometry) breaks the group.
        let mut big = Shape::new(
            ShapeId(4),
            ShapeKind::Rect {
                rect: Rect::new(0.0, 0.0, 20.0, 10.0),
                radius: 0.0,
                corners: None,
            },
        );
        big.fill = Fill::Solid(Color::rgb8(9, 9, 9));
        big.stroke = None;
        let doc = doc_with(vec![at(ShapeId(1), 0.0), at(ShapeId(2), 20.0), big]);
        let got = analyze(&doc, &[ShapeId(1), ShapeId(2), ShapeId(4)]);
        assert!(!got.iter().any(|s| s.id == "repeated_shapes"));
        // Two identical objects are not enough.
        let doc = doc_with(vec![at(ShapeId(1), 0.0), at(ShapeId(2), 20.0)]);
        assert!(analyze(&doc, &[ShapeId(1), ShapeId(2)])
            .iter()
            .all(|s| s.id != "repeated_shapes"));
    }

    /// Selected text suggests converting to curves.
    #[test]
    fn text_suggests_converting_to_curves() {
        let t = |id: ShapeId| {
            plain(Shape::new(
                id,
                ShapeKind::Text {
                    spans: vec![crate::TextSpan::new("a", "Arial", 12.0)],
                    origin: Point::ZERO,
                    frame: None,
                    align: Default::default(),
                    para: Default::default(),
                    on_path: None,
                },
            ))
        };
        let doc = doc_with(vec![t(ShapeId(1)), rect(ShapeId(2), None)]);
        let got = analyze(&doc, &[ShapeId(1), ShapeId(2)]);
        assert!(got.iter().any(|s| s.id == "convert_text" && s.count == 1));
        assert!(analyze(&doc, &[ShapeId(2)])
            .iter()
            .all(|s| s.id != "convert_text"));
    }
}
