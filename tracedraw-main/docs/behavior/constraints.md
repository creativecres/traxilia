# Constraints

Geometric relations an object keeps after every change. They live on the
object (`Shape::constraints`), survive save/load, and are re-solved by
the engine inside the same undo step as the change that moved anything,
so a constraint fix is never a step of its own.

## Relations

- **Centre Horizontally / Vertically on Page** — the object's centre
  stays on its page's centre axis. Toggled per object; applying it to an
  object that already has it removes it.
- **Same Width / Height / Centre as First Selected** — every selected
  object after the first keeps the relation to the first one. Setting a
  relation of the same kind again replaces the reference.
- **Clear Constraints** — the selected objects keep no relations.

All of it is in **Object > Constraints**; each invocation is one
`Command::SetConstraints` batch, one undo step.

## How the solver works

`crates/core/src/constraints.rs::solve` runs at the end of
`Engine::run`/`run_batch`, after the command applied and before the
history step is recorded (the history is snapshot-based, so Undo takes
the constraint fixes back with the change that caused them).

- Only **top-level objects of page layers** are solved or referenced.
  Objects inside groups and clip frames keep no constraints, and a
  reference to one is ignored.
- Locked objects are neither moved nor used as references.
- Page-centre constraints translate the object. Same-size constraints
  scale the object about its own bounds centre (non-uniform for width
  or height alone). Same-centre translates it onto the reference's
  centre.
- The pass runs twice so an object constrained to another constrained
  object sees the master's corrected bounds when it is solved after it.
  Document order decides; there is no iterative solver and no cycle
  detection beyond that (a mutual pair settles in the second pass).
- A reference that no longer resolves (deleted object, dangling id
  after a paste) is ignored; it never panics and never blocks a command.

## Limits of this version

- No tangency, parallelism or perpendicularity between paths: those
  need node-level solving and are still open.
- References are by object id: duplicating or pasting an object copies
  its constraints but they still point at the original reference.
- Constraints on master-layer objects are solved against the first
  page's neighbours only through the same-size/centre relations; page
  centring applies to the page the object is collected from (master
  layers are not iterated, so page-centre constraints there do nothing).
