# Bend

Live effect (`Effect::Bend { angle, vertical }`) that wraps the
object's outline into an arc without touching the source geometry.
The material keeps its length: the coordinate along the bend becomes
the angle on a circle whose radius follows from the angle and the
object's extent, so a 90 degree bend over 20 mm is a quarter circle
of radius `20 / (pi / 2)` mm, not a squashed copy. The object stays a
rectangle, ellipse, curve or whatever it was; the bent outline is
evaluated whenever the object is drawn or exported, and Convert to
Curves or Break Apart makes it part of the outline.

## Geometry

- The bend's frame is the bounds of the whole object in the space
  `shape.transform` maps to (the page for a top-level object), shared
  by every member, so a group bends as one coherent strip. Groups and
  clip frames bend member by member; bitmaps, tables, symbol
  instances and patterns have no outline of their own and are left
  alone.
- `angle` is in degrees, spread over the object's width — or its
  height when `vertical` is on. Positive bends the far end toward the
  top (horizontal) or the left (vertical); negative bends the other
  way. `angle` 0 or not finite leaves the shape alone.
- Each point's coordinate along the bend (`u` in 0 to 1) becomes the
  angle `u * theta` on the circle; its distance from the middle of
  the other axis becomes the radius offset. `live::warp` flattens,
  subdivides where the bend is tight and maps every point, then
  `fit_polygon_curves` refits the result to curves.

## Dialog

Object > Bend opens the dialog with the selection's current angle
(degrees, default 30) and the Vertical check box. OK applies
`push_effect` with `replace_same_kind`, so asking again replaces the
bend and a series of edits is one undo step. The effect lists in the
Effects docker as "Bend" and can be switched off, moved or removed
like any other.

## Checks

- Given a 20 mm square and `angle` 90, the evaluated outline reaches
  above the top edge and past the right side; the source stays a
  `Rect`.
- `angle` -90 bends downward instead; `angle` 0 leaves the shape
  alone.
- `vertical` bends along the height: the bottom end moves left.
- A group's members share the whole object's frame and bend as one
  strip.
