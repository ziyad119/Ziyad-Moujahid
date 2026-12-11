// Projets de montage sauvegardés dans le compte (la timeline, les réglages, les textes).
import { json, err, handle, db, requireUser, randHex, readJson } from '../../_lib.js';

export const onRequest = handle(async ({ request: req, env, params }) => {
  const u = await requireUser(env, req);
  const D = await db(env);
  const id = (params.path || [])[0];
  if (!id && req.method === 'GET') {
    const r = await D.prepare('SELECT id, name, updated_at, created_at, length(data) AS size FROM projects WHERE user_id = ? ORDER BY updated_at DESC LIMIT 200').bind(u.id).all();
    return json({ items: r.results });
  }
  if (!id && req.method === 'POST') {
    const b = await readJson(req, 512 * 1024); if (!b || typeof b.data !== 'object') return err('bad', 'Projet invalide.');
    const n = await D.prepare('SELECT COUNT(*) AS n FROM projects WHERE user_id = ?').bind(u.id).first();
    if (n.n >= 200) return err('quota', 'Tu as déjà 200 projets. Supprimes-en quelques-uns.');
    const pid = randHex(12), now = Date.now();
    await D.prepare('INSERT INTO projects (id, user_id, name, data, updated_at, created_at) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(pid, u.id, String(b.name || 'Mon projet').slice(0, 80), JSON.stringify(b.data), now, now).run();
    return json({ ok: true, id: pid });
  }
  if (!/^[0-9a-f]{24}$/.test(id || '')) return err('not-found', 'Introuvable.', 404);
  const row = await D.prepare('SELECT * FROM projects WHERE id = ? AND user_id = ?').bind(id, u.id).first();
  if (!row) return err('not-found', 'Introuvable.', 404);
  if (req.method === 'GET') return json({ id: row.id, name: row.name, data: JSON.parse(row.data), updated_at: row.updated_at });
  if (req.method === 'PUT') {
    const b = await readJson(req, 512 * 1024); if (!b || typeof b.data !== 'object') return err('bad', 'Projet invalide.');
    await D.prepare('UPDATE projects SET name = ?, data = ?, updated_at = ? WHERE id = ?').bind(String(b.name || row.name).slice(0, 80), JSON.stringify(b.data), Date.now(), id).run();
    return json({ ok: true, id });
  }
  if (req.method === 'DELETE') { await D.prepare('DELETE FROM projects WHERE id = ?').bind(id).run(); return json({ ok: true }); }
  return err('method', 'Méthode non permise.', 405);
});
