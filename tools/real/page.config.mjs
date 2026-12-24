// The game as files for the private page (briefs/page.md): the usual build of Puerto Colibrí in the new look, but
//   - every address is relative to the page, wherever it lies;
//   - names stay the same from one build to the next (no hash), so that an update only sends what really changed: a page has
//     its version in its address, nothing old stays in a browser's store;
//   - pieces of code call each other's things by their full names, for the same reason;
//   - fewer files (a version of a page may hold 512): the conversations and the rooms' plans, which only come when they are needed and which
//     no other code asks for in advance, travel five or six in one file.
//     npx vite build --config tools/real/page.config.mjs --outDir ../built
import fs from "node:fs";
Object.assign(process.env, { VITE_EDITION: "es", VITE_WORLD_STYLES: "1", VITE_DEFAULT_STYLE: "cinematic", GAME_BASE: "./",
  VITE_AUDIO_BASE: "./audio-es/" /* (said outright: then nobody looks for a voice elsewhere) */ });
const { default: game } = await import("../../vite.config.ts");
// conversations by the number in their names: p18-startup … x16-cocos
const FROM = "p18 p27 s31 s62 s65 s69 s73 s77 s81 s85 s89 x01".split(" "), talk = (id) => { const [, n] = /\/([psx]\d\d)[^/]*$/.exec(id); return `talks-${FROM.findLast((f) => f[0] === n[0] && f <= n) ?? FROM[0]}`; };
const rooms = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/import\("\.\/([\w-]+)"\)/g)].map((m) => m[1]), HALF = Math.ceil(rooms.length / 3);
const old = game.build.rolldownOptions.output, alone = { includeDependenciesRecursively: false, priority: 1 };
const output = { ...old, entryFileNames: "assets/[name].js", chunkFileNames: "assets/[name].js", assetFileNames: "assets/[name][extname]", minifyInternalExports: false,
  codeSplitting: { ...old.codeSplitting, groups: [...old.codeSplitting.groups.map((g) => ({ priority: 9, ...g })),
    { ...alone, debugName: "talks", test: /\/content\/situations\/[psx]\d\d[^/]*\.ts$/, name: talk },
    { ...alone, debugName: "scripts", test: /\/generated\/convfm\/[psx]\d\d[^/]*\.json$/, name: (id) => `scripts-${/\/([psx])\d\d[^/]*$/.exec(id)[1]}` },
    { ...alone, debugName: "rooms", test: /\/src\/game\/real\/rooms\/[\w-]+\.ts$/, name: (id) => { const i = rooms.indexOf(/([\w-]+)\.ts$/.exec(id)[1]); return i < 0 ? null : `rooms-${1 + Math.floor(i / HALF)}`; } }] } };
export default { ...game, build: { ...game.build, sourcemap: false, rolldownOptions: { ...game.build.rolldownOptions, output } }, worker: { format: "es", rolldownOptions: { output: { entryFileNames: ({ name, facadeModuleId: id }) => `assets/${/([\w-]+)\/[^/]*$/.exec(id ?? "")?.[1] ?? "own"}-${name}.js` /* (each is built by itself: two called worker.ts must not meet) */, chunkFileNames: "assets/worker-[name]-[hash].js", assetFileNames: "assets/[name][extname]" } } } };
