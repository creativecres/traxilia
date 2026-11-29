# Bend

Bend wraps the outline of an object into an arc without changing the
object itself: a rectangle stays a rectangle, a curve stays a curve,
and the material keeps its length as it curves. It is a live effect,
so you can change the angle or remove it at any time;
[[menu.object > menu.object.convert_to_curves]] or Break Apart makes
the bend part of the outline.

## Adding a bend {#add}

1. Select one or more objects.
2. Choose [[menu.object > menu.object.bend]].
3. In the dialog, type the **Angle** in degrees: the total bend,
   spread over the object's width. Tick **Vertical** to bend along
   the height instead. A positive angle bends the far end up (or
   left); a negative one bends it down (or right).
4. Choose **OK**.

## Editing and removing {#edit}

- Choose Bend again to replace the angle or direction; the dialog
  opens with the current values.
- The [Effects docker](effects-docker.md) lists the bend with the
  other live effects: switch it off, move it in the stack or remove
  it.

Objects inside groups bend together as one strip. Bitmaps, tables,
symbol instances and patterns have no outline of their own and are
not bent.
