import { execFileSync } from "node:child_process";
import path from "node:path";
import { E2E_APP_SECRET, E2E_DB_RELATIVE } from "./constants";

/**
 * Runs once before Playwright starts the production server. Resets the E2E
 * database so rate limits and content never leak between runs, then seeds the
 * test admin account.
 */
export default function globalSetup() {
  const root = process.cwd();
  const dbPath = path.resolve(root, E2E_DB_RELATIVE);
  execFileSync(
    process.execPath,
    ["--import", "tsx", "scripts/e2e-prepare.ts"],
    {
      cwd: root,
      stdio: "inherit",
      env: {
        ...process.env,
        VIVUS_DB_PATH: dbPath,
        APP_SECRET: E2E_APP_SECRET,
      },
    },
  );
}
