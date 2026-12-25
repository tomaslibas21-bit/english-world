// The realistic look's own small page (real-sample.html), apart from the game: `npx vite --config tools/real/sample.config.ts`.
import { defineConfig } from "vite";
import { editionOverlay } from "../edition-overlay.mjs";
import { realFiles } from "./maple/files.mjs";
// REAL_PORT=5211: a second copy of the repository beside the first (its own port and cache; pages never reload by themselves)
const own = process.env.REAL_PORT;
export default defineConfig({
  base: "./",
  root: new URL("../../", import.meta.url).pathname, cacheDir: own ? `node_modules/.vite-real-${own}` : "node_modules/.vite-real",
  plugins: [realFiles(process.env.REAL_EDITION ?? "es"), editionOverlay(process.env.REAL_EDITION ?? "es")], // (Puerto Colibrí's texts: the rooms' signs and menus; REAL_EDITION=en: Maple Harbor, tools/real/maple/README.md)
  worker: { format: "es", plugins: () => [editionOverlay(process.env.REAL_EDITION ?? "es")] },
  resolve: { alias: { "@": new URL("../../src", import.meta.url).pathname } },
  server: { port: +(own ?? 5202), strictPort: true, host: true, fs: { strict: false }, ...(own ? { hmr: false } : process.env.FILMING ? { hmr: false, watch: null } : { watch: { ignored: ["**/public/audio*/**"] } }) },
  build: { target: "es2022", outDir: "dist-real", copyPublicDir: false, chunkSizeWarningLimit: 4000, rolldownOptions: { input: "real-page.html" } },
});
