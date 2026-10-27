/**
 * Llamadas a Replicate desde el servidor.
 * El token no sale de esta función hacia el navegador.
 */

export interface ReplicateRequest {
  action: 'propose' | 'style' | 'vectorize';
  prompt?: string;
  image?: string;
}

export interface ReplicateResponse {
  svg?: string;
  styleId?: string;
  error?: string;
}

interface Prediction {
  id?: string;
  status?: string;
  output?: unknown;
  error?: string;
}

const MODELS = {
  propose: 'recraft-ai/recraft-v4.1-svg',
  style: 'recraft-ai/recraft-v4-styles-svg',
  vectorize: 'recraft-ai/recraft-vectorize',
} as const;

async function runModel(token: string, model: string, input: Record<string, unknown>): Promise<unknown> {
  const created = await fetch(`https://api.replicate.com/v1/models/${model}/predictions`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      Prefer: 'wait=60',
    },
    body: JSON.stringify({ input }),
  });
  if (!created.ok) {
    const text = await created.text();
    throw new Error(text.slice(0, 400) || `Replicate respondió ${created.status}`);
  }
  let prediction = await created.json() as Prediction;
  const started = Date.now();
  while (prediction.status && !['succeeded', 'failed', 'canceled'].includes(prediction.status) && Date.now() - started < 70000) {
    await new Promise((resolve) => setTimeout(resolve, 1500));
    const poll = await fetch(`https://api.replicate.com/v1/predictions/${prediction.id}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    prediction = await poll.json() as Prediction;
  }
  if (prediction.status !== 'succeeded') {
    throw new Error(typeof prediction.error === 'string' ? prediction.error : 'La predicción no terminó.');
  }
  return prediction.output;
}

async function outputToSvg(output: unknown): Promise<{ svg: string; styleId?: string }> {
  let url = '';
  let styleId: string | undefined;
  if (typeof output === 'string') url = output;
  else if (output && typeof output === 'object') {
    const record = output as { image?: string; style_id?: string | null };
    url = record.image || '';
    if (record.style_id) styleId = record.style_id;
  }
  if (!url) throw new Error('Replicate no devolvió un archivo.');
  if (url.trim().startsWith('<svg')) return { svg: url, styleId };
  const file = await fetch(url);
  if (!file.ok) throw new Error('No se pudo descargar el SVG.');
  const svg = await file.text();
  if (!svg.includes('<svg')) throw new Error('La respuesta no es un SVG.');
  return { svg, styleId };
}

export async function handleReplicateRequest(body: ReplicateRequest, token: string | undefined): Promise<{ status: number; body: ReplicateResponse }> {
  if (!token) return { status: 503, body: { error: 'Falta REPLICATE_API_TOKEN en el servidor.' } };
  if (!body || (body.action !== 'propose' && body.action !== 'style' && body.action !== 'vectorize')) {
    return { status: 400, body: { error: 'Acción no reconocida.' } };
  }
  try {
    let output: unknown;
    if (body.action === 'propose') {
      if (!body.prompt?.trim()) return { status: 400, body: { error: 'Falta el brief del isotipo.' } };
      output = await runModel(token, MODELS.propose, { prompt: body.prompt, aspect_ratio: '1:1' });
    } else if (body.action === 'style') {
      if (!body.prompt?.trim() || !body.image) return { status: 400, body: { error: 'Faltan el brief o la imagen de estilo.' } };
      output = await runModel(token, MODELS.style, {
        prompt: body.prompt,
        aspect_ratio: '1:1',
        style_reference_images: [body.image],
      });
    } else {
      if (!body.image) return { status: 400, body: { error: 'Falta la imagen a vectorizar.' } };
      output = await runModel(token, MODELS.vectorize, { image: body.image });
    }
    const svg = await outputToSvg(output);
    return { status: 200, body: svg };
  } catch (error) {
    return { status: 502, body: { error: error instanceof Error ? error.message : 'Replicate no respondió.' } };
  }
}
