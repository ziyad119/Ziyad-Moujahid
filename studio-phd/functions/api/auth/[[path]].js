// ============================================================
//  Comptes : inscription / connexion manuelle, Google (Gmail), Apple,
//  mot de passe oublié, changement de mot de passe, sessions, suppression.
// ============================================================
import {
  json, err, handle, db, readJson, limited, hashPassword, passwordProblem, validEmail, createSession, currentUser, requireUser,
  publicUser, sameText, sha256, randHex, b64url, b64urlText, cookie, getCookie, sendMail, escapeHtml, SEC,
} from '../../_lib.js';

const redirect = (to, setCookies = []) => {
  const h = new Headers({ Location: to, ...SEC });
  setCookies.forEach((c) => h.append('Set-Cookie', c));
  return new Response(null, { status: 302, headers: h });
};
const withCookie = (res, c) => { res.headers.append('Set-Cookie', c); return res; };
const cleanName = (n) => String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 60);
const newId = () => randHex(12);

async function findOrCreateOAuthUser(env, provider, sub, email, emailVerified, name) {
  const D = await db(env);
  const col = provider === 'google' ? 'google_sub' : 'apple_sub';
  let u = await D.prepare(`SELECT id FROM users WHERE ${col} = ?`).bind(sub).first();
  if (u) return u.id;
  if (email && emailVerified) {
    u = await D.prepare('SELECT id FROM users WHERE email = ?').bind(email.toLowerCase()).first();
    if (u) { await D.prepare(`UPDATE users SET ${col} = ? WHERE id = ?`).bind(sub, u.id).run(); return u.id; }
  }
  const id = newId();
  await D.prepare(`INSERT INTO users (id, email, name, ${col}, settings, created_at) VALUES (?, ?, ?, ?, '{}', ?)`)
    .bind(id, emailVerified && email ? email.toLowerCase() : null, cleanName(name) || (email ? email.split('@')[0] : 'Créateur'), sub, Date.now()).run();
  return id;
}

function decodeJwtPayload(jwt) {
  const p = String(jwt).split('.')[1];
  return JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(p.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
}

// Clé secrète Apple (JWT ES256 signé avec la clé .p8)
async function appleClientSecret(env) {
  const pem = env.APPLE_PRIVATE_KEY.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
  const der = Uint8Array.from(atob(pem), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const head = b64urlText(JSON.stringify({ alg: 'ES256', kid: env.APPLE_KEY_ID }));
  const body = b64urlText(JSON.stringify({ iss: env.APPLE_TEAM_ID, iat: now, exp: now + 300, aud: 'https://appleid.apple.com', sub: env.APPLE_CLIENT_ID }));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(head + '.' + body));
  return head + '.' + body + '.' + b64url(sig);
}

const providers = (env) => ({
  google: !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET),
  apple: !!(env.APPLE_CLIENT_ID && env.APPLE_TEAM_ID && env.APPLE_KEY_ID && env.APPLE_PRIVATE_KEY),
  email: !!env.RESEND_API_KEY,
  db: !!env.DB,
});

async function startOAuth(env, req, provider) {
  const p = providers(env);
  if (!p[provider]) return redirect('/#compte?erreur=' + provider + '-non-configure');
  if (await limited(env, req, 'oauth', 30, 600000)) return redirect('/#compte?erreur=trop-essais');
  const D = await db(env), origin = new URL(req.url).origin;
  const state = randHex(24), verifier = randHex(32), nonce = randHex(16);
  await D.prepare('INSERT INTO oauth_states (state_hash, provider, verifier, nonce, expires_at) VALUES (?, ?, ?, ?, ?)')
    .bind(await sha256(state), provider, verifier, nonce, Date.now() + 600000).run();
  // Le cookie lie l'état à CE navigateur (anti-CSRF OAuth). Apple revient en POST depuis son site : SameSite=None.
  const c = cookie('phd_oauth', state, 600, provider === 'apple' ? 'None' : 'Lax');
  if (provider === 'google') {
    const challenge = b64url(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
    const q = new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID, redirect_uri: origin + '/api/auth/google/callback', response_type: 'code',
      scope: 'openid email profile', state, nonce, code_challenge: challenge, code_challenge_method: 'S256', prompt: 'select_account' });
    return redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q, [c]);
  }
  const q = new URLSearchParams({ client_id: env.APPLE_CLIENT_ID, redirect_uri: origin + '/api/auth/apple/callback', response_type: 'code',
    response_mode: 'form_post', scope: 'name email', state, nonce });
  return redirect('https://appleid.apple.com/auth/authorize?' + q, [c]);
}

async function takeState(env, req, provider, state) {
  const D = await db(env);
  const ck = getCookie(req, 'phd_oauth');
  if (!state || !ck || !sameText(state, ck)) return null;
  const h = await sha256(state);
  const row = await D.prepare('SELECT * FROM oauth_states WHERE state_hash = ? AND provider = ?').bind(h, provider).first();
  await D.prepare('DELETE FROM oauth_states WHERE state_hash = ? OR expires_at < ?').bind(h, Date.now()).run();
  return row && row.expires_at > Date.now() ? row : null;
}

async function googleCallback(env, req) {
  const url = new URL(req.url);
  const st = await takeState(env, req, 'google', url.searchParams.get('state'));
  if (!st || !url.searchParams.get('code')) return redirect('/#compte?erreur=connexion-google');
  const r = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ code: url.searchParams.get('code'), client_id: env.GOOGLE_CLIENT_ID, client_secret: env.GOOGLE_CLIENT_SECRET,
      redirect_uri: url.origin + '/api/auth/google/callback', grant_type: 'authorization_code', code_verifier: st.verifier }),
  });
  if (!r.ok) return redirect('/#compte?erreur=connexion-google');
  const tok = await r.json();
  const c = decodeJwtPayload(tok.id_token); // reçu directement de Google en HTTPS
  if (c.aud !== env.GOOGLE_CLIENT_ID || !['accounts.google.com', 'https://accounts.google.com'].includes(c.iss) || c.nonce !== st.nonce || c.exp * 1000 < Date.now())
    return redirect('/#compte?erreur=connexion-google');
  const uid = await findOrCreateOAuthUser(env, 'google', c.sub, c.email, c.email_verified === true || c.email_verified === 'true', c.name);
  return redirect('/#studio?bienvenue=1', [await createSession(env, req, uid), cookie('phd_oauth', '', 0)]);
}

async function appleCallback(env, req) {
  const form = await req.formData();
  const st = await takeState(env, req, 'apple', form.get('state'));
  if (!st || !form.get('code')) return redirect('/#compte?erreur=connexion-apple');
  const origin = new URL(req.url).origin;
  const r = await fetch('https://appleid.apple.com/auth/token', {
    method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ client_id: env.APPLE_CLIENT_ID, client_secret: await appleClientSecret(env), code: form.get('code'),
      grant_type: 'authorization_code', redirect_uri: origin + '/api/auth/apple/callback' }),
  });
  if (!r.ok) return redirect('/#compte?erreur=connexion-apple');
  const tok = await r.json();
  const c = decodeJwtPayload(tok.id_token); // reçu directement d'Apple en HTTPS
  if (c.aud !== env.APPLE_CLIENT_ID || c.iss !== 'https://appleid.apple.com' || c.nonce !== st.nonce) return redirect('/#compte?erreur=connexion-apple');
  let name = '';
  try { const u = JSON.parse(form.get('user') || '{}'); name = [u.name?.firstName, u.name?.lastName].filter(Boolean).join(' '); } catch (e) {}
  const uid = await findOrCreateOAuthUser(env, 'apple', c.sub, c.email, c.email_verified === true || c.email_verified === 'true', name);
  // Retour POST cross-site : on passe par une page qui recharge en GET pour que le cookie Lax soit bien posé.
  const res = new Response('<!doctype html><meta http-equiv="refresh" content="0;url=/#studio?bienvenue=1">', { headers: { 'Content-Type': 'text/html', ...SEC } });
  res.headers.append('Set-Cookie', await createSession(env, req, uid));
  res.headers.append('Set-Cookie', cookie('phd_oauth', '', 0, 'None'));
  return res;
}

export const onRequest = handle(async ({ request: req, env, params }) => {
  const path = (params.path || []).join('/');
  const M = req.method;

  if (path === 'providers' && M === 'GET') return json(providers(env));
  if (path === 'google' && M === 'GET') return startOAuth(env, req, 'google');
  if (path === 'apple' && M === 'GET') return startOAuth(env, req, 'apple');
  if (path === 'google/callback' && M === 'GET') return googleCallback(env, req);
  if (path === 'apple/callback' && M === 'POST') return appleCallback(env, req);

  if (path === 'me' && M === 'GET') { const u = await currentUser(env, req); return json({ user: publicUser(u) }); }

  if (path === 'register' && M === 'POST') {
    if (await limited(env, req, 'register', 6, 3600000)) return err('rate', 'Trop de comptes créés. Réessaie dans une heure.', 429);
    const b = await readJson(req); if (!b) return err('bad', 'Requête invalide.');
    const email = String(b.email || '').trim().toLowerCase(), name = cleanName(b.name);
    if (!validEmail(email)) return err('email', 'Adresse e-mail invalide.');
    const pb = passwordProblem(b.password, email); if (pb) return err('password', pb);
    const D = await db(env);
    if (await D.prepare('SELECT 1 FROM users WHERE email = ?').bind(email).first()) return err('exists', 'Un compte existe déjà avec cette adresse. Connecte-toi ou utilise « Mot de passe oublié ».', 409);
    const { hash, salt } = await hashPassword(b.password);
    const id = newId();
    await D.prepare("INSERT INTO users (id, email, name, pass_hash, pass_salt, settings, created_at) VALUES (?, ?, ?, ?, ?, '{}', ?)")
      .bind(id, email, name || email.split('@')[0], hash, salt, Date.now()).run();
    return withCookie(json({ ok: true }), await createSession(env, req, id));
  }

  if (path === 'login' && M === 'POST') {
    const b = await readJson(req); if (!b) return err('bad', 'Requête invalide.');
    const email = String(b.email || '').trim().toLowerCase();
    if (await limited(env, req, 'login', 8, 900000) || await limited(env, req, 'login-mail', 10, 900000, email))
      return err('rate', 'Trop d\'essais. Attends 15 minutes.', 429);
    const D = await db(env);
    const u = await D.prepare('SELECT id, pass_hash, pass_salt FROM users WHERE email = ?').bind(email).first();
    const { hash } = await hashPassword(String(b.password || ''), u?.pass_salt || 'leurre-anti-timing');
    if (!u || !u.pass_hash || !sameText(hash, u.pass_hash)) {
      await new Promise((r) => setTimeout(r, 500));
      return err('login', u && !u.pass_hash ? 'Ce compte utilise Google ou Apple : clique sur le bouton correspondant (ou « Mot de passe oublié » pour en créer un).' : 'E-mail ou mot de passe incorrect.', 401);
    }
    return withCookie(json({ ok: true }), await createSession(env, req, u.id));
  }

  if (path === 'logout' && M === 'POST') {
    const tok = getCookie(req, 'phd_sess');
    if (tok && env.DB) await (await db(env)).prepare('DELETE FROM sessions WHERE id_hash = ?').bind(await sha256(tok)).run();
    return withCookie(json({ ok: true }), cookie('phd_sess', '', 0));
  }

  if (path === 'forgot' && M === 'POST') {
    const b = await readJson(req); const email = String(b?.email || '').trim().toLowerCase();
    if (await limited(env, req, 'forgot', 5, 3600000)) return err('rate', 'Trop de demandes. Réessaie dans une heure.', 429);
    if (!validEmail(email)) return err('email', 'Adresse e-mail invalide.');
    if (!env.RESEND_API_KEY) return err('mail-off', 'L\'envoi d\'e-mails n\'est pas encore activé sur ce site (connecteur Resend à brancher).', 503);
    const D = await db(env);
    const u = await D.prepare('SELECT id, name FROM users WHERE email = ?').bind(email).first();
    if (u) {
      const token = randHex(32);
      await D.prepare('DELETE FROM resets WHERE user_id = ? OR expires_at < ?').bind(u.id, Date.now()).run();
      await D.prepare('INSERT INTO resets (token_hash, user_id, expires_at) VALUES (?, ?, ?)').bind(await sha256(token), u.id, Date.now() + 3600000).run();
      const link = new URL(req.url).origin + '/#reset=' + token;
      await sendMail(env, email, 'Studio PHD — nouveau mot de passe',
        `Bonjour ${u.name || ''},\n\nPour choisir un nouveau mot de passe, ouvre ce lien (valable 1 heure) :\n${link}\n\nSi tu n'as rien demandé, ignore ce message.`,
        `<p>Bonjour ${escapeHtml(u.name || '')},</p><p>Pour choisir un nouveau mot de passe, clique ici (valable 1 heure) :</p><p><a href="${escapeHtml(link)}">Choisir un nouveau mot de passe</a></p><p>Si tu n'as rien demandé, ignore ce message.</p>`);
    }
    return json({ ok: true }); // même réponse que le compte existe ou non
  }

  if (path === 'reset' && M === 'POST') {
    if (await limited(env, req, 'reset', 10, 3600000)) return err('rate', 'Trop d\'essais.', 429);
    const b = await readJson(req); const token = String(b?.token || '');
    if (!/^[0-9a-f]{64}$/.test(token)) return err('token', 'Lien invalide ou expiré.');
    const D = await db(env);
    const row = await D.prepare('SELECT user_id, expires_at FROM resets WHERE token_hash = ?').bind(await sha256(token)).first();
    if (!row || row.expires_at < Date.now()) return err('token', 'Lien invalide ou expiré. Refais une demande.');
    const u = await D.prepare('SELECT email FROM users WHERE id = ?').bind(row.user_id).first();
    const pb = passwordProblem(b.password, u?.email); if (pb) return err('password', pb);
    const { hash, salt } = await hashPassword(b.password);
    await D.batch([
      D.prepare('UPDATE users SET pass_hash = ?, pass_salt = ? WHERE id = ?').bind(hash, salt, row.user_id),
      D.prepare('DELETE FROM resets WHERE user_id = ?').bind(row.user_id),
      D.prepare('DELETE FROM sessions WHERE user_id = ?').bind(row.user_id),
    ]);
    return withCookie(json({ ok: true }), await createSession(env, req, row.user_id));
  }

  // ----- à partir d'ici : connecté -----
  const u = await requireUser(env, req);
  const D = await db(env);

  if (path === 'password' && M === 'POST') {
    const b = await readJson(req); if (!b) return err('bad', 'Requête invalide.');
    const row = await D.prepare('SELECT pass_hash, pass_salt FROM users WHERE id = ?').bind(u.id).first();
    if (row.pass_hash) {
      const { hash } = await hashPassword(String(b.current || ''), row.pass_salt);
      if (!sameText(hash, row.pass_hash)) return err('current', 'Mot de passe actuel incorrect.', 401);
      if (b.current === b.password) return err('same', 'Choisis un mot de passe différent de l\'ancien.');
    }
    const pb = passwordProblem(b.password, u.email); if (pb) return err('password', pb);
    const { hash, salt } = await hashPassword(b.password);
    const keep = await sha256(getCookie(req, 'phd_sess'));
    await D.batch([
      D.prepare('UPDATE users SET pass_hash = ?, pass_salt = ? WHERE id = ?').bind(hash, salt, u.id),
      D.prepare('DELETE FROM sessions WHERE user_id = ? AND id_hash != ?').bind(u.id, keep),
    ]);
    return json({ ok: true });
  }
  if (path === 'profile' && M === 'POST') {
    const b = await readJson(req, 32000); if (!b) return err('bad', 'Requête invalide.');
    if (b.name !== undefined) await D.prepare('UPDATE users SET name = ? WHERE id = ?').bind(cleanName(b.name) || 'Créateur', u.id).run();
    if (b.settings && typeof b.settings === 'object') {
      const s = JSON.stringify(b.settings); if (s.length > 16000) return err('big', 'Réglages trop gros.');
      await D.prepare('UPDATE users SET settings = ? WHERE id = ?').bind(s, u.id).run();
    }
    return json({ ok: true });
  }
  if (path === 'logout-all' && M === 'POST') {
    await D.prepare('DELETE FROM sessions WHERE user_id = ?').bind(u.id).run();
    return withCookie(json({ ok: true }), cookie('phd_sess', '', 0));
  }
  if (path === 'export' && M === 'GET') {
    const [media, projects, feedback] = await Promise.all([
      D.prepare('SELECT id, kind, name, type, size, created_at FROM media WHERE user_id = ?').bind(u.id).all(),
      D.prepare('SELECT id, name, data, updated_at FROM projects WHERE user_id = ?').bind(u.id).all(),
      D.prepare('SELECT text, applied, created_at FROM feedback WHERE user_id = ?').bind(u.id).all(),
    ]);
    return json({ user: publicUser(u), media: media.results, projects: projects.results, feedback: feedback.results },
      200, { 'Content-Disposition': 'attachment; filename="mes-donnees-studio-phd.json"' });
  }
  if (path === 'account' && M === 'DELETE') {
    const b = await readJson(req);
    if (!b || b.confirm !== 'SUPPRIMER') return err('confirm', 'Écris SUPPRIMER pour confirmer.');
    const media = await D.prepare('SELECT id FROM media WHERE user_id = ?').bind(u.id).all();
    if (env.MEDIA) for (const m of media.results) await env.MEDIA.delete(`u/${u.id}/${m.id}`);
    await D.batch(['media', 'projects', 'sessions', 'resets', 'feedback'].map((t) => D.prepare(`DELETE FROM ${t} WHERE user_id = ?`).bind(u.id))
      .concat([D.prepare('DELETE FROM users WHERE id = ?').bind(u.id)]));
    return withCookie(json({ ok: true }), cookie('phd_sess', '', 0));
  }
  return err('not-found', 'Introuvable.', 404);
});
