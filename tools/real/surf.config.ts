// The surf lesson's page (real-surf.html) with Puerto Colibrí's own beach: REAL_PORT=5213 npx vite --config tools/real/surf.config.ts
import { defineConfig, mergeConfig } from "vite";
import { editionOverlay } from "../edition-overlay.mjs";
// @ts-ignore (Vite wants the ending, the type check does not)
import base from "./sample.config.ts";
export default mergeConfig(base, defineConfig({ plugins: [editionOverlay("es", {}, "en")], define: { __PLAYABLE_SCENE_IDS__: "[]", __AD_PICTURE_VERSION__: "\"\"" }, server: { watch: { ignored: ["**/public/**", "**/docs/**", "**/logs/**", "**/tests/**", "**/tools/**"] } } }));
