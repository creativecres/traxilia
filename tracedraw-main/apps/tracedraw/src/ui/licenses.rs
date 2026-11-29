//! Help > Licenses and credits: the open-source projects TRAXELIA is
//! built on, each with what it does for the product and the license it is
//! used under. The dialog keeps the copyright notices those licenses ask
//! for; the shipped page (`licenses/` next to the web build) carries the
//! full license texts and the per-asset list (the engine's
//! ATTRIBUTION.md).

use crate::app::App;
use crate::i18n::tr;
use crate::theme::Tokens;
use egui::{Color32, Context, RichText, Sense, Ui, Vec2};

/// One credited project: name, what TRAXELIA uses it for, its license and
/// an optional link.
struct Credit {
    name: &'static str,
    what: &'static str,
    license: &'static str,
    link: &'static str,
}

const fn c(name: &'static str, what: &'static str, license: &'static str, link: &'static str) -> Credit {
    Credit { name, what, license, link }
}

/// The engine TRAXELIA is built on, credited first and on its own: it is
/// the program's base, not a dependency among others.
const ENGINE: Credit = c(
    "TraceDraw",
    "the open-source vector-editing engine TRAXELIA is built on",
    "MIT OR Apache-2.0",
    "https://github.com/tracedraw/tracedraw",
);

const ENGINE_COPYRIGHT: &str = "Copyright © 2026 TraceDraw members and contributors";

const SECTIONS: &[(&str, &[Credit])] = &[
    (
        "Interface and graphics",
        &[
            c("egui / eframe", "interface and application framework", "MIT OR Apache-2.0", "https://github.com/emilk/egui"),
            c("wgpu, glow, winit", "GPU rendering and windowing", "MIT OR Apache-2.0", "https://github.com/gfx-rs/wgpu"),
            c("tiny-skia, peniko, vello", "2D rasterization", "BSD-3-Clause OR MIT/Apache-2.0", "https://github.com/linebender"),
        ],
    ),
    (
        "Text and fonts",
        &[
            c("rustybuzz, harfrust, skrifa, fontations, fontdb", "text shaping and font handling", "MIT", "https://github.com/harfbuzz"),
            c("unicode-bidi, icu4x", "bidirectional text and locale data", "Unicode-DFS-2016", "https://github.com/unicode-org"),
        ],
    ),
    (
        "Document formats",
        &[
            c("lopdf", "PDF reading and writing", "MIT", "https://github.com/J-F-Liu/lopdf"),
            c("usvg, resvg, roxmltree, svgtypes", "SVG parsing and rasterization", "MPL-2.0 OR MIT/Apache-2.0", "https://github.com/linebender"),
            c("zip, cfb", "ZIP archives and compound files", "MIT OR Apache-2.0", ""),
        ],
    ),
    (
        "Bitmaps",
        &[
            c("image, png, zune-jpeg, gif, tiff, image-webp", "bitmap codecs", "MIT OR Apache-2.0", "https://github.com/image-rs"),
            c("rqrr", "QR code reading", "MIT OR Apache-2.0", "https://github.com/WanzenBug/rqrr"),
        ],
    ),
    (
        "Platform and web",
        &[
            c("wasm-bindgen, js-sys, web-sys", "Rust to WebAssembly bindings", "MIT OR Apache-2.0", "https://github.com/wasm-bindgen"),
            c("rfd", "file dialogs", "MIT", "https://github.com/PolyMeilex/rfd"),
            c("serde, serde_json, toml", "data serialization", "MIT OR Apache-2.0", "https://github.com/serde-rs"),
        ],
    ),
    (
        "Scripting",
        &[
            c("Boa", "JavaScript engine behind the macro system", "MIT OR Unlicense", "https://github.com/boa-dev/boa"),
        ],
    ),
    (
        "Bundled fonts",
        &[
            c("Liberation, Noto, Selawik, TeX Gyre", "interface and document fonts", "SIL Open Font License 1.1", ""),
            c("Phosphor Icons", "toolbox, toolbar and menu icons", "MIT", "https://phosphoricons.com"),
            c("DejaVu", "document fonts", "Bitstream Vera license", ""),
        ],
    ),
    (
        "Dictionaries",
        &[
            c("wooorm/dictionaries", "Hunspell spelling lists, fetched on demand", "per-language licenses, stored next to each download", "https://github.com/wooorm/dictionaries"),
        ],
    ),
];

fn heading(ui: &mut Ui, text: &str) {
    ui.add_space(10.0);
    ui.label(
        RichText::new(text)
            .size(13.0)
            .strong()
            .color(Tokens::text()),
    );
}

fn credit(ui: &mut Ui, app: &mut App, cr: &Credit) {
    ui.horizontal_wrapped(|ui| {
        ui.spacing_mut().item_spacing.x = 4.0;
        ui.label(RichText::new(cr.name).strong());
        ui.label(
            RichText::new(format!("- {}", cr.what))
            .color(Tokens::text_dim()),
        );
    });
    ui.horizontal_wrapped(|ui| {
        ui.spacing_mut().item_spacing.x = 4.0;
        ui.label(
            RichText::new(cr.license)
                .size(11.5)
                .color(Tokens::text_dim()),
        );
        if !cr.link.is_empty() && ui.link(cr.link).clicked() {
            app.open_url(cr.link);
        }
    });
    ui.add_space(4.0);
}

/// Draw the licenses and credits box; sets `close` when it should close.
pub fn licenses_dialog(app: &mut App, ctx: &Context, close: &mut bool) {
    crate::ui::chrome::window(tr("dialog.licenses")).show(ctx, |ui| {
        ui.set_width(520.0);
        egui::ScrollArea::vertical()
            .max_height(460.0)
            .auto_shrink([false, false])
            .show(ui, |ui| {
                ui.add(
                    egui::Label::new(
                        RichText::new(tr("dialog.licenses_intro"))
                            .size(13.0)
                            .line_height(Some(19.0)),
                    )
                    .wrap(),
                );

                heading(ui, "Engine");
                credit(ui, app, &ENGINE);
                ui.label(
                    RichText::new(ENGINE_COPYRIGHT)
                        .size(11.5)
                        .color(Tokens::text_dim()),
                );

                for (section, credits) in SECTIONS {
                    heading(ui, section);
                    for cr in *credits {
                        credit(ui, app, cr);
                    }
                }

                ui.add_space(12.0);
                let (line, _) =
                    ui.allocate_exact_size(Vec2::new(ui.available_width(), 1.0), Sense::hover());
                ui.painter().hline(
                    line.x_range(),
                    line.center().y,
                    egui::Stroke::new(1.0, Color32::from_gray(0xD6)),
                );
                ui.add_space(10.0);
                ui.add(
                    egui::Label::new(
                        RichText::new(tr("dialog.licenses_thanks"))
                            .size(12.5)
                            .line_height(Some(18.0)),
                    )
                    .wrap(),
                );
                ui.add_space(4.0);
                // The full license texts and the per-asset list ship next
                // to the web build.
                if ui.link(tr("dialog.licenses_full")).clicked() {
                    app.open_url("licenses/index.html");
                }
            });
        if crate::ui::chrome::button_row(ui, &[&tr("dialog.close")], false).is_some() {
            *close = true;
        }
    });
}
