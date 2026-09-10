'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name     TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  affiliation   TEXT NOT NULL DEFAULT 'Student',
  department    TEXT,
  student_id    TEXT,
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL DEFAULT 'student' CHECK (role IN ('student','personnel','admin')),
  status        TEXT NOT NULL DEFAULT 'active'  CHECK (status IN ('active','inactive')),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token      TEXT PRIMARY KEY,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS item_reports (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_no   TEXT NOT NULL UNIQUE,
  type           TEXT NOT NULL CHECK (type IN ('lost','found')),
  title          TEXT NOT NULL,
  category       TEXT NOT NULL,
  description    TEXT NOT NULL,
  location       TEXT NOT NULL,
  date_occurred  TEXT NOT NULL,
  custodian_info TEXT,
  photo_url      TEXT,
  status         TEXT NOT NULL DEFAULT 'open'
                 CHECK (status IN ('open','claim_pending','claimed','returned','archived')),
  reported_by    INTEGER NOT NULL REFERENCES users(id),
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at     TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS claims (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  reference_no         TEXT NOT NULL UNIQUE,
  item_id              INTEGER NOT NULL REFERENCES item_reports(id),
  claimant_id          INTEGER NOT NULL REFERENCES users(id),
  evidence_description TEXT NOT NULL,
  serial_number        TEXT,
  identifying_marks    TEXT,
  evidence_photo_url   TEXT,
  status               TEXT NOT NULL DEFAULT 'pending'
                       CHECK (status IN ('pending','needs_more_proof','approved','rejected')),
  reviewer_id          INTEGER REFERENCES users(id),
  review_notes         TEXT,
  created_at           TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at           TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  message    TEXT NOT NULL,
  link       TEXT,
  is_read    INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_id    INTEGER REFERENCES users(id),
  action      TEXT NOT NULL,
  entity_type TEXT,
  entity_id   INTEGER,
  details     TEXT,
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_items_status  ON item_reports(status);
CREATE INDEX IF NOT EXISTS idx_items_type    ON item_reports(type);
CREATE INDEX IF NOT EXISTS idx_items_owner   ON item_reports(reported_by);
CREATE INDEX IF NOT EXISTS idx_claims_item   ON claims(item_id);
CREATE INDEX IF NOT EXISTS idx_claims_status ON claims(status);
CREATE INDEX IF NOT EXISTS idx_notif_user    ON notifications(user_id, is_read);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
`;

/**
 * Opens (and creates when needed) the SQLite database and applies the schema.
 * @param {string} dbPath absolute path or ':memory:'
 * @returns {import('node:sqlite').DatabaseSync}
 */
function openDatabase(dbPath) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

module.exports = { openDatabase, SCHEMA };
