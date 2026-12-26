import { defineConfig } from "vite";
import sceneIndex from "./src/generated/convfm/index.json" with { type: "json" };
import react from "@vitejs/plugin-react";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loadingScreen } from "./tools/loading-screen.ts";
import { townCollisionAsset } from "./tools/town-collision-plugin.ts";
import { fleetPackAsset } from "./tools/fleet-pack-plugin.ts";
import { LOADING_ART } from "./src/ui/loadingArt.ts";

// Public posters keep their filenames. Replacing a WebP invalidates the URL on the next build.
const posterDir = new URL("./public/ads/pictures/", import.meta.url);
const posterHash = createHash("sha256");
if (existsSync(posterDir)) for (const name of readdirSync(posterDir).filter((file) => file.endsWith(".webp")).sort()) {
  posterHash.update(name).update(readFileSync(new URL(name, posterDir)));
}

// A build without the world styles (the regular game) leaves out the realistic look's files (public/real).
function lookFiles() {
  let real = "";
  return {
    name: "look-files",
    apply: "build" as const,
    configResolved(c: { root: string; build: { outDir: string }; env: Record<string, unknown> }) {
      real = c.env.VITE_WORLD_STYLES === "1" ? "" : path.join(path.resolve(c.root, c.build.outDir), "real");
    },
    closeBundle() { if (real) rmSync(real, { recursive: true, force: true }); },
  };
}

// Hosting: GAME_BASE=/game/ builds the game for a sub-path of another site (e.g. https://site/game/).
// GitHub Pages builds with GAME_BASE=/<repository>/ (.github/workflows/deploy.yml, docs/HOSTING.md).
// VITE_AUDIO_BASE=https://cdn.example.com/english-world/audio/ loads the voice clips from elsewhere.
// The loading screen (the town's logo, src/ui/loadingArt.ts) is put into index.html here: tools/loading-screen.ts.
export default defineConfig({
  // The picker reuses town metadata. Only IDs of playable pools enter the startup bundle.
  define: {
    __PLAYABLE_SCENE_IDS__: JSON.stringify(sceneIndex.filter((s) => s.poolSize > 0).map((s) => s.id)),
    __AD_PICTURE_VERSION__: JSON.stringify(posterHash.digest("hex").slice(0, 12)),
  },
  base: process.env.GAME_BASE || "/",
  plugins: [loadingScreen("Kraunamas „English World“", LOADING_ART), react(), lookFiles(), townCollisionAsset(), fleetPackAsset()],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: { port: 5188, host: true },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: "entry-shared", tags: ["$initial"] }],
        },
      },
    },
  },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
} as any);
