/**
 * Prepares a throwaway SQLite database for the Playwright suite: one admin
 * account with a known throwaway password and TOTP secret. Invoked only by
 * tests/e2e/global-setup.ts with VIVUS_DB_PATH pointing at tests/e2e/.tmp.
 */
import fs from "node:fs";
import { newAdminId } from "../src/lib/admin";
import { getDb } from "../src/lib/db";
import { hashPassword } from "../src/lib/security/passwords";
import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_TOTP_SECRET,
} from "../tests/e2e/constants";

async function main() {
  const dbPath = process.env.VIVUS_DB_PATH;
  if (!dbPath || !dbPath.includes("e2e")) {
    throw new Error("Refusing to prepare E2E data without an e2e VIVUS_DB_PATH.");
  }
  for (const suffix of ["", "-wal", "-shm"]) {
    fs.rmSync(dbPath + suffix, { force: true });
  }

  const db = getDb();
  try {
    const passwordHash = await hashPassword(E2E_ADMIN_PASSWORD);
    db.prepare(
      `INSERT INTO admin_users (id, email, password_hash, totp_secret, totp_last_step, created_at, last_login_at)
       VALUES (?, ?, ?, ?, NULL, ?, NULL)`,
    ).run(newAdminId(), E2E_ADMIN_EMAIL, passwordHash, E2E_TOTP_SECRET, Date.now());
    console.log(`[e2e] prepared database with admin ${E2E_ADMIN_EMAIL}`);
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error("[e2e] prepare failed:", error);
  process.exit(1);
});
