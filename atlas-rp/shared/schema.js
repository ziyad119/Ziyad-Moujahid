// ============================================================
//  Base D1 partagée (nom atlas-rp, liaison DB)
//  Ce fichier est inclus dans LES DEUX Workers au moment du build :
//  une nouvelle colonne ajoutée ici arrive donc automatiquement dans les deux.
// ============================================================

// Augmente ce numéro à chaque changement du schéma : les Workers refont alors les migrations une fois.
export const SCHEMA_VERSION = 3;

const TABLES = [
  `CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY, card_no TEXT UNIQUE, roblox_username TEXT, roblox_key TEXT UNIQUE,
      roblox_display TEXT, roblox_id TEXT, discord TEXT, language TEXT, birth_date TEXT,
      voice TEXT, photo TEXT, photo_source TEXT, role TEXT DEFAULT 'Bon citoyen',
      policies_accepted INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, ready_at INTEGER DEFAULT 0, access TEXT, upload TEXT, verified INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, pass_hash TEXT, salt TEXT, created_at TEXT, must_change INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS hits (k TEXT, ts INTEGER)`,
  `CREATE INDEX IF NOT EXISTS hits_k ON hits (k, ts)`,
  `CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY, roblox_username TEXT, discord TEXT, email TEXT, age INTEGER, wanted TEXT,
      motivation TEXT, experience TEXT, status TEXT DEFAULT 'en attente', created_at TEXT)`,
  // --- nouveautés (version 2) ---
  `CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT)`,
  `CREATE TABLE IF NOT EXISTS claims (token TEXT PRIMARY KEY, roblox_key TEXT, roblox_id TEXT, code TEXT, expires INTEGER, done INTEGER DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS oauth_states (state TEXT PRIMARY KEY, card_id TEXT, expires INTEGER)`,
  `CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, actor TEXT, actor_role TEXT, action TEXT, target TEXT, details TEXT)`,
  `CREATE TABLE IF NOT EXISTS discord_members (id TEXT PRIMARY KEY, name TEXT)`,
  // --- version 3 : le joueur se connecte avec Discord AVANT de créer sa carte ---
  `CREATE TABLE IF NOT EXISTS discord_links (token TEXT PRIMARY KEY, discord_id TEXT, discord_name TEXT, expires INTEGER)`,
];

// Colonnes ajoutées après coup (ALTER TABLE silencieux : sans erreur si elles existent déjà)
const COLUMNS = {
  cards: [
    'ready_at INTEGER DEFAULT 0', 'access TEXT', 'upload TEXT', 'verified INTEGER DEFAULT 0',
    // v2
    'thumb TEXT',                         // miniature (chemin R2 ou image)
    'verify_code TEXT',                   // code ATLAS-XXXX à mettre dans la description Roblox
    'roblox_verified INTEGER DEFAULT 0',  // 1 = le joueur a prouvé que le compte Roblox est à lui
    'roblox_verified_at TEXT',
    'verified_by TEXT',                   // nom du membre du staff qui a vérifié
    'discord_id TEXT', 'discord_name TEXT',
    'role_given INTEGER DEFAULT 0', 'dm_sent INTEGER DEFAULT 0', 'deliver_tries INTEGER DEFAULT 0',
  ],
  staff: ['must_change INTEGER DEFAULT 0', 'last_login TEXT'],
};

const INDEXES = [
  `CREATE UNIQUE INDEX IF NOT EXISTS cards_discord_id ON cards (discord_id)`,
  `CREATE INDEX IF NOT EXISTS cards_ready ON cards (ready_at)`,
  `CREATE INDEX IF NOT EXISTS cards_access ON cards (access)`,
  `CREATE INDEX IF NOT EXISTS activity_ts ON activity (ts)`,
];

// Le même schéma en SQL pur (sert à écrire schema.sql au moment du build).
export function schemaSql() {
  const out = TABLES.map((t) => t + ';');
  for (const [table, cols] of Object.entries(COLUMNS)) {
    const create = TABLES.find((t) => t.includes(`EXISTS ${table} (`)) || '';
    for (const col of cols) {
      if (!new RegExp(`[(,\\s]${col.split(' ')[0]} `).test(create)) out.push(`ALTER TABLE ${table} ADD COLUMN ${col};`);
    }
  }
  for (const ix of INDEXES) out.push(ix + ';');
  return out.join('\n\n');
}

let ready = false;

// Crée les tables au premier lancement. Ensuite, une seule petite requête par démarrage.
export async function initDb(env, afterInit) {
  if (ready) return;
  let version = null;
  try {
    const r = await env.DB.prepare("SELECT v FROM settings WHERE k = 'schema'").first();
    version = r && r.v;
  } catch (e) {}
  if (String(version) !== String(SCHEMA_VERSION)) {
    await env.DB.batch(TABLES.map((s) => env.DB.prepare(s)));
    for (const [table, cols] of Object.entries(COLUMNS)) {
      for (const col of cols) {
        try { await env.DB.prepare(`ALTER TABLE ${table} ADD COLUMN ${col}`).run(); } catch (e) {}
      }
    }
    for (const ix of INDEXES) {
      try { await env.DB.prepare(ix).run(); } catch (e) {}
    }
    await env.DB.prepare("INSERT OR REPLACE INTO settings (k, v) VALUES ('schema', ?)").bind(String(SCHEMA_VERSION)).run();
  }
  if (afterInit) await afterInit(env);
  ready = true;
}

// Ménage : vieilles traces anti-spam, sessions et liens expirés, journal de plus d'un an.
export async function cleanup(env) {
  const now = Date.now();
  await env.DB.batch([
    env.DB.prepare('DELETE FROM hits WHERE ts < ?').bind(now - 86400000),
    env.DB.prepare('DELETE FROM sessions WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM resets WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM claims WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM oauth_states WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM discord_links WHERE expires < ?').bind(now),
    env.DB.prepare('DELETE FROM activity WHERE ts < ?').bind(new Date(now - 365 * 86400000).toISOString()),
  ]);
}
