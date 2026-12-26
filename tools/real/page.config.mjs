// The game as files for the private page (briefs/page.md): the usual build of Puerto Colibrí (or, with EDITION=en, of Maple Harbor) in the new look, but
//   - every address is relative to the page, wherever it lies;
//   - names stay the same from one build to the next (no hash), so that an update only sends what really changed: a page has
//     its version in its address, nothing old stays in a browser's store;
//   - pieces of code call each other's things by their full names, for the same reason;
//   - fewer files (a version of a page may hold 512): the conversations and the rooms' plans, which only come when they are needed and which
//     no other code asks for in advance, travel five or six in one file, and so do the many small pieces.
//     [EDITION=en] npx vite build --config tools/real/page.config.mjs --outDir ../built
import fs from "node:fs"; import { EDITION, TOWN } from "./page-editions.mjs";
Object.assign(process.env, { EDITION, VITE_EDITION: EDITION, VITE_WORLD_STYLES: "1", VITE_DEFAULT_STYLE: "cinematic", GAME_BASE: "./",
  VITE_AUDIO_BASE: `./${TOWN.voices}/` /* (said outright: then nobody looks for a voice elsewhere) */, ...TOWN.site });
const { default: game } = await import("../../vite.config.ts");
// Which piece of code travels in which file (all others get a file as usual):
//   talks-*, scripts-*, rooms-1..3: conversations and rooms by their names (p18-startup … x16-cocos);
//   kit (words, states, helpers of the games), panels (the small games' panels with their style sheets), look (what the new look's parts share),
//   furniture (its rooms'): the many small pieces. And first: what the title page needs besides the start, so that it waits for nothing else.
// Who needs whom is read from the code itself, once all of it is known. A small piece only joins when everything it needs comes with the start, with a
// group made before, or with the group itself: so two files never wait for each other. At last, what only one group needs joins it.
const FROM = "p18 p27 s31 s62 s65 s69 s73 s77 s81 s85 s89 x01 x05".split(" "), rooms = [...fs.readFileSync("src/game/real/rooms/index.ts", "utf8").matchAll(/import\("\.\/([\w-]+)"\)/g)].map((m) => m[1]), file = new Map();
const named = (id) => { let m = /\/content\/situations\/([psx]\d\d)/.exec(id)?.[1]; if (m) return `talks-${FROM.findLast((f) => f[0] === m[0] && f <= m) ?? FROM[0]}`; m = /\/generated\/convfm\/([psx])\d\d[^/]*\.json$/.exec(id); if (m) return `scripts-${m[1]}`; const i = rooms.indexOf(/\/src\/(?:editions\/en\/)?game\/real\/rooms\/([\w-]+)\.ts$/.exec(id)?.[1]); return i < 0 ? null : `rooms-${1 + Math.floor(i / Math.ceil(rooms.length / 3))}`; };
const OWN = "/src/(editions/en/)?game/real/" /* (Maple Harbor has its own version of some of the look's files) */, real = (id) => new RegExp(OWN).test(id), room = (id) => new RegExp(OWN + "(rooms/|maple/r)").test(id), ui = (id) => /\/src\/(editions\/es\/)?ui\//.test(id);
const plan = { name: "which-piece-in-which-file", buildEnd() {
  const info = (id) => this.getModuleInfo(id), all = [...this.getModuleIds()], known = new Map(), needs = (id) => { let l = known.get(id); if (!l) { l = new Set(); const todo = [id]; while (todo.length) { const q = todo.pop(); if (!l.has(q)) { l.add(q); todo.push(...(info(q)?.importedIds ?? [])); } } known.set(id, l); } return l; };
  const start = new Set(all.filter((id) => info(id)?.isEntry).flatMap((id) => [...needs(id)])), look = needs(all.find((id) => new RegExp(OWN + "cinematic.ts$").test(id))), used = new Map(); for (const id of all) if (info(id)?.dynamicImporters.length) for (const q of needs(id)) used.set(q, (used.get(q) ?? 0) + 1);
  file.clear(); for (const id of all) if (!start.has(id) && named(id)) file.set(id, named(id)); const taken = new Set(file.keys()), shared = (id) => used.get(id) > 1 && !info(id).dynamicImporters.length && !id.includes("/generated/") && (info(id).code ?? "").length < 40e3, withLook = (q) => look.has(q);
  const first = all.find((id) => new RegExp(OWN + "ui/title.ts$").test(id)); if (first) for (const id of needs(first)) if (id !== first && !start.has(id)) file.set(id, "first"); // (what the title page shows at once: nothing large may come in with it)
  const make = (name, is, there = () => false) => { const l = new Set(all.filter((id) => !start.has(id) && !file.has(id) && is(id))); for (let n = -1; n !== l.size; ) { n = l.size; for (const id of l) for (const q of needs(id)) if (!l.has(q) && !start.has(q) && (taken.has(q) || !file.has(q)) && !there(q)) { l.delete(id); break; } } for (const id of l) file.set(id, name); };
  make("kit", (id) => /\/src\/|\/BufferGeometryUtils/.test(id) && !real(id) && !ui(id) && shared(id)); make("panels", ui);
  make("look", (id) => real(id) && !room(id) && !look.has(id) && shared(id), withLook); make("furniture", (id) => room(id) && !look.has(id), withLook);
  for (let more = true; more; ) { more = false; for (const id of all) { if (start.has(id) || file.has(id) || info(id)?.dynamicImporters.length || !info(id)?.importers.length) continue; const by = new Set(info(id).importers.map((q) => file.get(q))); if (by.size === 1 && !by.has(undefined)) { file.set(id, [...by][0]); more = true; } } }
} };

const old = game.build.rolldownOptions.output, output = { ...old, entryFileNames: "assets/[name].js", chunkFileNames: ({ name, facadeModuleId: id }) => `assets/${/^(mode|scene)$/.test(name) && id ? `${/([\w-]+)\/[^/]*$/.exec(id)[1]}-` : ""}${name}.js` /* (there are several of these; numbers would move on with every new one) */, assetFileNames: "assets/[name][extname]", minifyInternalExports: false,
  codeSplitting: { ...old.codeSplitting, groups: [...old.codeSplitting.groups.map((g) => ({ priority: 9, ...g })), { includeDependenciesRecursively: false, priority: 1, debugName: "plan", name: (id) => file.get(id) ?? null }] } };
// (reports of mistakes go to the course's own server, which a page can't reach: the strip that asks for them stays away. Where the edition names their address, that goes;
// the live game has it in the strip itself, so there the strip is an empty one)
const noReports = { name: "no-reports", enforce: "pre", transform: (t, id) => (/\/src\/edition\.ts$/.test(id) && /reports: "/.test(t) ? t.replace(/reports: "[^"]*"/, "reports: null") : /\/src\/ui\/ReportProblem\.tsx$/.test(id) && /_game_reports|state\/reports/.test(t) ? "export const ReportProblem = () => null;" : null) };
// (what has arrived is counted in here, and whatever stands still is given up; the bytes of a pack are counted by the page's helper, which has to reach it: page-shim.js)
// (the words one drives and sails through are those that have a recording of their own. No recorded voice comes along, the device says every word: without this there would be none, and both games would only tell one to go and talk first)
const words = { name: "words-without-recordings", transform: (t, id) => (/\/game\/road\/run\.ts$/.test(id) ? t.replace("audio.hasClip(...clip)", "true") : null) };
const line = { name: "bytes-of-packs", transform: (t, id) => (/\/src\/game\/real\/line\.ts$/.test(id) ? `${t}\nglobalThis.__arrived = arrived;` : null) };
export default { ...game, plugins: [...game.plugins, noReports, line, words, plan], build: { ...game.build, sourcemap: false, rolldownOptions: { ...game.build.rolldownOptions, output } }, worker: { ...game.worker /* (Maple Harbor's own shapes are made in there, too) */, format: "es", rolldownOptions: { output: { entryFileNames: ({ name, facadeModuleId: id }) => `assets/${/([\w-]+)\/[^/]*$/.exec(id ?? "")?.[1] ?? "own"}-${name}.js` /* (each is built by itself: two called worker.ts must not meet) */, chunkFileNames: "assets/worker-[name]-[hash].js", assetFileNames: "assets/[name][extname]" } } } };
