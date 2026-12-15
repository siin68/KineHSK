import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90000,
  workers: 1,
  expect: { timeout: 10000 },
  use: {
    actionTimeout: 12000,
    baseURL: "http://localhost:3100",
    browserName: "chromium",
    channel: process.platform === "win32" ? "chrome" : undefined,
    viewport: { width: 1440, height: 960 },
    screenshot: "only-on-failure",
    trace: "retain-on-failure",
  },
  webServer: {
    env: {
      AUTH_GOOGLE_ID: "kine-e2e.invalid",
      AUTH_GOOGLE_SECRET: crypto.randomUUID(),
    },
    command:
      "node --import ./tests/e2e/oidc-server.mjs node_modules/next/dist/bin/next start --hostname localhost -p 3100",
    url: "http://localhost:3100/api/v1/health",
    timeout: 45000,
    reuseExistingServer: false,
  },
});
