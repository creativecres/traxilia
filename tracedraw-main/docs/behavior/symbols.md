# Symbols

A symbol is an object defined once and placed many times. Each copy, an
instance, links to the definition by index (`Document::symbols` +
`ShapeKind::SymbolInstance`): change the definition and every instance
changes. Instances expand at render, export and Convert to Curves.

## Creating and placing

- Object > Symbol > New Symbol, Create > Symbol, or the Symbols panel's
  New symbol button (`Ctrl+F3` for the panel): the selection becomes the
  definition (several objects grouped) and its first instance. The
  definition is placed at the origin, the instance where the objects
  were.
- Insert Symbol places another instance of the chosen symbol; an
  instance copied to another drawing brings its symbol along.

## Editing the definition in place

The panel's **Edit** button opens the definition as an ordinary shape on
the active layer (`App::symbol_edit`), selected and editable like any
object. **Finish Editing** commits it back with `Command::UpdateSymbol`
and removes the shape; every instance follows at once. **Cancel
Editing** drops the shape and keeps the old definition. Only one symbol
edits at a time, and both steps are undoable. Checked by
`ops2::tests::editing_a_symbol_commits_or_drops_the_master`.

## Managing (Symbols panel)

- **Rename** edits the name inline; instances follow since they
  reference by index, not name.
- **Update** replaces the definition with the other selected shapes
  while the selected instances stay and show the new definition
  (`Command::UpdateSymbol`). Instances of two different symbols cannot
  be updated together.
- **Duplicate** copies the definition into a new symbol ("name copy")
  that edits independently of the original.
- **Variant** creates a linked copy: its definition is an instance of
  the base symbol, so editing the base (Edit + Finish, Update) reaches
  the variant automatically, while it keeps its own name and list
  position. The base cannot be deleted while the variant references it
  (`shape_uses_symbol` sees references inside symbol definitions too),
  and deleting the variant frees the base. Paint overrides are not part
  of a variant: for a different look, use Duplicate.
- **Shelf** (the row's Shelf button) keeps the definition on the Shelf
  as a symbol-library item (`ShelfItem::symbols`, nested instances
  expanded so the item never depends on the source drawing). Placing it
  from the Shelf docker or by dragging it onto the page adds the
  definition to the drawing's symbol table and an instance of it,
  centred on the drop point, in one undo step.
- **Replace** turns the selected instances of the symbol into instances
  of another picked in the pop-up (`Command::SetShapeKind` per instance,
  one undo step), keeping their transform and attributes.
- **Delete** removes a symbol only while no instance uses it
  (`Command::RemoveSymbol` fails with `Error::SymbolInUse` otherwise);
  later symbols are re-indexed so their instances keep working
  (`remap_symbol_indices`, covering instances inside groups and clip
  frames).
- **Revert to Objects** replaces the selected instances by copies of
  the definition; they stop following it. A recoloured instance keeps
  its overrides on the copies (`Shape::paint_over`).
- **Paint overrides**: an instance's own fill and stroke repaint the
  whole expanded definition (`Shape::paint_over`, applied in
  `Shape::expand` for instances and patterns). Picking a fill or
  outline with an instance selected writes the override through the
  ordinary `SetFill`/`SetStroke` commands, so it is one undo step and
  reaches exports, which expand the same way. `Fill::None` means "no
  override" — an instance cannot be repainted with no fill, and
  clearing the fill clears the override. Overrides compose with linked
  variants: a variant instance's paint lands on the base's expansion.

Every step is one `Command` through `Engine::run`, so undo/redo is
native. Checked by `ops2::tests` (undo of new symbol, rename keeps
instances, update replaces the master, delete re-indexes, cross-document
paste) and `symbol_paste`/`shelf` tests.
