# Offset Path

Offset Path grows or shrinks the outline of an object without changing
the object itself: a rectangle stays a rectangle, a curve stays a
curve, and the offset is drawn from it. It is a live effect, so you can
change the distance or remove it at any time;
[[menu.object > menu.object.convert_to_curves]] or Break Apart makes
the offset part of the outline.

## Adding an offset {#add}

1. Select one or more objects.
2. Choose [[menu.object > menu.object.offset_path]].
3. In the dialog, type the **Distance**: positive grows the outline,
   negative shrinks it. The **Corners** choice turns the corners of the
   offset mitred, round or bevelled.
4. Choose **OK**.

The offset is measured in millimetres on the page, whatever the
object's scale. An offset that shrinks the outline away (a negative
distance past the middle of the thinnest part) leaves the object
drawing nothing.

## Editing and removing {#edit}

- Choose Offset Path again to replace the distance or the corner
  join; the dialog opens with the current values.
- The [Effects docker](effects-docker.md) lists the offset with
  the other live effects: switch it off, move it in the stack or
  remove it.

Objects inside groups are offset one by one. Bitmaps, tables, symbol
instances and patterns have no outline of their own and are not
offset.
