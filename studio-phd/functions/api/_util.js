// Outils partagés : réponses JSON, même origine, limite de débit par IP.
export const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});

export function sameOrigin(request) {
  const o = request.headers.get('origin');
  if (!o) return true; // requêtes sans Origin (même site, GET simple)
  try { return new URL(o).host === new URL(request.url).host; } catch { return false; }
}

// Limite simple en mémoire du worker (+ KV si présent) : max `limit` requêtes par `windowSec` par IP.
const mem = new Map();
export async function rateLimited(request, env, bucket, limit, windowSec) {
  const ip = request.headers.get('cf-connecting-ip') || 'x';
  const slot = Math.floor(Date.now() / 1000 / windowSec);
  const key = `rl:${bucket}:${ip}:${slot}`;
  let n = (mem.get(key) || 0) + 1; mem.set(key, n);
  if (mem.size > 5000) mem.clear();
  if (env.FEEDBACK) {
    const v = parseInt((await env.FEEDBACK.get(key)) || '0', 10) + 1;
    await env.FEEDBACK.put(key, String(v), { expirationTtl: Math.max(60, windowSec * 2) });
    n = Math.max(n, v);
  }
  return n > limit;
}

export async function readJson(request, maxBytes) {
  const len = parseInt(request.headers.get('content-length') || '0', 10);
  if (len > maxBytes) throw new Error('too big');
  const txt = await request.text();
  if (txt.length > maxBytes) throw new Error('too big');
  return JSON.parse(txt);
}
