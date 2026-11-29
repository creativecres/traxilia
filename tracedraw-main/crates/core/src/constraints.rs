//! Geometric constraints: relations an object keeps to its page or to
//! another top-level object (`Shape::constraints`).
//!
//! [`solve`] runs inside `Engine::run`/`run_batch` after the command
//! applied, before the history step is recorded, so a constraint fix is
//! part of the same undo step and never a step of its own. It is a
//! single forward pass (run twice so a chain of references settles):
//! each constraint corrects the object's transform from the bounds the
//! objects have at that moment, masters first in document order when
//! they come first.
//!
//! Scope of this version: top-level objects of page layers only. An
//! object inside a group or clip frame keeps no constraints, and a
//! reference to one is ignored. References are by [`ShapeId`], so a
//! copy or a paste leaves the constraint pointing at the original.

use crate::document::{Document, ShapeConstraint};
use crate::geometry::Rect;
use kurbo::{Affine, Point, Vec2};

/// Re-solve every constraint in the document. Cheap when nothing is
/// constrained: one scan of the top-level shapes.
pub fn solve(doc: &mut Document) {
    // What needs solving: (shape id, its constraints, its page's rect).
    let mut work = Vec::new();
    for page in &doc.pages {
        let prect = page.rect();
        for layer in &page.layers {
            for s in &layer.shapes {
                if !s.constraints.is_empty() && !s.locked {
                    work.push((s.id, s.constraints.clone(), prect));
                }
            }
        }
    }
    if work.is_empty() {
        return;
    }
    // Two passes: an object constrained to another constrained object
    // sees the master's corrected bounds when it is solved after it.
    for _ in 0..2 {
        for (id, constraints, prect) in &work {
            for c in constraints {
                apply_one(doc, *id, c, *prect);
            }
        }
    }
}

/// Apply one constraint to `id`, reading the reference's current bounds.
fn apply_one(doc: &mut Document, id: crate::id::ShapeId, c: &ShapeConstraint, prect: Rect) {
    // The reference's bounds, when the constraint has one. `Document::shape`
    // only finds top-level objects, which is what constraints address.
    let reference = match c {
        ShapeConstraint::CenterPageH | ShapeConstraint::CenterPageV => None,
        ShapeConstraint::SameWidth(r) | ShapeConstraint::SameHeight(r)
        | ShapeConstraint::SameCenter(r) => match doc.shape(*r) {
            Ok((_, s)) if !s.locked => Some(s.bounds()),
            _ => return,
        },
    };
    let Some(shape) = doc.find_shape_mut(id) else {
        return;
    };
    if shape.locked {
        return;
    }
    let b = shape.bounds();
    if !b.x0.is_finite() || !b.y0.is_finite() || !b.x1.is_finite() || !b.y1.is_finite() {
        return;
    }
    let center = |r: Rect| (r.x0 + r.width() / 2.0, r.y0 + r.height() / 2.0);
    let (ox, oy) = center(b);
    let fix = match (c, reference) {
        (ShapeConstraint::CenterPageH, _) => {
            let target = prect.x0 + prect.width() / 2.0;
            ((target - ox).abs() > 1e-9).then(|| Affine::translate(Vec2::new(target - ox, 0.0)))
        }
        (ShapeConstraint::CenterPageV, _) => {
            let target = prect.y0 + prect.height() / 2.0;
            ((target - oy).abs() > 1e-9).then(|| Affine::translate(Vec2::new(0.0, target - oy)))
        }
        (ShapeConstraint::SameCenter(_), Some(rb)) => {
            let (rx, ry) = center(rb);
            let d = Vec2::new(rx - ox, ry - oy);
            (d.hypot() > 1e-9).then(|| Affine::translate(d))
        }
        (ShapeConstraint::SameWidth(_), Some(rb)) => {
            if b.width() < 1e-9 || rb.width() < 1e-9 {
                return;
            }
            let s = rb.width() / b.width();
            ((s - 1.0).abs() > 1e-9).then(|| scale_fix(b, s, 1.0))
        }
        (ShapeConstraint::SameHeight(_), Some(rb)) => {
            if b.height() < 1e-9 || rb.height() < 1e-9 {
                return;
            }
            let s = rb.height() / b.height();
            ((s - 1.0).abs() > 1e-9).then(|| scale_fix(b, 1.0, s))
        }
        _ => None,
    };
    if let Some(fix) = fix {
        shape.transform = fix * shape.transform;
    }
}

/// Scale about the bounds' centre, in page space.
fn scale_fix(b: Rect, sx: f64, sy: f64) -> Affine {
    let c = Point::new(b.x0 + b.width() / 2.0, b.y0 + b.height() / 2.0);
    Affine::translate(c.to_vec2())
        * Affine::scale_non_uniform(sx, sy)
        * Affine::translate((-c.x, -c.y))
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::command::Command;
    use crate::document::{Document, Shape, ShapeKind};
    use crate::geometry::Size;
    use crate::id::ShapeId;
    use kurbo::{Affine, Rect as KRect};

    fn box_shape(id: ShapeId, x: f64, y: f64, w: f64, h: f64) -> Shape {
        let mut s = Shape::new(
            id,
            ShapeKind::Rect {
                rect: KRect::new(0.0, 0.0, w, h),
                radius: 0.0,
                corners: None,
            },
        );
        s.transform = Affine::translate((x, y));
        s.stroke = None;
        s
    }

    fn engine_with_boxes() -> (crate::Engine, ShapeId, ShapeId, LayerId) {
        let mut doc = Document::new("t", Size::new(100.0, 100.0));
        let layer = doc.pages[0].layers[0].id;
        let a = doc.ids_mut().shape();
        let b = doc.ids_mut().shape();
        let mut eng = crate::Engine::new(doc);
        eng.run(&Command::AddShape {
            layer,
            shape: box_shape(a, 10.0, 10.0, 10.0, 10.0),
        })
        .unwrap();
        eng.run(&Command::AddShape {
            layer,
            shape: box_shape(b, 60.0, 60.0, 4.0, 4.0),
        })
        .unwrap();
        (eng, a, b, layer)
    }

    use crate::id::LayerId;

    /// A page-centre constraint pulls the object back every time it
    /// moves, and Undo takes the constraint and its fix back together.
    #[test]
    fn a_page_centre_constraint_holds_through_moves() {
        let (mut eng, a, _b, _l) = engine_with_boxes();
        eng.run(&Command::SetConstraints {
            shape: a,
            constraints: vec![ShapeConstraint::CenterPageH],
        })
        .unwrap();
        let b = eng.document().find_shape(a).unwrap().bounds();
        assert!((b.center().x - 50.0).abs() < 1e-6, "{:?}", b);
        // A move is undone by the solver in the same step.
        eng.run(&Command::TransformShapes {
            shapes: vec![a],
            transform: Affine::translate((5.0, 0.0)),
        })
        .unwrap();
        let b = eng.document().find_shape(a).unwrap().bounds();
        assert!((b.center().x - 50.0).abs() < 1e-6, "{:?}", b);
        // Undo restores the unconstrained spot.
        eng.undo().unwrap();
        let b = eng.document().find_shape(a).unwrap().bounds();
        assert!((b.center().x - 50.0).abs() < 1e-6);
        eng.undo().unwrap();
        let b = eng.document().find_shape(a).unwrap().bounds();
        assert!((b.center().x - 15.0).abs() < 1e-6, "{:?}", b);
    }

    /// Same size follows the reference: resizing the master resizes the
    /// constrained object about its own centre, in the same undo step.
    #[test]
    fn same_size_follows_the_reference() {
        let (mut eng, a, b, _l) = engine_with_boxes();
        eng.run(&Command::SetConstraints {
            shape: b,
            constraints: vec![
                ShapeConstraint::SameWidth(a),
                ShapeConstraint::SameHeight(a),
            ],
        })
        .unwrap();
        let bb = eng.document().find_shape(b).unwrap().bounds();
        assert!((bb.width() - 10.0).abs() < 1e-6, "{:?}", bb);
        assert!((bb.height() - 10.0).abs() < 1e-6, "{:?}", bb);
        // Grow the master: the dependent grows with it, centred where it was.
        eng.run(&Command::TransformShapes {
            shapes: vec![a],
            transform: Affine::scale_non_uniform(2.0, 2.0),
        })
        .unwrap();
        let bb = eng.document().find_shape(b).unwrap().bounds();
        assert!((bb.width() - 20.0).abs() < 1e-6, "{:?}", bb);
        assert!((bb.center().x - 62.0).abs() < 1e-6, "{:?}", bb);
        // A dangling reference is ignored, never a panic.
        eng.run(&Command::SetConstraints {
            shape: b,
            constraints: vec![ShapeConstraint::SameWidth(ShapeId(9999))],
        })
        .unwrap();
    }
}
