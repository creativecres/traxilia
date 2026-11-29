# Reduce Nodes

Live effect (`Effect::Decimate { tolerance }`) that thins the object's
outline without touching the source geometry. Every subpath is
flattened, simplified by Ramer-Douglas-Peucker at `tolerance`
millimetres and fitted back to curves, so smooth stretches stay
curves instead of becoming polylines. The object stays a rectangle,
ellipse, curve or whatever it was; the reduced outline is evaluated
whenever the object is drawn or exported, and Convert to Curves or
Break Apart makes it part of the outline.

## Geometry

- The outline is taken in the space `shape.transform` maps to (the
  page for a top-level object), so `tolerance` is the millimetres the
  user sees whatever the object's scale, like Offset Path and Roughen.
- `shaping::simplify_outline` walks each subpath as a polyline
  (0.02 mm flattening). A closed ring simplified to fewer than three
  distinct points keeps its original nodes, so a tiny object cannot
  vanish.
- The kept points are lines first, then `fit_polygon_curves` refits
  runs of near-collinear points to Bezier segments within the same
  tolerance, so a circle keeps its curve character at a fraction of
  its nodes.
- Groups and clip frames are decimated member by member, so the
  objects inside keep their kinds; bitmaps, tables, symbol instances
  and patterns have no outline of their own and are left alone.

## Dialog

Object > Reduce Nodes opens the dialog with the selection's current
tolerance (in the document's units, default 0.5 mm). OK applies
`push_effect` with `replace_same_kind`, so asking again replaces the
tolerance and a series of edits is one undo step. The effect lists in
the Effects docker as "Reduce Nodes" and can be switched off, moved
or removed like any other.

## Checks

- Given a ring of 720 points wobbling 0.3 mm around a circle and
  `tolerance` 0.5, the evaluated outline keeps under 60 points and its
  bounds stay within the tolerance of the source.
- `tolerance` <= 0 or not finite returns the path unchanged.
- A closed subpath simplified to fewer than three points keeps its
  original nodes.
