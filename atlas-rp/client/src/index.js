// ============================================================
//  Worker Emergency Hamburg — Atlas RP
//  Site public : création de la carte d'identité RP
//  Liaison obligatoire : base D1 avec le nom de variable  DB
//  Facultatif : R2 (PHOTOS), Turnstile, bot Discord (voir README)
// ============================================================
import PAGE_HTML from './page.html';
import CARD_JS from 'virtual:card-js';
import { initDb, cleanup } from '../../shared/schema.js';
import {
  json, html, redirect, sha256, sameText, limited, badOrigin, readJson, ageFrom, randHex,
  getCookie, setSetting, publicUrl, pageConfig,
} from '../../shared/util.js';
import { robloxLookup, robloxUser, robloxIdByName, makeVerifyCode, descriptionHasCode } from '../../shared/roblox.js';
import { savePhoto, loadPhotoDataUrl, validImageDataUrl, parseDataUrl, isPng, r2On, deleteCardFiles } from '../../shared/photos.js';
import { turnstileOk, turnstileOn, siteKey } from '../../shared/turnstile.js';
import { logActivity } from '../../shared/activity.js';
import { deleteCard } from '../../shared/cards.js';
import {
  discordBotOn, oauthOn, authorizeUrl, exchangeCode, oauthUser, joinGuild, addRole, deliverCard,
  processDeliveries, syncMembers,
} from '../../shared/discord.js';
import { verifyPage } from './verify.js';

const LANGUES = ['Français', 'Darija', 'Arabe', 'Anglais', 'Espagnol', 'Allemand', 'Néerlandais', 'Autre'];
const USER_RE = /^[A-Za-z0-9_]{3,20}$/;
const CODE_RE = /^[a-f0-9]{48}$/;
const WAIT_MS = 3 * 60 * 1000; // le bot met 3 minutes pour fabriquer la carte

// La page, avec le code de dessin de la carte (partagé avec l'admin) déjà inséré
const PAGE = PAGE_HTML.replace('<!--CARD_JS-->', () => '<script>' + CARD_JS + '</script>');

function page(env) {
  const cfg = { ts: turnstileOn(env) ? siteKey(env) : '', discord: oauthOn(env) };
  return html(PAGE.replace('/*CFG*/{}', () => pageConfig(cfg)), { turnstile: turnstileOn(env) });
}

// Numéro unique : 2 lettres + 6 chiffres, comme une vraie CIN (ex : AT482917)
// La base de données refuse les doublons : un numéro ne peut jamais se répéter.
function cardNo() {
  const LET = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  const r = crypto.getRandomValues(new Uint32Array(3));
  return LET[r[0] % LET.length] + LET[r[1] % LET.length] + String(r[2] % 1000000).padStart(6, '0');
}

let originSaved = false;
async function rememberOrigin(env, url) {
  if (originSaved || env.PUBLIC_URL) return;
  try { await setSetting(env, 'origin', url.origin); originSaved = true; } catch (e) {}
}

async function cardByCode(env, code, cols) {
  if (!CODE_RE.test(String(code || ''))) return null;
  return env.DB.prepare(`SELECT ${cols} FROM cards WHERE access = ?`).bind(code).first();
}

// Une demande « c'est mon compte Roblox » réussie (le code était dans la description)
async function validClaim(env, token, key) {
  if (!/^[a-f0-9]{48}$/.test(String(token || ''))) return null;
  const c = await env.DB.prepare('SELECT * FROM claims WHERE token = ? AND expires > ? AND done = 1')
    .bind(await sha256(token), Date.now()).first();
  return c && c.roblox_key === key ? c : null;
}

async function register(req, env, url) {
  if (await limited(env, req, 'register', 6, 3600000)) return json({ error: 'Trop de demandes. Réessaie dans une heure.' }, 429);
  const b = await readJson(req, 1500000);
  if (!b) return json({ error: 'Données invalides.' }, 400);
  const username = String(b.username || '').trim();
  let discord = String(b.discord || '').trim().slice(0, 40);
  const language = String(b.language || '');
  const birth = String(b.birthDate || '');
  let voice = String(b.voice || '');

  if (!USER_RE.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  if (!LANGUES.includes(language)) return json({ error: 'Choisis ta langue.' }, 400);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(birth) || isNaN(Date.parse(birth))) return json({ error: 'Date de naissance invalide.' }, 400);
  const age = ageFrom(birth);
  if (age < 5 || age > 100) return json({ error: 'Date de naissance invalide.' }, 400);
  if (age < 13) voice = 'none';
  else if (age < 18 && voice !== '13-18') return json({ error: 'Avec ton âge, coche « Voice chat 13 – 18 ans ».' }, 400);
  else if (age >= 18 && voice !== '18+') return json({ error: 'Avec ton âge, coche « Voice chat 18 ans + ».' }, 400);
  if (b.policies !== true) return json({ error: 'Tu dois accepter nos politiques.' }, 400);
  // Discord : si la connexion Discord est activée, le nom vient de Discord lui-même (impossible de tricher)
  let link = null;
  if (oauthOn(env)) {
    link = await discordLink(env, req);
    if (!link) return json({ error: 'Connecte ton compte Discord.', discordNeeded: true }, 400);
    discord = link.discord_name.slice(0, 40);
    const used = await env.DB.prepare('SELECT id FROM cards WHERE discord_id = ?').bind(link.discord_id).first();
    if (used) return json({ error: 'Ce compte Discord a déjà une carte. Retrouve-la avec ton lien, ou demande au staff.' }, 409);
  } else if (discord.length < 2) return json({ error: "Écris ton nom d'utilisateur Discord." }, 400);
  const upload = validImageDataUrl(b.photo, 700000);
  if (!upload) return json({ error: 'Poste ta photo de profil Roblox.' }, 400);
  const upThumb = validImageDataUrl(b.thumb, 80000);
  if (!(await turnstileOk(env, req, b.turnstile))) return json({ error: 'Vérification anti-robot ratée. Réessaie.', turnstile: true }, 403);

  // Le bot cherche le profil : s'il trouve la photo officielle, elle va sur la carte ; sinon on prend celle postée
  const info = await robloxLookup(username, { thumb: true });
  const key = username.toLowerCase();
  const rid = info.found ? info.id : null;

  // Sécurité : on ne remplace JAMAIS la carte de quelqu'un d'autre…
  // …sauf si le vrai propriétaire du compte Roblox l'a prouvé (code dans sa description).
  const claim = b.claim ? await validClaim(env, b.claim, key) : null;
  const existing = rid
    ? await env.DB.prepare('SELECT id, card_no, roblox_verified FROM cards WHERE roblox_key = ? OR roblox_id = ?').bind(key, rid).first()
    : await env.DB.prepare('SELECT id, card_no, roblox_verified FROM cards WHERE roblox_key = ?').bind(key).first();
  if (existing) {
    if (claim && !existing.roblox_verified) {
      await deleteCard(env, existing.id);
      await logActivity(env, 'Bot Roblox', 'bot', 'Carte remplacée (vrai propriétaire Roblox)', existing.card_no + ' · ' + username);
    } else {
      return json({
        error: existing.roblox_verified
          ? 'Une carte existe déjà pour ce compte Roblox, et son propriétaire l’a prouvé. Si c’est une erreur, contacte le staff.'
          : 'Une carte existe déjà pour ce compte Roblox. Si c’est la tienne, retrouve-la avec ton lien, ou demande au staff de la supprimer pour la refaire.',
        claimable: !existing.roblox_verified,
      }, 409);
    }
  }

  let photo = upload, source = 'upload', thumb = upThumb;
  if (info.found && info.photo) { photo = info.photo; source = 'roblox'; thumb = info.thumb || null; }

  const now = new Date().toISOString();
  const readyAt = Date.now() + WAIT_MS;
  const access = randHex(24);
  const id = crypto.randomUUID();
  const display = info.found ? info.displayName : username;
  const realName = info.found ? info.name : username;
  const verifyCode = claim ? claim.code : makeVerifyCode();

  // Photos : dans R2 si la liaison existe, sinon dans D1 (comme avant)
  const photoRef = await savePhoto(env, `cards/${id}/photo`, photo);
  const uploadRef = await savePhoto(env, `cards/${id}/upload`, upload);
  const thumbRef = thumb ? await savePhoto(env, `cards/${id}/thumb`, thumb) : null;

  let no;
  for (let i = 0; i < 20; i++) {
    no = cardNo();
    try {
      await env.DB.prepare(`INSERT INTO cards (id, card_no, roblox_username, roblox_key, roblox_display, roblox_id, discord, language,
        birth_date, voice, photo, photo_source, role, policies_accepted, created_at, updated_at, ready_at, access, upload,
        thumb, verify_code, roblox_verified, roblox_verified_at, discord_id, discord_name)
        VALUES (?,?,?,?,?,?,?,?,?,?,?,?,'Bon citoyen',1,?,?,?,?,?,?,?,?,?,?,?)`)
        .bind(id, no, realName, key, display, rid || (claim ? claim.roblox_id : null), discord, language, birth, voice, photoRef, source,
          now, now, readyAt, access, uploadRef, thumbRef, verifyCode, claim ? 1 : 0, claim ? now : null,
          link ? link.discord_id : null, link ? link.discord_name : null)
        .run();
      break;
    } catch (e) {
      if (i === 19) { await deleteCardFiles(env, id); return json({ error: 'Erreur, réessaie.' }, 500); }
    }
  }
  if (claim) await env.DB.prepare('DELETE FROM claims WHERE token = ?').bind(claim.token).run();
  if (link) await env.DB.prepare('DELETE FROM discord_links WHERE token = ?').bind(link.token).run();
  await rememberOrigin(env, url);
  return json({ pending: true, code: access, remaining: WAIT_MS, verifyCode: claim ? null : verifyCode, robloxVerified: !!claim,
    discordName: link ? link.discord_name : null }, 200, link ? { 'Set-Cookie': linkCookie('', 0) } : {});
}

// Récupérer la carte quand le bot a fini (avec le code secret du joueur)
async function getCard(url, env) {
  const code = String(url.searchParams.get('code') || '');
  if (!CODE_RE.test(code)) return json({ error: 'Code invalide.' }, 400);
  const c = await cardByCode(env, code, `id, card_no, roblox_username, roblox_display, roblox_id, discord, discord_name, discord_id, language,
    birth_date, voice, photo, role, created_at, ready_at, verified, roblox_verified, verify_code, dm_sent`);
  if (!c) return json({ error: 'Carte introuvable. Recommence le formulaire.' }, 404);
  // Anciennes cartes : on leur donne un code Roblox à la première visite
  if (!c.verify_code && !c.roblox_verified) {
    c.verify_code = makeVerifyCode();
    await env.DB.prepare('UPDATE cards SET verify_code = ? WHERE id = ?').bind(c.verify_code, c.id).run();
  }
  const status = {
    verify_code: c.roblox_verified ? null : c.verify_code,
    roblox_verified: c.roblox_verified ? 1 : 0,
    discord_linked: !!c.discord_id,
    discord_name: c.discord_name || null,
    dm_sent: !!c.dm_sent,
  };
  const remaining = (c.ready_at || 0) - Date.now();
  if (remaining > 0) return json({ pending: true, remaining, ...status });
  const card = {
    card_no: c.card_no, roblox_username: c.roblox_username, roblox_display: c.roblox_display, roblox_id: c.roblox_id,
    discord: c.discord, language: c.language, birth_date: c.birth_date, voice: c.voice, role: c.role, created_at: c.created_at,
    verified: c.verified, photo: await loadPhotoDataUrl(env, c.photo), ...status,
  };
  return json({ card });
}

// Le bot lit la description Roblox du joueur : si le code y est, la carte devient « vérifiée »
async function verifyRoblox(req, env) {
  if (await limited(env, req, 'rbxcheck', 12, 600000)) return json({ error: 'Trop d’essais. Attends 10 minutes.' }, 429);
  const b = await readJson(req);
  const c = b && (await cardByCode(env, b.code, 'id, card_no, roblox_username, roblox_id, verify_code, roblox_verified'));
  if (!c) return json({ error: 'Carte introuvable.' }, 404);
  if (c.roblox_verified) return json({ ok: true, verified: true });
  const rid = c.roblox_id || (await robloxIdByName(c.roblox_username));
  if (!rid) return json({ error: 'Le bot ne trouve pas ce compte sur Roblox (ou Roblox ne répond pas). Réessaie dans une minute.' }, 502);
  const u = await robloxUser(rid);
  if (!u) return json({ error: 'Roblox ne répond pas. Réessaie dans une minute.' }, 502);
  if (!descriptionHasCode(u.description, c.verify_code))
    return json({ ok: false, error: `Le bot ne trouve pas le code ${c.verify_code} dans ta description Roblox. Vérifie que tu l’as bien enregistrée (Roblox peut mettre 1 minute).` });
  await env.DB.prepare('UPDATE cards SET roblox_verified = 1, roblox_verified_at = ?, roblox_id = ? WHERE id = ?')
    .bind(new Date().toISOString(), rid, c.id).run();
  await logActivity(env, 'Bot Roblox', 'bot', 'Compte Roblox prouvé', c.card_no + ' · ' + c.roblox_username);
  return json({ ok: true, verified: true });
}

// « Ce nom a déjà une carte, mais c'est MON compte » : 1) le site donne un code…
async function claimStart(req, env) {
  if (await limited(env, req, 'claim', 10, 3600000)) return json({ error: 'Trop de demandes. Réessaie dans une heure.' }, 429);
  const b = await readJson(req);
  const username = String((b && b.username) || '').trim();
  if (!USER_RE.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  const key = username.toLowerCase();
  const rid = await robloxIdByName(username);
  if (!rid) return json({ error: 'Le bot ne trouve pas ce compte sur Roblox (ou Roblox ne répond pas).' }, 502);
  const ex = await env.DB.prepare('SELECT id, roblox_verified FROM cards WHERE roblox_key = ? OR roblox_id = ?').bind(key, rid).first();
  if (!ex) return json({ error: 'Aucune carte n’existe pour ce compte : crée-la normalement.' }, 400);
  if (ex.roblox_verified) return json({ error: 'Le propriétaire de ce compte Roblox a déjà prouvé que la carte est à lui. Contacte le staff.' }, 409);
  const token = randHex(24);
  const code = makeVerifyCode();
  await env.DB.prepare('INSERT INTO claims (token, roblox_key, roblox_id, code, expires, done) VALUES (?,?,?,?,?,0)')
    .bind(await sha256(token), key, rid, code, Date.now() + 30 * 60000).run();
  return json({ claim: token, code });
}

// …2) le bot vérifie que le code est dans la description, puis supprime la fausse carte
async function claimCheck(req, env) {
  if (await limited(env, req, 'claimcheck', 20, 600000)) return json({ error: 'Trop d’essais. Attends 10 minutes.' }, 429);
  const b = await readJson(req);
  const token = String((b && b.claim) || '');
  if (!/^[a-f0-9]{48}$/.test(token)) return json({ error: 'Demande invalide.' }, 400);
  const cl = await env.DB.prepare('SELECT * FROM claims WHERE token = ? AND expires > ?').bind(await sha256(token), Date.now()).first();
  if (!cl) return json({ error: 'Demande expirée. Recommence.' }, 400);
  if (cl.done) return json({ ok: true });
  const u = await robloxUser(cl.roblox_id);
  if (!u) return json({ error: 'Roblox ne répond pas. Réessaie dans une minute.' }, 502);
  if (!descriptionHasCode(u.description, cl.code))
    return json({ ok: false, error: `Le bot ne trouve pas le code ${cl.code} dans ta description Roblox. Enregistre-la puis réessaie.` });
  await env.DB.prepare('UPDATE claims SET done = 1, expires = ? WHERE token = ?').bind(Date.now() + 30 * 60000, cl.token).run();
  const ex = await env.DB.prepare('SELECT id, card_no, roblox_username, roblox_verified FROM cards WHERE roblox_key = ? OR roblox_id = ?')
    .bind(cl.roblox_key, cl.roblox_id).first();
  if (ex && !ex.roblox_verified) {
    await deleteCard(env, ex.id);
    await logActivity(env, 'Bot Roblox', 'bot', 'Carte supprimée (vrai propriétaire Roblox)', ex.card_no + ' · ' + ex.roblox_username);
  }
  return json({ ok: true });
}

// Demande pour devenir staff ou développeur
async function apply(req, env) {
  if (await limited(env, req, 'apply', 3, 86400000)) return json({ error: 'Trop de demandes aujourd’hui. Réessaie demain.' }, 429);
  const b = await readJson(req);
  if (!b) return json({ error: 'Données invalides.' }, 400);
  const username = String(b.username || '').trim();
  const discord = String(b.discord || '').trim().slice(0, 40);
  const email = String(b.email || '').trim().toLowerCase();
  const age = parseInt(b.age, 10);
  const wanted = String(b.wanted || '');
  const motivation = String(b.motivation || '').trim().slice(0, 1000);
  const experience = String(b.experience || '').trim().slice(0, 1000);
  if (!USER_RE.test(username)) return json({ error: "Nom d'utilisateur Roblox invalide." }, 400);
  if (!discord) return json({ error: 'Écris ton pseudo Discord.' }, 400);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 120) return json({ error: 'E-mail invalide.' }, 400);
  if (!(age >= 8 && age <= 99)) return json({ error: 'Âge invalide.' }, 400);
  if (!['staff', 'développeur'].includes(wanted)) return json({ error: 'Choisis le poste : staff ou développeur.' }, 400);
  if (motivation.length < 20) return json({ error: 'Explique un peu plus pourquoi tu veux ce poste (20 caractères minimum).' }, 400);
  if (!(await turnstileOk(env, req, b.turnstile))) return json({ error: 'Vérification anti-robot ratée. Réessaie.', turnstile: true }, 403);
  const dup = await env.DB.prepare(
    "SELECT id FROM applications WHERE (lower(roblox_username) = ? OR email = ?) AND status = 'en attente'"
  ).bind(username.toLowerCase(), email).first();
  if (dup) return json({ error: 'Tu as déjà une demande en attente. Le staff va te répondre.' }, 400);
  await env.DB.prepare(`INSERT INTO applications (id, roblox_username, discord, email, age, wanted, motivation, experience, status, created_at)
    VALUES (?,?,?,?,?,?,?,?,'en attente',?)`)
    .bind(crypto.randomUUID(), username, discord, email, age, wanted, motivation, experience, new Date().toISOString()).run();
  return json({ ok: true });
}

// ---------- Discord : « Lier mon Discord » ----------
const OAUTH_COOKIE = 'atlas_oauth';
const oauthCookie = (v, maxAge) => `${OAUTH_COOKIE}=${v}; Path=/discord; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

// Connexion Discord AVANT la carte : le joueur ne tape plus son nom, il se connecte.
const LINK_COOKIE = 'atlas_dlink';
const linkCookie = (v, maxAge) => `${LINK_COOKIE}=${v}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAge}`;

async function discordLink(env, req) {
  const t = getCookie(req, LINK_COOKIE);
  if (!t || !CODE_RE.test(t)) return null;
  return await env.DB.prepare('SELECT token, discord_id, discord_name FROM discord_links WHERE token = ? AND expires > ?')
    .bind(await sha256(t), Date.now()).first();
}

async function discordMe(req, env) {
  const l = oauthOn(env) ? await discordLink(env, req) : null;
  return json({ name: l ? l.discord_name : null });
}

async function discordForget(req, env) {
  const l = await discordLink(env, req);
  if (l) await env.DB.prepare('DELETE FROM discord_links WHERE token = ?').bind(l.token).run();
  return json({ ok: true }, 200, { 'Set-Cookie': linkCookie('', 0) });
}

async function discordStart(req, env, url) {
  if (!oauthOn(env)) return json({ error: 'La connexion Discord n’est pas encore activée.' }, 400);
  if (await limited(env, req, 'oauth', 15, 600000)) return json({ error: 'Trop d’essais. Attends 10 minutes.' }, 429);
  const b = await readJson(req);
  if (b && b.pre === true) { // avant la carte
    const state = randHex(24);
    await env.DB.prepare('INSERT INTO oauth_states (state, card_id, expires) VALUES (?,NULL,?)')
      .bind(await sha256(state), Date.now() + 600000).run();
    return json({ url: authorizeUrl(env, url.origin + '/discord/callback', state) }, 200, { 'Set-Cookie': oauthCookie(state, 600) });
  }
  const c = b && (await cardByCode(env, b.code, 'id, discord_id'));
  if (!c) return json({ error: 'Carte introuvable.' }, 404);
  if (c.discord_id) return json({ error: 'Un compte Discord est déjà lié à cette carte.' }, 400);
  const state = randHex(24);
  await env.DB.prepare('INSERT INTO oauth_states (state, card_id, expires) VALUES (?,?,?)')
    .bind(await sha256(state), c.id, Date.now() + 600000).run();
  return json({ url: authorizeUrl(env, url.origin + '/discord/callback', state) }, 200, { 'Set-Cookie': oauthCookie(state, 600) });
}

async function discordCallback(req, env, url) {
  const clear = { 'Set-Cookie': oauthCookie('', 0) };
  const state = String(url.searchParams.get('state') || '');
  const ck = getCookie(req, OAUTH_COOKIE);
  if (!/^[a-f0-9]{48}$/.test(state) || !ck || !sameText(ck, state)) return redirect('/?discord=erreur', clear);
  const h = await sha256(state);
  const st = await env.DB.prepare('SELECT card_id FROM oauth_states WHERE state = ? AND expires > ?').bind(h, Date.now()).first();
  await env.DB.prepare('DELETE FROM oauth_states WHERE state = ?').bind(h).run();
  if (!st) return redirect('/?discord=erreur', clear);
  if (!st.card_id) return discordPreCallback(env, url, clear);
  const card = await env.DB.prepare('SELECT id, card_no, access, ready_at, discord_id, role_given FROM cards WHERE id = ?').bind(st.card_id).first();
  if (!card) return redirect('/?discord=erreur', clear);
  const back = (s) => redirect(`/?carte=${card.access}&discord=${s}`, clear);
  const code = url.searchParams.get('code');
  if (url.searchParams.get('error') || !code) return back('annule');
  const token = await exchangeCode(env, code, url.origin + '/discord/callback');
  if (!token) return back('erreur');
  const u = await oauthUser(token);
  if (!u) return back('erreur');
  if (card.discord_id) return back(card.discord_id === u.id ? 'ok' : 'deja');
  try {
    await env.DB.prepare('UPDATE cards SET discord_id = ?, discord_name = ? WHERE id = ? AND discord_id IS NULL').bind(u.id, u.name, card.id).run();
  } catch (e) {
    return back('deja'); // ce compte Discord est déjà lié à une autre carte
  }
  await joinGuild(env, u.id, token); // l'ajoute au serveur s'il n'y est pas encore
  // Carte déjà prête : rôle tout de suite. Le message privé part quand la page affiche la carte (ou par le cron).
  if (discordBotOn(env) && (card.ready_at || 0) <= Date.now() && !card.role_given) {
    if (await addRole(env, u.id)) await env.DB.prepare('UPDATE cards SET role_given = 1 WHERE id = ?').bind(card.id).run();
  }
  await rememberOrigin(env, url);
  return back('ok');
}

// Retour de Discord avant la carte : on retient le compte (30 min) dans un cookie secret
async function discordPreCallback(env, url, clear) {
  const code = url.searchParams.get('code');
  if (url.searchParams.get('error') || !code) return redirect('/?discord=annule', clear);
  const token = await exchangeCode(env, code, url.origin + '/discord/callback');
  if (!token) return redirect('/?discord=erreur', clear);
  const u = await oauthUser(token);
  if (!u) return redirect('/?discord=erreur', clear);
  const used = await env.DB.prepare('SELECT id FROM cards WHERE discord_id = ?').bind(u.id).first();
  if (used) return redirect('/?discord=acarte', clear);
  await joinGuild(env, u.id, token); // l'ajoute au serveur s'il n'y est pas encore
  const t = randHex(24);
  await env.DB.prepare('INSERT INTO discord_links (token, discord_id, discord_name, expires) VALUES (?,?,?,?)')
    .bind(await sha256(t), u.id, String(u.name).slice(0, 40), Date.now() + 1800000).run();
  await rememberOrigin(env, url);
  const h = redirect('/?discord=connecte', clear);
  h.headers.append('Set-Cookie', linkCookie(t, 1800));
  return h;
}

// La page envoie l'image de la carte : le bot la met en pièce jointe du message privé
async function cardPng(req, env, url) {
  if (await limited(env, req, 'png', 10, 600000)) return json({ error: 'Trop d’essais.' }, 429);
  const b = await readJson(req, 4 * 1024 * 1024);
  const c = b && (await cardByCode(env, b.code, 'id, card_no, roblox_username, access, discord_id, role_given, dm_sent, roblox_verified, verified, ready_at'));
  if (!c) return json({ error: 'Carte introuvable.' }, 404);
  if ((c.ready_at || 0) > Date.now()) return json({ error: 'Carte pas encore prête.' }, 400);
  const p = parseDataUrl(b.png);
  if (!p || p.type !== 'image/png' || !isPng(p.bytes) || p.bytes.length > 3 * 1024 * 1024) return json({ error: 'Image invalide.' }, 400);
  if (r2On(env)) await env.PHOTOS.put(`cards/${c.id}/card.png`, p.bytes, { httpMetadata: { contentType: 'image/png' } });
  let dm = !!c.dm_sent;
  if (c.discord_id && !c.dm_sent && discordBotOn(env)) dm = (await deliverCard(env, c, (await publicUrl(env)) || url.origin, p.bytes)).dm;
  return json({ ok: true, dm });
}

// Le joueur supprime lui-même sa carte (sans attendre le staff)
async function selfDelete(req, env) {
  if (await limited(env, req, 'selfdelete', 5, 3600000)) return json({ error: 'Trop d’essais.' }, 429);
  const b = await readJson(req);
  const c = b && (await cardByCode(env, b.code, 'id, card_no, roblox_username'));
  if (!c) return json({ error: 'Carte introuvable.' }, 404);
  if (String(b.confirm || '').trim().toUpperCase() !== c.card_no) return json({ error: 'Écris le numéro de ta carte pour confirmer.' }, 400);
  await deleteCard(env, c.id);
  await logActivity(env, 'Joueur', 'joueur', 'Carte supprimée par le joueur', c.card_no + ' · ' + c.roblox_username);
  return json({ ok: true });
}

// Page publique /verifier/<numéro> : seulement « valide » ou « invalide »
async function verifier(req, env, url) {
  const m = url.pathname.match(/^\/verifier\/?([^/]*)$/);
  let no = decodeURIComponent((m && m[1]) || '').trim().toUpperCase();
  const q = String(url.searchParams.get('n') || '').trim().toUpperCase();
  if (!no && q) return redirect('/verifier/' + encodeURIComponent(q.replace(/[^A-Z0-9]/g, '')));
  if (!no) return html(verifyPage('form', ''));
  if (!/^[A-Z]{2}\d{6}$/.test(no)) return html(verifyPage('invalid', no.slice(0, 12)));
  if (await limited(env, req, 'verif', 60, 600000)) return html(verifyPage('limit', no), { status: 429 });
  const c = await env.DB.prepare('SELECT ready_at FROM cards WHERE card_no = ?').bind(no).first();
  return html(verifyPage(c && (c.ready_at || 0) <= Date.now() ? 'valid' : 'invalid', no));
}

export default {
  async fetch(req, env) {
    if (!env.DB) return new Response('Base de données non liée : ajoute une liaison D1 nommée DB.', { status: 500 });
    await initDb(env);
    const url = new URL(req.url);
    const p = url.pathname, m = req.method;
    if (badOrigin(req, url)) return json({ error: 'Origine refusée.' }, 403);
    if (p === '/api/lookup' && m === 'POST') {
      if (await limited(env, req, 'lookup', 20, 600000)) return json({ found: false, error: true });
      const b = (await readJson(req)) || {};
      const u = String(b.username || '').trim();
      if (!USER_RE.test(u)) return json({ found: false });
      return json(await robloxLookup(u));
    }
    if (p === '/api/register' && m === 'POST') return register(req, env, url);
    if (p === '/api/card' && m === 'GET') return getCard(url, env);
    if (p === '/api/apply' && m === 'POST') return apply(req, env);
    if (p === '/api/verify-roblox' && m === 'POST') return verifyRoblox(req, env);
    if (p === '/api/claim/start' && m === 'POST') return claimStart(req, env);
    if (p === '/api/claim/check' && m === 'POST') return claimCheck(req, env);
    if (p === '/api/discord/start' && m === 'POST') return discordStart(req, env, url);
    if (p === '/api/discord/me' && m === 'GET') return discordMe(req, env);
    if (p === '/api/discord/forget' && m === 'POST') return discordForget(req, env);
    if (p === '/discord/callback' && m === 'GET') return discordCallback(req, env, url);
    if (p === '/api/card/png' && m === 'POST') return cardPng(req, env, url);
    if (p === '/api/card/delete' && m === 'POST') return selfDelete(req, env);
    if (p === '/verifier' || p.startsWith('/verifier/')) return verifier(req, env, url);
    if (p === '/' || p === '/index.html') return page(env);
    return new Response('Page introuvable', { status: 404 });
  },

  // Tâche planifiée (Cloudflare → Worker → Paramètres → Déclencheurs → Cron : « * * * * * »)
  async scheduled(event, env) {
    if (!env.DB) return;
    await initDb(env);
    const minute = new Date(event && event.scheduledTime ? event.scheduledTime : Date.now()).getUTCMinutes();
    if (minute % 10 === 0) { try { await cleanup(env); } catch (e) {} }
    if (!discordBotOn(env)) return;
    const origin = await publicUrl(env);
    try { await processDeliveries(env, origin); } catch (e) {}
    try { await syncMembers(env, origin); } catch (e) {}
  },
};
