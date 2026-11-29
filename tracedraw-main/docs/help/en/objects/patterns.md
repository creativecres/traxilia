# Patterns

A **pattern** repeats one symbol's objects in a regular layout: a row, a
circle or a grid. It is parametric: the drawing keeps the symbol, the
layout and the placement, and the copies are made when the object is
drawn or exported. Change the layout or the symbol and every copy
follows, in one undo step.

## Making a pattern {#create}

1. Select the objects that make up one copy (or instances of a single
   symbol).
2. Choose [[menu.object > menu.object.pattern > menu.object.pattern_linear]],
   [[menu.object > menu.object.pattern > menu.object.pattern_radial]] or
   [[menu.object > menu.object.pattern > menu.object.pattern_grid]].

With instances of one symbol selected, the pattern repeats that symbol.
Any other selection first becomes a symbol (as New Symbol does) and the
first copy sits where the selection was.

## Layouts {#layouts}

- **Linear**: copies a spacing apart along a line.
- **Radial**: copies evenly on a circle.
- **Grid**: copies in rows and columns.

Distances are in millimetres in the pattern's own space; moving, scaling
or turning the pattern moves the whole set.

## Editing {#edit}

Select a pattern and use the Patterns section of the
[[docker.symbols]] panel (<kbd>Ctrl+F3</kbd>): pick the layout and type
its numbers (copies, spacing, radius, rows, columns). The change applies
to every selected pattern and undoes as one step.

Editing the symbol's definition reaches every copy, as it does for
instances, and a pattern keeps its symbol: the symbol cannot be deleted
while a pattern uses it.

[[menu.object > menu.object.convert_to_curves]] turns a pattern into a group
of ordinary curves, one per copy; it stops being parametric from then
on.
