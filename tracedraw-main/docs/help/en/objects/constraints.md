# Constraints

A **constraint** is a relation an object keeps after every change:
centred on its page, the same width, height or centre as another object.
They live on the object, survive save and load, and the engine re-solves
them inside the same undo step as whatever moved, so a fix is never a
step of its own.

## Setting constraints {#set}

Choose [[menu.object > menu.object.constraints]] with objects selected:

- **Centre Horizontally / Vertically on Page** keeps the object's centre
  on the page's centre axis. Choose it again to remove it.
- With two or more objects selected, **Same Width / Height / Centre as
  First Selected** makes every other selected object keep the relation to
  the first one.
- **Clear Constraints** removes every relation from the selection.

## What the solver does {#solve}

- Page-centre constraints move the object onto the axis.
- Same-size constraints scale the object about its own centre to the
  reference's size; same-centre moves it onto the reference's centre.
- Only top-level objects are solved and only top-level objects can be
  references. Locked objects are left alone, and a reference that no
  longer exists is ignored.
- Relations are by object identity: duplicating or pasting an object
  copies its constraints but they still point at the original reference.

Constraints keep geometric relations; they do not yet constrain path
nodes (tangency, parallelism), which is still open.
