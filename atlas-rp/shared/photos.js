// ============================================================
//  Photos des cartes
//  - Si le Worker a une liaison R2 nommée PHOTOS : les images vont dans R2,
//    et D1 garde seulement le chemin (ex : « r2:cards/<id>/photo »).
//  - Sinon : comme avant, l'image est gardée dans D1 (data URL).
//  Les deux formats sont lus partout, donc les anciennes cartes marchent toujours.
// ============================================================
import { toB64, fromB64 } from './util.js';

const DATA_URL = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/;

export function r2On(env) { return !!(env.PHOTOS && typeof env.PHOTOS.put === 'function'); }

export function parseDataUrl(s) {
  const m = typeof s === 'string' && s.match(DATA_URL);
  if (!m) return null;
  try { return { type: m[1], bytes: fromB64(m[2]) }; } catch (e) { return null; }
}

export function validImageDataUrl(s, maxLen) {
  return typeof s === 'string' && s.length < maxLen && DATA_URL.test(s) ? s : null;
}

// Enregistre une image (data URL). Renvoie ce qu'il faut garder dans D1.
export async function savePhoto(env, key, dataUrl) {
  if (!dataUrl) return null;
  if (!r2On(env)) return dataUrl;
  const p = parseDataUrl(dataUrl);
  if (!p) return null;
  await env.PHOTOS.put(key, p.bytes, { httpMetadata: { contentType: p.type } });
  return 'r2:' + key;
}

// Lit une image (data URL ou chemin R2) → { type, bytes }
export async function loadPhoto(env, ref) {
  if (!ref) return null;
  if (ref.startsWith('data:')) return parseDataUrl(ref);
  if (ref.startsWith('r2:') && r2On(env)) {
    const o = await env.PHOTOS.get(ref.slice(3));
    if (!o) return null;
    const type = (o.httpMetadata && o.httpMetadata.contentType) || 'image/jpeg';
    if (!/^image\/(png|jpeg|webp)$/.test(type)) return null;
    return { type, bytes: new Uint8Array(await o.arrayBuffer()) };
  }
  return null;
}

export async function loadPhotoDataUrl(env, ref) {
  if (ref && ref.startsWith('data:')) return ref;
  const p = await loadPhoto(env, ref);
  return p ? `data:${p.type};base64,${toB64(p.bytes)}` : null;
}

// Supprime tous les fichiers R2 d'une carte (photo, photo postée, miniature, image de la carte)
export async function deleteCardFiles(env, cardId) {
  if (!r2On(env) || !cardId) return;
  try {
    const l = await env.PHOTOS.list({ prefix: `cards/${cardId}/` });
    const keys = (l.objects || []).map((o) => o.key);
    if (keys.length) await env.PHOTOS.delete(keys);
  } catch (e) {}
}

// Déplace les anciennes photos (gardées dans D1) vers R2, par petits paquets.
export async function migrateToR2(env, max = 20) {
  if (!r2On(env)) return { moved: 0, left: 0 };
  const { results } = await env.DB.prepare(
    "SELECT id, photo, upload, thumb FROM cards WHERE photo LIKE 'data:%' OR upload LIKE 'data:%' OR thumb LIKE 'data:%' LIMIT ?"
  ).bind(max).all();
  let moved = 0;
  for (const c of results) {
    const photo = c.photo && c.photo.startsWith('data:') ? await savePhoto(env, `cards/${c.id}/photo`, c.photo) : c.photo;
    const upload = c.upload && c.upload.startsWith('data:') ? await savePhoto(env, `cards/${c.id}/upload`, c.upload) : c.upload;
    const thumb = c.thumb && c.thumb.startsWith('data:') ? await savePhoto(env, `cards/${c.id}/thumb`, c.thumb) : c.thumb;
    await env.DB.prepare('UPDATE cards SET photo = ?, upload = ?, thumb = ? WHERE id = ?').bind(photo, upload, thumb, c.id).run();
    moved++;
  }
  const left = await env.DB.prepare(
    "SELECT COUNT(*) AS n FROM cards WHERE photo LIKE 'data:%' OR upload LIKE 'data:%' OR thumb LIKE 'data:%'"
  ).first();
  return { moved, left: left ? left.n : 0 };
}

export async function legacyPhotoCount(env) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM cards WHERE photo LIKE 'data:%' OR upload LIKE 'data:%'").first();
  return r ? r.n : 0;
}

// Vérifie qu'un fichier est bien un PNG (signature des 8 premiers octets)
export function isPng(bytes) {
  const sig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  return bytes && bytes.length > 8 && sig.every((b, i) => bytes[i] === b);
}
