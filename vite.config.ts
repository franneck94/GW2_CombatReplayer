import { defineConfig } from "vitest/config";
import { arenaCache } from "./server/arena-cache.ts";
import { localLogs } from "./server/local-logs.ts";

export default defineConfig({
  /* relative, so that the built page also works in a subfolder of a website */
  base: "./",
  plugins: [localLogs(), arenaCache()],
  worker: { format: "es" },
  build: { target: "es2023", chunkSizeWarningLimit: 2500 },
  test: { include: ["tests/**/*.test.ts"] },
});
