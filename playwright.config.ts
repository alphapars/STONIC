import { defineConfig } from "@playwright/test";
export default defineConfig({
  testMatch: "**/*.e2e.ts",
  workers: 1,
  timeout: 45000,
  use: { baseURL: "http://localhost:3100" },
  webServer: {
    command: "node node_modules/next/dist/bin/next start apps/web -p 3100",
    url: "http://localhost:3100",
    reuseExistingServer: true,
  },
});
