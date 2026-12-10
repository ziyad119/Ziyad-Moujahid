// Tests des nouveautés (vérification Roblox, Discord, Turnstile, R2, journal, page /verifier, verso, QR, PDF, CSV…).
// Lancer depuis le dossier atlas-rp :  npm test   (ou, après « npm run build » : node admin/tests/nouveautes.test.mjs)
// Node 22+. Aucun vrai appel Internet : Roblox, Discord et Turnstile sont simulés.
import { DatabaseSync } from 'node:sqlite';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import vm from 'node:vm';

// ---------- fausse base D1 ----------
const db = new DatabaseSync(':memory:');
function stmt(sql) {
  let args = [];
  const o = {
    bind(...a) { args = a; return o; },
    async first() { return db.prepare(sql).get(...args) ?? null; },
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async run() { db.prepare(sql).run(...args); return {}; },
    _run() { db.prepare(sql).run(...args); },
  };
  return o;
}
const DB = { prepare: stmt, async batch(l) { for (const s of l) s._run(); return []; } };

// ---------- faux bucket R2 ----------
const r2 = new Map();
const PHOTOS = {
  async put(k, v, o) { r2.set(k, { bytes: new Uint8Array(v), type: o && o.httpMetadata && o.httpMetadata.contentType }); },
  async get(k) {
    const o = r2.get(k);
    return o ? { httpMetadata: { contentType: o.type }, arrayBuffer: async () => o.bytes.slice().buffer } : null;
  },
  async delete(keys) { for (const k of [].concat(keys)) r2.delete(k); },
  async list({ prefix }) { return { objects: [...r2.keys()].filter((k) => k.startsWith(prefix)).map((key) => ({ key })) }; },
};

// ---------- faux Internet (Roblox, Discord, Turnstile) ----------
const PNG = Buffer.from('89504e470d0a1a0a0000000d49484452000000010000000108020000009077', 'hex');
const roblox = { users: {} }; // nom en minuscules → { id, name, displayName, description }
const discord = { members: [], calls: [], oauthUser: { id: '111111111111111111', username: 'ziyad_dc', discriminator: '0' } };
const calls = [];
globalThis.fetch = async (input, init = {}) => {
  const url = typeof input === 'string' ? input : input.url;
  const method = (init.method || 'GET').toUpperCase();
  calls.push({ url, method, body: init.body });
  const J = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { 'Content-Type': 'application/json' } });
  if (url === 'https://users.roblox.com/v1/usernames/users') {
    const name = JSON.parse(init.body).usernames[0].toLowerCase();
    const u = roblox.users[name];
    return J({ data: u ? [{ id: Number(u.id), name: u.name, displayName: u.displayName }] : [] });
  }
  let m = url.match(/^https:\/\/users\.roblox\.com\/v1\/users\/(\d+)$/);
  if (m) {
    const u = Object.values(roblox.users).find((x) => x.id === m[1]);
    return u ? J({ id: Number(u.id), name: u.name, displayName: u.displayName, description: u.description }) : J({}, 404);
  }
  if (url.startsWith('https://thumbnails.roblox.com/')) return J({ data: [{ state: 'Completed', imageUrl: 'https://tr.rbxcdn.com/abc/420/Png' }] });
  if (url.startsWith('https://tr.rbxcdn.com/')) return new Response(PNG, { status: 200 });
  if (url === 'https://challenges.cloudflare.com/turnstile/v0/siteverify') {
    const tok = init.body.get('response');
    return J({ success: tok === 'bon-jeton' });
  }
  if (url.startsWith('https://discord.com/api/v10')) {
    const path = url.slice('https://discord.com/api/v10'.length);
    discord.calls.push({ method, path, body: init.body });
    if (path === '/oauth2/token') return J({ access_token: 'jeton-oauth' });
    if (path === '/users/@me') return J(discord.oauthUser);
    if (path === '/users/@me/channels') return J({ id: '999' });
    if (/^\/guilds\/\d+\?with_counts/.test(path)) return J({ id: '222222', name: 'Atlas RP', icon: 'abc123', approximate_member_count: 42 });
    if (/^\/guilds\/\d+\/members\?/.test(path)) return J(discord.members);
    if (/^\/guilds\/\d+\/members\/\d+/.test(path)) return new Response(null, { status: 204 });
    if (/^\/channels\/\d+\/messages$/.test(path)) return J({ id: '1' });
    return J({}, 404);
  }
  throw new Error('offline : ' + url);
};

const pub = (await import('../../client/worker.js')).default;
const adm = (await import('../worker.js')).default;

// ---------- petits outils ----------
let ok = 0, ko = 0;
const T = (name, cond) => { if (cond) ok++; else ko++; console.log((cond ? '✅ ' : '❌ ') + name); };
const baseEnv = { DB };
let ip = '10.0.0.1';
async function call(w, path, { method = 'GET', body, cookie, env = baseEnv, origin, raw } = {}) {
  const h = { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip };
  if (cookie) h.Cookie = cookie;
  if (origin) h.Origin = origin;
  const r = await w.fetch(new Request('https://x.dev' + path, { method, headers: h, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' }), env);
  const ct = r.headers.get('content-type') || '';
  const out = { s: r.status, h: r.headers, c: r.headers.get('set-cookie') };
  if (raw) out.raw = new Uint8Array(await r.arrayBuffer());
  else out.j = ct.includes('json') ? await r.json() : await r.text();
  return out;
}
const jpeg = (txt) => 'data:image/jpeg;base64,' + Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.from(txt)]).toString('base64');
const form = (username, extra = {}) => ({ username, discord: 'dc_' + username, language: 'Français', birthDate: '2009-03-02', voice: '13-18', policies: true, photo: jpeg(username), thumb: jpeg('t' + username), ...extra });
const readyAll = () => db.prepare('UPDATE cards SET ready_at = 0').run();
const card = (u) => db.prepare('SELECT * FROM cards WHERE roblox_key = ?').get(u.toLowerCase());

// =========================================================
// 1) Ancienne base (version d'avant) : tout doit continuer à marcher
// =========================================================
db.exec(`CREATE TABLE cards (id TEXT PRIMARY KEY, card_no TEXT UNIQUE, roblox_username TEXT, roblox_key TEXT UNIQUE,
  roblox_display TEXT, roblox_id TEXT, discord TEXT, language TEXT, birth_date TEXT, voice TEXT, photo TEXT, photo_source TEXT,
  role TEXT DEFAULT 'Bon citoyen', policies_accepted INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT)`);
const oldAccess = 'a'.repeat(48);
db.exec(`CREATE TABLE staff (id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, pass_hash TEXT, salt TEXT, created_at TEXT)`);
let r = await call(pub, '/');
const cols = db.prepare('PRAGMA table_info(cards)').all().map((c) => c.name);
T('ancienne base : nouvelles colonnes ajoutées toutes seules', ['ready_at', 'access', 'verified', 'thumb', 'verify_code', 'roblox_verified', 'discord_id', 'dm_sent'].every((c) => cols.includes(c)));
T('ancienne base : nouvelles tables créées', ['settings', 'claims', 'oauth_states', 'activity', 'discord_members'].every((t) => db.prepare("SELECT name FROM sqlite_master WHERE name = ?").get(t)));
T('version du schéma enregistrée', db.prepare("SELECT v FROM settings WHERE k = 'schema'").get().v === '3');
T('ancienne base : table discord_links créée (connexion Discord avant la carte)', !!db.prepare("SELECT name FROM sqlite_master WHERE name = 'discord_links'").get());
db.prepare(`INSERT INTO cards (id, card_no, roblox_username, roblox_key, roblox_display, discord, language, birth_date, voice, photo, photo_source, created_at, ready_at, access)
  VALUES ('old1','AB123456','Ancien','ancien','Ancien','vieux','Darija','2008-01-01','13-18',?, 'upload', '2026-01-01T00:00:00Z', 0, ?)`).run(jpeg('ancien'), oldAccess);
r = await call(pub, '/api/card?code=' + oldAccess);
T('ancienne carte (photo dans D1) toujours lisible', r.j.card && r.j.card.photo.startsWith('data:image/jpeg') && r.j.card.card_no === 'AB123456');
T('ancienne carte : reçoit un code Roblox à la 1re visite', /^ATLAS-[A-Z]{4}$/.test(r.j.card.verify_code));

// =========================================================
// 2) Page joueur : 3 langues, code de carte partagé avec l'admin
// =========================================================
r = await call(pub, '/');
const pubHtml = r.j;
T('page : français, arabe et darija', /fr:\{/.test(pubHtml) && /ar:\{/.test(pubHtml) && /da:\{/.test(pubHtml) && pubHtml.includes('العربية'));
T('page : pas de Turnstile quand il n’est pas réglé', !r.h.get('content-security-policy').includes('challenges.cloudflare.com'));
const admHtml = (await call(adm, '/')).j;
const cardJs = (h) => (h.match(/<script>(!function[\s\S]*?|\(\(\)=>[\s\S]*?|[^<]*drawCardBack[\s\S]*?)<\/script>/) || [])[1];
const cjPub = cardJs(pubHtml), cjAdm = cardJs(admHtml);
T('dessin de la carte identique dans les deux Workers (shared/card.js)', cjPub && cjPub === cjAdm && cjPub.includes('drawCardBack'));

// =========================================================
// 3) Inscription + photos dans R2 + miniature
// =========================================================
const env = { DB, PHOTOS };
roblox.users['ziyad_rp'] = { id: '5001', name: 'Ziyad_RP', displayName: 'Ziyad', description: 'Salut' };
ip = '10.0.0.2';
r = await call(pub, '/api/register', { method: 'POST', body: form('Ziyad_RP'), env });
T('inscription OK avec un code ATLAS-XXXX', r.s === 200 && r.j.pending && /^ATLAS-[A-Z]{4}$/.test(r.j.verifyCode));
const code1 = r.j.code;
let c1 = card('Ziyad_RP');
T('numéro de carte : 2 lettres + 6 chiffres', /^[A-Z]{2}\d{6}$/.test(c1.card_no));
T('R2 : D1 garde seulement le chemin de la photo', c1.photo === `r2:cards/${c1.id}/photo` && c1.upload.startsWith('r2:') && c1.thumb.startsWith('r2:'));
T('R2 : photo officielle Roblox + miniature enregistrées', r2.has(`cards/${c1.id}/photo`) && r2.has(`cards/${c1.id}/thumb`) && c1.photo_source === 'roblox');
r = await call(pub, '/api/card?code=' + code1, { env });
T('attente de 3 minutes toujours respectée', r.j.pending === true && r.j.remaining > 170000 && r.j.verify_code === c1.verify_code);
readyAll();
r = await call(pub, '/api/card?code=' + code1, { env });
T('carte prête : photo relue depuis R2, sans code secret', r.j.card && r.j.card.photo.startsWith('data:image/png;base64,') && !('access' in r.j.card) && !('id' in r.j.card));

// =========================================================
// 4) Vraie vérification Roblox (code dans la description)
// =========================================================
r = await call(pub, '/api/verify-roblox', { method: 'POST', body: { code: code1 }, env });
T('description sans le code → pas vérifiée', r.j.ok === false && !card('Ziyad_RP').roblox_verified);
roblox.users['ziyad_rp'].description = 'Je suis sur Atlas RP ! code : atlas ' + c1.verify_code.slice(6).toLowerCase();
r = await call(pub, '/api/verify-roblox', { method: 'POST', body: { code: code1 }, env });
T('code dans la description → carte vérifiée automatiquement', r.j.verified === true && card('Ziyad_RP').roblox_verified === 1);
T('journal : « Compte Roblox prouvé »', !!db.prepare("SELECT 1 FROM activity WHERE action = 'Compte Roblox prouvé'").get());
r = await call(pub, '/api/verify-roblox', { method: 'POST', body: { code: 'f'.repeat(48) }, env });
T('vérification avec un faux code → refusée', r.s === 404);

// =========================================================
// 5) Usurpation : le vrai propriétaire récupère son nom
// =========================================================
roblox.users['victime'] = { id: '7007', name: 'Victime', displayName: 'Victime', description: '' };
ip = '10.0.0.3';
r = await call(pub, '/api/register', { method: 'POST', body: form('Victime', { discord: 'pirate' }), env });
const squatCardId = card('Victime').id;
ip = '10.0.0.4';
r = await call(pub, '/api/register', { method: 'POST', body: form('Victime'), env });
T('nom déjà pris → 409 avec possibilité de prouver', r.s === 409 && r.j.claimable === true);
r = await call(pub, '/api/claim/start', { method: 'POST', body: { username: 'Victime' }, env });
T('demande de récupération : code donné', /^ATLAS-[A-Z]{4}$/.test(r.j.code) && /^[a-f0-9]{48}$/.test(r.j.claim));
const claim = r.j;
r = await call(pub, '/api/claim/check', { method: 'POST', body: { claim: claim.claim }, env });
T('sans le code dans la description → refusé, la carte reste', r.j.ok === false && card('Victime').discord === 'pirate');
r = await call(pub, '/api/register', { method: 'POST', body: form('Victime', { claim: claim.claim }), env });
T('jeton de récupération non validé → toujours 409', r.s === 409);
roblox.users['victime'].description = claim.code;
r = await call(pub, '/api/claim/check', { method: 'POST', body: { claim: claim.claim }, env });
T('code trouvé → la fausse carte est supprimée', r.j.ok === true && !card('Victime') && ![...r2.keys()].some((k) => k.includes(squatCardId)));
ip = '10.0.0.4';
r = await call(pub, '/api/register', { method: 'POST', body: form('Victime', { claim: claim.claim }), env });
T('le vrai propriétaire crée sa carte, déjà vérifiée', r.s === 200 && card('Victime').roblox_verified === 1 && card('Victime').discord === 'dc_Victime');
ip = '10.0.0.5';
r = await call(pub, '/api/register', { method: 'POST', body: form('Victime', { discord: 'pirate2' }), env });
T('carte prouvée → impossible de la reprendre', r.s === 409 && r.j.claimable === false);
r = await call(pub, '/api/claim/start', { method: 'POST', body: { username: 'Victime' }, env });
T('carte prouvée → pas de demande de récupération', r.s === 409);

// =========================================================
// 6) Turnstile (anti-robots)
// =========================================================
const envTs = { DB, PHOTOS, TURNSTILE_SITE_KEY: '0x4AAAAAAAtestkey', TURNSTILE_SECRET: 'secret' };
r = await call(pub, '/', { env: envTs });
T('Turnstile : la page autorise challenges.cloudflare.com', r.h.get('content-security-policy').includes('https://challenges.cloudflare.com') && r.j.includes('0x4AAAAAAAtestkey'));
ip = '10.0.0.6';
roblox.users['robot1'] = { id: '6001', name: 'Robot1', displayName: 'Robot1', description: '' };
r = await call(pub, '/api/register', { method: 'POST', body: form('Robot1'), env: envTs });
T('Turnstile : inscription sans jeton → refusée', r.s === 403 && !card('Robot1'));
r = await call(pub, '/api/register', { method: 'POST', body: form('Robot1', { turnstile: 'mauvais' }), env: envTs });
T('Turnstile : mauvais jeton → refusé', r.s === 403);
r = await call(pub, '/api/register', { method: 'POST', body: form('Robot1', { turnstile: 'bon-jeton' }), env: envTs });
T('Turnstile : bon jeton → carte créée', r.s === 200);
r = await call(pub, '/api/apply', { method: 'POST', body: { wanted: 'staff', username: 'Robot1', discord: 'x', email: 'a@b.co', age: 15, motivation: 'x'.repeat(30) }, env: envTs });
T('Turnstile : candidature sans jeton → refusée', r.s === 403);
r = await call(adm, '/api/login', { method: 'POST', body: { email: 'ziyad2014aze@gmail.com', password: 'nimporte' }, env: envTs });
T('Turnstile : connexion admin sans jeton → refusée', r.s === 403);

// =========================================================
// 7) Discord : lier le compte, rôle, message privé
// =========================================================
const envD = {
  DB, PHOTOS, DISCORD_CLIENT_ID: '123456789', DISCORD_CLIENT_SECRET: 's', DISCORD_BOT_TOKEN: 'b', DISCORD_GUILD_ID: '222222',
  DISCORD_ROLE_ID: '333333', DISCORD_WELCOME_CHANNEL_ID: '444444', PUBLIC_URL: 'https://atlas.example',
};
r = await call(pub, '/', { env: envD });
T('page : bouton Discord activé quand le bot est réglé', r.j.includes('"discord":true'));
r = await call(pub, '/api/discord/start', { method: 'POST', body: { code: code1 }, env: envD });
const state = new URL(r.j.url).searchParams.get('state');
T('Discord : lien d’autorisation + cookie lié', r.j.url.startsWith('https://discord.com/oauth2/authorize?') && r.c.includes('atlas_oauth=' + state) && /SameSite=Lax/.test(r.c));
r = await call(pub, `/discord/callback?code=abc&state=${state}`, { cookie: 'atlas_oauth=' + 'b'.repeat(48), env: envD });
T('Discord : cookie différent → refusé (anti-CSRF)', r.s === 302 && r.h.get('location') === '/?discord=erreur' && !card('Ziyad_RP').discord_id);
r = await call(pub, '/api/discord/start', { method: 'POST', body: { code: code1 }, env: envD });
const state2 = new URL(r.j.url).searchParams.get('state');
discord.calls.length = 0;
r = await call(pub, `/discord/callback?code=abc&state=${state2}`, { cookie: 'atlas_oauth=' + state2, env: envD });
c1 = card('Ziyad_RP');
T('Discord : compte lié à la carte', r.s === 302 && r.h.get('location') === `/?carte=${code1}&discord=ok` && c1.discord_id === '111111111111111111' && c1.discord_name === 'ziyad_dc');
T('Discord : le joueur est ajouté au serveur (guilds.join)', discord.calls.some((c) => c.method === 'PUT' && c.path === '/guilds/222222/members/111111111111111111'));
T('Discord : rôle « Bon citoyen » donné (carte prête)', discord.calls.some((c) => c.method === 'PUT' && c.path.endsWith('/roles/333333')) && c1.role_given === 1);
r = await call(pub, `/discord/callback?code=abc&state=${state2}`, { cookie: 'atlas_oauth=' + state2, env: envD });
T('Discord : un « state » ne sert qu’une fois', r.h.get('location') === '/?discord=erreur');
// même compte Discord sur une 2e carte → refusé
const codeV = db.prepare("SELECT access FROM cards WHERE roblox_key = 'victime'").get().access;
r = await call(pub, '/api/discord/start', { method: 'POST', body: { code: codeV }, env: envD });
const state3 = new URL(r.j.url).searchParams.get('state');
r = await call(pub, `/discord/callback?code=abc&state=${state3}`, { cookie: 'atlas_oauth=' + state3, env: envD });
T('Discord : un compte Discord = une seule carte', r.h.get('location').endsWith('discord=deja') && !card('Victime').discord_id);
// la page envoie l'image de la carte → message privé avec pièce jointe
discord.calls.length = 0;
r = await call(pub, '/api/card/png', { method: 'POST', body: { code: code1, png: 'data:image/png;base64,' + Buffer.from('pas un png').toString('base64') }, env: envD });
T('image de carte invalide → refusée', r.s === 400);
r = await call(pub, '/api/card/png', { method: 'POST', body: { code: code1, png: 'data:image/png;base64,' + PNG.toString('base64') }, env: envD });
const dmCall = discord.calls.find((c) => c.path === '/channels/999/messages');
T('Discord : carte envoyée en message privé (avec l’image)', r.j.dm === true && dmCall && dmCall.body instanceof FormData && card('Ziyad_RP').dm_sent === 1);
const payload = JSON.parse(dmCall.body.get('payload_json'));
T('message privé : lien de vérification + icône du serveur, aucune @mention', payload.embeds[0].fields.some((f) => f.value === `https://atlas.example/verifier/${c1.card_no}`) && payload.embeds[0].thumbnail.url.includes('/icons/222222/abc123') && payload.allowed_mentions.parse.length === 0);
discord.calls.length = 0;
await call(pub, '/api/card/png', { method: 'POST', body: { code: code1, png: 'data:image/png;base64,' + PNG.toString('base64') }, env: envD });
T('message privé envoyé une seule fois', !discord.calls.some((c) => c.path === '/channels/999/messages'));

// ---------- Connexion Discord OBLIGATOIRE avant la carte (plus de nom tapé à la main) ----------
roblox.users['nouveau'] = { id: '8008', name: 'Nouveau', displayName: 'Nouveau', description: '' };
ip = '10.0.0.30';
r = await call(pub, '/api/register', { method: 'POST', body: form('Nouveau', { discord: 'faux_nom' }), env: envD });
T('Discord activé : carte refusée sans connexion Discord', r.s === 400 && r.j.discordNeeded === true && !card('Nouveau'));
r = await call(pub, '/api/discord/me', { env: envD });
T('Discord : pas connecté → aucun nom', r.j.name === null);
r = await call(pub, '/api/discord/start', { method: 'POST', body: { pre: true }, env: envD });
const stateP = new URL(r.j.url).searchParams.get('state');
T('Discord avant la carte : lien d’autorisation + cookie', r.j.url.startsWith('https://discord.com/oauth2/authorize?') && r.c.includes('atlas_oauth=' + stateP));
// compte Discord déjà utilisé par une carte → refusé tout de suite
r = await call(pub, `/discord/callback?code=abc&state=${stateP}`, { cookie: 'atlas_oauth=' + stateP, env: envD });
T('Discord avant la carte : compte qui a déjà une carte → refusé', r.h.get('location') === '/?discord=acarte' && !(r.c || '').includes('atlas_dlink=' + 'x'));
// nouveau compte Discord
const oldUser = discord.oauthUser;
discord.oauthUser = { id: '121212121212121212', username: 'vrai_compte', discriminator: '0' };
r = await call(pub, '/api/discord/start', { method: 'POST', body: { pre: true }, env: envD });
const stateQ = new URL(r.j.url).searchParams.get('state');
discord.calls.length = 0;
r = await call(pub, `/discord/callback?code=abc&state=${stateQ}`, { cookie: 'atlas_oauth=' + stateQ, env: envD });
const dl = ((r.c || '').match(/atlas_dlink=([a-f0-9]{48})/) || [])[1];
T('Discord avant la carte : connecté, cookie secret posé', r.h.get('location') === '/?discord=connecte' && !!dl && /HttpOnly/.test(r.c) && /Secure/.test(r.c));
T('Discord avant la carte : ajouté au serveur', discord.calls.some((c) => c.method === 'PUT' && c.path === '/guilds/222222/members/121212121212121212'));
T('Discord : le cookie n’est pas gardé en clair dans la base', !db.prepare('SELECT 1 FROM discord_links WHERE token = ?').get(dl));
r = await call(pub, '/api/discord/me', { cookie: 'atlas_dlink=' + dl, env: envD });
T('Discord : la page affiche le vrai nom Discord', r.j.name === 'vrai_compte');
r = await call(pub, '/api/discord/me', { cookie: 'atlas_dlink=' + 'c'.repeat(48), env: envD });
T('Discord : faux cookie → aucun nom', r.j.name === null);
r = await call(pub, '/api/register', { method: 'POST', body: form('Nouveau', { discord: 'faux_nom' }), cookie: 'atlas_dlink=' + dl, env: envD });
const cn = card('Nouveau');
T('carte créée avec le VRAI nom Discord (le nom tapé est ignoré)', r.s === 200 && cn.discord === 'vrai_compte' && cn.discord_name === 'vrai_compte' && cn.discord_id === '121212121212121212' && r.j.discordName === 'vrai_compte');
T('3 minutes toujours respectées', cn.ready_at > Date.now() + 170000);
T('connexion Discord utilisée une seule fois', /atlas_dlink=;/.test(r.c || '') && db.prepare('SELECT COUNT(*) AS n FROM discord_links').get().n === 0);
ip = '10.0.0.31';
roblox.users['deuxieme'] = { id: '8009', name: 'Deuxieme', displayName: 'Deuxieme', description: '' };
r = await call(pub, '/api/register', { method: 'POST', body: form('Deuxieme'), cookie: 'atlas_dlink=' + dl, env: envD });
T('même connexion réutilisée → refusée', r.s === 400 && r.j.discordNeeded === true && !card('Deuxieme'));
// « changer de compte » efface la connexion
r = await call(pub, '/api/discord/start', { method: 'POST', body: { pre: true }, env: envD });
const stateR = new URL(r.j.url).searchParams.get('state');
discord.oauthUser = { id: '131313131313131313', username: 'autre', discriminator: '0' };
r = await call(pub, `/discord/callback?code=abc&state=${stateR}`, { cookie: 'atlas_oauth=' + stateR, env: envD });
const dl2 = ((r.c || '').match(/atlas_dlink=([a-f0-9]{48})/) || [])[1];
r = await call(pub, '/api/discord/forget', { method: 'POST', body: {}, cookie: 'atlas_dlink=' + dl2, env: envD });
r = await call(pub, '/api/discord/me', { cookie: 'atlas_dlink=' + dl2, env: envD });
T('« changer de compte » : ancienne connexion effacée', r.j.name === null);
discord.oauthUser = oldUser;
// rôle + message privé : donnés quand la carte est prête (comme avant)
db.prepare("UPDATE cards SET ready_at = ? WHERE roblox_key = 'nouveau'").run(Date.now() - 120000);
discord.calls.length = 0;
r = await call(pub, '/api/card/png', { method: 'POST', body: { code: db.prepare("SELECT access FROM cards WHERE roblox_key = 'nouveau'").get().access, png: 'data:image/png;base64,' + PNG.toString('base64') }, env: envD });
T('carte prête : rôle donné + carte en message privé', r.j.dm === true && card('Nouveau').role_given === 1 && discord.calls.some((c) => c.path.endsWith('/members/121212121212121212/roles/333333')));
// Sans réglage Discord : l'ancien champ texte marche toujours (le site ne casse pas)
ip = '10.0.0.32';
roblox.users['sansdiscord'] = { id: '8010', name: 'SansDiscord', displayName: 'SansDiscord', description: '' };
r = await call(pub, '/api/register', { method: 'POST', body: form('SansDiscord'), env });
T('Discord pas réglé : le nom tapé marche encore (aucune panne)', r.s === 200 && card('SansDiscord').discord === 'dc_SansDiscord');

// Cron : carte liée mais page fermée → le bot envoie quand même rôle + message
db.prepare("UPDATE cards SET discord_id = '555555555555', discord_name = 'v', role_given = 0, dm_sent = 0, ready_at = ? WHERE roblox_key = 'victime'").run(Date.now() - 120000);
discord.calls.length = 0;
await pub.scheduled({ scheduledTime: Date.UTC(2026, 0, 1, 0, 1) }, envD);
T('cron : rôle + message privé envoyés tout seuls', card('Victime').role_given === 1 && card('Victime').dm_sent === 1 && discord.calls.some((c) => c.path.endsWith('/members/555555555555/roles/333333')));

// Bienvenue / départ
db.prepare("DELETE FROM settings WHERE k = 'members_init'").run();
discord.members = [{ user: { id: '100000000000000001', username: 'a' } }, { user: { id: '100000000000000002', username: 'b' } }, { user: { id: '9', username: 'bot', bot: true } }];
discord.calls.length = 0;
await pub.scheduled({ scheduledTime: Date.UTC(2026, 0, 1, 0, 2) }, envD);
T('membres : 1er passage = on mémorise, sans spammer', !discord.calls.some((c) => c.path === '/channels/444444/messages') && db.prepare('SELECT COUNT(*) n FROM discord_members').get().n === 2);
discord.members = [{ user: { id: '100000000000000002', username: 'b' } }, { user: { id: '100000000000000003', username: 'nouveau', avatar: 'av1' }, nick: 'Nouveau' }];
discord.calls.length = 0;
await pub.scheduled({ scheduledTime: Date.UTC(2026, 0, 1, 0, 3) }, envD);
const posts = discord.calls.filter((c) => c.path === '/channels/444444/messages').map((c) => JSON.parse(c.body));
T('bienvenue : message avec mention et icône du serveur', posts.some((p) => p.content === '<@100000000000000003>' && p.embeds[0].author.icon_url.includes('/icons/222222/') && p.embeds[0].description.includes('https://atlas.example')));
T('départ : message « Au revoir »', posts.some((p) => p.embeds[0].title.startsWith('Au revoir') && p.embeds[0].description.includes('a')));

// =========================================================
// 8) Page publique /verifier/<numéro>
// =========================================================
const no1 = card('Ziyad_RP').card_no;
r = await call(pub, '/verifier/' + no1, { env });
T('/verifier : carte valide', r.s === 200 && r.j.includes('Carte valide'));
T('/verifier : aucune donnée personnelle', !r.j.includes('Ziyad') && !r.j.includes('2009') && !r.j.includes('dc_') && !r.j.includes('ziyad_dc'));
r = await call(pub, '/verifier/' + no1.toLowerCase(), { env });
T('/verifier : minuscules acceptées', r.j.includes('Carte valide'));
r = await call(pub, '/verifier/ZZ000000', { env });
T('/verifier : numéro inconnu → invalide', r.j.includes('Carte invalide'));
r = await call(pub, '/verifier/<script>', { env });
T('/verifier : texte bizarre → invalide et échappé', r.j.includes('Carte invalide') && !r.j.includes('<script>'));
db.prepare('UPDATE cards SET ready_at = ? WHERE roblox_key = ?').run(Date.now() + 60000, 'robot1');
r = await call(pub, '/verifier/' + card('Robot1').card_no, { env });
T('/verifier : carte encore en préparation → pas valide', r.j.includes('Carte invalide'));

// =========================================================
// 9) Admin : journal, CSV, photos R2, suppression
// =========================================================
ip = '10.0.0.9';
await call(adm, '/api/me', { env });
const PW = 'MotDePasseTest1', salt = randomBytes(16).toString('hex');
db.prepare('UPDATE staff SET pass_hash = ?, salt = ? WHERE role = ?').run(pbkdf2Sync(PW, Buffer.from(salt, 'hex'), 100000, 32, 'sha256').toString('hex'), salt, 'patron');
r = await call(adm, '/api/login', { method: 'POST', body: { email: 'ziyad2014aze@gmail.com', password: PW }, env });
const ck = r.c.split(';')[0];
await call(adm, '/api/password', { method: 'POST', body: { current: PW, password: 'Nouveau2026!' }, cookie: ck, env });
r = await call(adm, '/api/me', { cookie: ck, env });
T('admin : compteurs Roblox prouvé / Discord lié', r.j.stats.roblox >= 2 && r.j.stats.discord >= 1 && r.j.features.r2 === true);
const idZ = card('Ziyad_RP').id;
r = await call(adm, '/api/cards', { cookie: ck, env });
T('admin : liste avec Roblox prouvé et Discord lié', r.j.cards.some((c) => c.id === idZ && c.roblox_verified === 1 && c.discord_linked === 1) && !('photo' in r.j.cards[0]));
r = await call(adm, `/api/photo/${idZ}?v=thumb`, { cookie: ck, env, raw: true });
T('admin : miniature servie depuis R2', r.s === 200 && r.h.get('content-type') === 'image/png');
r = await call(adm, '/api/cards/' + idZ, { cookie: ck, env });
T('admin : détail avec photos, sans secrets', r.j.card.photo.startsWith('data:') && r.j.card.upload.startsWith('data:image/jpeg') && !('access' in r.j.card) && !('verify_code' in r.j.card) && r.j.publicUrl === 'https://x.dev');
await call(adm, `/api/cards/${idZ}/verify`, { method: 'POST', body: { verified: true }, cookie: ck, env });
T('admin : « vérifiée par » enregistré', card('Ziyad_RP').verified === 1 && card('Ziyad_RP').verified_by === 'Ziyad');
r = await call(adm, '/api/activity', { cookie: ck, env });
const acts = r.j.activity.map((a) => a.action);
T('journal : connexion, mot de passe et vérification notés', acts.includes('Connexion') && acts.includes('Mot de passe provisoire remplacé') && acts.includes('Carte vérifiée'));
// un développeur ne voit ni le journal ni l'export
await call(adm, '/api/staff', { method: 'POST', body: { name: 'Dev', email: 'dev@gmail.com', password: 'motdepasse1', role: 'développeur' }, cookie: ck, env });
ip = '10.0.0.10';
r = await call(adm, '/api/login', { method: 'POST', body: { email: 'dev@gmail.com', password: 'motdepasse1' }, env });
const ckDev = r.c.split(';')[0];
await call(adm, '/api/password', { method: 'POST', body: { current: 'motdepasse1', password: 'devdev2026' }, cookie: ckDev, env });
T('journal : interdit au développeur', (await call(adm, '/api/activity', { cookie: ckDev, env })).s === 403);
T('export CSV : interdit au développeur', (await call(adm, '/api/export.csv', { cookie: ckDev, env })).s === 403);
T('relance Roblox : interdite au développeur', (await call(adm, `/api/cards/${idZ}/roblox-check`, { method: 'POST', cookie: ckDev, env })).s === 403);
// CSV
db.prepare("UPDATE cards SET discord = '=HYPERLINK(\"x\")' WHERE id = ?").run(idZ);
r = await call(adm, '/api/export.csv', { cookie: ck, env, raw: true });
r.j = Buffer.from(r.raw).toString('utf8');
T('export CSV : fichier pour Excel (BOM, « ; »)', r.s === 200 && r.h.get('content-type').startsWith('text/csv') && r.raw[0] === 0xef && r.raw[1] === 0xbb && r.raw[2] === 0xbf && r.j.includes('"N° de carte";"Nom Roblox"'));
T('export CSV : formules Excel neutralisées', r.j.includes(`"'=HYPERLINK(""x"")"`));
T('journal : export noté', !!db.prepare("SELECT 1 FROM activity WHERE action = 'Export CSV des cartes'").get());
// relance de la vérification Roblox par le staff
roblox.users['robot1'].description = 'code ' + card('Robot1').verify_code;
r = await call(adm, `/api/cards/${card('Robot1').id}/roblox-check`, { method: 'POST', cookie: ck, env });
T('staff : relance du bot Roblox → carte prouvée', r.j.verified === true && card('Robot1').roblox_verified === 1);
// migration des anciennes photos vers R2
r = await call(adm, '/api/admin/migrate-photos', { method: 'POST', cookie: ck, env });
T('migration : anciennes photos D1 → R2', r.j.ok && r.j.left === 0 && db.prepare("SELECT photo FROM cards WHERE id = 'old1'").get().photo === 'r2:cards/old1/photo' && r2.has('cards/old1/photo'));
r = await call(pub, '/api/card?code=' + oldAccess, { env });
T('ancienne carte toujours lisible après la migration', r.j.card && r.j.card.photo.startsWith('data:image/jpeg'));
// suppression par l'admin : base + R2 + rôle Discord
discord.calls.length = 0;
const idV = card('Victime').id;
r = await call(adm, '/api/cards/' + idV, { method: 'DELETE', cookie: ck, env: { ...env, DISCORD_BOT_TOKEN: 'b', DISCORD_GUILD_ID: '222222', DISCORD_ROLE_ID: '333333' } });
T('admin supprime : carte, photos R2 et rôle Discord retirés', r.j.ok && !card('Victime') && ![...r2.keys()].some((k) => k.includes(idV)) && discord.calls.some((c) => c.method === 'DELETE' && c.path.endsWith('/roles/333333')));

// =========================================================
// 10) Le joueur supprime lui-même sa carte
// =========================================================
r = await call(pub, '/api/card/delete', { method: 'POST', body: { code: code1, confirm: 'XX000000' }, env });
T('suppression par le joueur : mauvais numéro → refusée', r.s === 400 && card('Ziyad_RP'));
r = await call(pub, '/api/card/delete', { method: 'POST', body: { code: code1, confirm: no1.toLowerCase() }, env: envD });
T('suppression par le joueur : carte et photos supprimées tout de suite', r.j.ok && !card('Ziyad_RP') && ![...r2.keys()].some((k) => k.includes(idZ)));
T('journal : suppression par le joueur notée', !!db.prepare("SELECT 1 FROM activity WHERE action = 'Carte supprimée par le joueur'").get());
r = await call(pub, '/api/card?code=' + code1, { env });
T('lien secret mort après suppression', r.s === 404);

// =========================================================
// 11) Code de la carte (navigateur) : recto, verso, QR code, PDF
// =========================================================
const drawn = [];
const ctx = () => {
  const store = {};
  return new Proxy(store, {
    get(t, p) {
      if (p in t) return t[p];
      if (p === 'measureText') return (s) => ({ width: String(s).length * 9 });
      if (p === 'fillText') return (s) => drawn.push(String(s));
      if (/^create.*Gradient$/.test(p)) return () => ({ addColorStop() {} });
      return () => {};
    },
    set(t, p, v) { t[p] = v; return true; },
  });
};
const canvas = () => ({ width: 0, height: 0, _c: ctx(), getContext() { return this._c; } });
const sandbox = { Image: class { set src(v) { setTimeout(() => this.onload && this.onload(), 0); } get width() { return 420; } get height() { return 420; } }, Date, Math, String, Promise, setTimeout, atob, Uint8Array, URL };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(cjPub, sandbox);
const A = sandbox.AtlasCard;
const d = { card_no: 'MR044260', roblox_username: 'Ziyad_RP', roblox_display: 'Ziyad', roblox_id: '5001', discord: 'z', language: 'Darija', birth_date: '2009-03-02', voice: '13-18', role: 'Bon citoyen', created_at: '2026-12-10T10:00:00Z', verified: 0, roblox_verified: 1, photo: 'data:image/png;base64,AA' };
await A.drawCard(canvas(), d);
T('recto : dessiné, tampon « COMPTE ROBLOX » si prouvé par le code', drawn.includes('VÉRIFIÉE') && drawn.includes('COMPTE ROBLOX') && drawn.includes('Document de jeu · sans valeur officielle'));
drawn.length = 0;
await A.drawCard(canvas(), { ...d, verified: 1 });
T('recto : tampon « STAFF + ROBLOX » si les deux', drawn.includes('STAFF + ROBLOX'));
drawn.length = 0;
await A.drawCard(canvas(), { ...d, roblox_verified: 0 });
T('recto : pas de tampon sans vérification', !drawn.includes('VÉRIFIÉE'));
drawn.length = 0;
const back = canvas();
await A.drawCardBack(back, d, 'https://atlas.example/verifier/MR044260');
T('verso : règles, QR code et texte arabe', drawn.includes('SCANNE POUR VÉRIFIER') && drawn.includes('RÈGLES DU CITOYEN') && drawn.includes('الوجه الخلفي') && back.width === 1000 && back.height === 630);
let jsQR = null;
try { jsQR = (await import('jsqr')).default; } catch (e) {}
if (jsQR) {
  const mtx = A.qrMatrix('https://atlas.example/verifier/MR044260');
  const n = mtx.length, S = 6, q = 4, size = (n + q * 2) * S;
  const px = new Uint8ClampedArray(size * size * 4).fill(255);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (mtx[y][x])
    for (let dy = 0; dy < S; dy++) for (let dx = 0; dx < S; dx++) { const i = (((y + q) * S + dy) * size + (x + q) * S + dx) * 4; px[i] = px[i + 1] = px[i + 2] = 0; }
  const res = jsQR(px, size, size);
  T('QR code : se lit et mène à la page /verifier', res && res.data === 'https://atlas.example/verifier/MR044260');
} else console.log('⚠️  jsqr absent (npm install) : test de lecture du QR code sauté');
const fakeJpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);
const pdf = A.buildPdf({ bytes: fakeJpeg, w: 1000, h: 630 }, { bytes: fakeJpeg, w: 1000, h: 630 }, 'MR044260');
const pdfTxt = Buffer.from(pdf).toString('latin1');
const xref = Number(pdfTxt.match(/startxref\n(\d+)/)[1]);
const offsets = [...pdfTxt.slice(xref).matchAll(/(\d{10}) 00000 n/g)].map((x) => Number(x[1]));
T('PDF : 2 pages, en-tête et table des objets correcte', pdfTxt.startsWith('%PDF-1.4') && pdfTxt.includes('/Count 2') && pdfTxt.slice(xref).startsWith('xref') &&
  offsets.length === 10 && offsets.every((o, i) => pdfTxt.slice(o).startsWith(`${i + 1} 0 obj`)) && pdfTxt.trimEnd().endsWith('%%EOF'));
T('PDF : accents encodés (taille réelle à imprimer)', pdfTxt.includes('Imprime \\340 100 %') && pdfTxt.includes('242.65'));

// =========================================================
// 12) Sécurité générale
// =========================================================
r = await call(pub, '/', { env });
T('en-têtes : HSTS + CSP + anti-iframe', !!r.h.get('strict-transport-security') && r.h.get('x-frame-options') === 'DENY' && r.h.get('content-security-policy').includes("frame-ancestors 'none'"));
r = await call(pub, '/api/discord/start', { method: 'POST', body: { code: codeV }, env, origin: 'https://evil.com' });
T('Discord : requête depuis un autre site bloquée', r.s === 403);
r = await call(pub, '/api/discord/start', { method: 'POST', body: { code: codeV }, env });
T('Discord : désactivé tant que le bot n’est pas réglé', r.s === 400);
const big = { ...form('Gros'), photo: 'data:image/jpeg;base64,' + 'A'.repeat(1600000) };
ip = '10.0.0.20';
r = await call(pub, '/api/register', { method: 'POST', body: big, env });
T('inscription trop lourde → refusée', r.s === 400);
await pub.scheduled({ scheduledTime: Date.UTC(2026, 0, 1, 0, 10) }, env);
T('cron sans Discord : ménage fait sans erreur', true);

console.log(`\n${ok} réussis, ${ko} ratés`);
if (ko) process.exit(1);
