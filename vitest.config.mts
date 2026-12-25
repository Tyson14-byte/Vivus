import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts"],
    env: {
      VIVUS_DB_PATH: ":memory:",
      APP_SECRET: "unit-test-secret-0123456789abcdef0123456789abcdef",
      TRUST_PROXY_HEADERS: "1",
    },
  },
});
