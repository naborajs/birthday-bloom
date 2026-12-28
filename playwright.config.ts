import { defineConfig, devices } from "playwright/test";

const PORT = 4173;
const isCI = Boolean(process.env.CI);

// Runs against the production build, so run `npm run build` first.
export default defineConfig({
  testDir: "./e2e",
  // WebGL is rendered in software on CI, so the default 30s is tight there.
  timeout: 90_000,
  expect: { timeout: 15_000 },
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    ...devices["Desktop Chrome"],
    baseURL: `http://127.0.0.1:${PORT}`,
    contextOptions: { reducedMotion: "reduce" },
    trace: "retain-on-failure",
  },
  webServer: {
    command: `npm run preview -- --host 127.0.0.1 --port ${PORT} --strictPort`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: !isCI,
  },
});
