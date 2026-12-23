// The realistic look's own small page (real-sample.html), apart from the game: `npx vite --config tools/real/sample.config.ts`.
import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  root: new URL("../../", import.meta.url).pathname, cacheDir: "node_modules/.vite-real",
  resolve: { alias: { "@": new URL("../../src", import.meta.url).pathname } },
  server: { port: 5202, host: true, ...(process.env.FILMING ? { hmr: false, watch: null } : { watch: { ignored: ["**/public/audio*/**"] } }) },
  build: { target: "es2022", outDir: "dist-real", copyPublicDir: false, chunkSizeWarningLimit: 4000, rolldownOptions: { input: "real-page.html" } },
});
