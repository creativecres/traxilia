/**
 * generate_master_iconography_matrix.cjs
 * Exhaustive analysis and correspondence generator for TraceDraw -> TRAXELIA Signature Icons 2.0
 */
const fs = require('fs');
const path = require('path');

const inventory = JSON.parse(fs.readFileSync(path.join(__dirname, 'tracedraw_icon_inventory.json'), 'utf8'));

// Classification of 18 interface areas
const AREAS = {
  AREA_01_MAIN_TOOLBAR: '01. Main Toolbar & Tool Variants',
  AREA_02_MAIN_MENUS: '02. Main Menus & Submenus',
  AREA_03_CONTEXT_MENUS: '03. Context Menus',
  AREA_04_PROPERTY_BAR: '04. Property Bar Contextual Controls',
  AREA_05_OBJECT_LAYER: '05. Object & Layer Managers',
  AREA_06_PROPERTIES_DOC: '06. Properties & Document Panels',
  AREA_07_COLOR_FILL_OUTLINE: '07. Color, Fill & Outline Controls',
  AREA_08_TYPOGRAPHY: '08. Typography Controls',
  AREA_09_VECTOR_NODE_OPS: '09. Vector Operations & Node Editing',
  AREA_10_EFFECTS_TRANSFORMS: '10. Effects & Transformations',
  AREA_11_BITMAP_OPERATIONS: '11. Bitmap & Image Operations',
  AREA_12_IMPORT_EXPORT_PRINT: '12. Import, Export & Printing',
  AREA_13_PAGE_RULER_GUIDE: '13. Page, Ruler, Guide & Grid Controls',
  AREA_14_NAVIGATION_ZOOM: '14. Navigation & Zoom',
  AREA_15_SETTINGS_PREFERENCES: '15. Application Settings & Preferences',
  AREA_16_SYSTEM_STATES: '16. Notifications, Errors & System States',
  AREA_17_EMPTY_STATES_CUES: '17. Empty States & Canvas Cues',
  AREA_18_DIALOGS_MODALS: '18. Dialogs & Modal Tools'
};

const matrix = [];
const uniqueGlyphs = new Map(); // key: canonical ID, val: { canonicalId, name, meaning, areas, occurrences, status }

function registerItem({
  traceDrawId,
  sourceType,
  canonicalId,
  name,
  meaning,
  area,
  isTool = false,
  isToolVariant = false,
  isMenuGlyph = false,
  isContextMenu = false,
  isDocker = false,
  isPropertyControl = false,
  isNavSystem = false,
  shortcut = '',
  status = 'planned'
}) {
  const item = {
    traceDrawId,
    sourceType,
    canonicalId,
    name,
    meaning,
    area,
    isTool,
    isToolVariant,
    isMenuGlyph,
    isContextMenu,
    isDocker,
    isPropertyControl,
    isNavSystem,
    shortcut,
    status
  };
  matrix.push(item);

  if (!uniqueGlyphs.has(canonicalId)) {
    uniqueGlyphs.set(canonicalId, {
      canonicalId,
      name,
      meaning,
      areas: new Set([area]),
      sources: [sourceType],
      occurrences: 1,
      status
    });
  } else {
    const existing = uniqueGlyphs.get(canonicalId);
    existing.areas.add(area);
    existing.sources.push(sourceType);
    existing.occurrences++;
    if (status === 'implemented' || existing.status === 'planned') {
      existing.status = status;
    }
  }
}

// -------------------------------------------------------------
// 1. Process Tools (64 tools across 18 groups)
// -------------------------------------------------------------
const implementedPilotTools = {
  'Pick': { id: 'tool-select', shortcut: 'V', status: 'implemented' },
  'Shape': { id: 'tool-shape-edit', shortcut: 'F10', status: 'implemented' },
  'Pen': { id: 'tool-pen', shortcut: '', status: 'implemented' },
  'Freehand': { id: 'tool-freehand', shortcut: 'F5', status: 'implemented' },
  'Rectangle': { id: 'tool-rect', shortcut: 'F6', status: 'implemented' },
  'Ellipse': { id: 'tool-ellipse', shortcut: 'F7', status: 'implemented' },
  'Text': { id: 'tool-text', shortcut: 'F8', status: 'implemented' },
  'InteractiveFill': { id: 'tool-fill-interactive', shortcut: 'G', status: 'implemented' },
  'ColorEyedropper': { id: 'tool-eyedropper', shortcut: 'I', status: 'implemented' },
  'Knife': { id: 'tool-knife', shortcut: 'K', status: 'implemented' },
  'Zoom': { id: 'tool-zoom', shortcut: 'Z', status: 'implemented' },
};

inventory.groups.forEach((group) => {
  group.all.forEach((toolName, idx) => {
    const isPrimary = idx === 0 && !group.hidden;
    const isVariant = !isPrimary;
    const pilot = implementedPilotTools[toolName];
    const canonicalId = pilot ? pilot.id : `tool-${toolName.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;
    const shortcut = pilot ? pilot.shortcut : '';
    const status = pilot ? pilot.status : 'planned';

    registerItem({
      traceDrawId: `Tool::${toolName}`,
      sourceType: 'Toolbox Tool',
      canonicalId,
      name: toolName,
      meaning: `Vector drawing & editing tool: ${toolName}`,
      area: AREAS.AREA_01_MAIN_TOOLBAR,
      isTool: isPrimary,
      isToolVariant: isVariant,
      shortcut,
      status
    });
  });
});

// -------------------------------------------------------------
// 2. Process Standard Toolbar Actions (22 actions)
// -------------------------------------------------------------
const actionMap = {
  'New': { canonical: 'file-new', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+N' },
  'Open': { canonical: 'file-open', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+O' },
  'Save': { canonical: 'file-save', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+S' },
  'Print': { canonical: 'file-print', area: AREAS.AREA_12_IMPORT_EXPORT_PRINT, shortcut: 'Ctrl+P' },
  'Cut': { canonical: 'edit-cut', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+X' },
  'Copy': { canonical: 'edit-copy', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+C' },
  'Paste': { canonical: 'edit-paste', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+V' },
  'Undo': { canonical: 'edit-undo', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+Z' },
  'Redo': { canonical: 'edit-redo', area: AREAS.AREA_02_MAIN_MENUS, shortcut: 'Ctrl+Shift+Z' },
  'Import': { canonical: 'file-import', area: AREAS.AREA_12_IMPORT_EXPORT_PRINT, shortcut: 'Ctrl+I' },
  'Export': { canonical: 'file-export', area: AREAS.AREA_12_IMPORT_EXPORT_PRINT, shortcut: 'Ctrl+E' },
  'PublishPdf': { canonical: 'file-publish-pdf', area: AREAS.AREA_12_IMPORT_EXPORT_PRINT, shortcut: '' },
  'Fullscreen': { canonical: 'view-fullscreen', area: AREAS.AREA_14_NAVIGATION_ZOOM, shortcut: 'F4' },
  'Rulers': { canonical: 'view-rulers', area: AREAS.AREA_13_PAGE_RULER_GUIDE, shortcut: 'Shift+R' },
  'Grid': { canonical: 'view-grid', area: AREAS.AREA_13_PAGE_RULER_GUIDE, shortcut: "Ctrl+'" },
  'Guidelines': { canonical: 'view-guidelines', area: AREAS.AREA_13_PAGE_RULER_GUIDE, shortcut: '' },
  'SnapOff': { canonical: 'snap-off', area: AREAS.AREA_13_PAGE_RULER_GUIDE, shortcut: 'Alt+Z' },
  'SnapTo': { canonical: 'snap-to', area: AREAS.AREA_13_PAGE_RULER_GUIDE, shortcut: '' },
  'Options': { canonical: 'app-settings', area: AREAS.AREA_15_SETTINGS_PREFERENCES, shortcut: 'Ctrl+J' },
  'Launch': { canonical: 'app-launch-suite', area: AREAS.AREA_15_SETTINGS_PREFERENCES, shortcut: '' },
  'Ai': { canonical: 'ai-creative-engine', area: AREAS.AREA_10_EFFECTS_TRANSFORMS, shortcut: '' },
  'Git': { canonical: 'git-version-control', area: AREAS.AREA_15_SETTINGS_PREFERENCES, shortcut: '' },
};

inventory.actions.forEach((act) => {
  const meta = actionMap[act] || {
    canonical: `action-${act.toLowerCase()}`,
    area: AREAS.AREA_04_PROPERTY_BAR,
    shortcut: ''
  };

  registerItem({
    traceDrawId: `Action::${act}`,
    sourceType: 'Standard Toolbar Action',
    canonicalId: meta.canonical,
    name: act,
    meaning: `Standard command action: ${act}`,
    area: meta.area,
    isPropertyControl: true,
    shortcut: meta.shortcut,
    status: 'planned'
  });
});

// -------------------------------------------------------------
// 3. Process Menu Glyphs (109 glyphs)
// -------------------------------------------------------------
inventory.menuGlyphs.forEach((g) => {
  let area = AREAS.AREA_02_MAIN_MENUS;
  let canonical = `menu-${g.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;

  if (g.startsWith('Page')) {
    area = AREAS.AREA_13_PAGE_RULER_GUIDE;
    canonical = `page-${g.replace('Page', '').toLowerCase()}`;
  } else if (g.startsWith('Align') || g.startsWith('Dist') || g === 'CenterPage') {
    area = AREAS.AREA_04_PROPERTY_BAR;
    canonical = `align-${g.toLowerCase()}`;
  } else if (['Forward', 'Backward', 'InFront', 'Behind', 'ReverseOrder', 'Hide', 'ShowAll', 'Unlock', 'UnlockAll'].includes(g)) {
    area = AREAS.AREA_05_OBJECT_LAYER;
    canonical = `layer-${g.toLowerCase()}`;
  } else if (['Blend', 'Contour', 'Extrude', 'Lens', 'Bevel', 'Perspective', 'Symmetry'].includes(g)) {
    area = AREAS.AREA_10_EFFECTS_TRANSFORMS;
    canonical = `effect-${g.toLowerCase()}`;
  } else if (['OutlineToObject', 'JoinCurves', 'ClearTransform'].includes(g)) {
    area = AREAS.AREA_09_VECTOR_NODE_OPS;
    canonical = `vector-${g.toLowerCase()}`;
  } else if (g.includes('Table') || g.includes('Row') || g.includes('Col') || g.includes('Cells')) {
    area = AREAS.AREA_08_TYPOGRAPHY;
    canonical = `table-${g.toLowerCase()}`;
  } else if (['Barcode', 'QrCode'].includes(g)) {
    area = AREAS.AREA_18_DIALOGS_MODALS;
    canonical = `generator-${g.toLowerCase()}`;
  } else if (['Help', 'Video', 'QuickStart', 'UserGuide', 'WhatsNew', 'Updates', 'Community', 'Info'].includes(g)) {
    area = AREAS.AREA_15_SETTINGS_PREFERENCES;
    canonical = `help-${g.toLowerCase()}`;
  }

  registerItem({
    traceDrawId: `Glyph::${g}`,
    sourceType: 'Menu Glyph',
    canonicalId: canonical,
    name: g,
    meaning: `Menu action item: ${g}`,
    area,
    isMenuGlyph: true,
    isContextMenu: true,
    status: 'planned'
  });
});

// -------------------------------------------------------------
// 4. Process Property Bar & Context Controls (125 Pics)
// -------------------------------------------------------------
const implementedNodeVectorOps = {
  'Weld': { id: 'boolean-weld', status: 'implemented' },
  'Trim': { id: 'boolean-trim', status: 'implemented' },
  'Intersect': { id: 'boolean-intersect', status: 'implemented' },
  'Simplify': { id: 'boolean-simplify', status: 'implemented' },
  'FrontMinusBack': { id: 'boolean-difference', status: 'implemented' },
  'BackMinusFront': { id: 'boolean-exclude', status: 'implemented' },
  'Combine': { id: 'path-combine', status: 'implemented' },
  'BreakApart': { id: 'path-break-apart', status: 'implemented' },
  'AddNode': { id: 'node-add', status: 'implemented' },
  'DeleteNode': { id: 'node-delete', status: 'implemented' },
  'JoinNodes': { id: 'node-join', status: 'implemented' },
  'BreakCurve': { id: 'node-break', status: 'implemented' },
  'ToLine': { id: 'node-to-line', status: 'implemented' },
  'ToCurve': { id: 'node-to-curve', status: 'implemented' },
  'NodeCusp': { id: 'node-cusp', status: 'implemented' },
  'NodeSmooth': { id: 'node-smooth', status: 'implemented' },
  'NodeSymmetrical': { id: 'node-symmetrical', status: 'implemented' },
  'CloseCurve': { id: 'path-close', status: 'implemented' },
  'ReverseDirection': { id: 'path-reverse-direction', status: 'implemented' },
};

inventory.pics.forEach((picRaw) => {
  const pic = picRaw.replace(/\(.*\)/, '');
  let area = AREAS.AREA_04_PROPERTY_BAR;
  let status = 'planned';
  let canonical = `prop-${pic.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`;

  if (implementedNodeVectorOps[pic]) {
    canonical = implementedNodeVectorOps[pic].id;
    status = implementedNodeVectorOps[pic].status;
    area = AREAS.AREA_09_VECTOR_NODE_OPS;
  } else if (pic.startsWith('Zoom')) {
    area = AREAS.AREA_14_NAVIGATION_ZOOM;
    canonical = `nav-${pic.toLowerCase()}`;
  } else if (pic.startsWith('Corner')) {
    area = AREAS.AREA_07_COLOR_FILL_OUTLINE;
    canonical = `corner-${pic.replace('Corner', '').toLowerCase()}`;
  } else if (pic.startsWith('Text') || ['Bullets', 'DropCap', 'EditText', 'WrapText', 'FitTextToPath'].includes(pic)) {
    area = AREAS.AREA_08_TYPOGRAPHY;
    canonical = `type-${pic.toLowerCase()}`;
  } else if (pic.startsWith('Envelope')) {
    area = AREAS.AREA_10_EFFECTS_TRANSFORMS;
    canonical = `envelope-${pic.toLowerCase()}`;
  } else if (['ConvertToBitmap', 'StraightenImage', 'EditBitmap', 'CropBitmap', 'Resample', 'QuickTrace'].includes(pic)) {
    area = AREAS.AREA_11_BITMAP_OPERATIONS;
    canonical = `bitmap-${pic.toLowerCase()}`;
  } else if (['NewWindow', 'RefreshWindow', 'CloseWindow', 'CloseAll', 'Cascade', 'TileHorizontally', 'TileVertically', 'CombineWindows', 'DockWindow'].includes(pic)) {
    area = AREAS.AREA_15_SETTINGS_PREFERENCES;
    canonical = `window-${pic.toLowerCase()}`;
  }

  registerItem({
    traceDrawId: `Pic::${pic}`,
    sourceType: 'Property Bar Pic',
    canonicalId: canonical,
    name: pic,
    meaning: `Contextual property control: ${pic}`,
    area,
    isPropertyControl: true,
    isContextMenu: true,
    status
  });
});

// -------------------------------------------------------------
// 5. Process Panels & Dockers (44 Dockers)
// -------------------------------------------------------------
inventory.dockers.forEach((doc) => {
  registerItem({
    traceDrawId: `DockerTab::${doc}`,
    sourceType: 'Docker Tab Header',
    canonicalId: `docker-${doc.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase()}`,
    name: doc,
    meaning: `Inspector / Docker Panel Tab: ${doc}`,
    area: AREAS.AREA_06_PROPERTIES_DOC,
    isDocker: true,
    status: 'planned'
  });
});

// -------------------------------------------------------------
// Compile Quantitative Breakdown
// -------------------------------------------------------------
const counts = {
  totalOccurrences: matrix.length,
  uniqueGlyphDesigns: uniqueGlyphs.size,
  toolIcons: matrix.filter(i => i.isTool).length,
  toolVariants: matrix.filter(i => i.isToolVariant).length,
  menuGlyphs: matrix.filter(i => i.isMenuGlyph).length,
  contextMenuGlyphs: matrix.filter(i => i.isContextMenu).length,
  panelDockerIcons: matrix.filter(i => i.isDocker).length,
  propertyControls: matrix.filter(i => i.isPropertyControl).length,
  systemNavIcons: matrix.filter(i => i.isNavSystem || i.area === AREAS.AREA_14_NAVIGATION_ZOOM || i.area === AREAS.AREA_16_SYSTEM_STATES).length,
  stateDependentVariants: uniqueGlyphs.size * 6, // 6 states: normal, hover, selected, pressed, disabled, focus
  implementedSignatureGlyphs: [...uniqueGlyphs.values()].filter(g => g.status === 'implemented').length,
  plannedSignatureGlyphs: [...uniqueGlyphs.values()].filter(g => g.status === 'planned').length,
};

// Breakdown by 18 Areas
const areaBreakdown = {};
Object.values(AREAS).forEach(area => {
  areaBreakdown[area] = {
    totalItems: matrix.filter(i => i.area === area).length,
    implemented: matrix.filter(i => i.area === area && i.status === 'implemented').length,
    planned: matrix.filter(i => i.area === area && i.status === 'planned').length,
  };
});

const output = {
  meta: {
    system: 'TRAXELIA Signature Icons 2.0',
    referenceEngine: 'TraceDraw Vector Engine (Rust/WASM)',
    date: new Date().toISOString(),
    rule: 'TraceDraw as functional and graphic reference. TRAXELIA as original visual identity.'
  },
  counts,
  areaBreakdown,
  uniqueGlyphs: Array.from(uniqueGlyphs.values()).map(g => ({
    canonicalId: g.canonicalId,
    name: g.name,
    meaning: g.meaning,
    areas: Array.from(g.areas),
    sources: g.sources,
    occurrences: g.occurrences,
    status: g.status
  })),
  masterMatrix: matrix
};

fs.writeFileSync(path.join(__dirname, 'traxelia_master_correspondence_matrix.json'), JSON.stringify(output, null, 2));

console.log('================================================================');
console.log('  TRAXELIA SIGNATURE ICONS 2.0 — MASTER AUDIT & MATRIX STATS    ');
console.log('================================================================');
console.log('1. Unique Canonical Glyph Designs:     ', counts.uniqueGlyphDesigns);
console.log('2. Primary Tool Icons (Toolbox):       ', counts.toolIcons);
console.log('3. Tool Flyout Variants:               ', counts.toolVariants);
console.log('4. Menu Glyphs:                        ', counts.menuGlyphs);
console.log('5. Context-Menu Glyphs:                ', counts.contextMenuGlyphs);
console.log('6. Panel & Docker Tab Icons:           ', counts.panelDockerIcons);
console.log('7. Property Bar Controls:              ', counts.propertyControls);
console.log('8. System & Navigation Icons:          ', counts.systemNavIcons);
console.log('9. State-Dependent Glyph Variants (x6):', counts.stateDependentVariants);
console.log('10. Total Interface Occurrences:       ', counts.totalOccurrences);
console.log('----------------------------------------------------------------');
console.log('Implemented Signature Glyphs:          ', counts.implementedSignatureGlyphs);
console.log('Planned Signature Glyphs:              ', counts.plannedSignatureGlyphs);
console.log('================================================================');
console.log('\nBreakdown by 18 Interface Areas:');
console.table(areaBreakdown);
console.log('\nWrote full matrix to scripts/traxelia_master_correspondence_matrix.json');

