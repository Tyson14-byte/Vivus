import { DatabaseSync } from "node:sqlite";
import fs from "node:fs";
import path from "node:path";

/**
 * One embedded SQLite database (node:sqlite) — no external service to misconfigure.
 * All queries in the app use prepared statements with bound parameters.
 */

type GlobalWithDb = typeof globalThis & { __vivusDb?: DatabaseSync };

const SCHEMA = `
CREATE TABLE IF NOT EXISTS admin_users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash TEXT NOT NULL,
  totp_secret TEXT NOT NULL,
  totp_last_step INTEGER,
  created_at INTEGER NOT NULL,
  last_login_at INTEGER
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
  csrf_token TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY,
  reference TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','read','resolved')),
  consent_at INTEGER NOT NULL,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_contact_created ON contact_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_status ON contact_messages(status);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT '',
  quote TEXT NOT NULL,
  consent_confirmed INTEGER NOT NULL DEFAULT 0,
  verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','approved')),
  created_at INTEGER NOT NULL,
  published_at INTEGER
);

CREATE INDEX IF NOT EXISTS idx_testimonials_status ON testimonials(status, published_at DESC);

CREATE TABLE IF NOT EXISTS rate_limits (
  bucket TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset ON rate_limits(reset_at);
`;

function resolveDbPath(): string {
  if (process.env.VIVUS_DB_PATH) return process.env.VIVUS_DB_PATH;
  // Vercel Functions have a read-only bundle filesystem; only /tmp is
  // writable. That data is per-instance and ephemeral (see docs/DEPLOYMENT.md).
  if (process.env.VERCEL === "1") return "/tmp/vivus.db";
  return path.join(process.cwd(), "data", "vivus.db");
}

function createDb(): DatabaseSync {
  const file = resolveDbPath();

  if (file !== ":memory:") {
    fs.mkdirSync(path.dirname(file), { recursive: true });
  }

  const db = new DatabaseSync(file);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec("PRAGMA busy_timeout = 5000;");
  db.exec(SCHEMA);
  return db;
}

export function getDb(): DatabaseSync {
  const g = globalThis as GlobalWithDb;
  if (!g.__vivusDb) {
    g.__vivusDb = createDb();
  }
  return g.__vivusDb;
}

export type ContactStatus = "new" | "read" | "resolved";
export type TestimonialStatus = "draft" | "approved";

export interface ContactMessageRow {
  id: string;
  reference: string;
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
  status: ContactStatus;
  consent_at: number;
  created_at: number;
  updated_at: number;
}

export interface TestimonialRow {
  id: string;
  name: string;
  role: string;
  quote: string;
  consent_confirmed: number;
  verified: number;
  status: TestimonialStatus;
  created_at: number;
  published_at: number | null;
}

export interface AdminUserRow {
  id: string;
  email: string;
  password_hash: string;
  totp_secret: string;
  totp_last_step: number | null;
  created_at: number;
  last_login_at: number | null;
}
