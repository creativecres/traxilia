# The Context panel

The [[docker.context]] panel suggests what the selected objects could do
next, based on what they are. It is part of the Context Engine: it reads
the document and the selection and offers operations you can apply, each
as one undoable step. Nothing changes until you click
[[docker.apply]].

Open it from [[menu.window > menu.window.dockers]] or by dragging its tab
to the side you want it on.

## Suggestions {#suggestions}

- **Join open paths**: two or more selected open curves can be joined
  into fewer curves with the join settings of the [[docker.join_curves]]
  panel.
- **Add colours to the document palette**: selected objects use fill or
  outline colours the document palette and colour styles do not know;
  applying adds them to the document palette.
- **Make a pattern**: three or more selected instances of the same
  symbol can become a [pattern](../objects/patterns.md), repeating the
  symbol in a line.
- **Make a pattern from identical objects**: three or more selected
  objects with the same shape can become one symbol inside a pattern;
  only the look-alikes take part, not the rest of the selection.
- **Convert text to curves**: selected text objects become curves, so
  the drawing no longer needs their fonts to print or export.

The panel updates as you change the selection. With nothing selected it
shows a hint instead of suggestions.

## Preflight {#preflight}

Below the suggestions, **Preflight** lists problems the whole document
may hit at print or export, read-only:

- **Open paths**: curves whose ends are not joined.
- **Strokes under 0.1 mm**: outlines too thin to print reliably.
- **Outside the page**: objects reaching past the page edge by more
  than a bleed's worth.
- **Nothing paints them**: objects with neither fill nor outline.
- **Possible duplicates**: top-level objects of the same kind and size
  in the same place, usually an accidental copy.

Each row counts the objects and **Select** gathers them so you can fix
them; nothing is changed for you.
