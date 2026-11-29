# Roughen

Roughen pushes the outline of an object in and out by smooth noise
without changing the object itself: a rectangle stays a rectangle, a
curve stays a curve, and the jitter is drawn from it. It is a live
effect, so you can change the amount or remove it at any time;
[[menu.object > menu.object.convert_to_curves]] or Break Apart makes
the jitter part of the outline.

## Adding a roughen {#add}

1. Select one or more objects.
2. Choose [[menu.object > menu.object.roughen]].
3. In the dialog, type the **Amount**: how far the outline moves in
   and out, in millimetres. The **Scale** sets the size of one noise
   feature: smaller is finer jitter, larger is broader waves. The
   **Seed** picks the pattern; a different seed gives a different
   roughen.
4. Choose **OK**.

The amount and the scale are measured in millimetres on the page,
whatever the object's scale. Straight sides jitter along their whole
length, not only at their corners.

## Editing and removing {#edit}

- Choose Roughen again to replace the amount, scale or seed; the
  dialog opens with the current values.
- The [Effects docker](effects-docker.md) lists the roughen with
  the other live effects: switch it off, move it in the stack or
  remove it.

Objects inside groups are roughened one by one. Bitmaps, tables,
symbol instances and patterns have no outline of their own and are
not roughened.
