# Design DNA

Design DNA is a reusable snapshot of a drawing's design decisions, kept
with the document and applicable to it or carried into other drawings.
It lives in the Symbols panel (Ctrl+F3), under the symbol list.

## What a snapshot holds

- The document palette (`doc.palette`)
- The colour styles (`doc.color_styles`)
- The object styles (`doc.object_styles`)
- The symbol definitions (`doc.symbols`), including symbols that show
  other symbols

It does not hold artwork, guides, pages or document properties.

## Capture

**Capture DNA** (`App::capture_design_dna`, `Command::AddDesignDna`)
snapshots the four lists as they are. The snapshot is named "DNA n"
after the count of snapshots the drawing already keeps. A drawing with
no palette colours, styles or symbols has nothing to capture and says
so in the status bar.

## Apply

**Apply** (`App::apply_design_dna`, `Command::ApplyDesignDna`) adds
what the snapshot holds that the drawing lacks:

- Palette colours the drawing does not have are appended.
- Colour styles are added when the drawing has no style of that name.
- Object styles are added when the drawing has no style of that name,
  each with a fresh link id so it never takes over a style the drawing
  already has.
- Symbols are added when the drawing lacks an equal definition. A
  symbol inside the snapshot that shows other symbols has its
  references re-pointed at the drawing's own symbol list, reusing
  equal symbols already there (the same resolution paste uses,
  `tracedraw_core::symbols::bring`). Symbol equality ignores the
  object ids and uids each drawing gave the shapes
  (`symbols::same_symbol`), so applying twice adds nothing.

Applying never changes artwork and never removes anything the drawing
already has. It is one undo step per apply.

## Delete

**Delete** (`App::delete_design_dna`, `Command::RemoveDesignDna`)
drops the snapshot; undo brings it back. Snapshots persist in the
`.tdraw` file (`Document::dnas`).

## Tests

- `command::tests::design_dna_adds_what_the_drawing_lacks`: palette,
  styles and symbols come over once, object styles get fresh ids,
  repeated apply is a no-op, undo restores, unknown index fails.
- `command::tests::design_dna_symbols_keep_their_inner_references`:
  symbols that show each other keep working, reusing an equal symbol
  the drawing already holds.
- `symbols::tests`: the bring resolution itself.
- `ops2::tests::a_design_dna_carries_resources_between_drawings`:
  capture in one drawing, apply in another, idempotence and undo.
