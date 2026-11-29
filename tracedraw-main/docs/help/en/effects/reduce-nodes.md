# Reduce Nodes

Reduce Nodes removes the points of an object's outline that stray less
than a tolerance from a straight line, without changing the object
itself: a rectangle stays a rectangle, a curve stays a curve. It is a
live effect, so you can change the tolerance or remove it at any time;
[[menu.object > menu.object.convert_to_curves]] or Break Apart makes
the reduction part of the outline.

## Adding a reduction {#add}

1. Select one or more objects.
2. Choose [[menu.object > menu.object.reduce_nodes]].
3. In the dialog, type the **Tolerance**: how far a point may stray
   from a straight line before it is kept, in millimetres. Larger
   values remove more points.
4. Choose **OK**.

The tolerance is measured in millimetres on the page, whatever the
object's scale. Smooth stretches keep their curves; the result is not
a polygon.

## Editing and removing {#edit}

- Choose Reduce Nodes again to replace the tolerance; the dialog opens
  with the current value.
- The [Effects docker](effects-docker.md) lists the reduction with
  the other live effects: switch it off, move it in the stack or
  remove it.

Objects inside groups are reduced one by one. Bitmaps, tables, symbol
instances and patterns have no outline of their own and are not
reduced.
