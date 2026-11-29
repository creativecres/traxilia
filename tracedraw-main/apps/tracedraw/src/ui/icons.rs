//! Toolbox and standard-bar icons: one Phosphor glyph per tool or action,
//! drawn from the bundled Phosphor Regular font (the `phosphor` font
//! family, registered in `theme::bundled_font_definitions`). Phosphor is
//! MIT licensed (assets/fonts/Phosphor-LICENSE.txt).

use crate::theme::Tokens;
use crate::tools::Tool;
use egui::{Align2, Color32, FontFamily, FontId, Painter, Rect};

/// The font-family name the Phosphor glyphs are registered under.
pub const PHOSPHOR_FAMILY: &str = "phosphor";

/// The Phosphor Regular icon font, embedded for the native and wasm builds.
pub const PHOSPHOR_TTF: &[u8] = include_bytes!("../../assets/fonts/Phosphor-Regular.ttf");

static COLORED: std::sync::atomic::AtomicBool = std::sync::atomic::AtomicBool::new(false);

/// Appearance > Coloured tool icons.
pub fn set_colored(on: bool) {
    COLORED.store(on, std::sync::atomic::Ordering::Relaxed);
}

/// The colour of a tool's group, for coloured icons.
pub fn group_color(tool: Tool) -> Color32 {
    let group = crate::tools::GROUPS
        .iter()
        .position(|g| g.tools.contains(&tool))
        .unwrap_or(0);
    // One hue per toolbox group, dark enough for light panels: Pick,
    // Shape, Crop, Zoom, Curve, the brushes and Variable Outline (one
    // hue, as one block), Rectangle, Ellipse and Polygon (one hue), Text,
    // Dimension, Connector, Effect, Transparency, Eyedropper, Fill,
    // Outline.
    const HUES: [u32; 18] = [
        0x2F6FD0, 0x8A4FD0, 0xD24A43, 0x2A9D9D, 0x2E9E4F, 0xE07B1A, 0xE07B1A, 0x1E88E5, 0x1E88E5,
        0x1E88E5, 0x5A5A5A, 0x7A8288, 0x16A085, 0xC0398B, 0x5D6D9E, 0xB9770E, 0xE67E22, 0x34495E,
    ];
    const _: () = assert!(HUES.len() == crate::tools::GROUPS.len());
    let v = HUES.get(group).copied().unwrap_or(0x5A5A5A);
    let c = Color32::from_rgb((v >> 16) as u8, (v >> 8) as u8, v as u8);
    if crate::theme::theme().is_dark() {
        // Lighter on dark panels.
        let mix = |a: u8| (a as f32 + (255.0 - a as f32) * 0.35) as u8;
        Color32::from_rgb(mix(c.r()), mix(c.g()), mix(c.b()))
    } else {
        c
    }
}

/// The colour a tool's icon is drawn in: its group's with coloured
/// icons on (not in the high contrast theme), else `plain`.
pub fn tool_color(tool: Tool, plain: Color32) -> Color32 {
    if COLORED.load(std::sync::atomic::Ordering::Relaxed)
        && crate::theme::theme() != crate::theme::Theme::HighContrast
    {
        group_color(tool)
    } else {
        plain
    }
}


/// Draw `tool`'s icon in `r` with `color` as its ink, on the panel.
pub fn draw(painter: &Painter, r: Rect, tool: Tool, color: Color32) {
    draw_on(painter, r, tool, color, Tokens::panel());
}

/// Draw `tool`'s icon in `r` with `color` as its ink, on a surface of
/// colour `_bg`.
pub fn draw_on(painter: &Painter, r: Rect, tool: Tool, color: Color32, _bg: Color32) {
    draw_glyph(painter, r, glyph(tool), color);
}

/// Draw a Phosphor glyph centred in `r`.
pub(crate) fn draw_glyph(painter: &Painter, r: Rect, ch: char, color: Color32) {
    painter.text(
        r.center(),
        Align2::CENTER_CENTER,
        ch.to_string(),
        FontId::new(r.height(), FontFamily::Name(PHOSPHOR_FAMILY.into())),
        color,
    );
}

/// The Phosphor glyph of `tool`, one per tool including every flyout tool.
fn glyph(tool: Tool) -> char {
    match tool {
        Tool::Pick => '\u{E1DC}', // cursor
        Tool::FreeformPick => '\u{EAF6}', // selection-foreground
        Tool::FreeTransform => '\u{E6CE}', // bounding-box
        Tool::Shape => '\u{EE64}', // vector-two
        Tool::Smooth => '\u{EA9A}', // wave-sine
        Tool::Smear => '\u{EC92}', // hand-swipe-right
        Tool::Twirl => '\u{E88E}', // hurricane
        Tool::AttractRepel => '\u{E680}', // magnet
        Tool::Smudge => '\u{EC94}', // hand-swipe-left
        Tool::Roughen => '\u{EAA0}', // wave-triangle
        Tool::VariableOutline => '\u{E802}', // waveform
        Tool::Crop => '\u{E1D4}', // crop
        Tool::Knife => '\u{E636}', // knife
        Tool::SegmentDelete => '\u{EAE0}', // scissors
        Tool::Eraser => '\u{E21E}', // eraser
        Tool::Zoom => '\u{E310}', // magnifying-glass-plus
        Tool::Pan => '\u{E298}', // hand
        Tool::Freehand => '\u{E3AE}', // pencil
        Tool::TwoPointLine => '\u{E6D2}', // line-segment
        Tool::Bezier => '\u{EB00}', // bezier-curve
        Tool::Pen => '\u{E3AC}', // pen-nib
        Tool::BSpline => '\u{EBE4}', // function
        Tool::Polyline => '\u{E6D4}', // line-segments
        Tool::ThreePointCurve => '\u{EE62}', // vector-three
        Tool::BrushStrokes => '\u{E6F0}', // paint-brush
        Tool::PainterlyBrush => '\u{E590}', // paint-brush-broad
        Tool::ShapeRecognition => '\u{EBB6}', // scan
        Tool::Sketch => '\u{E662}', // scribble-loop
        Tool::Rectangle => '\u{E3F0}', // rectangle
        Tool::ThreePointRectangle => '\u{E3F2}', // rectangle-dashed
        Tool::Ellipse => '\u{E18A}', // circle
        Tool::ThreePointEllipse => '\u{E602}', // circle-dashed
        Tool::Polygon => '\u{E6D0}', // polygon
        Tool::Star => '\u{E46A}', // star
        Tool::Spiral => '\u{E9FA}', // spiral
        Tool::CommonShapes => '\u{EC5E}', // shapes
        Tool::ActionLines => '\u{E5D2}', // wind
        Tool::GraphPaper => '\u{EC8C}', // grid-nine
        Tool::Text => '\u{E48A}', // text-t
        Tool::Table => '\u{E476}', // table
        Tool::ParallelDimension => '\u{E6B8}', // ruler
        Tool::HorizontalVerticalDimension => '\u{E906}', // pencil-ruler
        Tool::AngularDimension => '\u{E7BC}', // angle
        Tool::SegmentDimension => '\u{EB06}', // arrows-horizontal
        Tool::Callout => '\u{E178}', // chat-teardrop-text
        Tool::Connector => '\u{E6EC}', // flow-arrow
        Tool::RightAngleConnector => '\u{E050}', // arrow-elbow-right-down
        Tool::RoundedConnector => '\u{E016}', // arrow-arc-right
        Tool::AnchorEditing => '\u{E514}', // anchor
        Tool::DropShadow => '\u{E1CA}', // copy
        Tool::Contour => '\u{E192}', // circles-three
        Tool::Blend => '\u{EB42}', // gradient
        Tool::Distort => '\u{EA9E}', // wave-square
        Tool::Envelope => '\u{EBE6}', // perspective
        Tool::Extrude => '\u{E1DA}', // cube
        Tool::BlockShadow => '\u{E466}', // stack
        Tool::Transparency => '\u{EB40}', // drop-half-bottom
        Tool::ColorEyedropper => '\u{E568}', // eyedropper
        Tool::AttributesEyedropper => '\u{EAC4}', // eyedropper-sample
        Tool::InteractiveFill => '\u{E392}', // paint-bucket
        Tool::AreaFill => '\u{E6F2}', // paint-brush-household
        Tool::MeshFill => '\u{E1FC}', // dots-nine
        Tool::OutlinePen => '\u{E3B0}', // pencil-circle
        Tool::OutlineColor => '\u{E6C8}', // palette
    }
}

/// Standard toolbar actions.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Action {
    New,
    Open,
    Save,
    Print,
    Cut,
    Copy,
    Paste,
    Undo,
    Redo,
    Import,
    Export,
    Pdf,
    SnapOff,
    Options,
    Welcome,
    Fullscreen,
    ShowRulers,
    ShowGrid,
    ShowGuidelines,
    Launch,
    GitPull,
    GitPush,
}

/// Draw `a`'s icon in `r`.
pub fn draw_action(painter: &Painter, r: Rect, a: Action, color: Color32) {
    draw_glyph(painter, r, action_glyph(a), color);
}

fn action_glyph(a: Action) -> char {
    match a {
        Action::New => '\u{E236}', // file-plus
        Action::Open => '\u{E256}', // folder-open
        Action::Save => '\u{E248}', // floppy-disk
        Action::Print => '\u{E3DC}', // printer
        Action::Cut => '\u{EAE0}', // scissors
        Action::Copy => '\u{E1CA}', // copy
        Action::Paste => '\u{E196}', // clipboard
        Action::Undo => '\u{E08A}', // arrow-u-up-left
        Action::Redo => '\u{E08C}', // arrow-u-up-right
        Action::Import => '\u{E20C}', // download-simple
        Action::Export => '\u{E4C0}', // upload-simple
        Action::Pdf => '\u{E702}', // file-pdf
        Action::SnapOff => '\u{E682}', // magnet-straight
        Action::Options => '\u{E272}', // gear-six
        Action::Welcome => '\u{E580}', // hand-waving
        Action::Fullscreen => '\u{E1D0}', // corners-out
        Action::ShowRulers => '\u{E6B8}', // ruler
        Action::ShowGrid => '\u{E296}', // grid-four
        Action::ShowGuidelines => '\u{E6D6}', // layout
        Action::Launch => '\u{E5DA}', // app-window
        Action::GitPull => '\u{E282}', // git-pull-request
        Action::GitPush => '\u{E1AE}', // cloud-arrow-up
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::theme::Tokens;
    use egui::{Pos2, Vec2};

    /// The shapes `draw` adds for `tool` in a 22 px box.
    fn shapes_of_tool(tool: Tool, color: Color32) -> Vec<egui::Shape> {
        let ctx = crate::theme::ui_context();
        let input = egui::RawInput {
            screen_rect: Some(Rect::from_min_size(Pos2::ZERO, Vec2::splat(40.0))),
            ..Default::default()
        };
        let mut out = ctx.run_ui(input, |ui| {
            let r = Rect::from_min_size(Pos2::new(4.0, 4.0), Vec2::splat(22.0));
            draw(ui.painter(), r, tool, color);
        });
        out.textures_delta.clear();
        out.shapes.into_iter().map(|s| s.shape).collect()
    }

    /// The colours a shape is drawn in.
    fn colors(s: &egui::Shape, out: &mut Vec<Color32>) {
        match s {
            egui::Shape::Text(t) => {
                out.push(t.override_text_color.unwrap_or(t.fallback_color));
            }
            egui::Shape::Vec(v) => v.iter().for_each(|s| colors(s, out)),
            _ => {}
        }
    }

    #[test]
    fn every_tool_icon_draws_in_its_box() {
        crate::theme::set_theme(crate::theme::Theme::Light);
        for tool in Tool::ALL {
            let shapes = shapes_of_tool(tool, Tokens::icon());
            assert!(!shapes.is_empty(), "{tool:?} draws nothing");
            let bounds = shapes
                .iter()
                .map(|s| s.visual_bounding_rect())
                .filter(|b| b.is_positive())
                .reduce(|a, b| a.union(b))
                .expect("something visible");
            let box_ = Rect::from_min_size(Pos2::new(4.0, 4.0), Vec2::splat(22.0)).expand(2.5);
            assert!(box_.contains_rect(bounds), "{tool:?} spills: {bounds:?}");
            // The glyph fills the box on at least one axis (wide or tall
            // icons are flat on the other one by design).
            assert!(
                bounds.width() > 8.0 || bounds.height() > 8.0,
                "{tool:?} too small: {bounds:?}"
            );
        }
    }

    #[test]
    fn every_tool_has_a_glyph() {
        for tool in Tool::ALL {
            assert_ne!(glyph(tool), ' ', "{tool:?} has no glyph");
        }
    }

    #[test]
    fn icons_draw_in_the_given_colour() {
        crate::theme::set_theme(crate::theme::Theme::Light);
        let mut cs = Vec::new();
        shapes_of_tool(Tool::Rectangle, Tokens::icon())
            .iter()
            .for_each(|s| colors(s, &mut cs));
        assert!(cs.contains(&Tokens::icon()), "no ink in the Rectangle icon");
    }

    #[test]
    fn coloured_icons_follow_the_toolbox_groups_and_can_be_off() {
        let plain = Tokens::icon();
        set_colored(false);
        assert_eq!(tool_color(Tool::Pick, plain), plain);
        set_colored(true);
        assert_ne!(tool_color(Tool::Pick, plain), plain);
        // Each group keeps its colour: the Variable Outline button, under
        // the brush tools, shares theirs; the groups after it keep the
        // hues they had.
        assert_eq!(
            tool_color(Tool::VariableOutline, plain),
            tool_color(Tool::BrushStrokes, plain)
        );
        assert_ne!(
            tool_color(Tool::VariableOutline, plain),
            tool_color(Tool::Rectangle, plain)
        );
        assert_eq!(
            tool_color(Tool::Rectangle, plain),
            tool_color(Tool::Polygon, plain)
        );
        assert_ne!(
            tool_color(Tool::Text, plain),
            tool_color(Tool::Polygon, plain)
        );
        assert_ne!(
            tool_color(Tool::InteractiveFill, plain),
            tool_color(Tool::OutlinePen, plain)
        );
        set_colored(false);
    }
}
