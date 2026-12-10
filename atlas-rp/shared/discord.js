// ============================================================
//  Bot Discord d'Atlas RP
//  - lier le compte Discord du joueur (OAuth2)
//  - donner le rôle « Bon citoyen » et envoyer la carte en message privé
//  - messages de bienvenue et de départ (avec l'icône du serveur)
//
//  Réglages (Worker → Paramètres → Variables et secrets) :
//    DISCORD_CLIENT_ID          (variable)  identifiant de l'application
//    DISCORD_CLIENT_SECRET      (secret)    pour la connexion « Lier mon Discord »
//    DISCORD_BOT_TOKEN          (secret)    jeton du bot
//    DISCORD_GUILD_ID           (variable)  identifiant du serveur Atlas RP
//    DISCORD_ROLE_ID            (variable)  identifiant du rôle « Bon citoyen »
//    DISCORD_WELCOME_CHANNEL_ID (variable)  salon des messages de bienvenue
//    DISCORD_LEAVE_CHANNEL_ID   (variable)  salon des départs (sinon : celui de bienvenue)
// ============================================================
import { getSetting, setSetting } from './util.js';
import { r2On } from './photos.js';

const API = 'https://discord.com/api/v10';
const ID = /^\d{5,25}$/;

export function discordBotOn(env) {
  return !!(env.DISCORD_BOT_TOKEN && ID.test(String(env.DISCORD_GUILD_ID || '')));
}
export function oauthOn(env) {
  return !!(env.DISCORD_CLIENT_SECRET && ID.test(String(env.DISCORD_CLIENT_ID || '')));
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function bot(env, method, path, body, reason) {
  for (let tries = 0; tries < 2; tries++) {
    const headers = { Authorization: 'Bot ' + env.DISCORD_BOT_TOKEN, 'User-Agent': 'DiscordBot (atlas-rp, 2.0)' };
    if (reason) headers['X-Audit-Log-Reason'] = encodeURIComponent(reason);
    let payload;
    if (body instanceof FormData) payload = body;
    else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
    let r;
    try { r = await fetch(API + path, { method, headers, body: payload }); } catch (e) { return { ok: false, status: 0, json: async () => ({}) }; }
    if (r.status === 429 && tries === 0) {
      let wait = 1;
      try { wait = Number((await r.json()).retry_after) || 1; } catch (e) {}
      if (wait <= 3) { await sleep(wait * 1000); continue; }
    }
    return r;
  }
}

// Texte sans mise en forme Discord (on n'autorise jamais les @mentions venant des joueurs)
export function plain(s, max = 64) {
  return String(s == null ? '' : s).replace(/([\\*_~`|>])/g, '\\$1').replace(/\s+/g, ' ').slice(0, max);
}

// ---------- OAuth2 : « Lier mon Discord » ----------
export function authorizeUrl(env, redirectUri, state) {
  const p = new URLSearchParams({
    response_type: 'code',
    client_id: String(env.DISCORD_CLIENT_ID),
    scope: discordBotOn(env) ? 'identify guilds.join' : 'identify',
    state,
    redirect_uri: redirectUri,
    prompt: 'consent',
  });
  return 'https://discord.com/oauth2/authorize?' + p.toString();
}

export async function exchangeCode(env, code, redirectUri) {
  try {
    const r = await fetch(API + '/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Authorization: 'Basic ' + btoa(env.DISCORD_CLIENT_ID + ':' + env.DISCORD_CLIENT_SECRET),
      },
      body: new URLSearchParams({ grant_type: 'authorization_code', code, redirect_uri: redirectUri }).toString(),
    });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.access_token === 'string' ? j.access_token : null;
  } catch (e) {
    return null;
  }
}

export async function oauthUser(accessToken) {
  try {
    const r = await fetch(API + '/users/@me', { headers: { Authorization: 'Bearer ' + accessToken } });
    if (!r.ok) return null;
    const u = await r.json();
    if (!ID.test(String(u.id || ''))) return null;
    const name = u.discriminator && u.discriminator !== '0' ? `${u.username}#${u.discriminator}` : u.username;
    return { id: String(u.id), name: String(name || '').slice(0, 40) };
  } catch (e) {
    return null;
  }
}

// Ajoute le joueur au serveur s'il n'y est pas encore (scope guilds.join)
export async function joinGuild(env, userId, accessToken) {
  if (!discordBotOn(env)) return false;
  const r = await bot(env, 'PUT', `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}`, { access_token: accessToken }, 'Carte d’identité Atlas RP');
  return r.ok;
}

export async function addRole(env, userId) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_ROLE_ID || ''))) return false;
  const r = await bot(env, 'PUT', `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_ROLE_ID}`, undefined, 'Carte d’identité Atlas RP : Bon citoyen');
  return r.ok;
}

export async function removeRole(env, userId) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_ROLE_ID || '')) || !ID.test(String(userId || ''))) return false;
  const r = await bot(env, 'DELETE', `/guilds/${env.DISCORD_GUILD_ID}/members/${userId}/roles/${env.DISCORD_ROLE_ID}`, undefined, 'Carte d’identité Atlas RP supprimée');
  return r.ok;
}

export async function sendDm(env, userId, payload, png) {
  const ch = await bot(env, 'POST', '/users/@me/channels', { recipient_id: userId });
  if (!ch.ok) return false;
  const { id } = await ch.json();
  let body = payload;
  if (png) {
    body = new FormData();
    body.append('payload_json', JSON.stringify({ ...payload, attachments: [{ id: 0, filename: 'carte-atlas-rp.png' }] }));
    body.append('files[0]', new Blob([png], { type: 'image/png' }), 'carte-atlas-rp.png');
  }
  const r = await bot(env, 'POST', `/channels/${id}/messages`, body);
  return r.ok;
}

async function postMessage(env, channelId, payload) {
  if (!ID.test(String(channelId || ''))) return false;
  const r = await bot(env, 'POST', `/channels/${channelId}/messages`, payload);
  return r.ok;
}

// Nom, icône et nombre de membres du serveur (gardés 1 heure)
export async function guildInfo(env) {
  try {
    const g = JSON.parse((await getSetting(env, 'guild_info')) || 'null');
    if (g && Date.now() - g.ts < 3600000) return g;
  } catch (e) {}
  const fallback = { name: 'Atlas RP', icon: null, count: null, ts: Date.now() };
  const r = await bot(env, 'GET', `/guilds/${env.DISCORD_GUILD_ID}?with_counts=true`);
  if (!r.ok) return fallback;
  const j = await r.json();
  const g = {
    name: String(j.name || 'Atlas RP'),
    icon: j.icon ? `https://cdn.discordapp.com/icons/${env.DISCORD_GUILD_ID}/${j.icon}.${String(j.icon).startsWith('a_') ? 'gif' : 'png'}?size=256` : null,
    count: j.approximate_member_count || null,
    ts: Date.now(),
  };
  await setSetting(env, 'guild_info', JSON.stringify(g));
  return g;
}

// ---------- la carte en message privé ----------
export function cardMessage(card, origin, g, withImage) {
  const fields = [
    { name: 'N° de carte', value: plain(card.card_no, 20), inline: true },
    { name: 'Nom Roblox', value: plain(card.roblox_username, 40), inline: true },
    { name: 'Statut', value: '★ Bon citoyen · مواطن صالح', inline: false },
    {
      name: 'Compte Roblox',
      value: card.roblox_verified ? '✅ Prouvé (code dans la description)' : '⏳ Pas encore prouvé : ouvre ta carte et suis les étapes « Prouver mon compte Roblox ».',
      inline: false,
    },
  ];
  if (origin) fields.push({ name: 'Vérifier la carte', value: `${origin}/verifier/${card.card_no}`, inline: false });
  const embed = {
    title: '🪪 Ta carte d’identité Atlas RP',
    description: 'Tu as reçu le rôle **Bon citoyen** sur le serveur. Garde bien ta carte !',
    color: 0x0a8f4a,
    fields,
    footer: { text: 'Atlas RP · Emergency Hamburg · document de jeu sans valeur officielle' },
  };
  if (origin && card.access) embed.url = `${origin}/?carte=${card.access}`;
  if (g && g.icon) { embed.thumbnail = { url: g.icon }; embed.footer.icon_url = g.icon; }
  if (withImage) embed.image = { url: 'attachment://carte-atlas-rp.png' };
  return { content: 'Ta carte d’identité **Atlas RP** est prête ! 🇲🇦', embeds: [embed], allowed_mentions: { parse: [] } };
}

// Donne le rôle et envoie la carte (chaque chose une seule fois). png = image de la carte (facultatif).
export async function deliverCard(env, card, origin, png) {
  const out = { role: !!card.role_given, dm: !!card.dm_sent };
  if (!discordBotOn(env) || !card.discord_id) return out;
  if (!out.role) out.role = ID.test(String(env.DISCORD_ROLE_ID || '')) ? await addRole(env, card.discord_id) : true;
  if (!out.dm) {
    const g = await guildInfo(env);
    out.dm = await sendDm(env, card.discord_id, cardMessage(card, origin, g, !!png), png);
  }
  await env.DB.prepare('UPDATE cards SET role_given = ?, dm_sent = ?, deliver_tries = IFNULL(deliver_tries, 0) + 1 WHERE id = ?')
    .bind(out.role ? 1 : 0, out.dm ? 1 : 0, card.id).run();
  return out;
}

// Toutes les minutes (cron) : cartes prêtes dont le rôle ou le message privé n'est pas encore parti.
export async function processDeliveries(env, origin) {
  if (!discordBotOn(env)) return 0;
  const { results } = await env.DB.prepare(
    `SELECT id, card_no, roblox_username, access, discord_id, role_given, dm_sent, roblox_verified, verified FROM cards
     WHERE discord_id IS NOT NULL AND ready_at <= ? AND (role_given = 0 OR dm_sent = 0) AND IFNULL(deliver_tries, 0) < 5
     ORDER BY ready_at LIMIT 5`
  ).bind(Date.now() - 90000).all();
  for (const c of results) {
    let png = null;
    if (!c.dm_sent && r2On(env)) {
      try {
        const o = await env.PHOTOS.get(`cards/${c.id}/card.png`);
        if (o) png = new Uint8Array(await o.arrayBuffer());
      } catch (e) {}
    }
    await deliverCard(env, c, origin, png);
  }
  return results.length;
}

// ---------- bienvenue et départs ----------
function avatarUrl(u) {
  if (u.avatar) return `https://cdn.discordapp.com/avatars/${u.id}/${u.avatar}.png?size=256`;
  let n = 0;
  try { n = Number((BigInt(u.id) >> 22n) % 6n); } catch (e) {}
  return `https://cdn.discordapp.com/embed/avatars/${n}.png`;
}

export function welcomeMessage(member, origin, g) {
  const u = member.user;
  const embed = {
    author: { name: g.name || 'Atlas RP', icon_url: g.icon || undefined },
    title: 'Bienvenue sur Atlas RP ! 🇲🇦',
    description:
      `Salut <@${u.id}> ! Bienvenue dans la ville.\n\n` +
      (origin ? `🪪 Crée ta **carte d’identité RP** ici : ${origin}\n` : '') +
      '📜 Lis bien les règles et respecte tout le monde.',
    color: 0x0a8f4a,
    thumbnail: { url: avatarUrl(u) },
    footer: { text: g.count ? `Nous sommes ${g.count} membres` : 'Atlas RP · Emergency Hamburg', icon_url: g.icon || undefined },
  };
  return { content: `<@${u.id}>`, embeds: [embed], allowed_mentions: { users: [u.id] } };
}

export function leaveMessage(name, g) {
  return {
    embeds: [{
      author: { name: g.name || 'Atlas RP', icon_url: g.icon || undefined },
      title: 'Au revoir 👋',
      description: `**${plain(name, 40)}** a quitté Atlas RP. Bonne route !`,
      color: 0xc1272d,
      thumbnail: g.icon ? { url: g.icon } : undefined,
    }],
    allowed_mentions: { parse: [] },
  };
}

// Compare la liste des membres avec la précédente pour trouver les arrivées et les départs.
// (Il faut activer « Server Members Intent » pour le bot dans le portail développeur Discord.)
export async function syncMembers(env, origin) {
  if (!discordBotOn(env) || !ID.test(String(env.DISCORD_WELCOME_CHANNEL_ID || ''))) return null;
  const all = [];
  let after = '0';
  for (let page = 0; ; page++) {
    if (page >= 10) return null; // plus de 10 000 membres : on arrête pour ne pas annoncer de faux départs
    const r = await bot(env, 'GET', `/guilds/${env.DISCORD_GUILD_ID}/members?limit=1000&after=${after}`);
    if (!r.ok) return null;
    const list = await r.json();
    if (!Array.isArray(list)) return null;
    all.push(...list);
    if (list.length < 1000) break;
    after = list[list.length - 1].user.id;
  }
  const now = new Map();
  for (const m of all) {
    if (m && m.user && !m.user.bot) now.set(m.user.id, m);
  }
  const { results } = await env.DB.prepare('SELECT id, name FROM discord_members').all();
  const known = new Map(results.map((r) => [r.id, r.name]));
  const firstRun = !(await getSetting(env, 'members_init'));
  const joins = [...now.keys()].filter((id) => !known.has(id));
  const leaves = [...known.keys()].filter((id) => !now.has(id));
  const nameOf = (m) => String(m.nick || m.user.global_name || m.user.username || '').slice(0, 40);
  const stmts = [
    ...joins.map((id) => env.DB.prepare('INSERT OR REPLACE INTO discord_members (id, name) VALUES (?, ?)').bind(id, nameOf(now.get(id)))),
    ...leaves.map((id) => env.DB.prepare('DELETE FROM discord_members WHERE id = ?').bind(id)),
  ];
  for (let i = 0; i < stmts.length; i += 100) await env.DB.batch(stmts.slice(i, i + 100));
  if (firstRun) {
    await setSetting(env, 'members_init', '1');
    return { joins: 0, leaves: 0, first: true };
  }
  const g = await guildInfo(env);
  const leaveCh = env.DISCORD_LEAVE_CHANNEL_ID || env.DISCORD_WELCOME_CHANNEL_ID;
  // Au plus 8 messages de chaque sorte par minute (pas de spam si beaucoup de monde arrive d'un coup)
  for (const id of joins.slice(0, 8)) await postMessage(env, env.DISCORD_WELCOME_CHANNEL_ID, welcomeMessage(now.get(id), origin, g));
  for (const id of leaves.slice(0, 8)) await postMessage(env, leaveCh, leaveMessage(known.get(id), g));
  return { joins: joins.length, leaves: leaves.length, first: false };
}
