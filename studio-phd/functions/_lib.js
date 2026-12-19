// ============================================================
//  Studio PHD — outils serveur partagés (sécurité, base, sessions, e-mails)
// ============================================================
export const SEC = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Cache-Control': 'no-store',
};

export const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...SEC, ...headers } });

export const err = (code, message, status = 400) => json({ error: code, message }, status);

export const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
export const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
export const b64url = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const b64urlText = (s) => b64url(new TextEncoder().encode(s));
export async function sha256(t) { return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))); }

export function sameText(a, b) {
  a = String(a); b = String(b);
  if (a.length !== b.length) return false;
  let r = 0; for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}

export function badOrigin(req) {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const o = req.headers.get('Origin');
  return !!o && o !== new URL(req.url).origin;
}

export async function readJson(req, max = 64 * 1024) {
  const len = Number(req.headers.get('Content-Length') || 0);
  if (len > max) return null;
  try { const t = await req.text(); if (t.length > max) return null; const v = JSON.parse(t); return v && typeof v === 'object' ? v : null; }
  catch (e) { return null; }
}

export function getCookie(req, name) {
  const m = (req.headers.get('Cookie') || '').match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}
export const cookie = (name, value, maxAge, sameSite = 'Lax') =>
  `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=${sameSite}; Max-Age=${maxAge}`;

// ---------- base D1 (créée et mise à jour toute seule) ----------
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, pass_hash TEXT, pass_salt TEXT,
     google_sub TEXT UNIQUE, apple_sub TEXT UNIQUE, settings TEXT DEFAULT '{}', created_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS sessions (id_hash TEXT PRIMARY KEY, user_id TEXT, created_at INTEGER, expires_at INTEGER, ua TEXT)`,
  `CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS resets (token_hash TEXT PRIMARY KEY, user_id TEXT, expires_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS oauth_states (state_hash TEXT PRIMARY KEY, provider TEXT, verifier TEXT, nonce TEXT, expires_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS media (id TEXT PRIMARY KEY, user_id TEXT, kind TEXT, name TEXT, type TEXT, size INTEGER, created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS media_user ON media(user_id)`,
  `CREATE TABLE IF NOT EXISTS projects (id TEXT PRIMARY KEY, user_id TEXT, name TEXT, data TEXT, updated_at INTEGER, created_at INTEGER)`,
  `CREATE INDEX IF NOT EXISTS projects_user ON projects(user_id)`,
  `CREATE TABLE IF NOT EXISTS feedback (id TEXT PRIMARY KEY, user_id TEXT, text TEXT, applied TEXT, created_at INTEGER)`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT, ts INTEGER)`,
  `CREATE INDEX IF NOT EXISTS hits_k ON hits(k, ts)`,
];
let schemaReady = false;
export async function db(env) {
  if (!env.DB) throw Object.assign(new Error('no-db'), { code: 'no-db' });
  if (!schemaReady) { await env.DB.batch(SCHEMA.map((s) => env.DB.prepare(s))); schemaReady = true; }
  return env.DB;
}

// ---------- anti-spam (par IP hachée, et par clé libre) ----------
export async function limited(env, req, action, max, windowMs, extra = '') {
  const D = await db(env);
  const key = action + ':' + (await sha256('phd:' + (req.headers.get('CF-Connecting-IP') || 'x') + extra)).slice(0, 32);
  const now = Date.now();
  if (Math.random() < 0.05) await D.prepare('DELETE FROM hits WHERE ts < ?').bind(now - 86400000).run();
  const r = await D.prepare('SELECT COUNT(*) AS n FROM hits WHERE k = ? AND ts > ?').bind(key, now - windowMs).first();
  if (r && r.n >= max) return true;
  await D.prepare('INSERT INTO hits (k, ts) VALUES (?, ?)').bind(key, now).run();
  return false;
}

// ---------- mots de passe (PBKDF2-SHA256, 100 000 itérations, sel par compte) ----------
export async function hashPassword(pw, saltHex) {
  const salt = saltHex || randHex(16);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(salt), iterations: 100000 }, key, 256);
  return { hash: hex(bits), salt };
}
export function passwordProblem(pw, email) {
  if (typeof pw !== 'string' || pw.length < 8) return 'Le mot de passe doit faire au moins 8 caractères.';
  if (pw.length > 200) return 'Mot de passe trop long.';
  if (!/[A-Za-zÀ-ɏ؀-ۿ]/.test(pw) || !/\d/.test(pw)) return 'Mets au moins une lettre et un chiffre.';
  const low = pw.toLowerCase();
  if (['password1', 'motdepasse1', '12345678a', 'azerty123', 'qwerty123'].includes(low) || (email && low.includes(String(email).split('@')[0].toLowerCase()) && String(email).split('@')[0].length > 3))
    return 'Ce mot de passe est trop facile à deviner.';
  return null;
}
export const validEmail = (e) => typeof e === 'string' && e.length <= 200 && /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(e);

// ---------- sessions ----------
const SESSION_DAYS = 30;
export async function createSession(env, req, userId) {
  const D = await db(env);
  const token = randHex(32), now = Date.now();
  await D.prepare('INSERT INTO sessions (id_hash, user_id, created_at, expires_at, ua) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(token), userId, now, now + SESSION_DAYS * 86400000, (req.headers.get('User-Agent') || '').slice(0, 160)).run();
  if (Math.random() < 0.1) await D.prepare('DELETE FROM sessions WHERE expires_at < ?').bind(now).run();
  return cookie('phd_sess', token, SESSION_DAYS * 86400);
}
export async function currentUser(env, req) {
  const tok = getCookie(req, 'phd_sess');
  if (!tok || !/^[0-9a-f]{64}$/.test(tok) || !env.DB) return null;
  const D = await db(env);
  const s = await D.prepare('SELECT user_id, expires_at FROM sessions WHERE id_hash = ?').bind(await sha256(tok)).first();
  if (!s || s.expires_at < Date.now()) return null;
  return D.prepare('SELECT id, email, name, pass_hash IS NOT NULL AS has_password, google_sub IS NOT NULL AS google, apple_sub IS NOT NULL AS apple, settings, created_at FROM users WHERE id = ?').bind(s.user_id).first();
}
export const publicUser = (u) => u && ({ id: u.id, email: u.email, name: u.name, hasPassword: !!u.has_password, google: !!u.google, apple: !!u.apple, settings: safeParse(u.settings), createdAt: u.created_at });
export function safeParse(s) { try { return JSON.parse(s || '{}'); } catch (e) { return {}; } }

// ---------- e-mail (Resend) ----------
export async function sendMail(env, to, subject, text, htmlBody) {
  if (!env.RESEND_API_KEY) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: env.MAIL_FROM || 'Studio PHD <onboarding@resend.dev>', to: [to], subject, text, html: htmlBody }),
  });
  return r.ok;
}
export const escapeHtml = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export async function requireUser(env, req) {
  const u = await currentUser(env, req);
  if (!u) throw Object.assign(new Error('auth'), { response: err('auth', 'Connecte-toi d\'abord.', 401) });
  return u;
}
export function handle(fn) {
  return async (ctx) => {
    try {
      // Seul le retour d'Apple (POST depuis appleid.apple.com) vient d'un autre site ; il est protégé par l'état OAuth.
      const p = new URL(ctx.request.url).pathname;
      if (p !== '/api/auth/apple/callback' && badOrigin(ctx.request)) return err('origin', 'Origine refusée.', 403);
      return await fn(ctx);
    } catch (e) {
      if (e.response) return e.response;
      if (e.code === 'no-db') return err('no-db', 'La base de données n\'est pas branchée (liaison D1 « DB »).', 503);
      console.error(e);
      return err('server', 'Erreur du serveur.', 500);
    }
  };
}
