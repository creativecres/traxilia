/**
 * Cliente del servicio de propuestas. El token permanece en el servidor.
 */

import { svgBridge } from '../svgEngine/svgCanvasBridge';
import { renderSvgPng } from './brandProofs';
import { wrapProposal } from './svgSanitize';
import { getBrandSystem, setBrandSystem } from './brandSystem';

export const REPLICATE_COST_NOTICE = 'Esta llamada a Replicate tiene costo. El resultado entra como un grupo editable y se puede deshacer. ¿Continuar?';

async function callReplicate(body: { action: 'propose' | 'style' | 'vectorize'; prompt?: string; image?: string }): Promise<{ svg: string; styleId?: string }> {
  const response = await fetch('/.netlify/functions/replicate-logo', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({})) as { svg?: string; styleId?: string; error?: string };
  if (!response.ok || !data.svg) {
    throw new Error(data.error || 'No se pudo contactar el servicio de propuestas.');
  }
  return { svg: data.svg, styleId: data.styleId };
}

export function insertProposalSvg(markup: string): boolean {
  const wrapped = wrapProposal(markup);
  return Boolean(svgBridge.insertSvgGroup(wrapped));
}

export async function proposeIsotype(prompt: string): Promise<void> {
  const result = await callReplicate({ action: 'propose', prompt });
  if (!insertProposalSvg(result.svg)) throw new Error('No se pudo insertar la propuesta en el lienzo.');
}

export async function continueBrandStyle(prompt: string): Promise<void> {
  const markup = svgBridge.getSvgString();
  const image = await renderSvgPng(markup, { width: 768, background: '#ffffff' });
  if (!image) throw new Error('No hay un logo en el lienzo para usar como estilo.');
  const result = await callReplicate({ action: 'style', prompt, image });
  if (result.styleId) setBrandSystem({ ...getBrandSystem(), styleId: result.styleId });
  if (!insertProposalSvg(result.svg)) throw new Error('No se pudo insertar la variante de estilo.');
}

export async function vectorizeColorImage(image: string): Promise<void> {
  const result = await callReplicate({ action: 'vectorize', image });
  if (!insertProposalSvg(result.svg)) throw new Error('No se pudo insertar el vector a color.');
}
