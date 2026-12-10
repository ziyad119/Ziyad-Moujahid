// ============================================================
//  Worker Admin — Atlas RP
//  Espace patron / staff : cartes d'identité, équipe, mots de passe
//  Liaison obligatoire : la même base D1, nom de variable  DB
//  Facultatif (pour « mot de passe oublié » par e-mail) :
//    secret RESEND_API_KEY  et variable MAIL_FROM (ex : Atlas RP <noreply@ton-domaine.com>)
// ============================================================

// Compte patron créé automatiquement au premier lancement.
// Le mot de passe n'est PAS écrit ici en clair : seule son empreinte chiffrée est enregistrée.
const OWNER = {
  email: 'ziyad2014aze@gmail.com',
  name: 'Ziyad',
  salt: 'ae2e2a779133c38f29d47a0752e1f40b',
  hash: '0f5924e50b89fca3cf5bf2aff188affabaf33b73db93aa0b128e4e51a0d18077',
};

const ROLES = ['patron', 'gérant', 'staff', 'modérateur', 'développeur'];
const CAN_DELETE = ['patron', 'gérant'];
const CAN_VERIFY = ['patron', 'gérant', 'staff', 'modérateur'];
const SESSION_DAYS = 7;

let ready = false;
async function initDb(env) {
  if (ready) return;
  await env.DB.batch([
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY, card_no TEXT UNIQUE, roblox_username TEXT, roblox_key TEXT UNIQUE,
      roblox_display TEXT, roblox_id TEXT, discord TEXT, language TEXT, birth_date TEXT,
      voice TEXT, photo TEXT, photo_source TEXT, role TEXT DEFAULT 'Bon citoyen',
      policies_accepted INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, ready_at INTEGER DEFAULT 0, access TEXT, upload TEXT, verified INTEGER DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, pass_hash TEXT, salt TEXT, created_at TEXT, must_change INTEGER DEFAULT 0)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS hits (k TEXT, ts INTEGER)`),
    env.DB.prepare(`CREATE INDEX IF NOT EXISTS hits_k ON hits (k, ts)`),
    env.DB.prepare(`CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY, roblox_username TEXT, discord TEXT, email TEXT, age INTEGER, wanted TEXT,
      motivation TEXT, experience TEXT, status TEXT DEFAULT 'en attente', created_at TEXT)`),
  ]);
  for (const col of ['ready_at INTEGER DEFAULT 0', 'access TEXT', 'upload TEXT', 'verified INTEGER DEFAULT 0']) {
    try { await env.DB.prepare('ALTER TABLE cards ADD COLUMN ' + col).run(); } catch (e) {}
  }
  try { await env.DB.prepare('ALTER TABLE staff ADD COLUMN must_change INTEGER DEFAULT 0').run(); } catch (e) {}
  const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM staff').first();
  if (!c || c.n === 0) {
    await env.DB.prepare('INSERT INTO staff (id, email, name, role, pass_hash, salt, created_at, must_change) VALUES (?,?,?,?,?,?,?,1)')
      .bind(crypto.randomUUID(), OWNER.email, OWNER.name, 'patron', OWNER.hash, OWNER.salt, new Date().toISOString()).run();
  }
  ready = true;
}

// ---------- utilitaires ----------
const json = (data, status = 200, headers = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC_HEADERS, ...headers } });

// ---------- sécurité commune ----------
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};
const CSP = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
function html(body) {
  return new Response(body, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP, 'Cache-Control': 'no-store', ...SEC_HEADERS } });
}
async function sha256(t) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}
function clientIp(req) { return req.headers.get('CF-Connecting-IP') || 'inconnu'; }
// Limite anti-spam : au plus `max` actions par `windowMs` pour une même clé (IP hachée)
async function limited(env, req, action, max, windowMs, record = true) {
  const key = action + ':' + (await sha256('atlas:' + clientIp(req))).slice(0, 32);
  const now = Date.now();
  if (Math.random() < 0.05) await env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(now - 86400000).run();
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM hits WHERE k = ? AND ts > ?').bind(key, now - windowMs).first();
  if (r && r.n >= max) return true;
  if (record) await env.DB.prepare('INSERT INTO hits (k, ts) VALUES (?, ?)').bind(key, now).run();
  return false;
}
async function hit(env, req, action) {
  const key = action + ':' + (await sha256('atlas:' + clientIp(req))).slice(0, 32);
  await env.DB.prepare('INSERT INTO hits (k, ts) VALUES (?, ?)').bind(key, Date.now()).run();
}
// Bloque les requêtes envoyées depuis un autre site (anti-CSRF)
function badOrigin(req, url) {
  if (req.method === 'GET' || req.method === 'HEAD') return false;
  const o = req.headers.get('Origin');
  return !!o && o !== url.origin;
}

const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));

async function hashPass(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: 100000 }, key, 256);
  return hex(bits);
}
function sameText(a, b) {
  if (a.length !== b.length) return false;
  let r = 0;
  for (let i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
}
function validPass(p) { return typeof p === 'string' && p.length >= 8 && p.length <= 100; }
function validEmail(e) { return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 120; }
function getCookie(req, name) {
  const c = req.headers.get('Cookie') || '';
  const m = c.match(new RegExp('(?:^|; )' + name + '=([^;]+)'));
  return m ? m[1] : null;
}
const cookie = (v, maxAge) => `atlas_admin=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function currentUser(req, env) {
  const t = getCookie(req, 'atlas_admin');
  if (!t) return null;
  const row = await env.DB.prepare(
    'SELECT s.id, s.email, s.name, s.role, s.must_change FROM sessions x JOIN staff s ON s.id = x.staff_id WHERE x.token = ? AND x.expires > ?'
  ).bind(await sha256(t), Date.now()).first();
  return row || null;
}
async function body(req) { try { return await req.json(); } catch (e) { return {}; } }

// ---------- e-mail (mot de passe oublié) ----------
async function sendResetMail(env, to, link) {
  if (!env.RESEND_API_KEY) return false;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.RESEND_API_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.MAIL_FROM || 'Atlas RP <onboarding@resend.dev>',
      to: [to],
      subject: 'Atlas RP · Réinitialiser ton mot de passe',
      html: `<div style="font-family:Arial,sans-serif;max-width:480px;margin:auto">
        <h2 style="color:#c8922e">Atlas RP 🇲🇦</h2>
        <p>Tu as demandé à changer ton mot de passe de l'espace admin.</p>
        <p><a href="${link}" style="display:inline-block;background:#1e5bd8;color:#fff;padding:12px 20px;border-radius:10px;text-decoration:none">Choisir un nouveau mot de passe</a></p>
        <p style="color:#777;font-size:13px">Ce lien marche pendant 1 heure. Si ce n'est pas toi, ignore cet e-mail.</p></div>`,
    }),
  });
  return r.ok;
}

// ---------- API ----------
async function api(req, env, url) {
  const p = url.pathname, m = req.method;

  if (p === '/api/login' && m === 'POST') {
    // Anti force brute : 8 essais ratés max par 15 minutes
    if (await limited(env, req, 'loginfail', 8, 900000, false)) return json({ error: 'Trop d’essais ratés. Attends 15 minutes.' }, 429);
    const b = await body(req);
    const email = String(b.email || '').trim().toLowerCase();
    const u = await env.DB.prepare('SELECT * FROM staff WHERE lower(email) = ?').bind(email).first();
    const ok = u && sameText(await hashPass(String(b.password || ''), u.salt), u.pass_hash);
    if (!ok) { await hit(env, req, 'loginfail'); await new Promise((r) => setTimeout(r, 700)); return json({ error: 'E-mail ou mot de passe incorrect.' }, 401); }
    const token = randHex(32);
    await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
    await env.DB.prepare('INSERT INTO sessions (token, staff_id, expires) VALUES (?,?,?)')
      .bind(await sha256(token), u.id, Date.now() + SESSION_DAYS * 86400000).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(token, SESSION_DAYS * 86400) });
  }

  if (p === '/api/forgot' && m === 'POST') {
    if (await limited(env, req, 'forgot', 5, 3600000)) return json({ ok: false, message: 'Trop de demandes. Réessaie dans une heure.' }, 429);
    const b = await body(req);
    const email = String(b.email || '').trim().toLowerCase();
    const u = await env.DB.prepare('SELECT id, email FROM staff WHERE lower(email) = ?').bind(email).first();
    if (!env.RESEND_API_KEY)
      return json({ ok: false, message: "L'envoi d'e-mails n'est pas encore activé. Demande au patron de changer ton mot de passe depuis les Paramètres." });
    if (u) {
      const token = randHex(32);
      await env.DB.prepare('DELETE FROM resets WHERE expires < ?').bind(Date.now()).run();
      await env.DB.prepare('INSERT INTO resets (token, staff_id, expires) VALUES (?,?,?)').bind(await sha256(token), u.id, Date.now() + 3600000).run();
      await sendResetMail(env, u.email, `${url.origin}/?reset=${token}`);
    }
    return json({ ok: true, message: 'Si ce compte existe, un e-mail avec un lien vient d’être envoyé.' });
  }

  if (p === '/api/reset' && m === 'POST') {
    const b = await body(req);
    if (!validPass(b.password)) return json({ error: 'Le mot de passe doit faire au moins 8 caractères.' }, 400);
    if (await limited(env, req, 'reset', 10, 3600000)) return json({ error: 'Trop d’essais. Réessaie dans une heure.' }, 429);
    const r = await env.DB.prepare('SELECT staff_id FROM resets WHERE token = ? AND expires > ?').bind(await sha256(String(b.token || '')), Date.now()).first();
    if (!r) return json({ error: 'Lien expiré ou invalide. Recommence « Mot de passe oublié ».' }, 400);
    const salt = randHex(16);
    await env.DB.batch([
      env.DB.prepare('UPDATE staff SET pass_hash = ?, salt = ?, must_change = 0 WHERE id = ?').bind(await hashPass(b.password, salt), salt, r.staff_id),
      env.DB.prepare('DELETE FROM resets WHERE staff_id = ?').bind(r.staff_id),
      env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(r.staff_id),
    ]);
    return json({ ok: true });
  }

  // ----- à partir d'ici, il faut être connecté -----
  const me = await currentUser(req, env);
  if (!me) return json({ error: 'Non connecté.' }, 401);

  if (p === '/api/logout' && m === 'POST') {
    await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(await sha256(getCookie(req, 'atlas_admin') || '')).run();
    return json({ ok: true }, 200, { 'Set-Cookie': cookie('', 0) });
  }
  if (p === '/api/me') {
    const st = await env.DB.prepare(`SELECT (SELECT COUNT(*) FROM cards) AS cards,
      (SELECT COUNT(*) FROM cards WHERE created_at > ?) AS today,
      (SELECT COUNT(*) FROM applications WHERE status = 'en attente') AS apps,
      (SELECT COUNT(*) FROM staff) AS team`).bind(new Date(Date.now() - 86400000).toISOString()).first();
    return json({ me, stats: st });
  }
  // Sécurité : tant que le mot de passe par défaut n'est pas changé, tout le reste est bloqué
  if (me.must_change && p !== '/api/password') return json({ error: 'Change d’abord ton mot de passe.', mustChange: true }, 403);

  if (p === '/api/cards' && m === 'GET') {
    const q = '%' + (url.searchParams.get('q') || '').toLowerCase() + '%';
    // Liste légère (sans les photos) : les photos sont chargées une par une
    const { results } = await env.DB.prepare(
      `SELECT id, card_no, roblox_username, roblox_display, roblox_id, discord, language, birth_date, voice, photo_source, role, created_at, ready_at, verified
       FROM cards WHERE lower(roblox_username) LIKE ? OR lower(IFNULL(discord,'')) LIKE ? OR lower(card_no) LIKE ?
       ORDER BY created_at DESC LIMIT 500`
    ).bind(q, q, q).all();
    return json({ cards: results, canDelete: CAN_DELETE.includes(me.role), canVerify: CAN_VERIFY.includes(me.role) });
  }
  const ph = p.match(/^\/api\/photo\/([\w-]+)$/);
  if (ph && m === 'GET') {
    const r = await env.DB.prepare('SELECT photo FROM cards WHERE id = ?').bind(ph[1]).first();
    const mm = r && r.photo && r.photo.match(/^data:(image\/(?:png|jpeg|webp));base64,(.+)$/);
    if (!mm) return new Response('', { status: 404 });
    const bin = Uint8Array.from(atob(mm[2]), (ch) => ch.charCodeAt(0));
    return new Response(bin, { headers: { 'Content-Type': mm[1], 'Cache-Control': 'private, max-age=3600', ...SEC_HEADERS } });
  }
  const cv = p.match(/^\/api\/cards\/([\w-]+)\/verify$/);
  if (cv && m === 'POST') {
    if (!CAN_VERIFY.includes(me.role)) return json({ error: 'Les développeurs peuvent voir les cartes mais pas les vérifier.' }, 403);
    const b = await body(req);
    await env.DB.prepare('UPDATE cards SET verified = ? WHERE id = ?').bind(b.verified ? 1 : 0, cv[1]).run();
    return json({ ok: true });
  }
  const cm = p.match(/^\/api\/cards\/([\w-]+)$/);
  if (cm && m === 'GET') {
    const c = await env.DB.prepare('SELECT * FROM cards WHERE id = ?').bind(cm[1]).first();
    if (!c) return json({ error: 'Carte introuvable.' }, 404);
    delete c.access; delete c.roblox_key;
    return json({ card: c });
  }
  if (cm && m === 'DELETE') {
    if (!CAN_DELETE.includes(me.role)) return json({ error: 'Seuls le patron et le gérant peuvent supprimer une carte.' }, 403);
    await env.DB.prepare('DELETE FROM cards WHERE id = ?').bind(cm[1]).run();
    return json({ ok: true });
  }

  // ----- demandes staff / développeur : patron et gérant -----
  if (p.startsWith('/api/applications')) {
    if (!['patron', 'gérant'].includes(me.role)) return json({ error: 'Seuls le patron et le gérant voient les demandes.' }, 403);
    if (p === '/api/applications' && m === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM applications ORDER BY created_at DESC LIMIT 200').all();
      return json({ applications: results });
    }
    const am = p.match(/^\/api\/applications\/([\w-]+)$/);
    if (am && m === 'POST') {
      const b = await body(req);
      if (!['acceptée', 'refusée', 'en attente'].includes(b.status)) return json({ error: 'Statut invalide.' }, 400);
      await env.DB.prepare('UPDATE applications SET status = ? WHERE id = ?').bind(b.status, am[1]).run();
      return json({ ok: true });
    }
    if (am && m === 'DELETE') {
      await env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(am[1]).run();
      return json({ ok: true });
    }
  }

  if (p === '/api/password' && m === 'POST') {
    const b = await body(req);
    const u = await env.DB.prepare('SELECT * FROM staff WHERE id = ?').bind(me.id).first();
    if (!sameText(await hashPass(String(b.current || ''), u.salt), u.pass_hash)) return json({ error: 'Mot de passe actuel incorrect.' }, 400);
    if (!validPass(b.password)) return json({ error: 'Le nouveau mot de passe doit faire au moins 8 caractères.' }, 400);
    const salt = randHex(16);
    if (sameText(await hashPass(b.password, u.salt), u.pass_hash)) return json({ error: 'Choisis un mot de passe différent de l’ancien.' }, 400);
    const cur = await sha256(getCookie(req, 'atlas_admin') || '');
    await env.DB.batch([
      env.DB.prepare('UPDATE staff SET pass_hash = ?, salt = ?, must_change = 0 WHERE id = ?').bind(await hashPass(b.password, salt), salt, me.id),
      env.DB.prepare('DELETE FROM sessions WHERE staff_id = ? AND token != ?').bind(me.id, cur),
    ]);
    return json({ ok: true });
  }

  // ----- gestion de l'équipe : patron uniquement -----
  if (p.startsWith('/api/staff')) {
    if (me.role !== 'patron') return json({ error: 'Seul le patron peut gérer l’équipe.' }, 403);
    if (p === '/api/staff' && m === 'GET') {
      const { results } = await env.DB.prepare('SELECT id, email, name, role, created_at FROM staff ORDER BY created_at').all();
      return json({ staff: results });
    }
    if (p === '/api/staff' && m === 'POST') {
      const b = await body(req);
      const email = String(b.email || '').trim().toLowerCase();
      const name = String(b.name || '').trim().slice(0, 40);
      if (!validEmail(email)) return json({ error: 'E-mail invalide.' }, 400);
      if (!name) return json({ error: 'Écris un nom.' }, 400);
      if (!ROLES.includes(b.role) || b.role === 'patron') return json({ error: 'Rôle invalide.' }, 400);
      if (!validPass(b.password)) return json({ error: 'Le mot de passe doit faire au moins 8 caractères.' }, 400);
      const salt = randHex(16);
      try {
        await env.DB.prepare('INSERT INTO staff (id, email, name, role, pass_hash, salt, created_at, must_change) VALUES (?,?,?,?,?,?,?,1)')
          .bind(crypto.randomUUID(), email, name, b.role, await hashPass(b.password, salt), salt, new Date().toISOString()).run();
      } catch (e) { return json({ error: 'Cet e-mail est déjà utilisé.' }, 400); }
      return json({ ok: true });
    }
    const sm = p.match(/^\/api\/staff\/([\w-]+)(\/password|\/role)?$/);
    if (sm) {
      const target = await env.DB.prepare('SELECT id, role FROM staff WHERE id = ?').bind(sm[1]).first();
      if (!target) return json({ error: 'Membre introuvable.' }, 404);
      const b = await body(req);
      if (sm[2] === '/password' && m === 'POST') {
        if (!validPass(b.password)) return json({ error: 'Le mot de passe doit faire au moins 8 caractères.' }, 400);
        const salt = randHex(16);
        await env.DB.batch([
          env.DB.prepare('UPDATE staff SET pass_hash = ?, salt = ?, must_change = 1 WHERE id = ?').bind(await hashPass(b.password, salt), salt, target.id),
          env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(target.id),
        ]);
        return json({ ok: true });
      }
      if (sm[2] === '/role' && m === 'POST') {
        if (target.id === me.id) return json({ error: 'Tu ne peux pas changer ton propre rôle.' }, 400);
        if (!ROLES.includes(b.role) || b.role === 'patron') return json({ error: 'Rôle invalide.' }, 400);
        await env.DB.prepare('UPDATE staff SET role = ? WHERE id = ?').bind(b.role, target.id).run();
        return json({ ok: true });
      }
      if (!sm[2] && m === 'DELETE') {
        if (target.id === me.id) return json({ error: 'Tu ne peux pas supprimer ton propre compte.' }, 400);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(target.id),
          env.DB.prepare('DELETE FROM staff WHERE id = ?').bind(target.id),
        ]);
        return json({ ok: true });
      }
    }
  }
  return json({ error: 'Introuvable.' }, 404);
}

export default {
  async fetch(req, env) {
    if (!env.DB) return new Response('Base de données non liée : ajoute une liaison D1 nommée DB.', { status: 500 });
    await initDb(env);
    const url = new URL(req.url);
    if (badOrigin(req, url)) return json({ error: 'Origine refusée.' }, 403);
    if (url.pathname.startsWith('/api/')) return api(req, env, url);
    if (url.pathname === '/' || url.pathname === '/index.html') return html(PAGE);
    return new Response('Page introuvable', { status: 404 });
  },
};

const PAGE = String.raw`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Atlas RP · Admin</title>
<style>
:root{--bg:#070a14;--card:#111830;--line:#24305a;--gold:#e9c46a;--red:#c1272d;--green:#0a8f4a;--blue:#1e5bd8;--txt:#e8ecf6;--mut:#8f9bb8}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--txt);background:var(--bg);min-height:100vh}
.top{height:6px;background:linear-gradient(90deg,var(--red),#d4a640,var(--green))}
.wrap{max-width:1000px;margin:0 auto;padding:22px 16px 60px}
.brand{display:flex;align-items:center;gap:10px}.brand b{font-size:24px;letter-spacing:3px;color:var(--gold);font-weight:900}
.box{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px;margin-top:16px}
.narrow{max-width:420px;margin:40px auto}
label.f{display:block;font-weight:700;font-size:14px;margin:14px 0 6px}
input,select{width:100%;padding:12px 13px;border-radius:12px;border:1px solid var(--line);background:#0b1124;color:var(--txt);font-size:16px}
.btn{padding:13px 16px;border:0;border-radius:12px;background:var(--blue);color:#fff;font-size:15px;font-weight:800;cursor:pointer}
.btn.full{width:100%;margin-top:18px}.btn.red{background:var(--red)}.btn.ghost{background:#1b2547}.btn.sm{padding:8px 11px;font-size:13px}
.link{background:none;border:0;color:#7fb0ff;text-decoration:underline;cursor:pointer;font-size:14px;margin-top:12px;padding:0}
.msg{padding:12px;border-radius:12px;margin-top:14px;display:none}.msg.e{background:rgba(193,39,45,.18);border:1px solid var(--red);color:#ffd2d4}.msg.o{background:rgba(10,143,74,.18);border:1px solid var(--green);color:#cff5df}
.bar{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.tabs{display:flex;gap:8px;margin-top:16px}.tab{flex:1;padding:12px;border-radius:12px;border:1px solid var(--line);background:#0b1124;color:var(--txt);font-weight:800;cursor:pointer}
.tab.on{background:var(--blue);border-color:var(--blue)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px;margin-top:14px}
.it{background:#0b1124;border:1px solid var(--line);border-radius:14px;padding:10px;cursor:pointer;text-align:center}
.it img{width:100%;aspect-ratio:1;object-fit:cover;border-radius:10px;border:2px solid #d4a640;background:#060912}
.it b{display:block;margin-top:8px;word-break:break-all}.it small{color:var(--mut)}
.pill{display:inline-block;padding:3px 9px;border-radius:20px;background:#1b2547;font-size:12px;margin-top:5px}
.row{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:12px 0;border-bottom:1px solid var(--line);flex-wrap:wrap}
.row .who{min-width:200px}.row .who small{color:var(--mut);display:block}
.acts{display:flex;gap:6px;flex-wrap:wrap}
.modal{position:fixed;inset:0;background:rgba(0,0,0,.75);display:flex;align-items:center;justify-content:center;z-index:9;padding:14px}
.sheet{background:var(--card);border-radius:20px;max-width:760px;width:100%;max-height:92vh;overflow:auto;padding:18px}
canvas{width:100%;height:auto;border-radius:14px}
.hide{display:none!important}.mut{color:var(--mut)}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-top:16px}.st{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:12px;text-align:center}
.st b{display:block;font-size:26px;color:var(--gold)}.st small{color:var(--mut);font-size:12px}
@media(max-width:560px){.stats{grid-template-columns:repeat(2,1fr)}}
h3{margin:0 0 6px}
</style></head><body><div class="top"></div><div class="wrap">
<div class="bar"><div class="brand"><svg width="32" height="32" viewBox="0 0 200 200"><path d="M100,8 L154,174 L12,71 L188,71 L46,174 Z" fill="none" stroke="#19a45a" stroke-width="16"/></svg><b>ATLAS RP</b><span class="mut">· Admin</span></div>
<div id="who" class="hide"><span id="whoTxt" class="mut"></span> <button class="btn ghost sm" id="logout">Déconnexion</button></div></div>

<!-- Connexion -->
<div id="vLogin" class="box narrow hide">
  <h3>Connexion</h3><p class="mut">Espace réservé au patron, au staff et aux développeurs.</p>
  <label class="f">E-mail</label><input id="le" type="email" autocomplete="username">
  <label class="f">Mot de passe</label><input id="lp" type="password" autocomplete="current-password">
  <div class="msg e" id="lm"></div>
  <button class="btn full" id="lb">Se connecter</button>
  <button class="link" id="toForgot">Mot de passe oublié ?</button>
</div>

<!-- Mot de passe oublié -->
<div id="vForgot" class="box narrow hide">
  <h3>Mot de passe oublié</h3><p class="mut">Entre ton e-mail : tu recevras un lien pour choisir un nouveau mot de passe.</p>
  <label class="f">E-mail</label><input id="fe" type="email">
  <div class="msg" id="fm"></div>
  <button class="btn full" id="fb">Envoyer le lien</button>
  <button class="link" id="toLogin1">← Retour à la connexion</button>
</div>

<!-- Nouveau mot de passe (lien reçu par e-mail) -->
<div id="vReset" class="box narrow hide">
  <h3>Nouveau mot de passe</h3>
  <label class="f">Nouveau mot de passe (8 caractères minimum)</label><input id="rp" type="password" autocomplete="new-password">
  <label class="f">Confirme le mot de passe</label><input id="rp2" type="password" autocomplete="new-password">
  <div class="msg" id="rm"></div>
  <button class="btn full" id="rb">Enregistrer</button>
  <button class="link" id="toLogin2">← Retour à la connexion</button>
</div>

<!-- Changement de mot de passe obligatoire -->
<div id="vForce" class="box narrow hide">
  <h3>🔒 Change ton mot de passe</h3>
  <p class="mut">Pour ta sécurité, tu dois choisir un nouveau mot de passe avant de continuer (le mot de passe actuel est provisoire).</p>
  <label class="f">Mot de passe actuel</label><input id="xc" type="password" autocomplete="current-password">
  <label class="f">Nouveau mot de passe (8 caractères minimum)</label><input id="xn" type="password" autocomplete="new-password">
  <label class="f">Confirme le nouveau mot de passe</label><input id="xn2" type="password" autocomplete="new-password">
  <div class="msg" id="xm"></div>
  <button class="btn full" id="xb">Enregistrer et continuer</button>
</div>

<!-- Tableau de bord -->
<div id="vApp" class="hide">
  <div class="stats" id="stats"></div>
  <div class="tabs"><button class="tab on" data-t="cards">🪪 Cartes d'identité</button><button class="tab hide" data-t="apps" id="tabApps">📝 Demandes <span id="appCount"></span></button><button class="tab" data-t="settings">⚙️ Paramètres</button></div>
  <div id="tCards" class="box">
    <div class="bar"><h3>Toutes les cartes <span id="count" class="mut"></span></h3></div>
    <input id="q" placeholder="🔎 Chercher un nom Roblox, un pseudo Discord ou un N° de carte" style="margin-top:10px">
    <div class="grid" id="grid"></div>
    <p class="mut hide" id="empty">Aucune carte pour l'instant.</p>
  </div>
  <div id="tApps" class="box hide">
    <h3>📝 Demandes pour devenir staff ou développeur</h3>
    <p class="mut">Accepte une demande puis crée son compte dans Paramètres → L'équipe (le patron le fait).</p>
    <div id="apps"></div>
    <p class="mut hide" id="appsEmpty">Aucune demande pour l'instant.</p>
  </div>
  <div id="tSettings" class="hide">
    <div class="box">
      <h3>🔑 Mon mot de passe</h3>
      <label class="f">Mot de passe actuel</label><input id="pc" type="password" autocomplete="current-password">
      <label class="f">Nouveau mot de passe (8 caractères minimum)</label><input id="pn" type="password" autocomplete="new-password">
      <div class="msg" id="pm"></div>
      <button class="btn full" id="pb">Changer mon mot de passe</button>
    </div>
    <div class="box hide" id="teamBox">
      <h3>👥 L'équipe</h3><p class="mut">Ajoute un gérant, un staff, un modérateur ou un développeur. Ils pourront voir toutes les cartes d'identité.</p>
      <div id="team"></div>
      <h3 style="margin-top:22px">➕ Ajouter un membre</h3>
      <label class="f">Nom</label><input id="nn" placeholder="Ex : Yassine">
      <label class="f">E-mail (Gmail)</label><input id="ne" type="email" placeholder="exemple@gmail.com">
      <label class="f">Mot de passe (8 caractères minimum)</label><input id="np" type="text" autocomplete="off">
      <label class="f">Rôle</label><select id="nr"><option value="gérant">Gérant</option><option value="staff" selected>Staff</option><option value="modérateur">Modérateur</option><option value="développeur">Développeur</option></select>
      <div class="msg" id="nm"></div>
      <button class="btn full" id="nb">Ajouter</button>
    </div>
  </div>
</div>
</div>

<div class="modal hide" id="cardModal"><div class="sheet">
  <canvas id="cv"></canvas>
  <p class="mut" id="cardInfo" style="margin:10px 2px"></p>
  <div id="upBox" class="hide" style="margin:6px 2px 12px"><small class="mut">Photo postée par le joueur :</small><br><img id="upImg" style="width:110px;height:110px;object-fit:cover;border-radius:10px;border:2px solid #d4a640;margin-top:6px" alt=""></div>
  <div class="acts"><button class="btn" id="dl">⬇️ Télécharger</button><button class="btn hide" id="ver" style="background:#0a6b3a">✔ Marquer vérifiée</button><button class="btn red hide" id="del">🗑️ Supprimer</button><button class="btn ghost" id="close">Fermer</button></div>
</div></div>

<script>
function cardAge(b){if(!b)return 0;var p=b.split('-');var n=new Date();var a=n.getFullYear()-(+p[0]);var m=n.getMonth()+1-(+p[1]);if(m<0||(m===0&&n.getDate()<(+p[2])))a--;return a;}
function cardDate(s){if(!s)return '—';var p=s.slice(0,10).split('-');return p[2]+'.'+p[1]+'.'+p[0];}
function cardValid(s){if(!s)return '—';var p=s.slice(0,10).split('-');return p[2]+'.'+p[1]+'.'+((+p[0])+5);}
function voiceLabel(v){return v==='18+'?'Oui · 18 ans +':(v==='13-18'?'Oui · 13 – 18 ans':'Non');}
function drawCard(cv,d){
  var W=1000,H=630;cv.width=W;cv.height=H;var x=cv.getContext('2d');
  var INK='#1a2333',LAB='#4d6a5a',RED='#a8232a',GREEN='#006233';
  function rr(a,b,w,h,r){x.beginPath();x.moveTo(a+r,b);x.arcTo(a+w,b,a+w,b+h,r);x.arcTo(a+w,b+h,a,b+h,r);x.arcTo(a,b+h,a,b,r);x.arcTo(a,b,a+w,b,r);x.closePath();}
  function star(cx,cy,R,color,lw,fill){x.beginPath();for(var i=0;i<5;i++){var k=(i*2)%5;var ang=-Math.PI/2+k*2*Math.PI/5;var px=cx+R*Math.cos(ang),py=cy+R*Math.sin(ang);if(i===0)x.moveTo(px,py);else x.lineTo(px,py);}x.closePath();if(fill){x.fillStyle=fill;x.fill();}x.lineWidth=lw;x.strokeStyle=color;x.lineJoin='miter';x.stroke();}
  function fit(t,max){t=String(t==null||t===''?'—':t);if(x.measureText(t).width<=max)return t;while(t.length>1&&x.measureText(t+'…').width>max)t=t.slice(0,-1);return t+'…';}
  function cover(img,a,b,w,h){var s=Math.max(w/img.width,h/img.height),iw=img.width*s,ih=img.height*s;x.drawImage(img,a+(w-iw)/2,b+(h-ih)/2,iw,ih);}
  function field(fr,ar,val,fx,fy,w,big){
    x.textBaseline='alphabetic';x.textAlign='left';x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText(fr,fx,fy);
    x.textAlign='right';x.font='700 13px Tahoma, Arial, sans-serif';x.fillText(ar,fx+w,fy);
    x.textAlign='left';x.fillStyle=INK;x.font=(big?'800 26px':'800 21px')+' Arial, sans-serif';x.fillText(fit(val,w),fx,fy+(big?30:26));
  }
  function paint(img){
    x.clearRect(0,0,W,H);
    rr(0,0,W,H,30);x.save();x.clip();
    // fond de sécurité
    var g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,'#e9f1e6');g.addColorStop(.45,'#f6efe1');g.addColorStop(1,'#e5edf5');x.fillStyle=g;x.fillRect(0,0,W,H);
    var i,k;
    x.lineWidth=1;
    for(k=0;k<46;k++){x.beginPath();for(i=0;i<=W;i+=6){var yy=40+k*13+Math.sin(i/58+k*.55)*14+Math.sin(i/23+k)*3;if(i===0)x.moveTo(i,yy);else x.lineTo(i,yy);}x.strokeStyle=k%2?'rgba(0,98,51,.07)':'rgba(168,35,42,.055)';x.stroke();}
    for(k=0;k<48;k++){var ang=k*Math.PI/24;x.beginPath();x.ellipse(790+Math.cos(ang)*46,330+Math.sin(ang)*46,120,46,ang,0,Math.PI*2);x.strokeStyle='rgba(0,98,51,.06)';x.stroke();}
    star(790,330,150,'rgba(0,98,51,.07)',14);
    // micro-texte
    x.fillStyle='rgba(0,98,51,.16)';x.font='700 7px Arial, sans-serif';x.textBaseline='top';
    var micro='ATLAS RP • EMERGENCY HAMBURG • ';var line='';while(x.measureText(line).width<W)line+=micro;
    x.fillText(line,0,118);x.fillText(line,0,444);
    // en-tête
    var hb=x.createLinearGradient(0,0,W,0);hb.addColorStop(0,'#c1272d');hb.addColorStop(.5,'#d4a640');hb.addColorStop(1,GREEN);x.fillStyle=hb;x.fillRect(0,0,W,9);
    star(72,62,30,GREEN,6,'rgba(0,98,51,.08)');
    x.textBaseline='alphabetic';x.textAlign='left';
    x.fillStyle=RED;x.font='900 30px Montserrat, Arial Black, Arial, sans-serif';x.fillText('ATLAS RP',118,58);
    x.fillStyle=INK;x.font='800 15px Arial, sans-serif';x.fillText("CARTE D'IDENTITÉ RP",118,82);
    x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText('EMERGENCY HAMBURG · SERVEUR PRIVÉ',118,101);
    x.textAlign='right';x.fillStyle=INK;x.font='800 24px Tahoma, Arial, sans-serif';x.fillText('بطاقة التعريف',W-44,56);
    x.fillStyle=LAB;x.font='700 12px Arial, sans-serif';x.fillText('N° DE CARTE',W-44,84);
    x.fillStyle=RED;x.font='800 25px Courier New, monospace';x.fillText(d.card_no||'',W-44,110);x.textAlign='left';
    // photo
    x.save();x.shadowColor='rgba(0,0,0,.25)';x.shadowBlur=10;x.shadowOffsetY=3;rr(44,134,232,288,12);x.fillStyle='#d9dfe6';x.fill();x.restore();
    if(img){x.save();rr(44,134,232,288,12);x.clip();cover(img,44,134,232,288);x.restore();}
    rr(44,134,232,288,12);x.lineWidth=2;x.strokeStyle='rgba(26,35,51,.35)';x.stroke();
    // hologramme
    x.save();x.globalAlpha=.5;x.beginPath();x.arc(258,402,46,0,Math.PI*2);
    var hg=x.createConicGradient?x.createConicGradient(0,258,402):null;
    if(hg){hg.addColorStop(0,'#ff8a8a');hg.addColorStop(.2,'#ffe27a');hg.addColorStop(.4,'#8affb5');hg.addColorStop(.6,'#7ad7ff');hg.addColorStop(.8,'#c48aff');hg.addColorStop(1,'#ff8a8a');x.fillStyle=hg;}
    else{var rg=x.createRadialGradient(258,402,0,258,402,46);rg.addColorStop(0,'#ffffff');rg.addColorStop(1,'#9fd8ff');x.fillStyle=rg;}
    x.fill();x.globalAlpha=.8;star(258,402,26,'rgba(255,255,255,.9)',3);x.restore();
    // signature
    x.fillStyle=LAB;x.font='700 11px Arial, sans-serif';x.fillText('SIGNATURE DU TITULAIRE',48,452);
    x.fillStyle='#1c3a8a';x.font='italic 30px Snell Roundhand, Brush Script MT, Segoe Script, cursive';x.fillText(fit(d.roblox_display||d.roblox_username,230),50,488);
    x.beginPath();x.moveTo(48,496);x.lineTo(276,496);x.strokeStyle='rgba(26,35,51,.3)';x.lineWidth=1;x.stroke();
    // puce
    var cxp=860,cyp=150;rr(cxp,cyp,92,70,11);var cg=x.createLinearGradient(cxp,cyp,cxp+92,cyp+70);cg.addColorStop(0,'#f7dc8c');cg.addColorStop(.5,'#d9a93f');cg.addColorStop(1,'#f3d27a');x.fillStyle=cg;x.fill();
    x.strokeStyle='rgba(120,80,10,.55)';x.lineWidth=1.5;x.stroke();
    x.beginPath();x.moveTo(cxp,cyp+23);x.lineTo(cxp+30,cyp+23);x.moveTo(cxp,cyp+47);x.lineTo(cxp+30,cyp+47);x.moveTo(cxp+62,cyp+23);x.lineTo(cxp+92,cyp+23);x.moveTo(cxp+62,cyp+47);x.lineTo(cxp+92,cyp+47);
    x.moveTo(cxp+46,cyp);x.lineTo(cxp+46,cyp+14);x.moveTo(cxp+46,cyp+56);x.lineTo(cxp+46,cyp+70);x.stroke();rr(cxp+30,cyp+14,32,42,7);x.stroke();
    // champs
    var c1=306,c2=590,w1=250,w2=240;
    field('NOM ROBLOX','الاسم',d.roblox_username,c1,150,w1,true);
    field('NOM AFFICHÉ','الاسم المعروض',d.roblox_display||d.roblox_username,c1,216,w1);
    field('ID ROBLOX','رقم روبلوكس',d.roblox_id||'—',c2,216,w2);
    field('NÉ(E) LE','تاريخ الازدياد',cardDate(d.birth_date)+'  ·  '+cardAge(d.birth_date)+' ans',c1,278,w1);
    field('LANGUE','اللغة',d.language,c2,278,w2);
    field('VOICE CHAT','الدردشة الصوتية',voiceLabel(d.voice),c1,340,w1);
    field('DISCORD','ديسكورد',d.discord||'—',c2,340,w2);
    field('DÉLIVRÉE LE','تاريخ الإصدار',cardDate(d.created_at),c1,402,w1);
    field("VALABLE JUSQU'AU",'صالحة إلى',cardValid(d.created_at),c2,402,w2);
    // statut
    rr(306,448,300,44,22);x.fillStyle=GREEN;x.fill();x.fillStyle='#fff';x.font='800 17px Arial, sans-serif';x.textAlign='center';x.fillText('★ '+String(d.role||'Bon citoyen').toUpperCase()+'  ·  مواطن صالح',456,476);x.textAlign='left';
    // tampon « vérifiée par le staff »
    if(d.verified){x.save();x.translate(686,468);x.rotate(-0.18);x.globalAlpha=.85;
      x.beginPath();x.arc(0,0,40,0,Math.PI*2);x.lineWidth=3;x.strokeStyle=RED;x.stroke();
      x.beginPath();x.arc(0,0,33,0,Math.PI*2);x.lineWidth=1.5;x.stroke();
      x.fillStyle=RED;x.textAlign='center';x.font='900 13px Arial, sans-serif';x.fillText('VÉRIFIÉE',0,-2);
      x.font='800 10px Arial, sans-serif';x.fillText('PAR LE STAFF',0,13);x.restore();x.textAlign='left';}
    // photo fantôme
    if(img){x.save();x.globalAlpha=.22;rr(860,404,92,112,8);x.clip();x.filter='grayscale(1)';cover(img,860,404,92,112);x.restore();x.filter='none';}
    x.fillStyle='rgba(26,35,51,.55)';x.font='italic 11px Arial, sans-serif';x.textAlign='right';x.fillText('Document de jeu · sans valeur officielle',W-44,530);x.textAlign='left';
    // bande MRZ
    x.fillStyle='rgba(255,255,255,.72)';x.fillRect(0,H-90,W,90);x.fillStyle='rgba(0,98,51,.25)';x.fillRect(0,H-90,W,2);
    var u=String(d.roblox_username||'').toUpperCase().replace(/[^A-Z0-9]/g,'<');
    var fill='<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<<';
    var l1=('IDATL'+String(d.card_no||'')+'<<'+u+fill).slice(0,44);
    var vc=d.voice==='18+'?'V18':(d.voice==='13-18'?'V13':'V00');
    var l2=(String(d.birth_date||'').replace(/-/g,'').slice(2)+'<'+vc+'<MAR<<BONCITOYEN'+fill).slice(0,44);
    x.fillStyle='#1a2333';x.font='700 25px OCR B, Courier New, monospace';x.fillText(l1,44,H-54);x.fillText(l2,44,H-22);
    x.restore();
    rr(1,1,W-2,H-2,30);x.lineWidth=2;x.strokeStyle='rgba(26,35,51,.18)';x.stroke();
  }
  return new Promise(function(res){if(!d.photo){paint(null);res();return;}var img=new Image();img.onload=function(){paint(img);res();};img.onerror=function(){paint(null);res();};img.src=d.photo;});
}
function downloadCard(cv,name){var a=document.createElement('a');a.download='carte-atlas-rp-'+(name||'citoyen')+'.png';a.href=cv.toDataURL('image/png');document.body.appendChild(a);a.click();a.remove();}

var $=function(i){return document.getElementById(i)};
var me=null,stats=null,cards=[],canDelete=false,canVerify=false,current=null;
function msg(id,t,ok){var e=$(id);if(!t){e.style.display='none';return;}e.textContent=t;e.className='msg '+(ok?'o':'e');e.style.display='block';}
function api(path,opt){opt=opt||{};opt.headers={'Content-Type':'application/json'};opt.credentials='same-origin';if(opt.body&&typeof opt.body!=='string')opt.body=JSON.stringify(opt.body);
  return fetch(path,opt).then(function(r){return r.json().then(function(j){j._status=r.status;return j;})});}
function view(v){['vLogin','vForgot','vReset','vApp','vForce'].forEach(function(x){$(x).classList.toggle('hide',x!==v)});}
var params=new URLSearchParams(location.search);var resetToken=params.get('reset');
function start(){
  if(resetToken){view('vReset');return;}
  api('/api/me').then(function(j){if(j.me){me=j.me;stats=j.stats;enter();}else view('vLogin');});
}
function enter(){
  if(me.must_change){view('vForce');$('who').classList.remove('hide');$('whoTxt').textContent=me.name+' · '+me.role;return;}
  view('vApp');
  if(stats){var S=[['🪪',stats.cards,'Cartes'],['🆕',stats.today,'Dernières 24 h'],['📝',stats.apps,'Demandes en attente'],['👥',stats.team,'Équipe']];
    $('stats').innerHTML='';S.forEach(function(z){var d=document.createElement('div');d.className='st';var b=document.createElement('b');b.textContent=z[1];
      var sm=document.createElement('small');sm.textContent=z[0]+' '+z[2];d.appendChild(b);d.appendChild(sm);$('stats').appendChild(d);});}$('who').classList.remove('hide');$('whoTxt').textContent=me.name+' · '+me.role;
  $('teamBox').classList.toggle('hide',me.role!=='patron');loadCards();if(me.role==='patron')loadTeam();
  if(me.role==='patron'||me.role==='gérant'){$('tabApps').classList.remove('hide');loadApps();}}
function loadApps(){api('/api/applications').then(function(j){var box=$('apps');box.innerHTML='';var list=j.applications||[];
  var pend=list.filter(function(x){return x.status==='en attente'}).length;$('appCount').textContent=pend?'('+pend+')':'';
  $('appsEmpty').classList.toggle('hide',list.length>0);
  list.forEach(function(x){var r=document.createElement('div');r.className='row';r.style.alignItems='flex-start';
    var w=document.createElement('div');w.className='who';w.style.flex='1';
    var t=document.createElement('b');t.textContent=(x.wanted==='développeur'?'💻 ':'🛡️ ')+x.roblox_username+' · '+x.wanted+' · '+x.age+' ans';w.appendChild(t);
    var i=document.createElement('small');i.textContent='Discord : '+x.discord+' · '+x.email+' · '+new Date(x.created_at).toLocaleDateString('fr-FR');w.appendChild(i);
    var mo=document.createElement('p');mo.style.margin='8px 0 4px';mo.textContent='« '+x.motivation+' »';w.appendChild(mo);
    if(x.experience){var ex=document.createElement('small');ex.textContent='Expérience : '+x.experience;w.appendChild(ex);}
    var st=document.createElement('span');st.className='pill';st.textContent=x.status;
    st.style.background=x.status==='acceptée'?'#0a6b3a':(x.status==='refusée'?'#7a1d22':'#7a5a12');w.appendChild(st);r.appendChild(w);
    var a=document.createElement('div');a.className='acts';
    if(x.status==='en attente'){
      var ok=document.createElement('button');ok.className='btn sm';ok.textContent='✅ Accepter';ok.onclick=function(){api('/api/applications/'+x.id,{method:'POST',body:{status:'acceptée'}}).then(function(){
        loadApps();if(me.role==='patron'){goTab('settings');$('nn').value=x.roblox_username;$('ne').value=x.email;$('nr').value=x.wanted;$('np').focus();
        msg('nm','Choisis un mot de passe pour '+x.roblox_username+' puis clique sur Ajouter.',true);}});};a.appendChild(ok);
      var no=document.createElement('button');no.className='btn red sm';no.textContent='❌ Refuser';no.onclick=function(){api('/api/applications/'+x.id,{method:'POST',body:{status:'refusée'}}).then(loadApps);};a.appendChild(no);
    }
    var dx=document.createElement('button');dx.className='btn ghost sm';dx.textContent='🗑️';dx.onclick=function(){if(confirm('Supprimer cette demande ?'))api('/api/applications/'+x.id,{method:'DELETE'}).then(loadApps);};a.appendChild(dx);
    r.appendChild(a);box.appendChild(r);});
});}
$('toForgot').onclick=function(){view('vForgot')};$('toLogin1').onclick=function(){view('vLogin')};
$('toLogin2').onclick=function(){history.replaceState(null,'','/');resetToken=null;view('vLogin')};
$('lb').onclick=function(){msg('lm');api('/api/login',{method:'POST',body:{email:$('le').value,password:$('lp').value}}).then(function(j){
  if(j.error)return msg('lm',j.error);api('/api/me').then(function(k){me=k.me;stats=k.stats;enter();});});};
$('lp').onkeydown=function(e){if(e.key==='Enter')$('lb').click()};
$('fb').onclick=function(){msg('fm');api('/api/forgot',{method:'POST',body:{email:$('fe').value}}).then(function(j){msg('fm',j.message||j.error,j.ok);});};
$('rb').onclick=function(){msg('rm');if($('rp').value!==$('rp2').value)return msg('rm','Les deux mots de passe ne sont pas pareils.');
  api('/api/reset',{method:'POST',body:{token:resetToken,password:$('rp').value}}).then(function(j){if(j.error)return msg('rm',j.error);
  msg('rm','Mot de passe changé ✅ Tu peux te connecter.',true);});};
$('xb').onclick=function(){msg('xm');if($('xn').value!==$('xn2').value)return msg('xm','Les deux mots de passe ne sont pas pareils.');
  api('/api/password',{method:'POST',body:{current:$('xc').value,password:$('xn').value}}).then(function(j){if(j.error)return msg('xm',j.error);
  api('/api/me').then(function(k){me=k.me;stats=k.stats;enter();});});};
$('logout').onclick=function(){api('/api/logout',{method:'POST'}).then(function(){location.href='/'})};
document.querySelectorAll('.tab').forEach(function(t){t.onclick=function(){document.querySelectorAll('.tab').forEach(function(x){x.classList.toggle('on',x===t)});
  $('tCards').classList.toggle('hide',t.dataset.t!=='cards');$('tSettings').classList.toggle('hide',t.dataset.t!=='settings');$('tApps').classList.toggle('hide',t.dataset.t!=='apps');}});
function goTab(n){document.querySelector('.tab[data-t='+n+']').click();}
var qt;$('q').oninput=function(){clearTimeout(qt);qt=setTimeout(loadCards,300)};
function loadCards(){api('/api/cards?q='+encodeURIComponent($('q').value.trim())).then(function(j){
  if(j._status===401)return location.reload();cards=j.cards||[];canDelete=!!j.canDelete;canVerify=!!j.canVerify;$('count').textContent='('+cards.length+')';
  var g=$('grid');g.innerHTML='';$('empty').classList.toggle('hide',cards.length>0);
  cards.forEach(function(c){var d=document.createElement('div');d.className='it';
    var im=document.createElement('img');im.loading='lazy';im.src='/api/photo/'+c.id;im.alt='';d.appendChild(im);
    var b=document.createElement('b');b.textContent=c.roblox_username;d.appendChild(b);
    var s=document.createElement('small');s.textContent=c.card_no+' · '+cardAge(c.birth_date)+' ans';d.appendChild(s);
    var p=document.createElement('div');p.className='pill';p.textContent='🎙️ '+voiceLabel(c.voice);d.appendChild(p);
    if(c.verified){var vf=document.createElement('div');vf.className='pill';vf.style.background='#0a6b3a';vf.textContent='✔ Vérifiée';d.appendChild(vf);}
    if(c.ready_at&&c.ready_at>Date.now()){var w=document.createElement('div');w.className='pill';w.style.background='#7a5a12';w.textContent='⏳ En préparation';d.appendChild(w);}
    d.onclick=function(){openCard(c)};g.appendChild(d);});
});}
function openCard(c0){api('/api/cards/'+c0.id).then(function(j){if(j.error)return alert(j.error);showCard(j.card);});}
function showCard(c){current=c;$('cardModal').classList.remove('hide');drawCard($('cv'),c);
  $('ver').classList.toggle('hide',!canVerify);$('ver').textContent=c.verified?'↩️ Retirer la vérification':'✔ Marquer vérifiée';
  $('cardInfo').textContent='Photo : '+(c.photo_source==='roblox'?'récupérée par le bot sur Roblox':'posée par le joueur')+' · Langue : '+c.language+(c.discord?' · Discord : '+c.discord:'');
  $('del').classList.toggle('hide',!canDelete);$('upBox').classList.toggle('hide',!c.upload);if(c.upload)$('upImg').src=c.upload;}
$('ver').onclick=function(){if(!current)return;var v=!current.verified;
  api('/api/cards/'+current.id+'/verify',{method:'POST',body:{verified:v}}).then(function(j){if(j.error)return alert(j.error);current.verified=v?1:0;showCard(current);loadCards();});};
$('close').onclick=function(){$('cardModal').classList.add('hide')};
$('cardModal').onclick=function(e){if(e.target===this)this.classList.add('hide')};
$('dl').onclick=function(){downloadCard($('cv'),current&&current.roblox_username)};
$('del').onclick=function(){if(!current||!confirm('Supprimer la carte de '+current.roblox_username+' ?'))return;
  api('/api/cards/'+current.id,{method:'DELETE'}).then(function(j){if(j.error)return alert(j.error);$('cardModal').classList.add('hide');loadCards();});};
$('pb').onclick=function(){msg('pm');api('/api/password',{method:'POST',body:{current:$('pc').value,password:$('pn').value}}).then(function(j){
  if(j.error)return msg('pm',j.error);$('pc').value='';$('pn').value='';msg('pm','Mot de passe changé ✅',true);});};
function loadTeam(){api('/api/staff').then(function(j){var t=$('team');t.innerHTML='';(j.staff||[]).forEach(function(s){
  var r=document.createElement('div');r.className='row';var w=document.createElement('div');w.className='who';
  var n=document.createElement('b');n.textContent=s.name+' · '+s.role;w.appendChild(n);var e=document.createElement('small');e.textContent=s.email;w.appendChild(e);r.appendChild(w);
  if(s.role!=='patron'){var a=document.createElement('div');a.className='acts';
    var sel=document.createElement('select');sel.style.width='auto';['gérant','staff','modérateur','développeur'].forEach(function(x){var o=document.createElement('option');o.value=x;o.textContent=x;if(x===s.role)o.selected=true;sel.appendChild(o);});
    sel.onchange=function(){api('/api/staff/'+s.id+'/role',{method:'POST',body:{role:sel.value}}).then(function(k){if(k.error)alert(k.error);loadTeam();});};a.appendChild(sel);
    var pw=document.createElement('button');pw.className='btn ghost sm';pw.textContent='🔑 Mot de passe';pw.onclick=function(){var v=prompt('Nouveau mot de passe pour '+s.name+' (8 caractères minimum) :');if(!v)return;
      api('/api/staff/'+s.id+'/password',{method:'POST',body:{password:v}}).then(function(k){alert(k.error||'Mot de passe changé ✅');});};a.appendChild(pw);
    var dx=document.createElement('button');dx.className='btn red sm';dx.textContent='Retirer';dx.onclick=function(){if(!confirm('Retirer '+s.name+' de l\'équipe ?'))return;
      api('/api/staff/'+s.id,{method:'DELETE'}).then(function(k){if(k.error)alert(k.error);loadTeam();});};a.appendChild(dx);r.appendChild(a);}
  t.appendChild(r);});});}
$('nb').onclick=function(){msg('nm');api('/api/staff',{method:'POST',body:{name:$('nn').value,email:$('ne').value,password:$('np').value,role:$('nr').value}}).then(function(j){
  if(j.error)return msg('nm',j.error);['nn','ne','np'].forEach(function(i){$(i).value=''});msg('nm','Membre ajouté ✅ Donne-lui son e-mail et son mot de passe.',true);loadTeam();});};
start();
</script></body></html>`;
