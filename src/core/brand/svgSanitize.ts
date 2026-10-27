/**
 * Limpia un SVG llegado de fuera antes de entrar al lienzo.
 * Quita script, eventos y foreignObject. No sustituye el documento.
 */

const ALLOWED = new Set([
  'svg', 'g', 'path', 'rect', 'circle', 'ellipse', 'line', 'polyline', 'polygon',
  'text', 'tspan', 'defs', 'clippath', 'mask', 'lineargradient', 'radialgradient',
  'stop', 'title', 'desc', 'symbol', 'use', 'image',
]);

function localName(el: Element): string {
  return el.tagName.toLowerCase().replace(/^.*:/, '');
}

export function sanitizeSvg(markup: string): string {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  if (parsed.querySelector('parsererror') || localName(parsed.documentElement) !== 'svg') {
    throw new Error('La respuesta no es un SVG utilizable.');
  }
  const cleanNode = (el: Element) => {
    if (!ALLOWED.has(localName(el))) {
      el.remove();
      return;
    }
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      if (name.startsWith('on')) el.removeAttribute(attr.name);
      if ((name === 'href' || name.endsWith(':href')) && /^javascript:/i.test(value)) el.removeAttribute(attr.name);
    }
    for (const child of [...el.children]) cleanNode(child);
  };
  cleanNode(parsed.documentElement);
  return new XMLSerializer().serializeToString(parsed.documentElement);
}

function uniquifyIds(markup: string): string {
  const parsed = new DOMParser().parseFromString(markup, 'image/svg+xml');
  const ids = [...parsed.querySelectorAll('[id]')]
    .map((el) => el.getAttribute('id') || '')
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);
  const stamp = Date.now().toString(36);
  let next = markup;
  ids.forEach((oldId, index) => {
    const fresh = `prop-${stamp}-${index}`;
    next = next
      .replaceAll(`id="${oldId}"`, `id="${fresh}"`)
      .replaceAll(`url(#${oldId})`, `url(#${fresh})`)
      .replaceAll(`href="#${oldId}"`, `href="#${fresh}"`);
  });
  return next;
}

export function wrapProposal(markup: string): string {
  const clean = sanitizeSvg(markup);
  const parsed = new DOMParser().parseFromString(clean, 'image/svg+xml');
  const root = parsed.documentElement;
  const group = parsed.createElementNS('http://www.w3.org/2000/svg', 'g');
  group.setAttribute('data-brand-proposal', 'replicate');
  for (const child of [...root.childNodes]) group.appendChild(child);
  root.appendChild(group);
  return uniquifyIds(new XMLSerializer().serializeToString(root));
}
