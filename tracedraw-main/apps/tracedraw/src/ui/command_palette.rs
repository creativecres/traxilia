//! TRAXELIA Command Palette (`Ctrl+Shift+P`):
//! Instant typo-tolerant command launcher for tools, tracing, Pathfinder,
//! CutContour, dockers, view zoom and document actions.

use crate::app::{App, DockerTab};
use crate::ops::Shaping;
use crate::tools::Tool;
use crate::trace::Preset;
use egui::{Align2, Color32, Context, CornerRadius, Frame, Key, Margin, Order, RichText, Stroke};

#[derive(Debug, Clone, Default)]
pub struct CommandPaletteState {
    pub open: bool,
    pub query: String,
    pub selected: usize,
    pub focus_input: bool,
}

impl CommandPaletteState {
    pub fn open(&mut self) {
        self.open = true;
        self.query.clear();
        self.selected = 0;
        self.focus_input = true;
    }

    pub fn close(&mut self) {
        self.open = false;
        self.focus_input = false;
    }
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum PaletteAction {
    // Trazado IA & Corte
    OpenSmartTrace,
    RepeatLastTrace,
    CreateCutContour,
    CreateCutContourOffset,
    EditBitmapExternal,
    // Herramientas
    SelectTool(Tool),
    // Objeto & Pathfinder
    Shaping(Shaping),
    Group,
    Ungroup,
    ConvertToCurves,
    BreakApart,
    // Vista
    ZoomPage,
    ZoomSelection,
    ZoomFit,
    ZoomIn,
    ZoomOut,
    // Paneles
    OpenDocker(DockerTab),
    // Archivo y Edición
    NewDocument,
    Undo,
    Redo,
    Print,
    EditFill,
}

#[derive(Debug, Clone, Copy)]
pub struct PaletteEntry {
    pub title: &'static str,
    pub category: &'static str,
    pub shortcut: &'static str,
    pub keywords: &'static str,
    pub action: PaletteAction,
}

pub const ENTRIES: &[PaletteEntry] = &[
    // Trazado IA & Corte
    PaletteEntry {
        title: "Vectorizar Bitmap (TRAXELIA Smart Trace)",
        category: "Trazado IA",
        shortcut: "",
        keywords: "trace vectorizar bitmap imagen logo smart analysis optimizer vtracer",
        action: PaletteAction::OpenSmartTrace,
    },
    PaletteEntry {
        title: "Repetir Último Trazado (1 clic)",
        category: "Trazado IA",
        shortcut: "",
        keywords: "repeat last trace repetir ultimo trazado vectorizar rapido",
        action: PaletteAction::RepeatLastTrace,
    },
    PaletteEntry {
        title: "CutContour Exacto 0 mm (Contorno de Corte)",
        category: "Trazado IA",
        shortcut: "",
        keywords: "cutcontour cut contour contorno corte exacto vinilo dtf laser boundary troquel",
        action: PaletteAction::CreateCutContour,
    },
    PaletteEntry {
        title: "Contorno de Corte Sticker / DTF (+2 mm Offset)",
        category: "Trazado IA",
        shortcut: "",
        keywords: "sticker dtf offset sangrado margen +2mm contorno corte cutcontour",
        action: PaletteAction::CreateCutContourOffset,
    },
    PaletteEntry {
        title: "Editar Mapa de Bits en Editor Externo (Desktop)",
        category: "Trazado IA",
        shortcut: "",
        keywords: "edit bitmap editar mapa de bits externo photoshop gimp desktop",
        action: PaletteAction::EditBitmapExternal,
    },
    // Pathfinder & Objeto
    PaletteEntry {
        title: "Soldar (Weld)",
        category: "Objeto",
        shortcut: "",
        keywords: "weld soldar unir combinar pathfinder boolean",
        action: PaletteAction::Shaping(Shaping::Weld),
    },
    PaletteEntry {
        title: "Recortar (Trim)",
        category: "Objeto",
        shortcut: "",
        keywords: "trim recortar cortar restar pathfinder boolean",
        action: PaletteAction::Shaping(Shaping::Trim),
    },
    PaletteEntry {
        title: "Intersecar (Intersect)",
        category: "Objeto",
        shortcut: "",
        keywords: "intersect intersecar interseccion pathfinder boolean",
        action: PaletteAction::Shaping(Shaping::Intersect),
    },
    PaletteEntry {
        title: "Excluir (XOR)",
        category: "Objeto",
        shortcut: "",
        keywords: "exclude xor excluir pathfinder boolean",
        action: PaletteAction::Shaping(Shaping::Exclude),
    },
    PaletteEntry {
        title: "Simplificar (Simplify)",
        category: "Objeto",
        shortcut: "",
        keywords: "simplify simplificar pathfinder boolean",
        action: PaletteAction::Shaping(Shaping::Simplify),
    },
    PaletteEntry {
        title: "Crear Contorno Exterior (Boundary)",
        category: "Objeto",
        shortcut: "",
        keywords: "boundary contorno exterior silueta pathfinder",
        action: PaletteAction::Shaping(Shaping::Boundary),
    },
    PaletteEntry {
        title: "Agrupar Selección (Group)",
        category: "Objeto",
        shortcut: "Ctrl+G",
        keywords: "group agrupar grupo",
        action: PaletteAction::Group,
    },
    PaletteEntry {
        title: "Desagrupar Selección (Ungroup)",
        category: "Objeto",
        shortcut: "Ctrl+U",
        keywords: "ungroup desagrupar separar grupo",
        action: PaletteAction::Ungroup,
    },
    PaletteEntry {
        title: "Convertir a Curvas (Convert to Curves)",
        category: "Objeto",
        shortcut: "Ctrl+Q",
        keywords: "convert curves convertir curvas trazado texto nodos",
        action: PaletteAction::ConvertToCurves,
    },
    PaletteEntry {
        title: "Separar (Break Apart)",
        category: "Objeto",
        shortcut: "Ctrl+K",
        keywords: "break apart separar descomponer subpaths",
        action: PaletteAction::BreakApart,
    },
    // Herramientas
    PaletteEntry {
        title: "Herramienta Selección (Pick)",
        category: "Herramientas",
        shortcut: "Espacio",
        keywords: "pick seleccion flecha mover rotar",
        action: PaletteAction::SelectTool(Tool::Pick),
    },
    PaletteEntry {
        title: "Herramienta Forma / Nodos (Shape)",
        category: "Herramientas",
        shortcut: "F10",
        keywords: "shape forma nodos editar curvas bezier manejadores",
        action: PaletteAction::SelectTool(Tool::Shape),
    },
    PaletteEntry {
        title: "Herramienta Texto (Text)",
        category: "Herramientas",
        shortcut: "F8",
        keywords: "text texto tipografia fuente letra",
        action: PaletteAction::SelectTool(Tool::Text),
    },
    PaletteEntry {
        title: "Herramienta Rectángulo (Rectangle)",
        category: "Herramientas",
        shortcut: "F6",
        keywords: "rectangle rectangulo cuadrado caja",
        action: PaletteAction::SelectTool(Tool::Rectangle),
    },
    PaletteEntry {
        title: "Herramienta Elipse / Círculo (Ellipse)",
        category: "Herramientas",
        shortcut: "F7",
        keywords: "ellipse elipse circulo ovalo",
        action: PaletteAction::SelectTool(Tool::Ellipse),
    },
    PaletteEntry {
        title: "Herramienta Polígono (Polygon)",
        category: "Herramientas",
        shortcut: "Y",
        keywords: "polygon poligono estrella hexagono",
        action: PaletteAction::SelectTool(Tool::Polygon),
    },
    PaletteEntry {
        title: "Herramienta Pluma (Pen)",
        category: "Herramientas",
        shortcut: "",
        keywords: "pen pluma dibujar bezier vector",
        action: PaletteAction::SelectTool(Tool::Pen),
    },
    PaletteEntry {
        title: "Herramienta Bézier",
        category: "Herramientas",
        shortcut: "",
        keywords: "bezier curva vector trazado",
        action: PaletteAction::SelectTool(Tool::Bezier),
    },
    PaletteEntry {
        title: "Herramienta Mano Alzada (Freehand)",
        category: "Herramientas",
        shortcut: "F5",
        keywords: "freehand mano alzada lapiz dibujar",
        action: PaletteAction::SelectTool(Tool::Freehand),
    },
    PaletteEntry {
        title: "Herramienta Relleno Inteligente (Smart Fill)",
        category: "Herramientas",
        shortcut: "",
        keywords: "smart fill area relleno inteligente pintar region",
        action: PaletteAction::SelectTool(Tool::AreaFill),
    },
    PaletteEntry {
        title: "Herramienta Cuentagotas de Color (Eyedropper)",
        category: "Herramientas",
        shortcut: "",
        keywords: "eyedropper cuentagotas color muestra",
        action: PaletteAction::SelectTool(Tool::ColorEyedropper),
    },
    PaletteEntry {
        title: "Herramienta Recortar (Crop)",
        category: "Herramientas",
        shortcut: "",
        keywords: "crop recortar cortar lienzo",
        action: PaletteAction::SelectTool(Tool::Crop),
    },
    // Paneles
    PaletteEntry {
        title: "Panel: Transformaciones (Posición, Rotación, Escala)",
        category: "Paneles",
        shortcut: "",
        keywords: "transformaciones transform rotar escalar espejo copias posicion",
        action: PaletteAction::OpenDocker(DockerTab::Transformations),
    },
    PaletteEntry {
        title: "Panel: Alinear y Distribuir",
        category: "Paneles",
        shortcut: "",
        keywords: "align distribute alinear distribuir centrar",
        action: PaletteAction::OpenDocker(DockerTab::AlignDistribute),
    },
    PaletteEntry {
        title: "Panel: Objetos y Capas",
        category: "Paneles",
        shortcut: "",
        keywords: "objects layers objetos capas orden jerarquia",
        action: PaletteAction::OpenDocker(DockerTab::Objects),
    },
    PaletteEntry {
        title: "Panel: Propiedades de Texto",
        category: "Paneles",
        shortcut: "",
        keywords: "text texto alineacion vertical fuente parrafo",
        action: PaletteAction::OpenDocker(DockerTab::Text),
    },
    PaletteEntry {
        title: "Panel: Color y Paletas",
        category: "Paneles",
        shortcut: "",
        keywords: "color cmyk rgb hex paleta",
        action: PaletteAction::OpenDocker(DockerTab::Color),
    },
    PaletteEntry {
        title: "Panel: Símbolos y Patrones",
        category: "Paneles",
        shortcut: "",
        keywords: "symbols simbolos patrones adn",
        action: PaletteAction::OpenDocker(DockerTab::Symbols),
    },
    PaletteEntry {
        title: "Panel: Dar Forma (Shaping)",
        category: "Paneles",
        shortcut: "",
        keywords: "shaping dar forma booleanos pathfinder",
        action: PaletteAction::OpenDocker(DockerTab::Shaping),
    },
    // Vista & Zoom
    PaletteEntry {
        title: "Zoom a la Página",
        category: "Vista",
        shortcut: "Mayús+F4",
        keywords: "zoom page pagina ajustar vista",
        action: PaletteAction::ZoomPage,
    },
    PaletteEntry {
        title: "Zoom a la Selección",
        category: "Vista",
        shortcut: "Mayús+F2",
        keywords: "zoom selection seleccion enfocar",
        action: PaletteAction::ZoomSelection,
    },
    PaletteEntry {
        title: "Zoom a Todos los Objetos",
        category: "Vista",
        shortcut: "F4",
        keywords: "zoom fit todo objetos encajar",
        action: PaletteAction::ZoomFit,
    },
    PaletteEntry {
        title: "Acercar Zoom",
        category: "Vista",
        shortcut: "F2",
        keywords: "zoom in acercar lupa",
        action: PaletteAction::ZoomIn,
    },
    PaletteEntry {
        title: "Alejar Zoom",
        category: "Vista",
        shortcut: "F3",
        keywords: "zoom out alejar lupa",
        action: PaletteAction::ZoomOut,
    },
    // Archivo & Edición
    PaletteEntry {
        title: "Nuevo Documento",
        category: "Archivo",
        shortcut: "Ctrl+N",
        keywords: "new document nuevo documento crear",
        action: PaletteAction::NewDocument,
    },
    PaletteEntry {
        title: "Editar Relleno (Edit Fill)",
        category: "Edición",
        shortcut: "F11",
        keywords: "edit fill editar relleno degradado color",
        action: PaletteAction::EditFill,
    },
    PaletteEntry {
        title: "Deshacer (Undo)",
        category: "Edición",
        shortcut: "Ctrl+Z",
        keywords: "undo deshacer atras",
        action: PaletteAction::Undo,
    },
    PaletteEntry {
        title: "Rehacer (Redo)",
        category: "Edición",
        shortcut: "Ctrl+Shift+Z",
        keywords: "redo rehacer adelante",
        action: PaletteAction::Redo,
    },
    PaletteEntry {
        title: "Imprimir Documento (Print)",
        category: "Archivo",
        shortcut: "Ctrl+P",
        keywords: "print imprimir pdf",
        action: PaletteAction::Print,
    },
];

/// Typo-tolerant fuzzy score (higher is better; `None` means no match).
pub fn fuzzy_score(query: &str, entry: &PaletteEntry) -> Option<i32> {
    let q = normalize(query);
    if q.is_empty() {
        return Some(100);
    }
    let hay = normalize(&format!("{} {} {}", entry.title, entry.category, entry.keywords));
    let mut total = 0i32;

    for token in q.split_whitespace() {
        if let Some(pos) = hay.find(token) {
            // Direct substring match — big boost if at start of title/word.
            let word_start = pos == 0 || hay.as_bytes().get(pos.saturating_sub(1)) == Some(&b' ');
            total += if word_start { 120 } else { 85 };
            total -= (pos as i32).min(40);
        } else if let Some(sub) = subsequence_score(token, &hay) {
            total += sub;
        } else if token.len() >= 4 && has_near_word(token, &hay) {
            // Typo-tolerant fallback (Damerau-Levenshtein distance <= 1).
            total += 45;
        } else {
            return None;
        }
    }
    Some(total)
}

fn normalize(s: &str) -> String {
    s.chars()
        .map(|c| match c.to_ascii_lowercase() {
            'á' | 'à' | 'ä' | 'â' => 'a',
            'é' | 'è' | 'ë' | 'ê' => 'e',
            'í' | 'ì' | 'ï' | 'î' => 'i',
            'ó' | 'ò' | 'ö' | 'ô' => 'o',
            'ú' | 'ù' | 'ü' | 'û' => 'u',
            'ñ' => 'n',
            other => other,
        })
        .collect()
}

fn subsequence_score(needle: &str, hay: &str) -> Option<i32> {
    let mut score = 60i32;
    let mut hay_iter = hay.chars().enumerate();
    let mut prev_idx: Option<usize> = None;
    for nc in needle.chars() {
        let mut found = None;
        for (idx, hc) in hay_iter.by_ref() {
            if hc == nc {
                found = Some(idx);
                break;
            }
        }
        let idx = found?;
        if let Some(p) = prev_idx {
            let gap = idx.saturating_sub(p + 1) as i32;
            score -= gap.min(8);
        }
        prev_idx = Some(idx);
    }
    Some(score.max(10))
}

fn has_near_word(token: &str, hay: &str) -> bool {
    let t: Vec<char> = token.chars().collect();
    hay.split(|c: char| !c.is_alphanumeric())
        .filter(|w| w.len() >= 3)
        .any(|w| {
            let wc: Vec<char> = w.chars().collect();
            damerau_levenshtein_le_1(&t, &wc)
        })
}

fn damerau_levenshtein_le_1(a: &[char], b: &[char]) -> bool {
    let la = a.len();
    let lb = b.len();
    if la.abs_diff(lb) > 1 {
        return false;
    }
    let mut i = 0;
    while i < la && i < lb && a[i] == b[i] {
        i += 1;
    }
    if i == la && i == lb {
        return true;
    }
    if la == lb {
        // Substitution or adjacent transposition.
        if a[i + 1..] == b[i + 1..] {
            return true;
        }
        if i + 1 < la && a[i] == b[i + 1] && a[i + 1] == b[i] && a[i + 2..] == b[i + 2..] {
            return true;
        }
        return false;
    }
    if la > lb {
        a[i + 1..] == b[i..]
    } else {
        a[i..] == b[i + 1..]
    }
}

pub fn filtered_entries(query: &str) -> Vec<&'static PaletteEntry> {
    let mut scored: Vec<(i32, usize, &'static PaletteEntry)> = ENTRIES
        .iter()
        .enumerate()
        .filter_map(|(idx, e)| fuzzy_score(query, e).map(|s| (s, idx, e)))
        .collect();
    scored.sort_by(|a, b| b.0.cmp(&a.0).then_with(|| a.1.cmp(&b.1)));
    scored.into_iter().take(12).map(|(_, _, e)| e).collect()
}

pub fn execute_action(app: &mut App, action: PaletteAction) {
    match action {
        PaletteAction::OpenSmartTrace => app.open_trace(Preset::Logo),
        PaletteAction::RepeatLastTrace => {
            if app.last_trace.is_some() {
                app.repeat_last_trace();
            } else {
                app.open_trace(Preset::Logo);
            }
        }
        PaletteAction::CreateCutContour => app.create_cut_contour(),
        PaletteAction::CreateCutContourOffset => app.create_cut_contour_with_offset(2.0),
        PaletteAction::EditBitmapExternal => app.edit_selected_bitmap_external(),
        PaletteAction::SelectTool(tool) => app.set_tool(tool),
        PaletteAction::Shaping(op) => app.shaping(op),
        PaletteAction::Group => app.group_selection(),
        PaletteAction::Ungroup => app.ungroup_selection(),
        PaletteAction::ConvertToCurves => app.convert_to_curves(),
        PaletteAction::BreakApart => app.break_apart(),
        PaletteAction::ZoomPage => app.zoom_to_page(),
        PaletteAction::ZoomSelection => app.zoom_to_selection(),
        PaletteAction::ZoomFit => app.zoom_to_fit(),
        PaletteAction::ZoomIn => app.zoom_step(true),
        PaletteAction::ZoomOut => app.zoom_step(false),
        PaletteAction::OpenDocker(tab) => {
            app.show_dockers = true;
            app.docker_tab = tab;
        }
        PaletteAction::NewDocument => app.new_document(),
        PaletteAction::Undo => app.undo(),
        PaletteAction::Redo => app.redo(),
        PaletteAction::Print => app.print(),
        PaletteAction::EditFill => app.open_edit_fill(),
    }
}

pub fn show(app: &mut App, ctx: &Context) {
    if !app.command_palette.open {
        return;
    }

    let mut close_now = false;
    let mut run_action: Option<PaletteAction> = None;

    if ctx.input(|i| i.key_pressed(Key::Escape)) {
        close_now = true;
    }

    let matches = filtered_entries(&app.command_palette.query);
    if app.command_palette.selected >= matches.len() {
        app.command_palette.selected = 0;
    }

    if !matches.is_empty() {
        if ctx.input(|i| i.key_pressed(Key::ArrowDown)) {
            app.command_palette.selected = (app.command_palette.selected + 1) % matches.len();
        } else if ctx.input(|i| i.key_pressed(Key::ArrowUp)) {
            app.command_palette.selected = app
                .command_palette
                .selected
                .checked_sub(1)
                .unwrap_or(matches.len() - 1);
        } else if ctx.input(|i| i.key_pressed(Key::Enter)) {
            run_action = Some(matches[app.command_palette.selected].action);
            close_now = true;
        }
    }

    let bg = Color32::from_rgb(8, 11, 37);
    let border = Color32::from_rgba_unmultiplied(0, 214, 230, 140);
    let accent = Color32::from_rgb(0, 214, 230);
    let row_sel = Color32::from_rgba_unmultiplied(0, 214, 230, 42);
    let row_hover = Color32::from_rgba_unmultiplied(168, 85, 247, 30);

    egui::Area::new(egui::Id::new("traxelia_command_palette"))
        .order(Order::Foreground)
        .anchor(Align2::CENTER_TOP, [0.0, 68.0])
        .show(ctx, |ui| {
            Frame::NONE
                .fill(bg)
                .stroke(Stroke::new(1.2, border))
                .corner_radius(CornerRadius::same(12))
                .inner_margin(Margin::same(12))
                .show(ui, |ui| {
                    ui.set_width(520.0);

                    ui.horizontal(|ui| {
                        ui.label(
                            RichText::new("TRAXELIA · Command Palette")
                                .size(11.5)
                                .strong()
                                .color(accent),
                        );
                        ui.with_layout(egui::Layout::right_to_left(egui::Align::Center), |ui| {
                            ui.label(
                                RichText::new("↑↓ navegar · Enter ejecutar · Esc cerrar")
                                    .size(10.5)
                                    .color(Color32::from_rgb(148, 163, 184)),
                            );
                        });
                    });

                    ui.add_space(6.0);

                    let resp = ui.add_sized(
                        [520.0, 30.0],
                        egui::TextEdit::singleline(&mut app.command_palette.query)
                            .hint_text("Escribe un comando, herramienta o acción (ej. soldar, cutcontour, nodos, trace)..."),
                    );
                    if app.command_palette.focus_input {
                        resp.request_focus();
                        app.command_palette.focus_input = false;
                    }
                    if resp.changed() {
                        app.command_palette.selected = 0;
                    }

                    ui.add_space(8.0);
                    ui.separator();
                    ui.add_space(4.0);

                    if matches.is_empty() {
                        ui.label(
                            RichText::new("Sin coincidencias. Prueba con: soldar, cutcontour, trace, nodos, texto, zoom...")
                                .size(12.0)
                                .color(Color32::from_rgb(148, 163, 184)),
                        );
                    } else {
                        for (idx, entry) in matches.iter().enumerate() {
                            let is_sel = idx == app.command_palette.selected;
                            let row_frame = Frame::NONE
                                .fill(if is_sel { row_sel } else { Color32::TRANSPARENT })
                                .corner_radius(CornerRadius::same(7))
                                .inner_margin(Margin::symmetric(8, 6));

                            let row_resp = row_frame
                                .show(ui, |ui| {
                                    ui.set_width(504.0);
                                    ui.horizontal(|ui| {
                                        ui.label(
                                            RichText::new(entry.category)
                                                .size(10.0)
                                                .strong()
                                                .color(Color32::from_rgb(255, 62, 199)),
                                        );
                                        ui.add_space(4.0);
                                        ui.label(
                                            RichText::new(entry.title)
                                                .size(12.5)
                                                .strong()
                                                .color(Color32::WHITE),
                                        );
                                        if !entry.shortcut.is_empty() {
                                            ui.with_layout(
                                                egui::Layout::right_to_left(egui::Align::Center),
                                                |ui| {
                                                    ui.label(
                                                        RichText::new(entry.shortcut)
                                                            .size(10.5)
                                                            .monospace()
                                                            .color(accent),
                                                    );
                                                },
                                            );
                                        }
                                    });
                                })
                                .response
                                .interact(egui::Sense::click());

                            if row_resp.hovered() {
                                ui.painter().rect_filled(row_resp.rect, 7.0, row_hover);
                                app.command_palette.selected = idx;
                            }
                            if row_resp.clicked() {
                                run_action = Some(entry.action);
                                close_now = true;
                            }
                        }
                    }
                });
        });

    if close_now {
        app.command_palette.close();
    }
    if let Some(action) = run_action {
        execute_action(app, action);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn exact_and_bilingual_queries_match_top_entry() {
        let m = filtered_entries("cutcontour");
        assert!(!m.is_empty());
        assert_eq!(m[0].action, PaletteAction::CreateCutContour);

        let weld_es = filtered_entries("soldar");
        assert_eq!(weld_es[0].action, PaletteAction::Shaping(Shaping::Weld));

        let weld_en = filtered_entries("weld");
        assert_eq!(weld_en[0].action, PaletteAction::Shaping(Shaping::Weld));
    }

    #[test]
    fn typo_tolerant_search_recovers_transpositions_and_typos() {
        // Adjacent transposition: "soladr" -> "soldar"
        let m = filtered_entries("soladr");
        assert!(m.iter().any(|e| e.action == PaletteAction::Shaping(Shaping::Weld)));

        // Missing char: "cutcontor" -> "cutcontour"
        let c = filtered_entries("cutcontor");
        assert!(c.iter().any(|e| e.action == PaletteAction::CreateCutContour));
    }
}
