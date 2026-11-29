# Patterns

A pattern repeats one symbol's definition a number of times in a regular
layout. It is a parametric object: the drawing keeps the symbol, the
layout and the transform, and the copies are made when the object is
drawn or exported. Editing the symbol's definition, the layout or the
transform changes every copy at once; there is one undo step per change.

## Layouts

| Layout | Parameters | Placement |
| --- | --- | --- |
| Linear | copies, spacing (mm) | copies `spacing` mm apart along +x, the first at the origin |
| Radial | copies, radius (mm) | copies evenly on a circle of `radius` mm, the first on +x |
| Grid | rows, columns, column spacing, row spacing (mm) | copies `dx`/`dy` mm apart, row by row from the origin |

Distances are in the pattern's local space (millimetres); the pattern's
own transform places, scales and turns the whole set. At most
`MAX_PATTERN_COPIES` (4096) copies are made; non-finite parameters make
none.

## Making one

Object > Pattern > Linear / Radial / Grid, or the Symbols docker's
Patterns section. With symbol instances of a single symbol selected the
pattern repeats that symbol; any other selection first becomes a symbol
(as New Symbol does) and the first copy sits where the selection was.

## Editing

- The Symbols docker (Ctrl+F3) shows a Patterns section for the selected
  patterns: layout kind and its numbers, applied to every selected
  pattern in one undo step.
- Editing the symbol's master (Symbols docker > Edit) reaches every
  copy, as it does for instances.
- A pattern keeps its symbol like an instance does: the symbol cannot
  be deleted while a pattern uses it (the Symbols docker counts patterns
  as uses).
- Convert to Curves turns a pattern into a group of curves, one per
  copy; it stops being parametric from then on.
- On the Shelf a pattern is stored as its copies' objects, like a
  symbol instance is stored as the symbol's objects.
