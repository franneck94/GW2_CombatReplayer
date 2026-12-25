import { defineConfig } from "vitest/config";
import { localLogs } from "./server/local-logs.ts";

export default defineConfig({
  /* relative, so that the built page also works in a subfolder of a website */
  base: "./",
  plugins: [localLogs()],
  worker: { format: "es" },
  build: { target: "es2023", chunkSizeWarningLimit: 2000 },
  test: { include: ["tests/**/*.test.ts"] },
});
