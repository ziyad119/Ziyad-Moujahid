-- Atlas RP · base D1 partagée (nom : atlas-rp, liaison : DB) · schéma version 3
-- FICHIER GÉNÉRÉ par « npm run build ». Les Workers créent et mettent à jour ces tables tout seuls.
-- Ce fichier sert seulement si tu veux les créer à la main : wrangler d1 execute atlas-rp --remote --file=schema.sql
-- À lancer sur une base VIDE. Une base déjà en service est mise à jour toute seule par les Workers.

CREATE TABLE IF NOT EXISTS cards (
      id TEXT PRIMARY KEY, card_no TEXT UNIQUE, roblox_username TEXT, roblox_key TEXT UNIQUE,
      roblox_display TEXT, roblox_id TEXT, discord TEXT, language TEXT, birth_date TEXT,
      voice TEXT, photo TEXT, photo_source TEXT, role TEXT DEFAULT 'Bon citoyen',
      policies_accepted INTEGER DEFAULT 0, created_at TEXT, updated_at TEXT, ready_at INTEGER DEFAULT 0, access TEXT, upload TEXT, verified INTEGER DEFAULT 0);

CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY, email TEXT UNIQUE, name TEXT, role TEXT, pass_hash TEXT, salt TEXT, created_at TEXT, must_change INTEGER DEFAULT 0);

CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER);

CREATE TABLE IF NOT EXISTS resets (token TEXT PRIMARY KEY, staff_id TEXT, expires INTEGER);

CREATE TABLE IF NOT EXISTS hits (k TEXT, ts INTEGER);

CREATE INDEX IF NOT EXISTS hits_k ON hits (k, ts);

CREATE TABLE IF NOT EXISTS applications (
      id TEXT PRIMARY KEY, roblox_username TEXT, discord TEXT, email TEXT, age INTEGER, wanted TEXT,
      motivation TEXT, experience TEXT, status TEXT DEFAULT 'en attente', created_at TEXT);

CREATE TABLE IF NOT EXISTS settings (k TEXT PRIMARY KEY, v TEXT);

CREATE TABLE IF NOT EXISTS claims (token TEXT PRIMARY KEY, roblox_key TEXT, roblox_id TEXT, code TEXT, expires INTEGER, done INTEGER DEFAULT 0);

CREATE TABLE IF NOT EXISTS oauth_states (state TEXT PRIMARY KEY, card_id TEXT, expires INTEGER);

CREATE TABLE IF NOT EXISTS activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT, ts TEXT, actor TEXT, actor_role TEXT, action TEXT, target TEXT, details TEXT);

CREATE TABLE IF NOT EXISTS discord_members (id TEXT PRIMARY KEY, name TEXT);

CREATE TABLE IF NOT EXISTS discord_links (token TEXT PRIMARY KEY, discord_id TEXT, discord_name TEXT, expires INTEGER);

ALTER TABLE cards ADD COLUMN thumb TEXT;

ALTER TABLE cards ADD COLUMN verify_code TEXT;

ALTER TABLE cards ADD COLUMN roblox_verified INTEGER DEFAULT 0;

ALTER TABLE cards ADD COLUMN roblox_verified_at TEXT;

ALTER TABLE cards ADD COLUMN verified_by TEXT;

ALTER TABLE cards ADD COLUMN discord_id TEXT;

ALTER TABLE cards ADD COLUMN discord_name TEXT;

ALTER TABLE cards ADD COLUMN role_given INTEGER DEFAULT 0;

ALTER TABLE cards ADD COLUMN dm_sent INTEGER DEFAULT 0;

ALTER TABLE cards ADD COLUMN deliver_tries INTEGER DEFAULT 0;

ALTER TABLE staff ADD COLUMN last_login TEXT;

CREATE UNIQUE INDEX IF NOT EXISTS cards_discord_id ON cards (discord_id);

CREATE INDEX IF NOT EXISTS cards_ready ON cards (ready_at);

CREATE INDEX IF NOT EXISTS cards_access ON cards (access);

CREATE INDEX IF NOT EXISTS activity_ts ON activity (ts);
