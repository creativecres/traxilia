/** Medidas de la hoja de impresión, en milímetros. No cambia el lienzo. */

export interface PaperSize {
  id: string;
  label: string;
  widthMm: number;
  heightMm: number;
}

export const PRINT_PAPERS: PaperSize[] = [
  { id: 'a4', label: 'A4', widthMm: 210, heightMm: 297 },
  { id: 'letter', label: 'Carta', widthMm: 215.9, heightMm: 279.4 },
  { id: 'card', label: 'Tarjeta', widthMm: 90, heightMm: 50 },
];

export interface PrintRequest {
  paperId: string;
  orientation: 'portrait' | 'landscape';
  bleedMm: number;
  cropMarks: boolean;
  artWidth: number;
  artHeight: number;
}

export interface PrintMark {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface PrintLayout {
  pageWidth: number;
  pageHeight: number;
  trimX: number;
  trimY: number;
  trimWidth: number;
  trimHeight: number;
  artX: number;
  artY: number;
  artWidth: number;
  artHeight: number;
  marks: PrintMark[];
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export function paperById(id: string): PaperSize {
  return PRINT_PAPERS.find((paper) => paper.id === id) || PRINT_PAPERS[0];
}

export function layoutPrint(request: PrintRequest): PrintLayout {
  const paper = paperById(request.paperId);
  const bleed = clamp(Number.isFinite(request.bleedMm) ? request.bleedMm : 0, 0, 20);
  const wide = Math.max(paper.widthMm, paper.heightMm);
  const tall = Math.min(paper.widthMm, paper.heightMm);
  const trimWidth = request.orientation === 'landscape' ? wide : tall;
  const trimHeight = request.orientation === 'landscape' ? tall : wide;
  const slack = Math.max(bleed, request.cropMarks ? 6 : 0);
  const trimX = slack;
  const trimY = slack;
  const inset = Math.min(8, trimWidth * 0.06, trimHeight * 0.06);
  const boxW = Math.max(1, trimWidth - inset * 2);
  const boxH = Math.max(1, trimHeight - inset * 2);
  const aspect = request.artWidth > 0 && request.artHeight > 0 ? request.artWidth / request.artHeight : 1.5;
  let artWidth = boxW;
  let artHeight = artWidth / aspect;
  if (artHeight > boxH) {
    artHeight = boxH;
    artWidth = artHeight * aspect;
  }
  return {
    pageWidth: round(trimWidth + slack * 2),
    pageHeight: round(trimHeight + slack * 2),
    trimX: round(trimX),
    trimY: round(trimY),
    trimWidth: round(trimWidth),
    trimHeight: round(trimHeight),
    artX: round(trimX + (trimWidth - artWidth) / 2),
    artY: round(trimY + (trimHeight - artHeight) / 2),
    artWidth: round(artWidth),
    artHeight: round(artHeight),
    marks: request.cropMarks ? cropMarks(trimX, trimY, trimWidth, trimHeight) : [],
  };
}

/** Abre el cuadro de impresión del sistema, donde están las impresoras del equipo. */
export function openSystemPrint(layout: PrintLayout, svgMarkup: string): void {
  const specks = encodeURIComponent(svgMarkup);
  const marks = layout.marks.map((mark) => `<line x1="${mark.x1}" y1="${mark.y1}" x2="${mark.x2}" y2="${mark.y2}" />`).join('');
  const sheetSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${layout.pageWidth}mm" height="${layout.pageHeight}mm" viewBox="0 0 ${layout.pageWidth} ${layout.pageHeight}">
    <rect width="${layout.pageWidth}" height="${layout.pageHeight}" fill="#ffffff"/>
    <image href="data:image/svg+xml;charset=utf-8,${specks}" x="${layout.artX}" y="${layout.artY}" width="${layout.artWidth}" height="${layout.artHeight}" preserveAspectRatio="xMidYMid meet"/>
    <g fill="none" stroke="#111827" stroke-width="0.2">${marks}</g>
  </svg>`;
  let style = document.getElementById('print-page-style');
  if (!style) {
    style = document.createElement('style');
    style.id = 'print-page-style';
    document.head.appendChild(style);
  }
  style.textContent = `@media print {
    @page { size: ${layout.pageWidth}mm ${layout.pageHeight}mm; margin: 0; }
    html, body { margin: 0 !important; padding: 0 !important; background: #fff !important; }
    body > *:not(#system-print-sheet) { display: none !important; }
    #system-print-sheet { display: block !important; position: static !important; left: auto !important; top: auto !important; width: ${layout.pageWidth}mm; height: ${layout.pageHeight}mm; }
  }`;
  let sheet = document.getElementById('system-print-sheet');
  if (!sheet) {
    sheet = document.createElement('div');
    sheet.id = 'system-print-sheet';
    document.body.appendChild(sheet);
  }
  sheet.setAttribute('style', 'position:fixed;left:-10000px;top:0;');
  sheet.innerHTML = sheetSvg;
  window.print();
}

function cropMarks(x: number, y: number, width: number, height: number): PrintMark[] {
  const gap = 1;
  const len = 4;
  const right = x + width;
  const bottom = y + height;
  return [
    { x1: x - gap - len, y1: y, x2: x - gap, y2: y },
    { x1: x, y1: y - gap - len, x2: x, y2: y - gap },
    { x1: right + gap, y1: y, x2: right + gap + len, y2: y },
    { x1: right, y1: y - gap - len, x2: right, y2: y - gap },
    { x1: x - gap - len, y1: bottom, x2: x - gap, y2: bottom },
    { x1: x, y1: bottom + gap, x2: x, y2: bottom + gap + len },
    { x1: right + gap, y1: bottom, x2: right + gap + len, y2: bottom },
    { x1: right, y1: bottom + gap, x2: right, y2: bottom + gap + len },
  ];
}
