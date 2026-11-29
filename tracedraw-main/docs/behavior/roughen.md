# Roughen

Live effect (`Effect::Roughen { amount, scale, seed }`) that pushes the
object's outline in and out by smooth seeded noise without touching the
source geometry. The object stays a rectangle, ellipse, curve or
whatever it was; the jitter is evaluated whenever the object is drawn or
exported, and Convert to Curves or Break Apart makes it part of the
outline.

## Geometry

- The outline is taken in the space `shape.transform` maps to (the page
  for a top-level object), so `amount` and `scale` are the millimetres
  the user sees whatever the object's scale, like Offset Path.
- `shaping::roughen` flattens the outline (0.02 mm), resamples every
  side every `scale / 3` millimetres (0.2 to 4 mm apart, so straight
  sides jitter along their length and not only at their corners) and
  moves each point by up to `amount` mm along a smooth value-noise
  field whose features are `scale` mm across. `seed` picks the field;
  the same seed gives the same outline everywhere on the page, so
  neighbouring objects roughen coherently.
- The result is polygons: the jitter is per point, so curves come back
  as many short segments.
- Groups and clip frames are roughened member by member, so the objects
  inside keep their kinds; bitmaps, tables, symbol instances and
  patterns have no outline of their own and are left alone.

## Dialog

Object > Roughen opens the dialog with the selection's current values
(amount in the document's units, default 0.5 mm; scale, default
3 mm — smaller is finer jitter, larger is broader waves; seed, a whole
number). OK applies `push_effect` with `replace_same_kind`, so asking
again replaces the roughen and a series of edits is one undo step. The
effect lists in the Effects docker as "Roughen" and can be switched
off, moved or removed like any other.

## Checks

- Given a 40 mm square and `amount` 1, then every point of the
  evaluated outline stays within 1 mm of the square and the source
  stays a `Rect`.
- The same `seed` gives the same outline; another `seed` jitters
  differently.
- `amount` 0 returns the path unchanged.
