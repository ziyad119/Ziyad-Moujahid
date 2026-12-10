// ============================================================
//  Worker Admin — Atlas RP
//  Espace patron / staff : cartes d'identité, équipe, mots de passe, journal
//  Liaison obligatoire : la même base D1, nom de variable  DB
//  Facultatif :
//    secret RESEND_API_KEY  et variable MAIL_FROM   → « mot de passe oublié » par e-mail
//    liaison R2 PHOTOS (le même bucket que le site joueur) → photos dans R2
//    TURNSTILE_SITE_KEY + secret TURNSTILE_SECRET   → anti-robots sur la connexion
//    DISCORD_BOT_TOKEN + DISCORD_GUILD_ID + DISCORD_ROLE_ID → retirer le rôle quand on supprime une carte
// ============================================================
import PAGE_HTML from './page.html';
import CARD_JS from 'virtual:card-js';
import { initDb } from '../../shared/schema.js';
import {
  json, html, sha256, sameText, limited, hit, badOrigin, readJson, randHex, unhex, hex, getCookie, publicUrl, pageConfig, SEC_HEADERS,
} from '../../shared/util.js';
import { loadPhoto, loadPhotoDataUrl, r2On, migrateToR2, legacyPhotoCount } from '../../shared/photos.js';
import { turnstileOk, turnstileOn, siteKey } from '../../shared/turnstile.js';
import { logActivity } from '../../shared/activity.js';
import { deleteCard } from '../../shared/cards.js';
import { robloxUser, robloxIdByName, descriptionHasCode } from '../../shared/roblox.js';
import { discordBotOn } from '../../shared/discord.js';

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
const CAN_APPS = ['patron', 'gérant'];
const SESSION_DAYS = 7;

const PAGE = PAGE_HTML.replace('<!--CARD_JS-->', () => '<script>' + CARD_JS + '</script>');

async function seedOwner(env) {
  const c = await env.DB.prepare('SELECT COUNT(*) AS n FROM staff').first();
  if (!c || c.n === 0) {
    await env.DB.prepare('INSERT INTO staff (id, email, name, role, pass_hash, salt, created_at, must_change) VALUES (?,?,?,?,?,?,?,1)')
      .bind(crypto.randomUUID(), OWNER.email, OWNER.name, 'patron', OWNER.hash, OWNER.salt, new Date().toISOString()).run();
  }
}

// ---------- mots de passe ----------
async function hashPass(password, saltHex) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: unhex(saltHex), iterations: 100000 }, key, 256);
  return hex(bits);
}
function validPass(p) { return typeof p === 'string' && p.length >= 8 && p.length <= 100; }
function validEmail(e) { return typeof e === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 120; }
const cookie = (v, maxAge) => `atlas_admin=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAge}`;

async function currentUser(req, env) {
  const t = getCookie(req, 'atlas_admin');
  if (!t) return null;
  const row = await env.DB.prepare(
    'SELECT s.id, s.email, s.name, s.role, s.must_change FROM sessions x JOIN staff s ON s.id = x.staff_id WHERE x.token = ? AND x.expires > ?'
  ).bind(await sha256(t), Date.now()).first();
  return row || null;
}
async function body(req) { return (await readJson(req)) || {}; }
const log = (env, me, action, target, details) => logActivity(env, me.name, me.role, action, target, details);

// ---------- e-mail (mot de passe oublié) ----------
async function sendResetMail(env, to, link) {
  if (!env.RESEND_API_KEY) return false;
  try {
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
  } catch (e) {
    return false;
  }
}

// ---------- export CSV (patron) ----------
function csvCell(v) {
  let s = v == null ? '' : String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // empêche les formules dangereuses dans Excel
  return '"' + s.replace(/"/g, '""') + '"';
}
function ageOf(b) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b || ''))) return '';
  const [y, m, d] = b.split('-').map(Number);
  const n = new Date();
  let a = n.getUTCFullYear() - y;
  if (n.getUTCMonth() + 1 - m < 0 || (n.getUTCMonth() + 1 === m && n.getUTCDate() < d)) a--;
  return a;
}
async function exportCsv(env) {
  const { results } = await env.DB.prepare(`SELECT card_no, roblox_username, roblox_display, roblox_id, discord, discord_name, discord_id, language,
    birth_date, voice, verified, verified_by, roblox_verified, photo_source, created_at FROM cards ORDER BY created_at`).all();
  const head = ['N° de carte', 'Nom Roblox', 'Nom affiché', 'ID Roblox', 'Discord (écrit)', 'Discord (lié)', 'ID Discord', 'Langue',
    'Date de naissance', 'Âge', 'Voice chat', 'Vérifiée par le staff', 'Vérifiée par', 'Compte Roblox prouvé', 'Photo', 'Créée le'];
  const lines = [head.map(csvCell).join(';')];
  for (const c of results) {
    lines.push([c.card_no, c.roblox_username, c.roblox_display, c.roblox_id, c.discord, c.discord_name, c.discord_id, c.language,
      c.birth_date, ageOf(c.birth_date), c.voice === 'none' ? 'non' : c.voice, c.verified ? 'oui' : 'non', c.verified_by,
      c.roblox_verified ? 'oui' : 'non', c.photo_source === 'roblox' ? 'Roblox' : 'postée', c.created_at].map(csvCell).join(';'));
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response('﻿' + lines.join('\r\n') + '\r\n', {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="cartes-atlas-rp-${day}.csv"`,
      'Cache-Control': 'no-store',
      ...SEC_HEADERS,
    },
  });
}

// ---------- API ----------
async function api(req, env, url) {
  const p = url.pathname, m = req.method;

  if (p === '/api/login' && m === 'POST') {
    // Anti force brute : 8 essais ratés max par 15 minutes
    if (await limited(env, req, 'loginfail', 8, 900000, false)) return json({ error: 'Trop d’essais ratés. Attends 15 minutes.' }, 429);
    const b = await body(req);
    if (!(await turnstileOk(env, req, b.turnstile))) return json({ error: 'Vérification anti-robot ratée. Réessaie.', turnstile: true }, 403);
    const email = String(b.email || '').trim().toLowerCase();
    const u = await env.DB.prepare('SELECT * FROM staff WHERE lower(email) = ?').bind(email).first();
    const ok = u && sameText(await hashPass(String(b.password || ''), u.salt), u.pass_hash);
    if (!ok) {
      await hit(env, req, 'loginfail');
      if (u) await logActivity(env, u.name, u.role, 'Connexion ratée (mauvais mot de passe)', u.email);
      await new Promise((r) => setTimeout(r, 700));
      return json({ error: 'E-mail ou mot de passe incorrect.' }, 401);
    }
    const token = randHex(32);
    await env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(Date.now()).run();
    await env.DB.prepare('INSERT INTO sessions (token, staff_id, expires) VALUES (?,?,?)')
      .bind(await sha256(token), u.id, Date.now() + SESSION_DAYS * 86400000).run();
    await env.DB.prepare('UPDATE staff SET last_login = ? WHERE id = ?').bind(new Date().toISOString(), u.id).run();
    await logActivity(env, u.name, u.role, 'Connexion');
    return json({ ok: true }, 200, { 'Set-Cookie': cookie(token, SESSION_DAYS * 86400) });
  }

  if (p === '/api/forgot' && m === 'POST') {
    if (await limited(env, req, 'forgot', 5, 3600000)) return json({ ok: false, message: 'Trop de demandes. Réessaie dans une heure.' }, 429);
    const b = await body(req);
    if (!(await turnstileOk(env, req, b.turnstile))) return json({ ok: false, message: 'Vérification anti-robot ratée. Réessaie.', turnstile: true }, 403);
    const email = String(b.email || '').trim().toLowerCase();
    const u = await env.DB.prepare('SELECT id, email, name, role FROM staff WHERE lower(email) = ?').bind(email).first();
    if (!env.RESEND_API_KEY)
      return json({ ok: false, message: "L'envoi d'e-mails n'est pas encore activé. Demande au patron de changer ton mot de passe depuis les Paramètres." });
    if (u) {
      const token = randHex(32);
      await env.DB.prepare('DELETE FROM resets WHERE expires < ?').bind(Date.now()).run();
      await env.DB.prepare('INSERT INTO resets (token, staff_id, expires) VALUES (?,?,?)').bind(await sha256(token), u.id, Date.now() + 3600000).run();
      await sendResetMail(env, u.email, `${url.origin}/?reset=${token}`);
      await logActivity(env, u.name, u.role, 'Demande « mot de passe oublié »');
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
    const u = await env.DB.prepare('SELECT name, role FROM staff WHERE id = ?').bind(r.staff_id).first();
    if (u) await logActivity(env, u.name, u.role, 'Mot de passe changé (lien reçu par e-mail)');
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
      (SELECT COUNT(*) FROM staff) AS team,
      (SELECT COUNT(*) FROM cards WHERE roblox_verified = 1) AS roblox,
      (SELECT COUNT(*) FROM cards WHERE discord_id IS NOT NULL) AS discord`).bind(new Date(Date.now() - 86400000).toISOString()).first();
    const features = { r2: r2On(env), turnstile: turnstileOn(env), discord: discordBotOn(env), mail: !!env.RESEND_API_KEY };
    if (me.role === 'patron' && features.r2) features.legacyPhotos = await legacyPhotoCount(env);
    return json({ me, stats: st, features, publicUrl: await publicUrl(env) });
  }
  // Sécurité : tant que le mot de passe par défaut n'est pas changé, tout le reste est bloqué
  if (me.must_change && p !== '/api/password') return json({ error: 'Change d’abord ton mot de passe.', mustChange: true }, 403);

  if (p === '/api/cards' && m === 'GET') {
    const q = '%' + (url.searchParams.get('q') || '').toLowerCase().slice(0, 60) + '%';
    // Liste légère (sans les photos) : les miniatures sont chargées une par une
    const { results } = await env.DB.prepare(
      `SELECT id, card_no, roblox_username, roblox_display, roblox_id, discord, discord_name, language, birth_date, voice, photo_source, role,
              created_at, ready_at, verified, roblox_verified, (discord_id IS NOT NULL) AS discord_linked
       FROM cards WHERE lower(roblox_username) LIKE ? OR lower(IFNULL(discord,'')) LIKE ? OR lower(IFNULL(discord_name,'')) LIKE ? OR lower(card_no) LIKE ?
       ORDER BY created_at DESC LIMIT 500`
    ).bind(q, q, q, q).all();
    return json({ cards: results, canDelete: CAN_DELETE.includes(me.role), canVerify: CAN_VERIFY.includes(me.role) });
  }
  if (p === '/api/export.csv' && m === 'GET') {
    if (me.role !== 'patron') return json({ error: 'Seul le patron peut exporter les cartes.' }, 403);
    await log(env, me, 'Export CSV des cartes');
    return exportCsv(env);
  }
  // Photo d'une carte : ?v=thumb (miniature), ?v=upload (photo postée par le joueur), sinon la photo de la carte
  const ph = p.match(/^\/api\/photo\/([\w-]+)$/);
  if (ph && m === 'GET') {
    const r = await env.DB.prepare('SELECT photo, upload, thumb FROM cards WHERE id = ?').bind(ph[1]).first();
    const v = url.searchParams.get('v');
    const ref = r && (v === 'upload' ? r.upload : v === 'thumb' ? r.thumb || r.photo : r.photo);
    const img = await loadPhoto(env, ref);
    if (!img) return new Response('', { status: 404 });
    return new Response(img.bytes, { headers: { 'Content-Type': img.type, 'Cache-Control': 'private, max-age=3600', ...SEC_HEADERS } });
  }
  const cv = p.match(/^\/api\/cards\/([\w-]+)\/verify$/);
  if (cv && m === 'POST') {
    if (!CAN_VERIFY.includes(me.role)) return json({ error: 'Les développeurs peuvent voir les cartes mais pas les vérifier.' }, 403);
    const b = await body(req);
    const c = await env.DB.prepare('SELECT card_no, roblox_username FROM cards WHERE id = ?').bind(cv[1]).first();
    if (!c) return json({ error: 'Carte introuvable.' }, 404);
    await env.DB.prepare('UPDATE cards SET verified = ?, verified_by = ? WHERE id = ?').bind(b.verified ? 1 : 0, b.verified ? me.name : null, cv[1]).run();
    await log(env, me, b.verified ? 'Carte vérifiée' : 'Vérification retirée', c.card_no + ' · ' + c.roblox_username);
    return json({ ok: true });
  }
  // Le staff relance le bot : il relit la description Roblox du joueur
  const rc = p.match(/^\/api\/cards\/([\w-]+)\/roblox-check$/);
  if (rc && m === 'POST') {
    if (!CAN_VERIFY.includes(me.role)) return json({ error: 'Les développeurs ne peuvent pas faire ça.' }, 403);
    const c = await env.DB.prepare('SELECT id, card_no, roblox_username, roblox_id, verify_code, roblox_verified FROM cards WHERE id = ?').bind(rc[1]).first();
    if (!c) return json({ error: 'Carte introuvable.' }, 404);
    if (c.roblox_verified) return json({ ok: true, verified: true });
    if (!c.verify_code) return json({ ok: false, message: 'Le joueur n’a pas encore de code : il doit ouvrir sa carte une fois.' });
    const rid = c.roblox_id || (await robloxIdByName(c.roblox_username));
    const u = rid && (await robloxUser(rid));
    if (!u) return json({ ok: false, message: 'Roblox ne répond pas ou le compte est introuvable.' });
    if (!descriptionHasCode(u.description, c.verify_code)) return json({ ok: false, message: `Le code ${c.verify_code} n’est pas dans la description Roblox.` });
    await env.DB.prepare('UPDATE cards SET roblox_verified = 1, roblox_verified_at = ?, roblox_id = ? WHERE id = ?').bind(new Date().toISOString(), rid, c.id).run();
    await log(env, me, 'Compte Roblox prouvé (relance du bot)', c.card_no + ' · ' + c.roblox_username);
    return json({ ok: true, verified: true });
  }
  const cm = p.match(/^\/api\/cards\/([\w-]+)$/);
  if (cm && m === 'GET') {
    const c = await env.DB.prepare('SELECT * FROM cards WHERE id = ?').bind(cm[1]).first();
    if (!c) return json({ error: 'Carte introuvable.' }, 404);
    c.photo = await loadPhotoDataUrl(env, c.photo);
    c.upload = await loadPhotoDataUrl(env, c.upload);
    c.discord_linked = !!c.discord_id;
    delete c.access; delete c.roblox_key; delete c.thumb; delete c.verify_code;
    return json({ card: c, publicUrl: await publicUrl(env) });
  }
  if (cm && m === 'DELETE') {
    if (!CAN_DELETE.includes(me.role)) return json({ error: 'Seuls le patron et le gérant peuvent supprimer une carte.' }, 403);
    const c = await env.DB.prepare('SELECT card_no, roblox_username FROM cards WHERE id = ?').bind(cm[1]).first();
    if (!c) return json({ error: 'Carte introuvable.' }, 404);
    await deleteCard(env, cm[1]);
    await log(env, me, 'Carte supprimée', c.card_no + ' · ' + c.roblox_username);
    return json({ ok: true });
  }

  // ----- demandes staff / développeur : patron et gérant -----
  if (p.startsWith('/api/applications')) {
    if (!CAN_APPS.includes(me.role)) return json({ error: 'Seuls le patron et le gérant voient les demandes.' }, 403);
    if (p === '/api/applications' && m === 'GET') {
      const { results } = await env.DB.prepare('SELECT * FROM applications ORDER BY created_at DESC LIMIT 200').all();
      return json({ applications: results });
    }
    const am = p.match(/^\/api\/applications\/([\w-]+)$/);
    if (am) {
      const a = await env.DB.prepare('SELECT roblox_username, wanted FROM applications WHERE id = ?').bind(am[1]).first();
      if (!a) return json({ error: 'Demande introuvable.' }, 404);
      if (m === 'POST') {
        const b = await body(req);
        if (!['acceptée', 'refusée', 'en attente'].includes(b.status)) return json({ error: 'Statut invalide.' }, 400);
        await env.DB.prepare('UPDATE applications SET status = ? WHERE id = ?').bind(b.status, am[1]).run();
        await log(env, me, 'Demande ' + b.status, a.roblox_username + ' · ' + a.wanted);
        return json({ ok: true });
      }
      if (m === 'DELETE') {
        await env.DB.prepare('DELETE FROM applications WHERE id = ?').bind(am[1]).run();
        await log(env, me, 'Demande supprimée', a.roblox_username + ' · ' + a.wanted);
        return json({ ok: true });
      }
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
    await log(env, me, me.must_change ? 'Mot de passe provisoire remplacé' : 'Mot de passe changé');
    return json({ ok: true });
  }

  // ----- journal d'activité : patron uniquement -----
  if (p === '/api/activity' && m === 'GET') {
    if (me.role !== 'patron') return json({ error: 'Seul le patron voit le journal.' }, 403);
    const before = parseInt(url.searchParams.get('before') || '0', 10);
    const { results } = before > 0
      ? await env.DB.prepare('SELECT * FROM activity WHERE id < ? ORDER BY id DESC LIMIT 100').bind(before).all()
      : await env.DB.prepare('SELECT * FROM activity ORDER BY id DESC LIMIT 100').all();
    return json({ activity: results });
  }

  // ----- photos : passer les anciennes photos de D1 vers R2 (patron) -----
  if (p === '/api/admin/migrate-photos' && m === 'POST') {
    if (me.role !== 'patron') return json({ error: 'Seul le patron peut faire ça.' }, 403);
    if (!r2On(env)) return json({ error: 'Ajoute d’abord la liaison R2 « PHOTOS » à ce Worker.' }, 400);
    const r = await migrateToR2(env, 20);
    if (r.moved) await log(env, me, 'Photos déplacées vers R2', r.moved + ' carte(s)');
    return json({ ok: true, ...r });
  }

  // ----- gestion de l'équipe : patron uniquement -----
  if (p.startsWith('/api/staff')) {
    if (me.role !== 'patron') return json({ error: 'Seul le patron peut gérer l’équipe.' }, 403);
    if (p === '/api/staff' && m === 'GET') {
      const { results } = await env.DB.prepare('SELECT id, email, name, role, created_at, last_login FROM staff ORDER BY created_at').all();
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
      await log(env, me, 'Membre ajouté', name + ' · ' + b.role, email);
      return json({ ok: true });
    }
    const sm = p.match(/^\/api\/staff\/([\w-]+)(\/password|\/role)?$/);
    if (sm) {
      const target = await env.DB.prepare('SELECT id, role, name FROM staff WHERE id = ?').bind(sm[1]).first();
      if (!target) return json({ error: 'Membre introuvable.' }, 404);
      const b = await body(req);
      if (sm[2] === '/password' && m === 'POST') {
        if (!validPass(b.password)) return json({ error: 'Le mot de passe doit faire au moins 8 caractères.' }, 400);
        const salt = randHex(16);
        await env.DB.batch([
          env.DB.prepare('UPDATE staff SET pass_hash = ?, salt = ?, must_change = 1 WHERE id = ?').bind(await hashPass(b.password, salt), salt, target.id),
          env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(target.id),
        ]);
        await log(env, me, 'Mot de passe d’un membre changé', target.name + ' · ' + target.role);
        return json({ ok: true });
      }
      if (sm[2] === '/role' && m === 'POST') {
        if (target.id === me.id) return json({ error: 'Tu ne peux pas changer ton propre rôle.' }, 400);
        if (!ROLES.includes(b.role) || b.role === 'patron') return json({ error: 'Rôle invalide.' }, 400);
        await env.DB.prepare('UPDATE staff SET role = ? WHERE id = ?').bind(b.role, target.id).run();
        await log(env, me, 'Rôle changé', target.name, target.role + ' → ' + b.role);
        return json({ ok: true });
      }
      if (!sm[2] && m === 'DELETE') {
        if (target.id === me.id) return json({ error: 'Tu ne peux pas supprimer ton propre compte.' }, 400);
        await env.DB.batch([
          env.DB.prepare('DELETE FROM sessions WHERE staff_id = ?').bind(target.id),
          env.DB.prepare('DELETE FROM staff WHERE id = ?').bind(target.id),
        ]);
        await log(env, me, 'Membre retiré', target.name + ' · ' + target.role);
        return json({ ok: true });
      }
    }
  }
  return json({ error: 'Introuvable.' }, 404);
}

export default {
  async fetch(req, env) {
    if (!env.DB) return new Response('Base de données non liée : ajoute une liaison D1 nommée DB.', { status: 500 });
    await initDb(env, seedOwner);
    const url = new URL(req.url);
    if (badOrigin(req, url)) return json({ error: 'Origine refusée.' }, 403);
    if (url.pathname.startsWith('/api/')) return api(req, env, url);
    if (url.pathname === '/' || url.pathname === '/index.html') {
      const cfg = { ts: turnstileOn(env) ? siteKey(env) : '' };
      return html(PAGE.replace('/*CFG*/{}', () => pageConfig(cfg)), { turnstile: turnstileOn(env) });
    }
    return new Response('Page introuvable', { status: 404 });
  },
};
