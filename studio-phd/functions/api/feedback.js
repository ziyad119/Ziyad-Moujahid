// Remarques des visiteurs : envoi public (limité), lecture réservée au propriétaire (secret ADMIN_TOKEN).
import { json, err, handle, db, readJson, limited, currentUser, randHex, sameText, sha256 } from '../_lib.js';

export const onRequestPost = handle(async ({ request, env }) => {
  if (!env.DB) return json({ ok: true, stored: false });
  if (await limited(env, request, 'fb', 15, 3600000)) return err('rate', 'Trop de remarques, réessaie plus tard.', 429);
  const b = await readJson(request, 8000);
  const text = typeof b?.text === 'string' ? b.text.trim().slice(0, 1000) : '';
  if (!text) return err('bad', 'Remarque vide.');
  const applied = Array.isArray(b.applied) ? b.applied.filter((x) => typeof x === 'string').slice(0, 10).map((x) => x.slice(0, 120)) : [];
  const u = await currentUser(env, request);
  await (await db(env)).prepare('INSERT INTO feedback (id, user_id, text, applied, created_at) VALUES (?, ?, ?, ?, ?)')
    .bind(randHex(12), u?.id || null, text, JSON.stringify(applied), Date.now()).run();
  return json({ ok: true, stored: true });
});

export const onRequestGet = handle(async ({ request, env }) => {
  const tok = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  const ok = env.ADMIN_TOKEN && env.ADMIN_TOKEN.length >= 16 && tok && sameText(await sha256(tok), await sha256(env.ADMIN_TOKEN));
  if (!ok) { await new Promise((r) => setTimeout(r, 500)); return err('auth', 'Jeton refusé.', 401); }
  const D = await db(env);
  const r = await D.prepare('SELECT text, applied, created_at FROM feedback ORDER BY created_at DESC LIMIT 300').all();
  return json({ items: r.results.map((x) => ({ text: x.text, applied: JSON.parse(x.applied || '[]'), date: new Date(x.created_at).toISOString() })) });
});
