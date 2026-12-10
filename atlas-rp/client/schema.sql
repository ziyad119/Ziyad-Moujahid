-- Atlas RP · base D1 partagée (nom : atlas-rp, liaison : DB)
-- Les Workers créent ces tables tout seuls au premier lancement.
-- Ce fichier sert si tu veux les créer à la main : wrangler d1 execute atlas-rp --remote --file=schema.sql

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

