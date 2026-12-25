/** Shared constants for the local Playwright suite. Not used in production. */
export const E2E_PORT = 3100;
export const E2E_BASE_URL = `http://localhost:${E2E_PORT}`;
export const E2E_DB_RELATIVE = "tests/e2e/.tmp/e2e.db";
export const E2E_APP_SECRET = "e2e-only-secret-0123456789abcdef0123456789abcdef";

export const E2E_ADMIN_EMAIL = "e2e-admin@vivus.test";
export const E2E_ADMIN_PASSWORD = "E2E-Vivus-Strong-Pass-2026!";
/** Base32 of 20 zero-ish bytes; a throwaway test secret, never a real credential. */
export const E2E_TOTP_SECRET = "JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP";
