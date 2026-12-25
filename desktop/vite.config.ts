import { defineConfig } from "vite";

/** Bundles the main process of the desktop app. The page itself is built with the config in the root. */
export default defineConfig({
  build: { ssr: "desktop/main.ts", outDir: "dist-desktop", target: "node22", copyPublicDir: false },
});
