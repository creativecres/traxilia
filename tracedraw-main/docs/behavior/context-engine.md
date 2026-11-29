# Context Engine

The Context Engine reads the document and the selection and suggests
operations the objects could do next. It is rule-based: every suggestion
names the objects it concerns and maps to an ordinary undoable
operation. Nothing changes until Apply is clicked; there is no silent
editing and no chatbot.

## Where it lives

The **Context** panel (`DockerTab::Context`), opened from Window >
Panels like any other docker. It lists the suggestions for the current
selection and updates as the selection or document changes. With
nothing selected it shows a hint.

## The rules (v1)

`tracedraw_core::suggest::analyze(doc, selection)` returns
`Suggestion { id, shapes, count }`; the interface maps `id` to an
action (`App::apply_suggestion`).

- `join_open`: two or more selected open paths
  (`ShapeKind::Path { closed: false }`) -> `join_curves` with the join
  settings of the Join Curves panel.
- `palette_colors`: fill or outline colours of the selection that the
  document palette, the colour styles and the drawing's object defaults
  do not know (`suggest::stray_colors`) -> appended to the document
  palette with `Command::SetDocumentPalette`.
- `pattern_candidate`: three or more selected instances of one symbol
  -> `make_pattern` with a linear layout of that many copies.
- `repeated_shapes`: three or more selected objects with the same
  `ShapeKind` (local geometry included, position aside — instances,
  patterns, groups, tables and clip frames excluded) -> the look-alikes
  alone become the selection and `make_pattern` runs on them.
- `convert_text`: selected `ShapeKind::Text` objects -> they become the
  selection and `convert_to_curves` runs.

Colours equal to the object defaults (the untouched black of the
colour mode, the text fill) do not count as stray, so an ordinary
selection does not suggest palette work for its default outline.

## Preflight

`tracedraw_core::preflight::analyze(doc)` checks the whole document,
read-only, for problems a print or export run into. The Context panel
lists each `Issue { id, count, shapes }` with a Select button that
gathers the objects it names:

- `open_paths`: open `ShapeKind::Path`s.
- `thin_strokes`: outlines under 0.1 mm.
- `outside_page`: objects whose page-space bounds pass the page edge
  by more than 3 mm (bleed and crop marks legitimately do).
- `invisible`: objects with neither fill nor outline.
- `duplicates`: top-level objects on the same canvas sharing kind and
  bounds to a hundredth of a millimetre, usually an accidental copy.
  Objects on different pages or in the master layers are not compared
  with page objects.

Master layers are checked against an unbounded area, so only the
content rules apply to them.

## Tests

- `suggest::tests::open_paths_suggest_joining`
- `suggest::tests::colours_outside_the_palette_are_suggested`
- `suggest::tests::repeated_instances_suggest_a_pattern`
- `suggest::tests::identical_objects_suggest_a_pattern`
- `suggest::tests::text_suggests_converting_to_curves`
