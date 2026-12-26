// Run the driving checks with the game's build flags and edition-specific streets, without a browser.
// VITE_EDITION=es node tools/real/wheels_check.mjs car_exits (also en)
import { createServer } from "vite";
import { editionOverlay } from "../edition-overlay.mjs";
const server = await createServer({ configFile: false, plugins: [editionOverlay()], resolve: { alias: { "@": process.cwd() + "/src" } },
  server: { middlewareMode: true, ws: false, hmr: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] } });
try { await server.ssrLoadModule("/tools/real/" + process.argv[2] + ".ts"); } finally { await server.close(); }
