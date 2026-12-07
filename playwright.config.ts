import { defineConfig } from "@playwright/test";

// Banco exclusivo dos testes: um PostgreSQL separado do de desenvolvimento,
// recriado do zero a cada execução (ver tests/e2e/setup-db.cjs).
const TEST_DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  "postgresql://nexa:nexa@localhost:5432/nexa_test?schema=public";
const PORT = 3105;

process.env.DATABASE_URL = TEST_DATABASE_URL;

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 360_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    {
      name: "chrome",
      use: { channel: "chrome" },
    },
  ],
  webServer: {
    command: `node tests/e2e/setup-db.cjs && npm run build && npm start -- -p ${PORT}`,
    url: `http://localhost:${PORT}/entrar`,
    reuseExistingServer: false,
    timeout: 300_000,
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      // Provedor falso iniciado por tests/e2e/ai.spec.ts na porta 3199.
      AI_API_KEY: "test-key",
      AI_BASE_URL: "http://127.0.0.1:3199/v1",
      AI_MODEL: "test-model",
      AI_DAILY_MESSAGE_LIMIT: "2",
      AI_PREMIUM_DAILY_MESSAGE_LIMIT: "5",
      AI_MAX_OUTPUT_TOKENS: "120",
    },
  },
});
