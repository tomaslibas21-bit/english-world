// The game as files for the private page (briefs/page.md): the usual build of Puerto Colibrí in the new look, but
//   - every address is relative to the page, wherever it lies;
//   - names stay the same from one build to the next (no hash), so that an update only sends what really changed: a page has
//     its version in its address, nothing old stays in a browser's store;
//   - pieces of code call each other's things by their full names, for the same reason.
//     npx vite build --config tools/real/page.config.mjs --outDir ../built
Object.assign(process.env, { VITE_EDITION: "es", VITE_WORLD_STYLES: "1", VITE_DEFAULT_STYLE: "cinematic", GAME_BASE: "./",
  VITE_AUDIO_BASE: "./audio-es/" /* (said outright: then nobody looks for a voice elsewhere) */ });
const { default: game } = await import("../../vite.config.ts");
const output = { ...game.build.rolldownOptions.output, entryFileNames: "assets/[name].js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]", minifyInternalExports: false };
export default { ...game, build: { ...game.build, sourcemap: false, rolldownOptions: { ...game.build.rolldownOptions, output } }, worker: { format: "es", rolldownOptions: { output: { entryFileNames: "assets/[name].js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]" } } } };
