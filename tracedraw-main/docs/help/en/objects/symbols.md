# Symbols

A **symbol** is an object you define once and place many times. Each copy,
called an **instance**, is a link to the definition: edit the definition and
every instance changes. Symbols keep files small and repeated parts the same.
They are listed in the [[docker.symbols]] panel (<kbd>Ctrl+F3</kbd>).

![The Symbols panel](../../img/objects-symbols.png)

## Making a symbol {#create}

1. Select the objects that make up the symbol.
2. Click [[docker.new_symbol]] in the [[docker.symbols]] panel, or choose
   [[menu.object > menu.object.symbol > menu.object.symbol_new]] or
   [[menu.object > menu.object.create > menu.object.create_symbol]].

The selection becomes the first instance of the new symbol.

## Placing instances {#insert}

The panel lists the symbols of the drawing, each with the number of its
instances. Click [[docker.insert]] beside a symbol to place a new instance, or
choose [[menu.object > menu.object.symbol > menu.object.symbol_insert]].
Instances can be moved, scaled and turned like any object.

An instance copied in one drawing and pasted in another brings its symbol
along (and the symbols it shows), so it shows the same objects there.
Pasting again reuses the symbol already brought.

## Turning instances back into objects {#revert}

Select instances and click [[docker.revert_to_objects]], or choose
[[menu.object > menu.object.symbol > menu.object.symbol_revert]]. They become
ordinary objects that no longer follow the symbol.

## Editing the definition {#edit}

Click [[docker.edit_symbol]] beside a symbol in the [[docker.symbols]]
panel: its definition opens on the page as an ordinary shape, ready to
edit like any object. Click [[docker.finish_editing]] to make it the new
definition (every instance follows) or [[docker.cancel_editing]] to drop
the changes. Only one symbol edits at a time.

## Renaming, updating and deleting {#manage}

The [[docker.symbols]] panel manages each symbol:

- **Rename**: click the symbol's name and type a new one. Every instance
  follows, since they reference the definition, not its name.
- **Update**: select the symbol's instances together with the objects
  that should make the new definition, then click
  [[docker.update_symbol]]. The instances stay and show the new
  definition. Instances of two different symbols cannot be updated at
  once.
- **Duplicate** copies the definition into a new symbol that edits on
  its own.
- **Variant** creates a linked copy: its definition is an instance of
  the base symbol, so every edit of the base reaches the variant while
  it keeps its own name. For a different look use Duplicate instead.
- **Recolouring an instance**: with an instance selected, picking a
  fill or an outline repaints the whole instance — the override lives
  on the instance and follows the definition's edits. Choosing no fill
  clears the override rather than painting nothing.
- **Shelf** keeps the definition on the Shelf as a library item; placing
  it in any drawing adds the symbol and an instance of it.
- **Replace** turns the selected instances of the symbol into instances
  of another one picked in the pop-up, keeping their position and
  attributes; the old symbol stays defined.
- **Delete**: click [[docker.delete_symbol]]. It works only while no
  instance of the symbol remains in the drawing; the button says how
  many instances use it and stays unavailable until they are reverted
  or deleted. Deleting a symbol renumbers the ones after it, so their
  instances keep working.

## Design DNA {#dna}

Under the symbol list, **Design DNA** keeps snapshots of the drawing's
design decisions: its palette, colour styles, object styles and symbols.

- **Capture DNA** stores the current lists as a snapshot named "DNA n".
- **Apply** adds what the snapshot holds that the drawing lacks:
  palette colours, styles and symbol definitions. It never changes
  artwork and never duplicates what the drawing already has, so it is
  safe to apply twice. Symbols that show other symbols come with their
  references re-pointed at this drawing's own list.
- **Delete** removes the snapshot; undo restores it.

Snapshots are saved with the document, so a DNA captured in one
drawing can be exported with it and applied in another.
