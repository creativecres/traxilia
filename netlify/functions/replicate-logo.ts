import { handleReplicateRequest, type ReplicateRequest } from '../../src/core/brand/replicateProxy.ts';

function token(): string | undefined {
  const netlify = (globalThis as { Netlify?: { env?: { get?: (name: string) => string | undefined } } }).Netlify;
  return netlify?.env?.get?.('REPLICATE_API_TOKEN') || process.env.REPLICATE_API_TOKEN;
}

export default async function replicateLogo(req: Request): Promise<Response> {
  if (req.method !== 'POST') {
    return Response.json({ error: 'Método no permitido.' }, { status: 405 });
  }
  let body: ReplicateRequest;
  try {
    body = await req.json() as ReplicateRequest;
  } catch {
    return Response.json({ error: 'El cuerpo no es JSON.' }, { status: 400 });
  }
  const result = await handleReplicateRequest(body, token());
  return Response.json(result.body, { status: result.status });
}
