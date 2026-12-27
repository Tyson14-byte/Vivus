import path from "node:path";
import { defineConfig, devices } from "@playwright/test";
import {
  E2E_APP_SECRET,
  E2E_BASE_URL,
  E2E_DB_RELATIVE,
  E2E_PORT,
} from "./tests/e2e/constants";

/**
 * E2E suite runs against the production build (`npm run test:e2e` builds first).
 * It uses the locally installed Google Chrome channel so no Playwright browser
 * download is needed; remove `channel` to use Playwright's bundled Chromium.
 */
export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: /.*\.spec\.ts/,
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 75_000,
  expect: { timeout: 10_000 },
  reporter: [["list"]],
  use: {
    baseURL: E2E_BASE_URL,
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "hi-IN",
    timezoneId: "Asia/Kolkata",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"], channel: "chrome" },
    },
  ],
  webServer: {
    command: `npm run start -- -p ${E2E_PORT}`,
    url: E2E_BASE_URL,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      ...(process.env as Record<string, string>),
      NODE_ENV: "production",
      VIVUS_DB_PATH: path.resolve(process.cwd(), E2E_DB_RELATIVE),
      APP_SECRET: E2E_APP_SECRET,
      NEXT_PUBLIC_SITE_URL: E2E_BASE_URL,
      // No real keys in tests: local parser, no Turnstile, no GA, no Sarvam.
      SARVAM_API_KEY: "",
      SARVAM_TTS_SPEAKER: "",
      VOICE_AGENT_TOOL_SECRET: "",
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "",
      TURNSTILE_SECRET_KEY: "",
      NEXT_PUBLIC_GA_ID: "",
      NEXT_PUBLIC_SUPPORT_EMAIL: "",
      TRUST_PROXY_HEADERS: "0",
    },
  },
});
