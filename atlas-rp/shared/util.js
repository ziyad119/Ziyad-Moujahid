// ============================================================
//  Outils communs aux deux Workers (sécurité, JSON, anti-spam…)
// ============================================================

export const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
  'Cross-Origin-Opener-Policy': 'same-origin',
};

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC_HEADERS, ...headers },
  });

// CSP stricte. Turnstile (anti-robots) a besoin de son script et de son cadre.
export function csp(turnstile) {
  const ts = turnstile ? ' https://challenges.cloudflare.com' : '';
  return (
    "default-src 'none'; script-src 'unsafe-inline'" + ts + "; style-src 'unsafe-inline'; img-src 'self' data: blob:; " +
    "connect-src 'self'" + ts + "; font-src 'self'; frame-src" + (ts || " 'none'") +
    "; base-uri 'none'; form-action 'self'; frame-ancestors 'none'"
  );
}

export function html(body, { turnstile = false, status = 200 } = {}) {
  return new Response(body, {
    status,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': csp(turnstile), 'Cache-Control': 'no-store', ...SEC_HEADERS },
  });
}

export function redirect(location, headers = {}) {
  return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'no-store', ...SEC_HEADERS, ...headers } });
}

export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
export const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

export async function sha256(t) {
  return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
}

// Comparaison en temps constant
export function sameText(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function clientIp(req) { return req.headers.get('CF-Connecting-IP') || 'inconnu'; }

async function ipKey(req, action) {
  return action + ':' + (await sha256('atlas:' + clientIp(req))).slice(0, 32);
}

// Limite anti-spam : au plus `max` actions par `windowMs` pour une même clé (IP hachée)
export async function limited(env, req, action, max, windowMs, record = true) {
  const key = await ipKey(req, action);
  const now = Date.now();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(now - 86400000).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE k = ? AND ts > ?').bind(key, now - windowMs).first();
  if (r && r.n >= max) return true;
  if (record) await env.DB.prepare('INSERT INTO hits (k, ts) VALUES (?, ?)').bind(key, now).run();
  return false;
}

export async function hit(env, req, action) {
  await env.DB.prepare('INSERT INTO hits (k, ts) VALUES (?, ?)').bind(await ipKey(req, action), Date.now()).run();
}

// Bloque les requêtes envoyées depuis un autre site (anti-CSRF)
export function badOrigin(req, url) {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const o = req.headers.get('Origin');
  return !!o && o !== url.origin;
}

// Lit le JSON envoyé, avec une taille maximale. Renvoie null si c'est invalide ou trop gros.
export async function readJson(req, maxBytes = 64 * 1024) {
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > maxBytes) return null;
  try {
    const t = await req.text();
    if (t.length > maxBytes) return null;
    const v = JSON.parse(t);
    return v && typeof v === 'object' ? v : null;
  } catch (e) {
    return null;
  }
}

export function toB64(buf) {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(s) {
  const bin = atob(s);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

export function ageFrom(b) {
  const [y, m, d] = b.split('-').map(Number);
  const n = new Date();
  let a = n.getUTCFullYear() - y;
  const dm = n.getUTCMonth() + 1 - m;
  if (dm < 0 || (dm === 0 && n.getUTCDate() < d)) a--;
  return a;
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

// Petit stockage clé → valeur dans la base (réglages partagés entre les deux Workers)
export async function getSetting(env, k) {
  try {
    const r = await env.DB.prepare('SELECT v FROM settings WHERE k = ?').bind(k).first();
    return r ? r.v : null;
  } catch (e) {
    return null;
  }
}
export async function setSetting(env, k, v) {
  await env.DB.prepare('INSERT OR REPLACE INTO settings (k, v) VALUES (?, ?)').bind(k, String(v)).run();
}

// Adresse publique du site joueur (pour les liens et le QR code).
// PUBLIC_URL si elle est définie, sinon celle que le Worker client a enregistrée.
export async function publicUrl(env) {
  const v = env.PUBLIC_URL || (await getSetting(env, 'origin')) || '';
  return /^https?:\/\/[^\s/]+$/.test(String(v).replace(/\/$/, '')) ? String(v).replace(/\/$/, '') : '';
}

// Les réglages de la page sont injectés en JSON : on échappe « < » pour ne jamais fermer la balise <script>.
export function pageConfig(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function getCookie(req, name) {
  const c = req.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
