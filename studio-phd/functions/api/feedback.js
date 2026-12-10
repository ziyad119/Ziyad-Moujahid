// Remarques des visiteurs : POST public (limité), GET réservé au propriétaire (jeton secret ADMIN_TOKEN).
import { json, sameOrigin, rateLimited, readJson } from './_util.js';

async function safeEqual(a, b) {
  const enc = new TextEncoder();
  const [x, y] = await Promise.all([crypto.subtle.digest('SHA-256', enc.encode(a)), crypto.subtle.digest('SHA-256', enc.encode(b))]);
  const u = new Uint8Array(x), v = new Uint8Array(y); let d = 0;
  for (let i = 0; i < u.length; i++) d |= u[i] ^ v[i];
  return d === 0;
}

export async function onRequestPost({ request, env }) {
  if (!sameOrigin(request)) return json({ error: 'origine refusée' }, 403);
  if (!env.FEEDBACK) return json({ ok: true, stored: false });
  if (await rateLimited(request, env, 'fb', 10, 3600)) return json({ error: 'Trop de remarques, réessaie plus tard.' }, 429);
  let b; try { b = await readJson(request, 4000); } catch { return json({ error: 'requête invalide' }, 400); }
  const text = typeof b.text === 'string' ? b.text.trim().slice(0, 1000) : '';
  if (!text) return json({ error: 'remarque vide' }, 400);
  const applied = Array.isArray(b.applied) ? b.applied.filter(x => typeof x === 'string').slice(0, 10).map(x => x.slice(0, 100)) : [];
  const date = new Date().toISOString();
  await env.FEEDBACK.put(`fb:${date}:${crypto.randomUUID()}`, JSON.stringify({ text, applied, date }), { expirationTtl: 60 * 60 * 24 * 365 });
  return json({ ok: true, stored: true });
}

export async function onRequestGet({ request, env }) {
  const tok = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!env.ADMIN_TOKEN || env.ADMIN_TOKEN.length < 16 || !tok || !(await safeEqual(tok, env.ADMIN_TOKEN))) {
    await new Promise(r => setTimeout(r, 400));
    return json({ error: 'non autorisé' }, 401);
  }
  if (!env.FEEDBACK) return json({ items: [] });
  const list = await env.FEEDBACK.list({ prefix: 'fb:', limit: 200 });
  const items = (await Promise.all(list.keys.map(k => env.FEEDBACK.get(k.name, 'json')))).filter(Boolean)
    .sort((a, b) => b.date.localeCompare(a.date));
  return json({ items });
}
