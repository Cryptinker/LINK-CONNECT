import { defineConfig } from "@playwright/test";
const port = 3100;
export default defineConfig({
  testDir: "tests",
  testMatch: "**/*.e2e.spec.ts",
  workers: 1,
  timeout: 60000,
  use: {
    actionTimeout: 12000,
    navigationTimeout: 30000,
    baseURL: "http://127.0.0.1:" + port,
    launchOptions: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
      ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
      : {},
  },
  webServer: {
    command:
      "npm run setup -- --reset && npm run dev -- --hostname 127.0.0.1 --port " +
      port,
    url: "http://127.0.0.1:" + port,
    timeout: 120000,
    reuseExistingServer: false,
    env: {
      LINK_DB_PATH: "data/test-"+process.pid+".sqlite",
      LINK_NEXT_DIR: ".next-e2e-" + process.pid,
      LINK_BASE_URL: "http://127.0.0.1:" + port,
      NEXT_TELEMETRY_DISABLED: "1",
    },
  },
});
