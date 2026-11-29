# Offset Path

Live effect (`Effect::Offset { distance, join }`) that grows or shrinks
the object's outline without touching the source geometry. The object
stays a rectangle, ellipse, polygon or whatever it was; the offset is
evaluated whenever the object is drawn or exported, and Convert to
Curves or Break Apart makes it part of the outline.

## Geometry

- The outline is taken in the space `shape.transform` maps to (the page
  for a top-level object), so `distance` is the millimetres the user
  sees whatever the object's scale, as a contour's steps are (#754).
- `shaping::offset_with` offsets it: the outline is flattened (0.05 mm),
  simplified (outer contours counter-clockwise, holes clockwise, no
  self-intersections) and offset by `distance` with the corners turned
  as `join` says (miter, round or bevel). Positive grows, negative
  shrinks. The result is fitted back to curves within 0.05 mm.
- An offset that shrinks the outline away (a negative distance past the
  middle of the thinnest part) leaves an empty path: the object draws
  nothing, as a contour stepped past the centre does.
- Groups and clip frames are offset member by member, so the objects
  inside keep their kinds; bitmaps, tables, symbol instances and
  patterns have no outline of their own and are left alone (a symbol
  instance's `local_path` is only a placeholder box).

## Dialog

Object > Offset Path opens the dialog with the selection's current
offset (distance in the document's units, default 1 mm outward) and
corner join (miter by default). OK applies `push_effect` with
`replace_same_kind`, so asking again replaces the offset and a series
of edits is one undo step. The effect lists in the Effects docker as
"Offset Path" and can be switched off, moved or removed like any other.

## Checks

- Given a 20 mm square and `distance` 2, then the evaluated outline
  bounds are (-2, -2) to (22, 22) and the source stays a `Rect`.
- Given the same square scaled by two and `distance` 1, then the page
  bounds are (-1, -1) to (41, 41): the distance is measured on the
  page.
- `distance` -15 on the 20 mm square evaluates to an empty path.
