/**
 * TraceDraw to TRAXELIA Master Iconography Audit & Matrix Generator
 */
const fs = require('fs');
const path = require('path');

const srcDir = path.resolve('d:/WEB CREATIVECR/respaldo/tracedraw/apps/tracedraw/src');

// 1. Tool Enum & Groups in tools.rs
const toolsRs = fs.readFileSync(path.join(srcDir, 'tools.rs'), 'utf8');
const toolEnumMatch = toolsRs.match(/pub enum Tool \{([\s\S]*?)\n\}/);
const tools = toolEnumMatch[1].split('\n')
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('//') && !l.startsWith('#'))
  .map(l => l.replace(/,.*$/, ''));

// Extract GROUPS
const groupsMatch = toolsRs.match(/pub const GROUPS: &\[ToolGroup\] = &\[([\s\S]*?)\n\];/);
const groupBlocks = groupsMatch[1].split('ToolGroup {').filter(b => b.includes('tools:'));
const parsedGroups = groupBlocks.map((b, idx) => {
  const toolsInGrp = [...b.matchAll(/Tool::(\w+)/g)].map(m => m[1]);
  const hidden = b.includes('hidden: true');
  return { groupId: idx, primary: toolsInGrp[0], variants: toolsInGrp.slice(1), all: toolsInGrp, hidden };
});

// 2. Action Enum in ui/icons.rs
const iconsRs = fs.readFileSync(path.join(srcDir, 'ui/icons.rs'), 'utf8');
const actionMatch = iconsRs.match(/pub enum Action \{([\s\S]*?)\n\}/);
const actions = actionMatch[1].split('\n')
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('//') && !l.startsWith('#'))
  .map(l => l.replace(/,.*$/, ''));

// 3. Menu Glyph Enum in ui/menu_glyphs.rs
const menuGlyphsRs = fs.readFileSync(path.join(srcDir, 'ui/menu_glyphs.rs'), 'utf8');
const glyphMatch = menuGlyphsRs.match(/pub enum Glyph \{([\s\S]*?)\n\}/);
const menuGlyphs = glyphMatch[1].split('\n')
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('//') && !l.startsWith('#'))
  .map(l => l.replace(/,.*$/, ''));

// 4. Pic Enum in ui/propbar.rs
const propbarRs = fs.readFileSync(path.join(srcDir, 'ui/propbar.rs'), 'utf8');
const picMatch = propbarRs.match(/pub enum Pic \{([\s\S]*?)\n\}/);
const pics = picMatch[1].split('\n')
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('//') && !l.startsWith('#'))
  .map(l => l.replace(/,.*$/, ''));

// 5. DockerTab Enum in app.rs
const appRs = fs.readFileSync(path.join(srcDir, 'app.rs'), 'utf8');
const dockerMatch = appRs.match(/pub enum DockerTab \{([\s\S]*?)\n\}/);
const dockers = dockerMatch[1].split('\n')
  .map(l => l.trim())
  .filter(l => l && !l.startsWith('//') && !l.startsWith('#'))
  .map(l => l.replace(/,.*$/, ''));

// 6. Standard & Zoom bar items in ui/bar_items.rs
const barItemsRs = fs.readFileSync(path.join(srcDir, 'ui/bar_items.rs'), 'utf8');
const standardMatch = barItemsRs.match(/const STANDARD: \[&str; \d+\] = \[([\s\S]*?)\];/);
const zoomMatch = barItemsRs.match(/const ZOOM: \[&str; \d+\] = \[([\s\S]*?)\];/);
const standardItems = standardMatch[1].split('\n')
  .map(l => l.trim().replace(/[,\"]/g, ''))
  .filter(l => l && l !== 'SEP');
const zoomItems = zoomMatch[1].split('\n')
  .map(l => l.trim().replace(/[,\"]/g, ''))
  .filter(l => l && l !== 'SEP');

// Print detailed report
console.log('================================================================');
console.log('       TRACEDRAW ICONOGRAPHY COMPLETE AUDIT REPORT             ');
console.log('================================================================');
console.log('1. Primary Tools (Toolbox groups):', parsedGroups.length, 'groups');
console.log('   - Primary tool buttons (visible on root toolbox):', parsedGroups.filter(g => !g.hidden).length);
console.log('   - Hidden tool buttons (flyouts only / extra):', parsedGroups.filter(g => g.hidden).length);
console.log('   - Total Tools (Primary + Flyout Variants):', tools.length);
console.log('   - Tool Flyout Variants:', tools.length - parsedGroups.filter(g => !g.hidden).length);
console.log('2. Standard Toolbar Actions (ui/icons.rs Action):', actions.length);
console.log('3. Menu Action Glyphs (ui/menu_glyphs.rs Glyph):', menuGlyphs.length);
console.log('4. Property Bar & Context Controls (ui/propbar.rs Pic):', pics.length);
console.log('5. Panel & Docker Icons (app.rs DockerTab):', dockers.length);
console.log('6. Standard Command Bar Items:', standardItems.length);
console.log('7. Zoom Command Bar Items:', zoomItems.length);

const summary = {
  toolsCount: tools.length,
  primaryToolsCount: parsedGroups.filter(g => !g.hidden).length,
  flyoutVariantsCount: tools.length - parsedGroups.filter(g => !g.hidden).length,
  actionsCount: actions.length,
  menuGlyphsCount: menuGlyphs.length,
  propBarPicsCount: pics.length,
  dockersCount: dockers.length,
  standardItemsCount: standardItems.length,
  zoomItemsCount: zoomItems.length,
  groups: parsedGroups,
  tools,
  actions,
  menuGlyphs,
  pics,
  dockers,
  standardItems,
  zoomItems
};

fs.writeFileSync(path.join(__dirname, 'tracedraw_icon_inventory.json'), JSON.stringify(summary, null, 2));
console.log('\nWrote full inventory to scripts/tracedraw_icon_inventory.json');
