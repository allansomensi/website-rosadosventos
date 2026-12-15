import { defineConfig, devices } from "@playwright/test";
import { AGENDA_URL } from "./tests/support/constants.ts";

// Navegador já instalado em outro caminho (ex.: CI ou container próprio)
const executablePath = process.env.PLAYWRIGHT_CHROMIUM_PATH;

export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: AGENDA_URL,
    trace: "off",
    timezoneId: "America/Sao_Paulo",
    locale: "pt-BR",
    ...(executablePath && { launchOptions: { executablePath } }),
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: "node tests/support/server.ts",
    url: AGENDA_URL,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    stdout: "pipe",
  },
});
