// ============================================================
//  Mes vidéos : envoi, lecture (avec avance rapide), renommer, supprimer.
//  Fichiers dans R2 (liaison « MEDIA »), liste dans D1.
// ============================================================
import { json, err, handle, db, requireUser, randHex, limited, readJson } from '../../_lib.js';

const TYPES = /^(video\/(mp4|webm|quicktime)|image\/(png|jpeg|webp)|audio\/(mpeg|mp4|wav|x-wav|ogg|webm|aac))$/;
const cleanName = (n) => String(n || 'fichier').replace(/[\u0000-\u001f<>"\\/]/g, '').trim().slice(0, 120) || 'fichier';

export const onRequest = handle(async ({ request: req, env, params }) => {
  const u = await requireUser(env, req);
  const D = await db(env);
  if (!env.MEDIA) return err('no-storage', 'Le stockage des vidéos n\'est pas branché (liaison R2 « MEDIA »).', 503);
  const id = (params.path || [])[0];
  const quota = Number(env.QUOTA_MB || 2048) * 1048576, maxFile = Number(env.MAX_UPLOAD_MB || 95) * 1048576;

  if (!id && req.method === 'GET') {
    const kind = new URL(req.url).searchParams.get('kind');
    const rows = await D.prepare('SELECT id, kind, name, type, size, created_at FROM media WHERE user_id = ?' + (kind ? ' AND kind = ?' : '') + ' ORDER BY created_at DESC LIMIT 500')
      .bind(...(kind ? [u.id, kind] : [u.id])).all();
    const used = await D.prepare('SELECT COALESCE(SUM(size),0) AS s FROM media WHERE user_id = ?').bind(u.id).first();
    return json({ items: rows.results, used: used.s, quota, maxFile });
  }

  if (!id && req.method === 'POST') {
    if (await limited(env, req, 'upload', 60, 3600000)) return err('rate', 'Trop d\'envois. Réessaie plus tard.', 429);
    const q = new URL(req.url).searchParams;
    const type = (req.headers.get('Content-Type') || '').split(';')[0].trim().toLowerCase();
    const size = Number(req.headers.get('Content-Length') || 0);
    const kind = q.get('kind') === 'export' ? 'export' : 'source';
    if (!TYPES.test(type)) return err('type', 'Format de fichier refusé.');
    if (!size) return err('size', 'Taille inconnue.');
    if (size > maxFile) return err('size', `Fichier trop gros (max ${Math.round(maxFile / 1048576)} Mo par fichier).`, 413);
    const used = await D.prepare('SELECT COALESCE(SUM(size),0) AS s FROM media WHERE user_id = ?').bind(u.id).first();
    if (used.s + size > quota) return err('quota', 'Ton espace est plein. Supprime des vidéos pour faire de la place.', 413);
    const mid = randHex(12);
    await env.MEDIA.put(`u/${u.id}/${mid}`, req.body, { httpMetadata: { contentType: type } });
    await D.prepare('INSERT INTO media (id, user_id, kind, name, type, size, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(mid, u.id, kind, cleanName(q.get('name')), type, size, Date.now()).run();
    return json({ ok: true, id: mid });
  }

  if (!/^[0-9a-f]{24}$/.test(id || '')) return err('not-found', 'Introuvable.', 404);
  const row = await D.prepare('SELECT * FROM media WHERE id = ? AND user_id = ?').bind(id, u.id).first();
  if (!row) return err('not-found', 'Introuvable.', 404);
  const key = `u/${u.id}/${id}`;

  if (req.method === 'GET' || req.method === 'HEAD') {
    const obj = await env.MEDIA.get(key, { range: req.headers });
    if (!obj) return err('not-found', 'Fichier manquant.', 404);
    const h = new Headers({
      'Content-Type': row.type, 'Accept-Ranges': 'bytes', 'Cache-Control': 'private, max-age=3600',
      'Content-Security-Policy': "default-src 'none'; sandbox", 'X-Content-Type-Options': 'nosniff',
      'Content-Disposition': `${new URL(req.url).searchParams.has('dl') ? 'attachment' : 'inline'}; filename*=UTF-8''${encodeURIComponent(row.name)}`,
    });
    let status = 200;
    if (obj.range && req.headers.get('Range')) {
      const off = obj.range.offset ?? 0, len = obj.range.length ?? obj.size - off;
      h.set('Content-Range', `bytes ${off}-${off + len - 1}/${obj.size}`); h.set('Content-Length', String(len)); status = 206;
    } else h.set('Content-Length', String(obj.size));
    return new Response(req.method === 'HEAD' ? null : obj.body, { status, headers: h });
  }
  if (req.method === 'PATCH') {
    const b = await readJson(req); if (!b) return err('bad', 'Requête invalide.');
    await D.prepare('UPDATE media SET name = ? WHERE id = ?').bind(cleanName(b.name), id).run();
    return json({ ok: true });
  }
  if (req.method === 'DELETE') {
    await env.MEDIA.delete(key);
    await D.prepare('DELETE FROM media WHERE id = ?').bind(id).run();
    return json({ ok: true });
  }
  return err('method', 'Méthode non permise.', 405);
});
