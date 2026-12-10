// ============================================================
//  Worker Emergency Hamburg — Atlas RP
//  Site public : création de la carte d'identité RP
//  Liaison obligatoire : base D1 avec le nom de variable  DB
// ============================================================

const LANGUES = ['Français', 'Darija', 'Arabe', 'Anglais', 'Espagnol', 'Allemand', 'Néerlandais', 'Autre'];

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
  ready = true;
}

const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...SEC_HEADERS } });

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


function toB64(buf) {
  const bytes = new Uint8Array(buf);
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

function ageFrom(b) {
  const [y, m, d] = b.split('-').map(Number);
  const n = new Date();
  let a = n.getUTCFullYear() - y;
  const dm = n.getUTCMonth() + 1 - m;
  if (dm < 0 || (dm === 0 && n.getUTCDate() < d)) a--;
  return a;
}

// Le bot cherche le joueur sur Roblox et récupère sa photo de profil
async function robloxLookup(username) {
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
    let photo = null;
    try {
      const t = await fetch(`https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${u.id}&size=420x420&format=Png&isCircular=false`);
      const tj = await t.json();
      const it = tj.data && tj.data[0];
      if (it && it.state === 'Completed' && it.imageUrl) {
        const im = await fetch(it.imageUrl);
        if (im.ok) photo = 'data:image/png;base64,' + toB64(await im.arrayBuffer());
      }
    } catch (e) {}
    return { found: true, id: String(u.id), name: u.name, displayName: u.displayName, photo };
  } catch (e) {
    return { found: false, error: true };
  }
}

// Numéro unique : 2 lettres + 6 chiffres, comme une vraie CIN (ex : AT482917)
// La base de données refuse les doublons : un numéro ne peut jamais se répéter.
function cardNo() {
  const LET = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const r = crypto.getRandomValues(new Uint32Array(3));
  return LET[r[0] % LET.length] + LET[r[1] % LET.length] + String(r[2] % 1000000).padStart(6, '0');
}

async function register(req, env) {
  if (await limited(env, req, 'register', 6, 3600000)) return json({ error: 'Trop de demandes. Réessaie dans une heure.' }, 429);
  let b;
  try { b = await req.json(); } catch (e) { return json({ error: 'Données invalides.' }, 400); }
  const username = String(b.username || '').trim();
  const discord = String(b.discord || '').trim().slice(0, 40);
  const language = String(b.language || '');
  const birth = String(b.birthDate || '');
  let voice = String(b.voice || '');

  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  if (!LANGUES.includes(language)) return json({ error: 'Choisis ta langue.' }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || isNaN(Date.parse(birth))) return json({ error: 'Date de naissance invalide.' }, 400);
  const age = ageFrom(birth);
  if (age < 5 || age > 100) return json({ error: 'Date de naissance invalide.' }, 400);
  if (age < 13) voice = 'none';
  else if (age < 18 && voice !== '13-18') return json({ error: 'Avec ton âge, coche « Voice chat 13 – 18 ans ».' }, 400);
  else if (age >= 18 && voice !== '18+') return json({ error: 'Avec ton âge, coche « Voice chat 18 ans + ».' }, 400);
  if (b.policies !== true) return json({ error: 'Tu dois accepter nos politiques.' }, 400);
  if (discord.length < 2) return json({ error: "Écris ton nom d'utilisateur Discord." }, 400);
  const upload = typeof b.photo === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(b.photo) && b.photo.length < 700000 ? b.photo : null;
  if (!upload) return json({ error: 'Poste ta photo de profil Roblox.' }, 400);

  // Le bot cherche le profil : s'il trouve la photo officielle, elle va sur la carte ; sinon on prend celle postée
  const info = await robloxLookup(username);
  let photo = upload, source = 'upload';
  if (info.found && info.photo) { photo = info.photo; source = 'roblox'; }

  const now = new Date().toISOString();
  // Le bot met 3 minutes pour fabriquer la carte
  const waitMs = 3 * 60 * 1000;
  const readyAt = Date.now() + waitMs;
  const access = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
  const key = username.toLowerCase();
  const display = info.found ? info.displayName : username;
  const rid = info.found ? info.id : null;
  const realName = info.found ? info.name : username;

  // Sécurité : on ne remplace JAMAIS la carte de quelqu'un d'autre
  const existing = await env.DB.prepare('SELECT id FROM cards WHERE roblox_key = ?').bind(key).first();
  if (existing) return json({ error: 'Une carte existe déjà pour ce compte Roblox. Si c’est la tienne, retrouve-la avec ton lien, ou demande au staff de la supprimer pour la refaire.' }, 409);
  let id, no, created;
  {
    id = crypto.randomUUID(); created = now;
    for (let i = 0; i < 20; i++) {
      no = cardNo();
      try {
        await env.DB.prepare(`INSERT INTO cards (id, card_no, roblox_username, roblox_key, roblox_display, roblox_id, discord, language,
          birth_date, voice, photo, photo_source, role, policies_accepted, created_at, updated_at, ready_at, access, upload)
          VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'Bon citoyen',1,?,?,?,?,?)`)
          .bind(id, no, realName, key, display, rid, discord, language, birth, voice, photo, source, now, now, readyAt, access, upload).run();
        break;
      } catch (e) { if (i === 19) return json({ error: 'Erreur, réessaie.' }, 500); }
    }
  }
  return json({ pending: true, code: access, remaining: waitMs });
}

// Récupérer la carte quand le bot a fini (avec le code secret du joueur)
async function getCard(url, env) {
  const code = String(url.searchParams.get('code') || '');
  if (!/^[a-f0-9]{48}$/.test(code)) return json({ error: 'Code invalide.' }, 400);
  const c = await env.DB.prepare(`SELECT card_no, roblox_username, roblox_display, roblox_id, discord, language, birth_date, voice,
    photo, role, created_at, ready_at, verified FROM cards WHERE access = ?`).bind(code).first();
  if (!c) return json({ error: 'Carte introuvable. Recommence le formulaire.' }, 404);
  const remaining = (c.ready_at || 0) - Date.now();
  if (remaining > 0) return json({ pending: true, remaining });
  delete c.ready_at;
  return json({ card: c });
}

// Demande pour devenir staff ou développeur
async function apply(req, env) {
  if (await limited(env, req, 'apply', 3, 86400000)) return json({ error: 'Trop de demandes aujourd’hui. Réessaie demain.' }, 429);
  let b;
  try { b = await req.json(); } catch (e) { return json({ error: 'Données invalides.' }, 400); }
  const username = String(b.username || '').trim();
  const discord = String(b.discord || '').trim().slice(0, 40);
  const email = String(b.email || '').trim().toLowerCase();
  const age = parseInt(b.age, 10);
  const wanted = String(b.wanted || '');
  const motivation = String(b.motivation || '').trim().slice(0, 1000);
  const experience = String(b.experience || '').trim().slice(0, 1000);
  if (!/^[A-Za-z0-9_]{3,20}$/.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  if (!discord) return json({ error: 'Écris ton pseudo Discord.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: 'E-mail invalide.' }, 400);
  if (!(age >= 8 && age <= 99)) return json({ error: 'Âge invalide.' }, 400);
  if (!['staff', 'développeur'].includes(wanted)) return json({ error: 'Choisis le poste : staff ou développeur.' }, 400);
  if (motivation.length < 20) return json({ error: 'Explique un peu plus pourquoi tu veux ce poste (20 caractères minimum).' }, 400);
  const dup = await env.DB.prepare(
    "SELECT id FROM applications WHERE (lower(roblox_username) = ? OR email = ?) AND status = 'en attente'"
  ).bind(username.toLowerCase(), email).first();
  if (dup) return json({ error: 'Tu as déjà une demande en attente. Le staff va te répondre.' }, 400);
  await env.DB.prepare(`INSERT INTO applications (id, roblox_username, discord, email, age, wanted, motivation, experience, status, created_at)
    VALUES (?,?,?,?,?,?,?,?,'en attente',?)`)
    .bind(crypto.randomUUID(), username, discord, email, age, wanted, motivation, experience, new Date().toISOString()).run();
  return json({ ok: true });
}

export default {
  async fetch(req, env) {
    if (!env.DB) return new Response('Base de données non liée : ajoute une liaison D1 nommée DB.', { status: 500 });
    await initDb(env);
    const url = new URL(req.url);
    if (badOrigin(req, url)) return json({ error: 'Origine refusée.' }, 403);
    if (url.pathname === '/api/lookup' && req.method === 'POST') {
      if (await limited(env, req, 'lookup', 20, 600000)) return json({ found: false, error: true });
      let b = {};
      try { b = await req.json(); } catch (e) {}
      const u = String(b.username || '').trim();
      if (!/^[A-Za-z0-9_]{3,20}$/.test(u)) return json({ found: false });
      return json(await robloxLookup(u));
    }
    if (url.pathname === '/api/register' && req.method === 'POST') return register(req, env);
    if (url.pathname === '/api/card' && req.method === 'GET') return getCard(url, env);
    if (url.pathname === '/api/apply' && req.method === 'POST') return apply(req, env);
    if (url.pathname === '/' || url.pathname === '/index.html') return html(PAGE);
    return new Response('Page introuvable', { status: 404 });
  },
};

const PAGE = String.raw`<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Atlas RP · Carte d'identité</title>
<style>
:root{--bg:#070a14;--card:#111830;--line:#24305a;--gold:#e9c46a;--red:#c1272d;--green:#0a8f4a;--blue:#1e5bd8;--txt:#e8ecf6;--mut:#8f9bb8}
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,Arial,sans-serif;color:var(--txt);
background:radial-gradient(circle at 0 0,rgba(193,39,45,.25),transparent 45%),radial-gradient(circle at 100% 100%,rgba(30,91,216,.25),transparent 45%),var(--bg);min-height:100vh}
.top{height:6px;background:linear-gradient(90deg,var(--red),#d4a640,var(--green))}
.wrap{max-width:560px;margin:0 auto;padding:28px 18px 60px}
.brand{display:flex;align-items:center;gap:12px;margin-bottom:6px}.brand b{font-size:28px;letter-spacing:3px;color:var(--gold);font-weight:900}
.sub{color:var(--mut);margin:0 0 22px}
.box{background:var(--card);border:1px solid var(--line);border-radius:18px;padding:22px}
label.f{display:block;font-weight:700;font-size:14px;margin:16px 0 6px}
input[type=text],input[type=date],select,textarea{width:100%;padding:13px 14px;border-radius:12px;border:1px solid var(--line);background:#0b1124;color:var(--txt);font-size:16px}
input:focus,select:focus{outline:2px solid var(--blue);border-color:transparent}
.opt{display:flex;align-items:center;gap:12px;padding:13px 14px;border:1px solid var(--line);border-radius:12px;margin-top:8px;background:#0b1124;cursor:pointer}
.opt input{width:22px;height:22px;accent-color:var(--blue)}
.opt.off{opacity:.45;pointer-events:none}
.hint{color:var(--mut);font-size:13px;margin-top:6px}
.pol{margin-top:20px;padding:16px;border-radius:14px;background:rgba(30,91,216,.14);border:2px solid var(--blue)}
.pol label{display:flex;gap:12px;align-items:center;font-weight:800;color:#cfe0ff;cursor:pointer}
.pol input{width:24px;height:24px;accent-color:var(--blue)}
.link{background:none;border:0;color:#7fb0ff;text-decoration:underline;font-size:15px;padding:0;margin-top:10px;cursor:pointer}
.btn{width:100%;margin-top:22px;padding:15px;border:0;border-radius:14px;background:linear-gradient(90deg,var(--red),#d4a640);color:#fff;font-size:17px;font-weight:800;cursor:pointer}
.btn.sec{background:#1b2547}.btn:disabled{opacity:.6}
.err{background:rgba(193,39,45,.18);border:1px solid var(--red);color:#ffd2d4;padding:12px;border-radius:12px;margin-top:16px;display:none}
.hide{display:none!important}
.center{text-align:center}
.spin{width:54px;height:54px;border:5px solid var(--line);border-top-color:var(--gold);border-radius:50%;margin:20px auto;animation:s 1s linear infinite}@keyframes s{to{transform:rotate(360deg)}}
.prev{width:170px;height:170px;border-radius:20px;border:4px solid #d4a640;object-fit:cover;background:#0b1124;margin:10px auto;display:block}
canvas{width:100%;height:auto;border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,.55)}
.badge{display:inline-block;margin-top:16px;background:var(--blue);padding:10px 18px;border-radius:30px;font-weight:800}
.modal{position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;align-items:flex-end;justify-content:center;z-index:9}
.sheet{background:var(--card);border-radius:22px 22px 0 0;max-width:620px;width:100%;max-height:86vh;overflow:auto;padding:24px}
.sheet h2{margin-top:0;color:var(--gold)}.sheet li{margin:8px 0;line-height:1.45}
.drop{display:block;border:2px dashed var(--line);border-radius:14px;padding:22px;text-align:center;cursor:pointer;margin-top:14px;color:var(--mut)}
</style></head><body><div class="top"></div><div class="wrap">
<div class="brand"><svg width="38" height="38" viewBox="0 0 200 200"><path d="M100,8 L154,174 L12,71 L188,71 L46,174 Z" fill="none" stroke="#19a45a" stroke-width="16"/></svg><b>ATLAS RP</b></div>
<p class="sub">Crée ta carte d'identité RP pour le serveur Emergency Hamburg 🇲🇦</p>

<div id="step1" class="box">
  <label class="f" for="u">Nom d'utilisateur Roblox</label>
  <input id="u" type="text" autocomplete="off" autocapitalize="off" placeholder="Ex : Ziyad_RP">
  <label class="f" for="dc">Nom d'utilisateur Discord</label>
  <input id="dc" type="text" autocomplete="off" autocapitalize="off" placeholder="Ex : ziyad123">
  <label class="f">Ta photo de profil Roblox</label>
  <label class="drop" style="margin-top:0"><input type="file" id="file" accept="image/*" class="hide"><span id="fileTxt">📷 Poster ma photo de profil Roblox</span></label>
  <img class="prev hide" id="uimg" alt="">
  <label class="f" for="lg">Ta langue</label>
  <select id="lg"><option value="">Choisis…</option></select>
  <label class="f" for="bd">Date de naissance</label>
  <input id="bd" type="date">
  <label class="f">Voice chat</label>
  <label class="opt" id="o1"><input type="checkbox" id="v1"> J'ai le voice chat · 13 – 18 ans</label>
  <label class="opt" id="o2"><input type="checkbox" id="v2"> J'ai le voice chat · 18 ans +</label>
  <div class="hint" id="vh"></div>
  <div class="pol">
    <label><input type="checkbox" id="pc"> J'ai lu toutes les politiques</label>
    <button class="link" type="button" id="openPol">📜 Lire nos politiques</button>
  </div>
  <div class="err" id="e1"></div>
  <button class="btn" id="next">Suivant →</button>
</div>

<div id="step2" class="box center hide">
  <div id="look"><div class="spin"></div><p>🤖 Le bot cherche ton profil Roblox…</p></div>
  <div id="found" class="hide">
    <p>Le bot a trouvé ton profil :</p>
    <img class="prev" id="pimg" alt="">
    <h3 id="pname" style="margin:6px 0"></h3>
    <button class="btn" id="make">Créer ma carte d'identité</button>
  </div>
  <div id="upl" class="hide">
    <p id="uplMsg">Le bot n'a pas pu récupérer ta photo de profil Roblox.</p>
    <p class="hint">Pas de souci : on utilise la photo que tu as postée.</p>
    <img class="prev" id="uimg2" alt="">
    <button class="btn" id="make2">Créer ma carte d'identité</button>
  </div>
  <div class="err" id="e2"></div>
  <button class="btn sec" id="back">← Retour</button>
</div>

<div id="stepW" class="box center hide">
  <div style="font-size:54px">✅</div>
  <h2 style="margin:6px 0">Vérifications terminées !</h2>
  <p style="font-size:18px;line-height:1.5">Attends <b>3 minutes</b> et tu vas recevoir ta <b>carte d'identité</b> 🪪</p>
  <div class="spin"></div>
  <p class="hint">🤖 Le bot fabrique ta carte… elle arrive dans :</p>
  <div id="cd" style="font-size:40px;font-weight:900;color:var(--gold);letter-spacing:2px;margin:6px 0 12px">--:--</div>
  <p class="hint">Tu peux fermer la page : garde ce lien pour revenir chercher ta carte.</p>
  <button class="btn sec" id="copy">🔗 Copier mon lien</button>
  <div class="err" id="eW"></div>
</div>

<div id="step3" class="hide">
  <canvas id="cv"></canvas>
  <div class="center"><span class="badge">🎖️ Tu as reçu le rôle « Bon citoyen »</span></div>
  <button class="btn" id="dl">⬇️ Télécharger ma carte</button>
  <p class="hint center">Montre ta carte au staff sur Discord pour recevoir ton rôle sur le serveur.</p>
</div>
</div>

<div class="wrap" style="padding-top:0">
  <button class="btn sec" id="openApp">🛠️ Devenir staff ou développeur</button>
</div>

<div class="modal hide" id="app"><div class="sheet">
<h2>🛠️ Rejoindre l'équipe Atlas RP</h2>
<p class="hint">Envoie ta demande : le patron et le staff la verront et te répondront sur Discord.</p>
<label class="f">Poste souhaité</label>
<label class="opt"><input type="radio" name="wanted" value="staff"> 🛡️ Staff</label>
<label class="opt"><input type="radio" name="wanted" value="développeur"> 💻 Développeur</label>
<label class="f" for="au">Nom d'utilisateur Roblox</label><input id="au" type="text" autocomplete="off" autocapitalize="off">
<label class="f" for="ad">Pseudo Discord</label><input id="ad" type="text" autocomplete="off" autocapitalize="off">
<label class="f" for="ae">E-mail (Gmail)</label><input id="ae" type="text" inputmode="email" autocomplete="email" autocapitalize="off">
<label class="f" for="aa">Ton âge</label><input id="aa" type="text" inputmode="numeric">
<label class="f" for="am">Pourquoi veux-tu ce poste ?</label><textarea id="am" rows="4"></textarea>
<label class="f" for="ax">Ton expérience (RP, modération, Roblox Studio, code…)</label><textarea id="ax" rows="3"></textarea>
<div class="err" id="eA"></div>
<div class="err" id="oA" style="background:rgba(10,143,74,.18);border-color:var(--green);color:#cff5df"></div>
<button class="btn" id="sendApp">Envoyer ma demande</button>
<button class="btn sec" id="closeApp">Fermer</button>
</div></div>

<div class="modal hide" id="pol"><div class="sheet">
<h2>📜 Nos politiques</h2>
<ol>
<li>🗣️ Si tu croises un joueur francophone, tu lui parles en <b>français</b>, même si tu es Marocain.</li>
<li>🚫 <b>Aucune insulte</b>, ni à l'écrit ni en vocal, en jeu comme sur Discord.</li>
<li>🆘 En cas de problème, tu <b>contactes le staff</b>.</li>
<li>📏 Tu respectes <b>toutes les règles</b> du serveur et du RP.</li>
<li>🪪 Ta carte est un <b>document de jeu</b>, sans valeur officielle.</li>
<li>🔒 Pour créer ta carte, on garde ton nom Roblox, ton nom Discord, la photo que tu postes, ta langue, ta date de naissance, ton choix de voice chat et ta photo de profil Roblox. Seuls le patron, le staff et les développeurs d'Atlas RP peuvent les voir. Tu peux demander au staff de supprimer ta carte à tout moment.</li>
</ol>
<p class="hint">Tout manquement peut entraîner un avertissement, un mute ou un bannissement.</p>
<button class="btn" id="okPol">J'ai lu toutes les politiques ✔</button>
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

var LANGS=['Français','Darija','Arabe','Anglais','Espagnol','Allemand','Néerlandais','Autre'];
var $=function(i){return document.getElementById(i)};
LANGS.forEach(function(l){var o=document.createElement('option');o.value=l;o.textContent=l;$('lg').appendChild(o);});
var form={},card=null,upPhoto=null;
function err(id,m){var e=$(id);if(!m){e.style.display='none';return;}e.textContent=m;e.style.display='block';}
function show(n){['step1','step2','stepW','step3'].forEach(function(s){$(s).classList.toggle('hide',s!==n)});window.scrollTo(0,0);}
$('v1').onchange=function(){if(this.checked)$('v2').checked=false};
$('v2').onchange=function(){if(this.checked)$('v1').checked=false};
$('bd').onchange=function(){var a=cardAge(this.value);var off=this.value&&a<13;$('o1').classList.toggle('off',off);$('o2').classList.toggle('off',off);
  if(off){$('v1').checked=false;$('v2').checked=false;$('vh').textContent='Moins de 13 ans : pas de voice chat sur Roblox.';}else $('vh').textContent='';};
$('openPol').onclick=function(){$('pol').classList.remove('hide')};
$('okPol').onclick=function(){$('pc').checked=true;$('pol').classList.add('hide')};
$('pol').onclick=function(e){if(e.target===this)this.classList.add('hide')};
$('back').onclick=function(){show('step1')};
$('next').onclick=function(){
  err('e1');
  var u=$('u').value.trim(),lg=$('lg').value,bd=$('bd').value;
  if(!/^[A-Za-z0-9_]{3,20}$/.test(u))return err('e1',"Écris ton nom d'utilisateur Roblox (lettres, chiffres et _ uniquement).");
  if($('dc').value.trim().length<2)return err('e1',"Écris ton nom d'utilisateur Discord.");
  if(!upPhoto)return err('e1','Poste ta photo de profil Roblox.');
  if(!lg)return err('e1','Choisis ta langue.');
  if(!bd)return err('e1','Entre ta date de naissance.');
  var a=cardAge(bd);if(a<5||a>100)return err('e1','Date de naissance invalide.');
  var v=$('v1').checked?'13-18':($('v2').checked?'18+':'');
  if(a>=13&&!v)return err('e1','Coche une case pour le voice chat.');
  if(a>=13&&a<18&&v!=='13-18')return err('e1','Avec ton âge, coche « 13 – 18 ans ».');
  if(a>=18&&v!=='18+')return err('e1','Avec ton âge, coche « 18 ans + ».');
  if(!$('pc').checked)return err('e1','Coche « J\'ai lu toutes les politiques ».');
  form={username:u,discord:$('dc').value.trim(),language:lg,birthDate:bd,voice:a<13?'none':v,policies:true};
  show('step2');err('e2');$('look').classList.remove('hide');$('found').classList.add('hide');$('upl').classList.add('hide');
  fetch('/api/lookup',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({username:u})})
   .then(function(r){return r.json()}).then(function(j){
     $('look').classList.add('hide');
     if(j.found&&j.photo){$('pimg').src=j.photo;$('pname').textContent=j.displayName+' (@'+j.name+')';$('found').classList.remove('hide');}
     else{$('uimg2').src=upPhoto;$('uplMsg').textContent=j.found?"Le bot a trouvé ton compte mais pas ta photo de profil.":"Le bot n'a pas trouvé ce nom sur Roblox (ou Roblox ne répond pas).";$('upl').classList.remove('hide');}
   }).catch(function(){$('look').classList.add('hide');$('uimg2').src=upPhoto;$('upl').classList.remove('hide');});
};
$('file').onchange=function(){
  var f=this.files[0];if(!f)return;var rd=new FileReader();
  rd.onload=function(){var im=new Image();im.onload=function(){var c=document.createElement('canvas');var S=420;c.width=S;c.height=S;var x=c.getContext('2d');
    var s=Math.max(S/im.width,S/im.height);x.drawImage(im,(S-im.width*s)/2,(S-im.height*s)/2,im.width*s,im.height*s);
    upPhoto=c.toDataURL('image/jpeg',.85);$('uimg').src=upPhoto;$('uimg').classList.remove('hide');$('fileTxt').textContent='✅ Photo postée (appuie pour changer)';};im.src=rd.result;};
  rd.readAsDataURL(f);
};
function make(btn){
  err('e2');btn.disabled=true;btn.textContent='Création…';
  var body=Object.assign({},form);if(upPhoto)body.photo=upPhoto;
  fetch('/api/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})
   .then(function(r){return r.json()}).then(function(j){
     btn.disabled=false;btn.textContent="Créer ma carte d'identité";
     if(j.error)return err('e2',j.error);
     wait(j.code,j.remaining);
   }).catch(function(){btn.disabled=false;btn.textContent="Créer ma carte d'identité";err('e2','Erreur réseau, réessaie.');});
}
var timer=null,poll=null,code=null;
function mmss(ms){var t=Math.max(0,Math.ceil(ms/1000));var m=Math.floor(t/60),s=t%60;return (m<10?'0':'')+m+':'+(s<10?'0':'')+s;}
function wait(c,remaining){
  code=c;try{localStorage.setItem('atlasCard',c);}catch(e){}
  history.replaceState(null,'','?carte='+c);show('stepW');err('eW');
  var end=Date.now()+remaining;clearInterval(timer);clearTimeout(poll);
  timer=setInterval(function(){var r=end-Date.now();$('cd').textContent=mmss(r);if(r<=0){clearInterval(timer);fetchCard();}},500);
  $('cd').textContent=mmss(remaining);
}
function fetchCard(){
  fetch('/api/card?code='+code).then(function(r){return r.json()}).then(function(j){
    if(j.card){card=j.card;show('step3');drawCard($('cv'),card);return;}
    if(j.pending){wait(code,j.remaining);return;}
    try{localStorage.removeItem('atlasCard');}catch(e){}
    history.replaceState(null,'','/');show('step1');err('e1',j.error||'Carte introuvable.');
  }).catch(function(){poll=setTimeout(fetchCard,10000);err('eW','Connexion perdue, nouvel essai dans 10 secondes…');});
}
$('copy').onclick=function(){var l=location.origin+'/?carte='+code;
  if(navigator.clipboard)navigator.clipboard.writeText(l).then(function(){$('copy').textContent='✅ Lien copié';});else prompt('Ton lien :',l);};
(function(){var p=new URLSearchParams(location.search).get('carte');var c=p;if(!c){try{c=localStorage.getItem('atlasCard');}catch(e){}}
  if(c&&/^[a-f0-9]{48}$/.test(c)){code=c;fetchCard();}})();
$('openApp').onclick=function(){$('app').classList.remove('hide')};
$('closeApp').onclick=function(){$('app').classList.add('hide')};
$('app').onclick=function(e){if(e.target===this)this.classList.add('hide')};
$('sendApp').onclick=function(){
  err('eA');$('oA').style.display='none';var w=document.querySelector('input[name=wanted]:checked');
  var b={wanted:w?w.value:'',username:$('au').value.trim(),discord:$('ad').value.trim(),email:$('ae').value.trim(),age:$('aa').value.trim(),motivation:$('am').value.trim(),experience:$('ax').value.trim()};
  var btn=this;btn.disabled=true;
  fetch('/api/apply',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()}).then(function(j){
    btn.disabled=false;if(j.error)return err('eA',j.error);
    $('oA').textContent='✅ Demande envoyée ! Le staff te répondra sur Discord.';$('oA').style.display='block';
    ['au','ad','ae','aa','am','ax'].forEach(function(i){$(i).value=''});
  }).catch(function(){btn.disabled=false;err('eA','Erreur réseau, réessaie.');});
};
$('make').onclick=function(){make(this)};
$('make2').onclick=function(){make(this)};
$('dl').onclick=function(){downloadCard($('cv'),card&&card.roblox_username)};
</script></body></html>`;
