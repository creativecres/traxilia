/**
 * Escritor binario CMX (Corel Presentation Exchange) — variante v1 de 16 bits.
 *
 * Implementación propia basada en la especificación pública de Corel
 * ("Corel CMX File Format Specification", CMXv800.pdf). El layout de 16 bits
 * es el que exportan las herramientas abiertas que ya interoperan con
 * CorelDRAW (p. ej. UniConvertor sK1): instrucciones binarias planas, sin tags.
 *
 * Layout del archivo (little-endian, RIFF 'CMX1'):
 *   cont            cabecera (180 bytes de datos)
 *   ccmm            corrección de color (dump fijo de perfil sRGB)
 *   page + rlst     una página y su lista de referencias
 *   rotl/rott/rpen/rdot/rota/rclr/rscr   secciones de descripción
 *   LIST 'indx'     ixlr*, ixtl, ixpg, ixmr (tablas de índices)
 *   LIST 'INFO'     IKEY, ICMT (metadatos)
 *
 * Coordenadas: enteros de 16 bits en unidades escaladas por "factor" de la
 * cabecera (pulgadas por unidad). El eje Y crece hacia arriba.
 */

// --- Tipos del documento lógico ----------------------------------------------

export interface CmxPt {
  x: number;
  y: number;
}

/** Item vectorial: puntos + nodos de una curva (varias subtrayectorias). */
export interface CmxCurve {
  kind: 'curve';
  /** Puntos en espacio de página (px SVG, Y hacia abajo). */
  points: CmxPt[];
  /** Un byte por punto (ver CMX_NODE). */
  nodes: number[];
  /** true si la curva lleva atributo de relleno. */
  hasFill: boolean;
  /** 0 = sin relleno, 1 = relleno uniforme. */
  fillType: number;
  /** Referencia 1-based a rclr (solo si fillType === 1). */
  fillColorRef: number;
  /** Referencia 1-based a rotl, 0 si no hay contorno. */
  outlineRef: number;
}

export interface CmxGroup {
  kind: 'group';
  items: CmxItem[];
}

export type CmxItem = CmxCurve | CmxGroup;

export interface CmxLayer {
  name: string;
  items: CmxItem[];
}

export interface CmxPage {
  layers: CmxLayer[];
}

export interface CmxFile {
  /** Altura del documento en unidades fuente (px); se usa para invertir Y. */
  docHeight: number;
  pages: CmxPage[];
  /** Tabla de colores RGB (rclr). */
  colors: Array<[number, number, number]>;
  /** Estilos de línea (rott): [spec, capAndJoin]. */
  lineStyles: Array<[number, number]>;
  /** Plumas (rpen): [ancho en unidades fuente, aspecto %]. */
  pens: Array<[number, number]>;
  /** Guiones (rdot). */
  dashes: number[][];
  /** Puntas de flecha (rota). */
  arrowheads: Array<[number, number]>;
  /** Contornos (rotl): [linestyle, screen, color, arrows, pen, dash]. */
  outlines: Array<[number, number, number, number, number, number]>;
  comment?: string;
  keywords?: string;
}

// --- Constantes del formato ---------------------------------------------------

export const CMX_NODE = {
  MOVE: 0x00,
  LINE: 0x40,
  CURVE: 0x80,
  ARC: 0xc0,
  USER: 0x04,
  CLOSED: 0x08,
} as const;

const INSTR = {
  BEGIN_PAGE: 9,
  END_PAGE: 10,
  BEGIN_LAYER: 11,
  END_LAYER: 12,
  BEGIN_GROUP: 13,
  END_GROUP: 14,
  POLYCURVE: 67,
} as const;

const TAIL_PAGE = [0x00, 0x00, 0x01, 0x00, 0x00, 0x00];
const TAIL_LAYER = [0x01, 0x00, 0x00];
const TAIL_GROUP = [0x00, 0x00];

/** Registro de pantalla de semitono por defecto (rscr, 13 bytes). */
const RSCR_RECORD = [
  0x00, 0x00, 0x3c, 0x00, 0x00, 0x00, 0x00, 0x00, 0xc2, 0x01, 0x00, 0x00, 0x00,
];

/** Dump fijo de corrección de color (ccmm, LOGCOLORSPACE). */
const CCMM_DUMP = [
  0x50, 0x50, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x4c, 0x02, 0x00, 0x00,
  0x00, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0x80, 0x6a, 0xbc, 0x34,
  0x80, 0x95, 0x43, 0x1b, 0x8c, 0x97, 0x6e, 0x02, 0xc0, 0xf1, 0xd2, 0x2d,
  0x80, 0x1e, 0x85, 0x5b, 0x60, 0x64, 0x3b, 0x0f, 0x80, 0x3d, 0x0a, 0x17,
  0xc0, 0x4b, 0x37, 0x09, 0x00, 0xc5, 0x8f, 0x79, 0x33, 0x33, 0x02, 0x00,
  0x33, 0x33, 0x02, 0x00, 0x33, 0x33, 0x02, 0x00, 0x01, 0x00, 0x00, 0x00,
];

const MASTER_INDEX_SIZE = 0x18;
const INCH_PER_PX = 1 / 96;
const FRAME = (255 * 255) / 2; // 32512.5 — rango útil del int16 con margen

// --- Utilidades binarias -------------------------------------------------------

class Bytes {
  buf: number[] = [];
  u8(v: number) { this.buf.push(v & 0xff); }
  bytes(v: ArrayLike<number>) { for (let i = 0; i < v.length; i += 1) this.buf.push(v[i] & 0xff); }
  i16(v: number) { const x = v | 0; this.buf.push(x & 0xff, (x >> 8) & 0xff); }
  u16(v: number) { const x = v & 0xffff; this.buf.push(x & 0xff, (x >> 8) & 0xff); }
  i32(v: number) { const x = v | 0; this.buf.push(x & 0xff, (x >> 8) & 0xff, (x >> 16) & 0xff, (x >>> 24) & 0xff); }
  u32(v: number) { this.i32(v); }
  f64(v: number) {
    const dv = new DataView(new ArrayBuffer(8));
    dv.setFloat64(0, v, true);
    for (let i = 0; i < 8; i += 1) this.buf.push(dv.getUint8(i));
  }
  str(s: string) { for (let i = 0; i < s.length; i += 1) this.buf.push(s.charCodeAt(i) & 0xff); }
  fixedStr(s: string, len: number) {
    const out = new Uint8Array(len);
    for (let i = 0; i < Math.min(len, s.length); i += 1) out[i] = s.charCodeAt(i) & 0xff;
    this.bytes(out);
  }
  get length() { return this.buf.length; }
  toUint8Array() { return new Uint8Array(this.buf); }
}

/** Chunk RIFF hoja: id + size + datos + pad a par (el pad no cuenta en size). */
function chunk(id: string, data: Uint8Array): Uint8Array {
  const b = new Bytes();
  b.str(id);
  b.u32(data.length);
  b.bytes(data);
  if (data.length % 2 === 1) b.u8(0);
  return b.toUint8Array();
}

/** Chunk LIST: 'LIST' + size + nombre(4) + subchunks. */
function listChunk(name: string, children: Uint8Array[]): Uint8Array {
  const b = new Bytes();
  b.str('LIST');
  b.u32(4 + children.reduce((n, c) => n + c.length, 0));
  b.str(name);
  children.forEach((c) => b.bytes(c));
  return b.toUint8Array();
}

// --- Contexto de coordenadas ---------------------------------------------------

interface Ctx {
  coef: number;
  docH: number;
}

/** px → unidad CMX (eje Y invertido hacia arriba). */
function cx(ctx: Ctx, xPx: number): number {
  return Math.round(xPx * ctx.coef);
}
function cy(ctx: Ctx, yPx: number): number {
  return Math.round((ctx.docH - yPx) * ctx.coef);
}
/** bbox en coordenadas CMX: [izq, arriba, der, abajo] con arriba > abajo. */
function ptsBBox(ctx: Ctx, points: CmxPt[]): [number, number, number, number] {
  let l = Infinity;
  let t = Infinity;
  let r = -Infinity;
  let b = -Infinity;
  for (const p of points) {
    const x = cx(ctx, p.x);
    const y = cy(ctx, p.y);
    if (x < l) l = x;
    if (x > r) r = x;
    if (y < b) b = y;
    if (y > t) t = y;
  }
  if (l === Infinity) return [0, 0, 0, 0];
  return [l, t, r, b];
}

// --- Instrucciones CMX v1 -------------------------------------------------------

/** Instrucción: size:i16 (incluye el pad a par) + code:i16 + parámetros. */
function instr(code: number, params: (b: Bytes) => void): Uint8Array {
  const b = new Bytes();
  b.i16(0);
  b.i16(code);
  params(b);
  if (b.length % 2 === 1) b.u8(0);
  const size = b.length;
  b.buf[0] = size & 0xff;
  b.buf[1] = (size >> 8) & 0xff;
  return b.toUint8Array();
}

function instrBeginPage(pageNum: number, bbox: [number, number, number, number]): Uint8Array {
  return instr(INSTR.BEGIN_PAGE, (b) => {
    b.i16(pageNum);
    b.i32(0);
    bbox.forEach((v) => b.i32(v));
    b.bytes(TAIL_PAGE);
  });
}

function instrBeginLayer(pageNum: number, layerNum: number, tally: number, name: string): Uint8Array {
  return instr(INSTR.BEGIN_LAYER, (b) => {
    b.i16(pageNum);
    b.i16(layerNum);
    b.i32(0);
    b.i32(tally);
    b.i16(name.length);
    b.str(name);
    b.bytes(TAIL_LAYER);
  });
}

function instrBeginGroup(bbox: [number, number, number, number]): Uint8Array {
  return instr(INSTR.BEGIN_GROUP, (b) => {
    bbox.forEach((v) => b.i32(v));
    b.bytes(TAIL_GROUP);
  });
}

function instrPolyCurve(ctx: Ctx, c: CmxCurve): Uint8Array {
  return instr(INSTR.POLYCURVE, (b) => {
    let flags = 0;
    if (c.hasFill) flags |= 0x01;
    if (c.outlineRef > 0) flags |= 0x02;
    b.u8(flags);
    if (c.hasFill) {
      b.i16(c.fillType);
      if (c.fillType === 1) {
        b.i16(c.fillColorRef);
        b.i16(1); // screen ref
      }
    }
    if (c.outlineRef > 0) b.i16(c.outlineRef);
    b.i16(c.points.length);
    for (const p of c.points) {
      b.i16(cx(ctx, p.x));
      b.i16(cy(ctx, p.y));
    }
    for (const n of c.nodes) b.u8(n);
    ptsBBox(ctx, c.points).forEach((v) => b.i16(v));
  });
}

function instrEnd(code: number): Uint8Array {
  return instr(code, () => undefined);
}

// --- Recorrido del modelo --------------------------------------------------------

function itemInstructions(ctx: Ctx, item: CmxItem, out: Uint8Array[]): void {
  if (item.kind === 'group') {
    const pts: CmxPt[] = [];
    collectPoints(item.items, pts);
    out.push(instrBeginGroup(ptsBBox(ctx, pts)));
    for (const sub of item.items) itemInstructions(ctx, sub, out);
    out.push(instrEnd(INSTR.END_GROUP));
  } else {
    out.push(instrPolyCurve(ctx, item));
  }
}

function countInstrs(items: CmxItem[]): number {
  let n = 0;
  for (const it of items) {
    n += it.kind === 'group' ? 2 + countInstrs(it.items) : 1;
  }
  return n;
}

function collectPoints(items: CmxItem[], acc: CmxPt[]): void {
  for (const it of items) {
    if (it.kind === 'group') collectPoints(it.items, acc);
    else acc.push(...it.points);
  }
}

// --- Ensamblado del archivo -------------------------------------------------------

export function buildCmxFile(doc: CmxFile): Uint8Array {
  // 1. Escala de coordenadas: normalizar al rango int16.
  const allPts: CmxPt[] = [];
  for (const page of doc.pages) for (const layer of page.layers) collectPoints(layer.items, allPts);
  let maxAbs = 0;
  for (const p of allPts) {
    maxAbs = Math.max(maxAbs, Math.abs(p.x), Math.abs(p.y), Math.abs(doc.docHeight - p.y));
  }
  const coef = maxAbs > 0 ? (INCH_PER_PX * FRAME) / maxAbs : INCH_PER_PX * 1000;
  const factor = maxAbs > 0 ? maxAbs / FRAME : 0.001;
  const ctx: Ctx = { coef, docH: doc.docHeight };

  // 2. Instrucciones por página (guardando offsets de BeginLayer).
  interface BuiltPage {
    bytes: Uint8Array;
    layerOffsets: number[];
    layerCount: number;
    tally: number;
  }
  const builtPages: BuiltPage[] = doc.pages.map((page, pageIndex) => {
    const parts: Uint8Array[] = [];
    const layerOffsets: number[] = [];
    let offset = 0;
    const push = (u: Uint8Array) => { parts.push(u); offset += u.length; };

    const pagePts: CmxPt[] = [];
    for (const layer of page.layers) collectPoints(layer.items, pagePts);

    push(instrBeginPage(pageIndex + 1, ptsBBox(ctx, pagePts)));
    page.layers.forEach((layer, li) => {
      const objs: Uint8Array[] = [];
      for (const item of layer.items) itemInstructions(ctx, item, objs);
      layerOffsets.push(offset);
      push(instrBeginLayer(pageIndex + 1, li + 1, countInstrs(layer.items) + 2, layer.name));
      objs.forEach(push);
      push(instrEnd(INSTR.END_LAYER));
    });
    push(instrEnd(INSTR.END_PAGE));

    const bytes = new Bytes();
    parts.forEach((p) => bytes.bytes(p));
    const tally = 2 + page.layers.reduce((n, l) => n + countInstrs(l.items) + 2, 0);
    return { bytes: bytes.toUint8Array(), layerOffsets, layerCount: page.layers.length, tally };
  });

  // 3. Chunks de descripción.
  const rotlData = new Bytes();
  rotlData.i16(doc.outlines.length);
  doc.outlines.forEach((o) => o.forEach((v) => rotlData.u16(v)));
  const rottData = new Bytes();
  rottData.i16(doc.lineStyles.length);
  doc.lineStyles.forEach((ls) => { rottData.u8(ls[0]); rottData.u8(ls[1]); });
  const rpenData = new Bytes();
  rpenData.i16(doc.pens.length);
  doc.pens.forEach(([w, aspect]) => {
    rpenData.u16(Math.max(0, Math.min(0xffff, Math.round(w * ctx.coef))));
    rpenData.i16(Math.round(aspect));
    rpenData.i32(0);
    rpenData.i16(1); // matriz identidad
  });
  const rdotData = new Bytes();
  rdotData.i16(doc.dashes.length);
  doc.dashes.forEach((d) => { rdotData.i16(d.length); d.forEach((v) => rdotData.i16(v)); });
  const rotaData = new Bytes();
  rotaData.i16(doc.arrowheads.length);
  doc.arrowheads.forEach(([a, b]) => { rotaData.i16(a); rotaData.i16(b); });
  const rclrData = new Bytes();
  rclrData.i16(doc.colors.length);
  doc.colors.forEach(([r, g, b]) => {
    rclrData.u8(5); // modelo RGB
    rclrData.u8(5); // paleta "User"
    rclrData.u8(r); rclrData.u8(g); rclrData.u8(b);
  });
  const rscrData = new Bytes();
  rscrData.bytes([0x01, 0x00]);
  rscrData.bytes(RSCR_RECORD);

  const ccmmChunk = chunk('ccmm', new Uint8Array(CCMM_DUMP));
  const pageChunks = builtPages.map((p) => chunk('page', p.bytes));
  const rlstChunks = builtPages.map((p) => {
    const d = new Bytes();
    d.i16(p.layerCount);
    for (let i = 0; i < p.layerCount; i += 1) {
      d.i16(2); // association: component
      d.i16(9); // type: layer
      d.i16(i + 1);
    }
    return chunk('rlst', d.toUint8Array());
  });
  const descChunks = [
    { id: 'rotl', data: rotlData.toUint8Array(), recId: 15 },
    { id: 'rott', data: rottData.toUint8Array(), recId: 16 },
    { id: 'rpen', data: rpenData.toUint8Array(), recId: 19 },
    { id: 'rdot', data: rdotData.toUint8Array(), recId: 20 },
    { id: 'rota', data: rotaData.toUint8Array(), recId: 17 },
    { id: 'rclr', data: rclrData.toUint8Array(), recId: 21 },
    { id: 'rscr', data: rscrData.toUint8Array(), recId: 18 },
  ].map((s) => ({ ...s, bytes: chunk(s.id, s.data) }));

  // 4. Offsets absolutos de cada chunk.
  let cursor = 12 + 8 + 180 + ccmmChunk.length; // RIFF hdr + cont chunk
  const pageOffsets: number[] = [];
  const rlstOffsets: number[] = [];
  const layerAbsOffsets: number[][] = [];
  pageChunks.forEach((pc, i) => {
    pageOffsets.push(cursor);
    layerAbsOffsets.push(builtPages[i].layerOffsets.map((o) => cursor + 8 + o));
    cursor += pc.length;
    rlstOffsets.push(cursor);
    cursor += rlstChunks[i].length;
  });
  const descOffsets = new Map<number, number>();
  descChunks.forEach((d) => { descOffsets.set(d.recId, cursor); cursor += d.bytes.length; });

  // 5. Sección de índices (LIST 'indx').
  const indxStart = cursor;
  const ixlrChunks = doc.pages.map((page, pi) => {
    const d = new Bytes();
    d.i16(page.layers.length);
    d.i16(pi + 1);
    page.layers.forEach((layer, li) => {
      d.i32(layerAbsOffsets[pi][li]);
      d.i16(layer.name.length);
      d.str(layer.name);
      d.bytes([0xff, 0xff, 0xff, 0xff]);
    });
    return chunk('ixlr', d.toUint8Array());
  });
  const ixlrOffsets: number[] = [];
  {
    let off = indxStart + 12; // LIST+size+'indx'
    ixlrChunks.forEach((c) => { ixlrOffsets.push(off); off += c.length; });
  }
  const ixtlData = new Bytes();
  ixtlData.i16(ixlrChunks.length);
  ixtlData.i16(3); // Master Layer Table
  [...ixlrOffsets].reverse().forEach((o) => ixtlData.i32(o));
  const ixtlChunk = chunk('ixtl', ixtlData.toUint8Array());

  const ixpgData = new Bytes();
  ixpgData.i16(pageChunks.length);
  pageChunks.forEach((_p, i) => {
    ixpgData.i32(pageOffsets[i]);
    ixpgData.i32(ixlrOffsets[i]);
    ixpgData.i32(-1); // thumbnail
    ixpgData.i32(rlstOffsets[i]);
  });
  const ixpgChunk = chunk('ixpg', ixpgData.toUint8Array());

  const ixtlOffset = ixlrOffsets[ixlrOffsets.length - 1] + ixlrChunks[ixlrChunks.length - 1].length;
  const ixpgOffset = ixtlOffset + ixtlChunk.length;
  const ixmrOffset = ixpgOffset + ixpgChunk.length;

  const ixmrData = new Bytes();
  ixmrData.bytes([0x01, 0x00, MASTER_INDEX_SIZE, 0x00]);
  const ixmrRecs: Array<[number, number]> = [
    [1, ixmrOffset],
    [2, ixpgOffset],
    [3, ixtlOffset],
    [22, 12 + 8 + 180], // ccmm: justo después de cont
  ];
  descChunks.forEach((d) => ixmrRecs.push([d.recId, descOffsets.get(d.recId) ?? 0]));
  ixmrData.i16(ixmrRecs.length);
  ixmrRecs.forEach(([id, off]) => { ixmrData.i16(id); ixmrData.i32(off); });
  const ixmrChunk = chunk('ixmr', ixmrData.toUint8Array());

  const indxChunk = listChunk('indx', [...ixlrChunks, ixtlChunk, ixpgChunk, ixmrChunk]);

  // 6. Trailer INFO.
  const infoText = (s: string) => {
    const d = new Bytes();
    d.str(s);
    const pad = ((Math.floor(s.length / 32) + 1) * 32) - s.length;
    for (let i = 0; i < pad; i += 1) d.u8(0);
    return d.toUint8Array();
  };
  const infoChunk = listChunk('INFO', [
    chunk('IKEY', infoText(doc.keywords ?? '')),
    chunk('ICMT', infoText(doc.comment ?? 'Created by Logo Creator Studio PRO')),
  ]);

  // 7. Cabecera cont (180 bytes de datos).
  const contData = new Bytes();
  contData.fixedStr('{Corel Binary Meta File}', 32);
  contData.fixedStr('Windows 3.1', 16);
  contData.bytes([0x32, 0x00, 0x00, 0x00]); // byte order '2' = little endian
  contData.bytes([0x32, 0x00]); // coord size '2' = 16-bit
  contData.bytes([0x31, 0x00, 0x00, 0x00]); // major '1'
  contData.bytes([0x30, 0x00, 0x00, 0x00]); // minor '0'
  contData.u16(64); // unit: pulgadas
  contData.f64(factor);
  contData.bytes(new Array(12).fill(0));
  contData.i32(ixmrOffset); // lIndexSection → Master Index Table
  contData.i32(ixmrOffset + ixmrChunk.length); // InfoSection → LIST 'INFO'
  contData.i32(-1); // lThumbnail
  ptsBBox(ctx, allPts).forEach((v) => contData.i32(v)); // bbox del documento
  contData.i32(builtPages.reduce((n, p) => n + p.tally, 0)); // lTally
  contData.bytes(new Array(64).fill(0));
  if (contData.length !== 180) throw new Error(`CMX header size ${contData.length}`);
  const contChunk = chunk('cont', contData.toUint8Array());

  // 8. RIFF final.
  const body: Uint8Array[] = [contChunk, ccmmChunk];
  pageChunks.forEach((pc, i) => { body.push(pc, rlstChunks[i]); });
  descChunks.forEach((d) => body.push(d.bytes));
  body.push(indxChunk, infoChunk);

  const riff = new Bytes();
  riff.str('RIFF');
  riff.u32(4 + body.reduce((n, c) => n + c.length, 0));
  riff.str('CMX1');
  body.forEach((c) => riff.bytes(c));
  return riff.toUint8Array();
}
