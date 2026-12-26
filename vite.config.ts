import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { existsSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import path from "node:path";
import { editionFromEnv, editionOverlay, learnerFromEnv } from "./tools/edition-overlay.mjs";
import { realFiles } from "./tools/real/maple/files.mjs";
import { loadingScreen } from "./tools/loading-screen.ts";
import { fleetPackAsset } from "./tools/fleet-pack-plugin.ts";
import { townCollisionAsset } from "./tools/town-collision-plugin.ts";
import { LOADING_ART as MAPLE_HARBOR } from "./src/ui/loadingArt.ts";
import { LOADING_ART as PUERTO_COLIBRI } from "./src/editions/es/ui/loadingArt.ts";
import pcSceneIndex from "./src/editions/es/generated/convfm/index.json" with { type: "json" };

// Hosting: GAME_BASE=/game/ builds the game for a sub-path of another site (e.g. https://site/game/).
// GitHub Pages builds with GAME_BASE=/<repository>/ (.github/workflows/deploy.yml, docs/HOSTING.md).
// VITE_AUDIO_BASE=https://cdn.example.com/english-world/audio/ loads the voice clips from elsewhere.
// Editions (docs/es/EDITIONS.md): VITE_EDITION=es builds the Spanish edition (Puerto Colibrí); without it, the English
// edition (Maple Harbor). The tests run both: the "en" project with the English edition, "es" with the Spanish one.
const EDITION = process.env.VITEST ? "en" : editionFromEnv();
// The learner layer (docs/es/LEARNER-LT.md): VITE_LEARNER=lt builds Puerto Colibrí for Lithuanians (Spanish Master).
const LEARNER = process.env.VITEST ? "" : learnerFromEnv();
// The loading screen (the town's logo: src/ui/loadingArt.ts, src/editions/es/ui/loadingArt.ts) is put into index.html
// here (tools/loading-screen.ts); `loading` is what a screen reader hears while it shows.
const PAGES: Record<string, { lang: string; title: string; description: string; loading: string }> = {
  es: {
    lang: "en",
    title: "Puerto Colibrí",
    loading: "Loading Puerto Colibrí",
    description: "Speak Spanish in a living town: walk around a small Mexican beach town and talk with its people.",
  },
  "es-lt": {
    lang: "lt",
    title: "Puerto Colibrí",
    loading: "Kraunama: Puerto Colibrí",
    description: "Kalbėk ispaniškai gyvame miestelyje: vaikštinėk po nedidelį Meksikos pajūrio miestelį ir kalbėkis su jo žmonėmis.",
  },
};

// Vite copies all of public, including the other town and every trial style.
function editionFiles(edition: string) {
  let out = "", styles = false, voices = "";
  return {
    name: "edition-files",
    apply: "build" as const,
    configResolved(c: { root: string; build: { outDir: string }; env: Record<string, unknown> }) {
      out = path.resolve(c.root, c.build.outDir);
      styles = c.env.VITE_WORLD_STYLES === "1";
      voices = edition === "es" ? "audio-es" : (c.env.VITE_VOICES || "v2") === "v2" ? "audio-v2" : "audio";
    },
    closeBundle() {
      const remove = (file: string) => rmSync(file, { recursive: true, force: true });
      remove(path.join(out, edition === "es" ? "scenes-es/ref" : "scenes-es"));
      if (!styles) remove(path.join(out, "real"));
      for (const dir of ["audio", "audio-v2", "audio-es"]) if (dir !== voices) remove(path.join(out, dir));
      // townSounds.ts and soundscape.ts: the Spanish room loops, pool calls and
      // Lotería takes, and the English Go Fish set. The cinema also uses ball splashes.
      const sounds = path.join(out, "sfx");
      const other = edition === "es"
        ? /^(card-shuffle|card-slide-\d+|card-flip-\d+|pair-chime|bloop|win-jingle)\.mp3$/
        : /^(birds|(?:arcade|cafe|pool)-ambience-loop|gym-music-loop|plaza-night|room-cantina|open-sea|pool-call-\w+|card-shuffle-1|(?:card-deal|loteria-bean|crowd-whoo)-\d+)\.mp3$/;
      if (existsSync(sounds)) for (const name of readdirSync(sounds)) {
        if (other.test(name)) remove(path.join(sounds, name));
      }
      if (edition !== "es") {
        remove(path.join(out, "loteria"));
        const ads = path.join(out, "ads/pictures");
        if (existsSync(ads)) for (const name of readdirSync(ads)) {
          if (name.startsWith("pc-ad-")) remove(path.join(ads, name));
        }
        // The cover, lighthouse and mailbox are shared. These stickers belong to Puerto Colibrí.
        for (const id of ["colectivo", "elotes", "hammock", "kiosco", "lancha", "palapa", "palm", "papel", "pinata", "temple"]) {
          remove(path.join(out, "photowalk", id + ".webp"));
        }
        return;
      }
      remove(path.join(out, "title"));
      const scenes = path.join(out, "scenes");
      if (existsSync(scenes)) for (const entry of readdirSync(scenes)) {
        if (entry !== "road") remove(path.join(scenes, entry));
      }
    },
  };
}

const PAGE = PAGES[LEARNER ? `${EDITION}-${LEARNER}` : EDITION];
// Only the playable IDs enter the startup bundle. The selected route pool is loaded on demand.
const pcScenes = { __PLAYABLE_SCENE_IDS__: JSON.stringify(pcSceneIndex.filter((scene) => scene.poolSize > 0).map((scene) => scene.id)) };

// Illustrated replacements and the rendered placeholders share filenames.
const posterDir = new URL("./public/ads/pictures/", import.meta.url);
const posterHash = createHash("sha256");
if (existsSync(posterDir)) for (const name of readdirSync(posterDir).filter((file) => file.endsWith(".webp")).sort()) {
  posterHash.update(name).update(readFileSync(new URL(name, posterDir)));
}
const posterVersion = JSON.stringify(posterHash.digest("hex").slice(0, 12));

export default defineConfig({
  define: {
    ...(EDITION === "es" ? pcScenes : { __PLAYABLE_SCENE_IDS__: "[]" }),
    __AD_PICTURE_VERSION__: posterVersion,
  },
  base: process.env.GAME_BASE || "/",
  plugins: [
    editionOverlay(EDITION, PAGE, LEARNER),
    loadingScreen(PAGE?.loading ?? "Kraunamas „English World“", EDITION === "es" ? PUERTO_COLIBRI : MAPLE_HARBOR),
    react(),
    editionFiles(EDITION),
    realFiles(EDITION),
    townCollisionAsset(EDITION, LEARNER),
    fleetPackAsset(EDITION, LEARNER),
  ],
  // (Maple Harbor's own shapes for the realistic look are worked out beside the page too)
  ...(EDITION === "en" ? { worker: { plugins: () => [editionOverlay(EDITION, PAGE, LEARNER)] } } : {}),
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
  test: {
    projects: [
      { extends: true, test: { name: "en", environment: "node", include: ["tests/**/*.test.ts"], exclude: ["tests/es/**", "tests/es-lt/**", "tests/context-tags.test.ts", "tests/ride-recordings.test.ts", "**/node_modules/**"] } },
      { extends: true, define: pcScenes, plugins: [editionOverlay("es", {}, "")], test: { name: "es", environment: "node", include: ["tests/es/**/*.test.ts", "tests/learner-name.test.ts", "tests/context-tags.test.ts", "tests/karaoke-{confetti,controls,echo,gap-word,mic,mode,rate,session}.test.ts", "tests/{audio-buffer,audio-diagnostics,audio-focus,on-device-speech,pictures-mode,ride-recordings}.test.ts", "tests/{barista-mode,camera-recovery,car-models,jump-more,layout,movement,street-schedule,street-world,town-notes,traffic}.test.ts", "tests/gym-{round,poses,mode}.test.ts"] } },
      { extends: true, define: pcScenes, plugins: [editionOverlay("es", {}, "lt")], test: { name: "es-lt", environment: "node", include: ["tests/es-lt/**/*.test.ts", "tests/learner-name.test.ts", "tests/context-tags.test.ts", "tests/es/ads-data.test.ts", "tests/es/{ads-board-print,ads-stand-clearance}.test.ts", "tests/karaoke-{confetti,controls,echo,gap-word,mic,mode,rate,session}.test.ts", "tests/{audio-buffer,audio-diagnostics,audio-focus,on-device-speech,pictures-mode,ride-recordings}.test.ts", "tests/es/karaoke-{source,stage}.test.ts", "tests/es/{arcade,arcade-road,barista,ceiba-cafe-render,cenote-tour,cinema,cocos,first-exterior,glow-b6-art,glow-b7-art,glow-b8-art,glow-b9-art,glow-b10-art,glow-b11-art,glow-b12-art,noticeboard,notebook,passport,phrase-game-play,play-startup,radio-scenes-ui,rides,sea-render,taxi-camera,talk-face,ticket-window-art,town-collision-cache,townhall}.test.ts", "tests/{barista-mode,camera-recovery,movement,street-schedule,street-world,town-notes}.test.ts", "tests/gym-{round,poses,mode}.test.ts"] } },
    ],
  },
} as any);
