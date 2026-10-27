/**
 * Paquete de entrega: SVG en curvas, PNG del kit, pruebas y manual visual.
 */

import { zipSync, strToU8 } from 'fflate';
import { getBrandSystem, type BrandSystem } from './brandSystem';
import { BRAND_ASSET_SPECS, renderBrandAsset } from './brandKitGenerator';
import { evaluateBrandProofs, renderSvgPng } from './brandProofs';
import { buildBrandVariants } from './brandVariants';
import { hasBrandTags } from './brandVariants';
import { svgBridge } from '../svgEngine/svgCanvasBridge';
import { outlineTextsInSvg } from '../typography/textEngine';
import { hexToRgb } from './brandSystem';

export interface BrandPackageResult {
  ok: boolean;
  cancelled?: boolean;
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new ArrayBuffer(bytes.byteLength);
  new Uint8Array(copy).set(bytes);
  return copy;
}

function dataUrlToBytes(dataUrl: string): Uint8Array | null {
  const payload = dataUrl.split(',')[1];
  if (!payload) return null;
  const binary = atob(payload);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) bytes[index] = binary.charCodeAt(index);
  return bytes;
}

function slug(name: string): string {
  const clean = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return clean || 'marca';
}

async function buildManual(brand: BrandSystem, images: Record<string, string>, lines: string[]): Promise<Uint8Array> {
  const { jsPDF } = await import('jspdf');
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(brand.name.trim() || 'Marca', 16, 20);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(12);
  doc.text(brand.tagline.trim() || 'Manual de identidad', 16, 28);
  doc.setFontSize(10);
  doc.text(brand.contact.trim() || 'Contacto pendiente', 16, 35);

  doc.setFont('helvetica', 'bold');
  doc.text('Roles de color', 16, 46);
  const roles = [
    ['Primario', brand.roles.primary],
    ['Acento', brand.roles.accent],
    ['Tinta', brand.roles.ink],
    ['Papel', brand.roles.paper],
  ] as const;
  roles.forEach(([label, hex], index) => {
    const x = 16 + index * 46;
    const rgb = hexToRgb(hex);
    if (rgb) doc.setFillColor(rgb.r, rgb.g, rgb.b);
    doc.rect(x, 50, 12, 8, 'F');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${label} ${hex}`, x, 63);
  });

  const slots = [
    ['claro', 'Fondo claro'],
    ['oscuro', 'Fondo oscuro'],
    ['tinta', 'Una tinta'],
    ['mini', 'A 16 px'],
  ] as const;
  slots.forEach(([key, label], index) => {
    const x = 16 + (index % 4) * 46;
    const y = 72;
    const image = images[key];
    if (image) {
      try {
        doc.addImage(image, 'PNG', x, y, 40, 28);
      } catch {
        /* una prueba sin imagen no vacía el manual */
      }
    }
    doc.setFontSize(8);
    doc.text(label, x, y + 33);
  });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('Pruebas', 16, 118);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  let y = 126;
  lines.forEach((line) => {
    const wrapped = doc.splitTextToSize(line, 175);
    doc.text(wrapped, 16, y);
    y += wrapped.length * 5 + 2;
  });
  y += 4;
  doc.text(`Área de reserva: un margen de ${brand.clearSpaceRatio} veces la altura del símbolo. No entra en el SVG maestro; sí forma parte de esta entrega.`, 16, y, { maxWidth: 175 });
  y += 16;
  doc.setFont('helvetica', 'bold');
  doc.text('Piezas del kit', 16, y);
  doc.setFont('helvetica', 'normal');
  y += 6;
  BRAND_ASSET_SPECS.forEach((spec) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }
    doc.text(`${spec.platform} · ${spec.title} · ${spec.width}×${spec.height} px`, 16, y);
    y += 5;
  });
  return new Uint8Array(doc.output('arraybuffer'));
}

export async function downloadVisualBrandManual(): Promise<void> {
  const brand = getBrandSystem();
  const markup = svgBridge.getSvgString();
  const tags = hasBrandTags(markup);
  const report = evaluateBrandProofs(markup, brand, tags);
  const images = {
    claro: await renderSvgPng(markup, { width: 480, background: '#ffffff' }),
    oscuro: await renderSvgPng(markup, { width: 480, background: '#111111' }),
    tinta: await renderSvgPng(markup, { width: 480, background: '#ffffff', mode: 'ink', ink: brand.roles.ink }),
    mini: await renderSvgPng(markup, { width: brand.minSizePx, background: brand.roles.paper }),
  };
  const bytes = await buildManual(brand, images, report.items.map((item) => `${item.status === 'pass' ? 'Pasa' : item.status === 'warn' ? 'Aviso' : 'Falla'}: ${item.label}. ${item.detail}`));
  const blob = new Blob([toArrayBuffer(bytes)], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'manual-de-marca.pdf';
  link.click();
  URL.revokeObjectURL(url);
}

export async function exportBrandPackage(): Promise<BrandPackageResult> {
  const brand = getBrandSystem();
  const markup = svgBridge.getSvgString();
  if (!markup) return { ok: false };
  const tags = hasBrandTags(markup);
  const report = evaluateBrandProofs(markup, brand, tags);
  if (report.hasFailures) {
    const summary = report.items.filter((item) => item.status === 'fail').map((item) => item.detail).join('\n');
    const proceed = window.confirm(`${summary}\n\nEl paquete incluirá estas pruebas. ¿Descargar de todos modos?`);
    if (!proceed) return { ok: false, cancelled: true };
  }

  const files: Record<string, Uint8Array> = {};
  const principal = await outlineTextsInSvg(markup);
  files['marca-principal.svg'] = strToU8(principal);

  const variants = buildBrandVariants(markup, brand);
  for (const variant of variants) {
    if (!variant.available || !variant.svg) continue;
    files[variant.fileName] = strToU8(await outlineTextsInSvg(variant.svg));
  }

  for (const spec of BRAND_ASSET_SPECS) {
    const png = await renderBrandAsset(spec, brand.roles.paper, { ink: 'color' });
    const bytes = png ? dataUrlToBytes(png) : null;
    if (bytes) files[`kit/${spec.id}.png`] = bytes;
  }

  const proofImages = {
    claro: await renderSvgPng(markup, { width: 640, background: '#ffffff' }),
    oscuro: await renderSvgPng(markup, { width: 640, background: '#111111' }),
    tinta: await renderSvgPng(markup, { width: 640, background: '#ffffff', mode: 'ink', ink: brand.roles.ink }),
    gris: await renderSvgPng(markup, { width: 640, background: '#ffffff', mode: 'gray' }),
    mini: await renderSvgPng(markup, { width: Math.max(brand.minSizePx, 16), background: brand.roles.paper }),
  };
  for (const [name, image] of Object.entries(proofImages)) {
    const bytes = image ? dataUrlToBytes(image) : null;
    if (bytes) files[`pruebas/prueba-${name}.png`] = bytes;
  }

  files['manual-de-marca.pdf'] = await buildManual(
    brand,
    proofImages,
    report.items.map((item) => `${item.status === 'pass' ? 'Pasa' : item.status === 'warn' ? 'Aviso' : 'Falla'}: ${item.label}. ${item.detail}`)
  );

  const zipped = zipSync(files);
  const blob = new Blob([toArrayBuffer(zipped)], { type: 'application/zip' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${slug(brand.name)}-paquete-de-marca.zip`;
  link.click();
  URL.revokeObjectURL(url);
  return { ok: true };
}
