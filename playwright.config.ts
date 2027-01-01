import { defineConfig } from "@playwright/test";

const port = Number(process.env.PREVIEW_PORT ?? 4173);

export default defineConfig({
  testDir: "e2e",
  timeout: 120_000,
  webServer: {
    command: `npm run preview -- --port ${port} --strictPort`,
    url: `http://localhost:${port}`,
  },
  use: {
    baseURL: `http://localhost:${port}`,
    launchOptions: { args: ["--mute-audio"] },
  },
});
