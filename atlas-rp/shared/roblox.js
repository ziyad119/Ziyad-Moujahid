// ============================================================
//  Le « bot » Roblox : cherche un joueur, récupère sa photo,
//  et lit sa description pour vérifier le code ATLAS-XXXX.
// ============================================================
import { toB64 } from './util.js';

async function headshot(id, size) {
  try {
    const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${id}&size=${size}&format=Png&isCircular=false`);
    const tj = await t.json();
    const it = tj.data && tj.data[0];
    if (it && it.state === 'Completed' && it.imageUrl && /^https:\/\/[a-z0-9.-]+\.rbxcdn\.com\//.test(it.imageUrl)) {
      const im = await fetch(it.imageUrl);
      if (im.ok) {
        const buf = await im.arrayBuffer();
        if (buf.byteLength > 0 && buf.byteLength < 600000) return 'data:image/png;base64,' + toB64(buf);
      }
    }
  } catch (e) {}
  return null;
}

// Le bot cherche le joueur sur Roblox et récupère sa photo de profil (et sa miniature si thumb = true)
export async function robloxLookup(username, { thumb = false } = {}) {
  try {
    const r = await fetch('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    });
    if (!r.ok) return { found: false, error: true };
    const j = await r.json();
    const u = j.data && j.data[0];
    if (!u) return { found: false };
    const photo = await headshot(u.id, '420x420');
    const res = { found: true, id: String(u.id), name: u.name, displayName: u.displayName, photo };
    if (thumb && photo) res.thumb = await headshot(u.id, '150x150');
    return res;
  } catch (e) {
    return { found: false, error: true };
  }
}

// Profil complet (avec la description) : https://users.roblox.com/v1/users/{id}
export async function robloxUser(id) {
  if (!/^\d{1,20}$/.test(String(id || ''))) return null;
  try {
    const r = await fetch(`https://users.roblox.com/v1/users/${id}`, { headers: { Accept: 'application/json' } });
    if (!r.ok) return null;
    const u = await r.json();
    return { id: String(u.id), name: u.name, displayName: u.displayName, description: String(u.description || ''), isBanned: !!u.isBanned };
  } catch (e) {
    return null;
  }
}

// Code à mettre dans la description Roblox. Uniquement des lettres faciles à lire
// (Roblox masque parfois les suites de chiffres avec des ####).
export function makeVerifyCode() {
  const L = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const r = crypto.getRandomValues(new Uint8Array(4));
  return 'ATLAS-' + [...r].map((x) => L[x % L.length]).join('');
}

// Vrai si la description contient le code (on ignore les espaces, tirets et majuscules)
export function descriptionHasCode(description, code) {
  const norm = (s) => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  const c = norm(code);
  return c.length >= 9 && norm(description).includes(c);
}

// Juste l'identifiant Roblox d'un nom (sans les photos)
export async function robloxIdByName(username) {
  try {
    const r = await fetch('https://users.roblox.com/v1/usernames/users', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ usernames: [username], excludeBannedUsers: true }),
    });
    if (!r.ok) return null;
    const j = await r.json();
    const u = j.data && j.data[0];
    return u ? String(u.id) : null;
  } catch (e) {
    return null;
  }
}
