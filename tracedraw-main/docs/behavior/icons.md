# Toolbox icons

The icons of the toolbox, its flyouts, the standard bars, the menu rows,
the property bars, the Hints panel, the tool rows of Options and the
badge beside the cross hair are Phosphor glyphs, drawn from the bundled
Phosphor Regular icon font (`apps/tracedraw/assets/fonts/Phosphor-Regular.ttf`,
MIT licensed, see `Phosphor-LICENSE.txt`).

## How it works

- The font is embedded and registered as the `phosphor` font family in
  `theme::bundled_font_definitions`, so it is ready on native and on wasm
  without any system font.
- `ui/icons.rs` maps every `Tool` and every standard-bar `Action` to its
  Phosphor code point (`glyph`, `action_glyph`). `icons::draw` /
  `icons::draw_on` paint the glyph centred on the icon box at the box's
  height, in the colour the caller passes.
- `ui/menu_glyphs.rs` maps each menu row `Glyph` to a code point;
  `ui/propbar.rs` does the same for the property-bar `Pic` pictures. Both
  render through `icons::draw_glyph`, so one renderer paints every icon
  in the app.

## Style rules

- One glyph per icon, one ink colour per icon at draw time; disabled and
  dimmed states come from the theme's icon colours.
- Coloured tool icons (Customization > Appearance) tint the glyph with
  the tool-group hue from `icons::tool_color`.
- Icon boxes follow the button size (16, 20, 24, 32, 40 px); the glyph
  is set at the box height so larger boxes draw larger icons.

## Checks

- `ui::icons::tests::every_tool_icon_draws_in_its_box`: every tool draws
  a glyph inside its box and fills most of it.
- `ui::icons::tests::every_tool_has_a_glyph`: no tool lacks a glyph.
- `ui::icons::tests::icons_draw_in_the_given_colour`.
- `ui::icons::tests::coloured_icons_follow_the_toolbox_groups_and_can_be_off`.
