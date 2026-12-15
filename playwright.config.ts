import { defineConfig } from "@playwright/test";

const url = "http://127.0.0.1:3387";

export default defineConfig({
  testDir: "./tests/browser",
  testMatch: "**/*.e2e.ts",
  workers: 1,
  timeout: 45_000,
  expect: { timeout: 8_000 },
  forbidOnly: Boolean(process.env.CI),
  use: {
    baseURL: url,
    viewport: { width: 1280, height: 800 },
    locale: "en-US",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", use: { browserName: "firefox" } },
    { name: "webkit", use: { browserName: "webkit" } },
  ],
  webServer:
    process.env.GUESSMOJI_CONTAINER === "1"
      ? undefined
      : {
          command: "npm run start -- --hostname 127.0.0.1 --port 3387",
          url,
          reuseExistingServer: false,
        },
});
