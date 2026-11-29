//! Pictures for the rows of the File, Edit, Layout, Object, Effects,
//! Table, Tools and Help menus, drawn on a 16 by 16 grid in the icon
//! colour with a few accents (a red cross, a green plus, a blue mark).

use egui::{Color32, Painter, Rect};

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Glyph {
    // Help
    Help,
    Video,
    QuickStart,
    UserGuide,
    WhatsNew,
    Updates,
    MessageSettings,
    Community,
    Info,
    // File
    SaveAs,
    CloseDoc,
    CloseAllDocs,
    Revert,
    PrintPreview,
    Preflight,
    DocProperties,
    Exit,
    Mail,
    Acquire,
    FromTemplate,
    // Edit
    Delete,
    Duplicate,
    Clone,
    SelectAll,
    Find,
    StepRepeat,
    CopyProperties,
    PasteSpecial,
    Repeat,
    // Layout
    PageInsert,
    PageInsertAfter,
    PageInsertBefore,
    PageDelete,
    PageRename,
    PageGoto,
    PageDuplicate,
    PageOrientation,
    PageNumber,
    DocOptions,
    PageBackground,
    PageSize,
    // Object
    AlignLeft,
    AlignRight,
    AlignTop,
    AlignBottom,
    AlignCenterH,
    AlignCenterV,
    CenterPage,
    DistLeft,
    DistCenterH,
    DistSpaceH,
    DistRight,
    DistTop,
    DistCenterV,
    DistSpaceV,
    DistBottom,
    Forward,
    Backward,
    InFront,
    Behind,
    ReverseOrder,
    Hide,
    ShowAll,
    Unlock,
    UnlockAll,
    OutlineToObject,
    JoinCurves,
    Perspective,
    ClearTransform,
    Properties,
    ObjectsDocker,
    ClipInside,
    ClipExtract,
    ClipEdit,
    ClipFinish,
    Barcode,
    QrCode,
    Symmetry,
    Symbol,
    // Effects
    Blend,
    Contour,
    Extrude,
    Lens,
    Bevel,
    BrushStrokes,
    Mosaic,
    Flatten,
    // Table
    TableNew,
    TextToTable,
    TableToText,
    RowAbove,
    RowBelow,
    ColLeft,
    ColRight,
    DelRow,
    DelCol,
    DelTable,
    MergeCells,
    SplitCells,
    DistRows,
    DistCols,
    // Tools
    ColorManagement,
    FontManager,
    Ai,
    Clock,
    Script,
    Record,
    Grommet,
    SaveDefaults,
}

/// The picture of a menu row, by its key.
pub fn for_key(key: &str) -> Option<Glyph> {
    use Glyph::*;
    Some(match key {
        "menu.help.product_help" | "menu.help.help_topics" => Help,
        "menu.help.video_tutorials" => Video,
        "menu.help.quick_start_guide" => QuickStart,
        "menu.help.user_guide" => UserGuide,
        "menu.help.whats_new" => WhatsNew,
        "menu.help.updates" => Updates,
        "menu.help.message_settings" => MessageSettings,
        "menu.help.community" => Community,
        "menu.help.support" | "menu.help.about" => Info,
        "menu.file.save_as" | "menu.file.save_as_template" => SaveAs,
        "menu.file.close" => CloseDoc,
        "menu.file.close_all" => CloseAllDocs,
        "menu.file.revert" => Revert,
        "menu.file.print_preview" => PrintPreview,
        "menu.file.preflight" => Preflight,
        "menu.file.document_properties" => DocProperties,
        "menu.file.exit" => Exit,
        "menu.file.send_to_mail" => Mail,
        "menu.file.new_from_template" => FromTemplate,
        "menu.file.acquire_image" => Acquire,
        "menu.edit.delete" => Delete,
        "menu.edit.duplicate" => Duplicate,
        "menu.edit.clone" => Clone,
        "menu.edit.select_all_objects" => SelectAll,
        "menu.edit.find_and_replace" => Find,
        "menu.edit.step_and_repeat" => StepRepeat,
        "menu.edit.copy_properties_from" => CopyProperties,
        "menu.edit.paste_special" | "menu.edit.paste_in_view" => PasteSpecial,
        "menu.edit.repeat" => Repeat,
        "menu.layout.insert_page" => PageInsert,
        "menu.layout.delete_page" | "page_tab.delete" => PageDelete,
        "page_tab.insert_after" => PageInsertAfter,
        "page_tab.insert_before" => PageInsertBefore,
        "menu.layout.rename_page" => PageRename,
        "menu.layout.go_to_page" => PageGoto,
        "menu.layout.duplicate_page" => PageDuplicate,
        "menu.layout.switch_orientation" => PageOrientation,
        "menu.layout.page_number_settings" | "menu.object.insert_page_number" => PageNumber,
        "menu.layout.document_options" | "menu.layout.page_layout" => DocOptions,
        "menu.layout.page_background" => PageBackground,
        "menu.layout.page_size" => PageSize,
        "menu.object.align_left" | "menu.object.align_distribute" => AlignLeft,
        "menu.object.align_right" => AlignRight,
        "menu.object.align_top" => AlignTop,
        "menu.object.align_bottom" => AlignBottom,
        "menu.object.align_centers_h" => AlignCenterH,
        "menu.object.align_centers_v" => AlignCenterV,
        "menu.object.center_to_page" => CenterPage,
        "menu.object.distribute_left" => DistLeft,
        "menu.object.distribute_centers_h" => DistCenterH,
        "menu.object.distribute_spacing_h" => DistSpaceH,
        "menu.object.distribute_right" => DistRight,
        "menu.object.distribute_top" => DistTop,
        "menu.object.distribute_centers_v" => DistCenterV,
        "menu.object.distribute_spacing_v" => DistSpaceV,
        "menu.object.distribute_bottom" => DistBottom,
        "menu.object.forward_one" | "menu.object.order" => Forward,
        "menu.object.back_one" => Backward,
        "menu.object.in_front_of" => InFront,
        "menu.object.behind" => Behind,
        "menu.object.reverse_order" => ReverseOrder,
        "menu.object.hide_object" | "menu.object.hide" => Hide,
        "menu.object.show_all" => ShowAll,
        "menu.object.unlock_object" => Unlock,
        "menu.object.unlock_all" => UnlockAll,
        "menu.object.convert_outline_to_object" => OutlineToObject,
        "menu.object.join_curves" => JoinCurves,
        "menu.object.add_perspective" => Perspective,
        "menu.object.clear_transformations" => ClearTransform,
        "menu.object.properties" => Properties,
        "menu.object.objects" => ObjectsDocker,
        "menu.object.clip_frame_place_inside" | "menu.object.clip_frame" => ClipInside,
        "menu.object.clip_frame_extract" => ClipExtract,
        "menu.object.clip_frame_edit" => ClipEdit,
        "menu.object.clip_frame_finish" => ClipFinish,
        "menu.object.insert_barcode" | "menu.object.insert" => Barcode,
        "menu.object.insert_qr" => QrCode,
        "menu.object.symmetry_create" | "menu.object.symmetry_edit" | "menu.object.symmetry" => {
            Symmetry
        }
        "menu.object.symbol_new"
        | "menu.object.symbol_manager"
        | "menu.object.create_symbol"
        | "menu.object.symbol" => Symbol,
        "menu.effects.blend" => Blend,
        "menu.effects.contour" => Contour,
        "menu.effects.extrude" => Extrude,
        "menu.effects.lens" => Lens,
        "menu.effects.bevel" => Bevel,
        "menu.effects.brush_strokes" => BrushStrokes,
        "menu.effects.picture_mosaic" | "menu.effects.vector_mosaic" => Mosaic,
        "menu.effects.flatten" => Flatten,
        "menu.table.create_new_table" | "menu.object.create_table" => TableNew,
        "menu.table.convert_text_to_table" => TextToTable,
        "menu.table.convert_table_to_text" => TableToText,
        "menu.table.insert_row_above" => RowAbove,
        "menu.table.insert_row_below" => RowBelow,
        "menu.table.insert_column_left" => ColLeft,
        "menu.table.insert_column_right" => ColRight,
        "menu.table.delete_row" => DelRow,
        "menu.table.delete_column" => DelCol,
        "menu.table.delete_table" => DelTable,
        "menu.table.merge_cells" => MergeCells,
        "menu.table.unmerge_cells"
        | "menu.table.split_into_rows"
        | "menu.table.split_into_columns" => SplitCells,
        "menu.table.distribute_rows" => DistRows,
        "menu.table.distribute_columns" => DistCols,
        "menu.tools.color_management" => ColorManagement,
        "menu.tools.font_manager" => FontManager,
        "menu.tools.ai_drawing" | "menu.object.ai_draw_words" => Ai,
        "menu.tools.ai_generate"
        | "menu.tools.options_ai"
        | "menu.bitmaps.remove_background"
        | "context.ai_remix"
        | "menu.object.ai_generate"
        | "menu.object.ai_create_image"
        | "menu.object.ai_remix_image"
        | "menu.object.ai_create_vector" => Ai,
        "menu.tools.time_tracker" => Clock,
        "menu.tools.scripts_run" | "menu.tools.scripts_docker" => Script,
        "menu.tools.scripts_record" => Record,
        "menu.tools.border_and_grommet" => Grommet,
        "menu.tools.save_settings_as_default" => SaveDefaults,
        _ => return None,
    })
}

pub fn draw(painter: &Painter, r: Rect, g: Glyph, color: Color32) {
    crate::ui::icons::draw_glyph(painter, r, glyph_code(g), color);
}

/// The Phosphor glyph of a menu row picture.
fn glyph_code(g: Glyph) -> char {
    match g {
        Glyph::Help => '\u{E3E8}', // question
        Glyph::Video => '\u{E740}', // video
        Glyph::QuickStart => '\u{E3D2}', // play-circle
        Glyph::UserGuide => '\u{E0E6}', // book-open
        Glyph::WhatsNew => '\u{E6A2}', // sparkle
        Glyph::Updates => '\u{E094}', // arrows-clockwise
        Glyph::MessageSettings => '\u{E214}', // envelope
        Glyph::Community => '\u{E4D6}', // users
        Glyph::Info => '\u{E2CE}', // info
        Glyph::SaveAs => '\u{EAF4}', // floppy-disk-back
        Glyph::CloseDoc => '\u{E23C}', // file-x
        Glyph::CloseAllDocs => '\u{E4FA}', // x-square
        Glyph::Revert => '\u{E038}', // arrow-counter-clockwise
        Glyph::PrintPreview => '\u{E238}', // file-magnifying-glass
        Glyph::Preflight => '\u{E184}', // check-circle
        Glyph::DocProperties => '\u{E23A}', // file-text
        Glyph::Exit => '\u{E42A}', // sign-out
        Glyph::Mail => '\u{E214}', // envelope
        Glyph::Acquire => '\u{E10E}', // camera
        Glyph::FromTemplate => '\u{E6D6}', // layout
        Glyph::Delete => '\u{E4A6}', // trash
        Glyph::Duplicate => '\u{E1CC}', // copy-simple
        Glyph::Clone => '\u{E1CA}', // copy
        Glyph::SelectAll => '\u{E746}', // selection-all
        Glyph::Find => '\u{E30C}', // magnifying-glass
        Glyph::StepRepeat => '\u{E3F6}', // repeat
        Glyph::CopyProperties => '\u{E198}', // clipboard-text
        Glyph::PasteSpecial => '\u{E196}', // clipboard
        Glyph::Repeat => '\u{E036}', // arrow-clockwise
        Glyph::PageInsert => '\u{E236}', // file-plus
        Glyph::PageInsertAfter => '\u{E232}', // file-arrow-down
        Glyph::PageInsertBefore => '\u{E61E}', // file-arrow-up
        Glyph::PageDelete => '\u{E234}', // file-minus
        Glyph::PageRename => '\u{E34C}', // note-pencil
        Glyph::PageGoto => '\u{E06C}', // arrow-right
        Glyph::PageDuplicate => '\u{E1CA}', // copy
        Glyph::PageOrientation => '\u{EDF2}', // device-rotate
        Glyph::PageNumber => '\u{E2A2}', // hash
        Glyph::DocOptions => '\u{E270}', // gear
        Glyph::PageBackground => '\u{E2CA}', // image
        Glyph::PageSize => '\u{ED6E}', // resize
        Glyph::AlignLeft => '\u{E50E}', // align-left
        Glyph::AlignRight => '\u{E510}', // align-right
        Glyph::AlignTop => '\u{E512}', // align-top
        Glyph::AlignBottom => '\u{E506}', // align-bottom
        Glyph::AlignCenterH => '\u{E50A}', // align-center-horizontal
        Glyph::AlignCenterV => '\u{E50C}', // align-center-vertical
        Glyph::CenterPage => '\u{E1CE}', // corners-in
        Glyph::DistLeft => '\u{E530}', // arrows-in-line-horizontal
        Glyph::DistCenterH => '\u{E0A0}', // arrows-left-right
        Glyph::DistSpaceH => '\u{E534}', // arrows-out-line-horizontal
        Glyph::DistRight => '\u{E064}', // arrow-line-right
        Glyph::DistTop => '\u{E532}', // arrows-in-line-vertical
        Glyph::DistCenterV => '\u{EB04}', // arrows-vertical
        Glyph::DistSpaceV => '\u{E536}', // arrows-out-line-vertical
        Glyph::DistBottom => '\u{E05C}', // arrow-line-down
        Glyph::Forward => '\u{E08E}', // arrow-up
        Glyph::Backward => '\u{E03E}', // arrow-down
        Glyph::InFront => '\u{E12C}', // caret-double-up
        Glyph::Behind => '\u{E126}', // caret-double-down
        Glyph::ReverseOrder => '\u{E098}', // arrows-down-up
        Glyph::Hide => '\u{E222}', // eye-closed
        Glyph::ShowAll => '\u{E220}', // eye
        Glyph::Unlock => '\u{E306}', // lock-open
        Glyph::UnlockAll => '\u{E2FE}', // lock-key
        Glyph::OutlineToObject => '\u{E6CE}', // bounding-box
        Glyph::JoinCurves => '\u{E2E2}', // link
        Glyph::Perspective => '\u{EBE6}', // perspective
        Glyph::ClearTransform => '\u{E096}', // arrows-counter-clockwise
        Glyph::Properties => '\u{E434}', // sliders-horizontal
        Glyph::ObjectsDocker => '\u{E466}', // stack
        Glyph::ClipInside => '\u{E87A}', // intersect-square
        Glyph::ClipExtract => '\u{E0A2}', // arrows-out
        Glyph::ClipEdit => '\u{E3AE}', // pencil
        Glyph::ClipFinish => '\u{E182}', // check
        Glyph::Barcode => '\u{E0B8}', // barcode
        Glyph::QrCode => '\u{E3E6}', // qr-code
        Glyph::Symmetry => '\u{EA6E}', // butterfly
        Glyph::Symbol => '\u{E0AA}', // asterisk
        Glyph::Blend => '\u{EB42}', // gradient
        Glyph::Contour => '\u{E192}', // circles-three
        Glyph::Extrude => '\u{E1DA}', // cube
        Glyph::Lens => '\u{E30C}', // magnifying-glass
        Glyph::Bevel => '\u{E1EC}', // diamond
        Glyph::BrushStrokes => '\u{E6F0}', // paint-brush
        Glyph::Mosaic => '\u{E8C4}', // checkerboard
        Glyph::Flatten => '\u{EDF4}', // stack-minus
        Glyph::TableNew => '\u{E476}', // table
        Glyph::TextToTable => '\u{E476}', // table
        Glyph::TableToText => '\u{E0A8}', // article
        Glyph::RowAbove => '\u{E066}', // arrow-line-up
        Glyph::RowBelow => '\u{E05C}', // arrow-line-down
        Glyph::ColLeft => '\u{E062}', // arrow-line-left
        Glyph::ColRight => '\u{E064}', // arrow-line-right
        Glyph::DelRow => '\u{E32A}', // minus
        Glyph::DelCol => '\u{E32A}', // minus
        Glyph::DelTable => '\u{E4A6}', // trash
        Glyph::MergeCells => '\u{E87E}', // unite
        Glyph::SplitCells => '\u{E1FA}', // divide
        Glyph::DistRows => '\u{EB04}', // arrows-vertical
        Glyph::DistCols => '\u{EB06}', // arrows-horizontal
        Glyph::ColorManagement => '\u{E5B8}', // swatches
        Glyph::FontManager => '\u{E6EE}', // text-aa
        Glyph::Ai => '\u{E74E}', // brain
        Glyph::Clock => '\u{E19A}', // clock
        Glyph::Script => '\u{E1BC}', // code
        Glyph::Record => '\u{E3EE}', // record
        Glyph::Grommet => '\u{EB08}', // radio-button
        Glyph::SaveDefaults => '\u{E248}', // floppy-disk
    }
}
