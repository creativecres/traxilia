//! Preflight: a read-only check of the whole document for problems a
//! print or export run into — open paths, strokes too thin to print,
//! objects outside their page and objects nothing paints. Each issue
//! names the objects it concerns; the interface can select them, but
//! nothing is changed.

use crate::document::{Document, ShapeKind};
use crate::geometry::Rect;
use crate::ShapeId;
use kurbo::Shape as _;

/// One preflight finding: `id` keys its title in the i18n tables
/// (`preflight.<id>`), `count` how many objects it concerns and
/// `shapes` up to [`MAX_LISTED`] of them.
#[derive(Debug, Clone, PartialEq)]
pub struct Issue {
    pub id: &'static str,
    pub count: usize,
    pub shapes: Vec<ShapeId>,
}

/// Objects an issue lists at most; the rest are only counted.
const MAX_LISTED: usize = 64;

/// Strokes thinner than this (mm) may not survive printing.
const MIN_STROKE: f64 = 0.1;

/// How far outside the page an object may reach before it counts
/// (mm): bleed and crop marks legitimately do.
const PAGE_TOLERANCE: f64 = 3.0;

/// The preflight issues of `doc`, one per kind found, in a stable order.
pub fn analyze(doc: &Document) -> Vec<Issue> {
    let mut open: Vec<ShapeId> = Vec::new();
    let mut thin: Vec<ShapeId> = Vec::new();
    let mut invisible: Vec<ShapeId> = Vec::new();
    // (shape, page rect) for the page bounds check.
    let mut placed: Vec<(ShapeId, Rect)> = Vec::new();
    for page in &doc.pages {
        let area = page.rect();
        for layer in &page.layers {
            for s in &layer.shapes {
                collect(s, area, &mut open, &mut thin, &mut invisible, &mut placed);
            }
        }
    }
    for layer in &doc.master {
        for s in &layer.shapes {
            collect(s, Rect::new(f64::MIN, f64::MIN, f64::MAX, f64::MAX), &mut open, &mut thin, &mut invisible, &mut placed);
        }
    }
    // Top-level objects sharing kind and bounds to a hundredth of a
    // millimetre on the same canvas (a page, or the master layers):
    // usually an accidental duplicate.
    type TwinKey = (
        Option<crate::PageId>,
        std::mem::Discriminant<ShapeKind>,
        i64,
        i64,
        i64,
        i64,
    );
    let mut twins: std::collections::HashMap<TwinKey, Vec<ShapeId>> =
        std::collections::HashMap::new();
    let mut spots: Vec<(Option<crate::PageId>, &crate::Shape)> = Vec::new();
    for page in &doc.pages {
        for layer in &page.layers {
            spots.extend(layer.shapes.iter().map(|s| (Some(page.id), s)));
        }
    }
    for layer in &doc.master {
        spots.extend(layer.shapes.iter().map(|s| (None, s)));
    }
    for (page, s) in spots {
        let b = s.page_path().bounding_box();
        if !(b.x0.is_finite() && b.y0.is_finite() && b.x1.is_finite() && b.y1.is_finite()) {
            continue;
        }
        let key = (
            page,
            std::mem::discriminant(&s.kind),
            (b.x0 * 100.0).round() as i64,
            (b.y0 * 100.0).round() as i64,
            (b.x1 * 100.0).round() as i64,
            (b.y1 * 100.0).round() as i64,
        );
        twins.entry(key).or_default().push(s.id);
    }
    let mut out = Vec::new();
    if !open.is_empty() {
        out.push(Issue {
            id: "open_paths",
            count: open.len(),
            shapes: open.into_iter().take(MAX_LISTED).collect(),
        });
    }
    if !thin.is_empty() {
        out.push(Issue {
            id: "thin_strokes",
            count: thin.len(),
            shapes: thin.into_iter().take(MAX_LISTED).collect(),
        });
    }
    if !placed.is_empty() {
        out.push(Issue {
            id: "outside_page",
            count: placed.len(),
            shapes: placed
                .iter()
                .map(|(id, _)| *id)
                .take(MAX_LISTED)
                .collect(),
        });
    }
    if !invisible.is_empty() {
        out.push(Issue {
            id: "invisible",
            count: invisible.len(),
            shapes: invisible.into_iter().take(MAX_LISTED).collect(),
        });
    }
    let mut dupes: Vec<ShapeId> = twins
        .into_values()
        .filter(|ids| ids.len() > 1)
        .flatten()
        .collect();
    dupes.sort_by_key(|id| id.0);
    dupes.dedup();
    if !dupes.is_empty() {
        out.push(Issue {
            id: "duplicates",
            count: dupes.len(),
            shapes: dupes.into_iter().take(MAX_LISTED).collect(),
        });
    }
    out
}

fn collect(
    s: &crate::Shape,
    area: Rect,
    open: &mut Vec<ShapeId>,
    thin: &mut Vec<ShapeId>,
    invisible: &mut Vec<ShapeId>,
    placed: &mut Vec<(ShapeId, Rect)>,
) {
    match &s.kind {
        ShapeKind::Path { closed, .. } if !closed => open.push(s.id),
        ShapeKind::Group { children } => {
            for c in children {
                collect(c, area, open, thin, invisible, placed);
            }
            return;
        }
        ShapeKind::ClipFrame { frame, contents } => {
            collect(frame, area, open, thin, invisible, placed);
            for c in contents {
                collect(c, area, open, thin, invisible, placed);
            }
            return;
        }
        // Containers drawn through their definition (tables, symbol
        // instances, patterns): their own paint fields are overrides or
        // empty, and their box is a placeholder, so the rules below
        // would report them wrongly. Their masters are checked where
        // they are edited.
        ShapeKind::Table(_) | ShapeKind::SymbolInstance { .. } | ShapeKind::Pattern { .. } => {
            return;
        }
        _ => {}
    }
    if let Some(st) = &s.stroke {
        if st.width > 0.0 && st.width < MIN_STROKE {
            thin.push(s.id);
        }
    }
    if matches!(s.fill, crate::style::Fill::None) && s.stroke.is_none() {
        invisible.push(s.id);
    }
    // Page bounds in page space, forgiving bleed-sized overshoot.
    let b = s.page_path().bounding_box();
    let tol = area.inflate(PAGE_TOLERANCE, PAGE_TOLERANCE);
    if b.x0 < tol.x0 || b.y0 < tol.y0 || b.x1 > tol.x1 || b.y1 > tol.y1 {
        placed.push((s.id, b));
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::geometry::{Point, Size};
    use crate::{BezPath, Document, Fill, Shape, Stroke};

    fn doc() -> Document {
        Document::new("t", Size::new(100.0, 100.0))
    }

    fn open_path(id: ShapeId) -> Shape {
        let mut p = BezPath::new();
        p.move_to(Point::new(0.0, 0.0));
        p.line_to(Point::new(10.0, 0.0));
        Shape::new(id, ShapeKind::Path { path: p, closed: false })
    }

    #[test]
    fn open_paths_and_invisible_objects_are_found() {
        let mut d = doc();
        let mut invisible = Shape::new(
            ShapeId(2),
            ShapeKind::Rect {
                rect: crate::Rect::new(0.0, 0.0, 5.0, 5.0),
                radius: 0.0,
                corners: None,
            },
        );
        invisible.fill = Fill::None;
        invisible.stroke = None;
        d.pages[0].layers[0].shapes = vec![open_path(ShapeId(1)), invisible];
        let issues = analyze(&d);
        assert!(issues.iter().any(|i| i.id == "open_paths" && i.count == 1));
        assert!(issues.iter().any(|i| i.id == "invisible" && i.count == 1));
    }

    #[test]
    fn thin_strokes_are_found_and_normal_ones_are_not() {
        let mut d = doc();
        let mut thin = Shape::new(
            ShapeId(1),
            ShapeKind::Rect {
                rect: crate::Rect::new(0.0, 0.0, 5.0, 5.0),
                radius: 0.0,
                corners: None,
            },
        );
        thin.stroke = Some(Stroke {
            width: 0.05,
            ..Stroke::default()
        });
        let mut ok = thin.clone();
        ok.id = ShapeId(2);
        ok.stroke = Some(Stroke {
            width: 0.5,
            ..Stroke::default()
        });
        d.pages[0].layers[0].shapes = vec![thin, ok];
        let issues = analyze(&d);
        let i = issues.iter().find(|i| i.id == "thin_strokes").expect("thin");
        assert_eq!(i.count, 1);
        assert_eq!(i.shapes, vec![ShapeId(1)]);
    }

    #[test]
    fn twin_objects_are_found_once_each() {
        let mut d = doc();
        let rect = |id: u64| {
            let mut r = Shape::new(
                ShapeId(id),
                ShapeKind::Rect {
                    rect: crate::Rect::new(10.0, 10.0, 50.0, 50.0),
                    radius: 0.0,
                    corners: None,
                },
            );
            r.fill = Fill::Solid(crate::Color::rgb8(200, 0, 0));
            r.stroke = None;
            r
        };
        let mut other = rect(3);
        other.kind = ShapeKind::Rect {
            rect: crate::Rect::new(60.0, 10.0, 90.0, 50.0),
            radius: 0.0,
            corners: None,
        };
        d.pages[0].layers[0].shapes = vec![rect(1), rect(2), other];
        let issues = analyze(&d);
        let i = issues.iter().find(|i| i.id == "duplicates").expect("dupes");
        assert_eq!(i.count, 2);
        assert_eq!(i.shapes, vec![ShapeId(1), ShapeId(2)]);
    }

    #[test]
    fn a_clean_document_has_no_issues() {
        let mut d = doc();
        let mut r = Shape::new(
            ShapeId(1),
            ShapeKind::Rect {
                rect: crate::Rect::new(10.0, 10.0, 50.0, 50.0),
                radius: 0.0,
                corners: None,
            },
        );
        r.fill = Fill::Solid(crate::Color::rgb8(200, 0, 0));
        r.stroke = None;
        d.pages[0].layers[0].shapes = vec![r];
        assert!(analyze(&d).is_empty());
    }
}
