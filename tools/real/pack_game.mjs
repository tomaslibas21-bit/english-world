// Makes a folder ready for the private page out of the built game (briefs/page.md):
//     node tools/real/pack_game.mjs BUILT OUT [--sent=LIST.json]
// BUILT comes from `npx vite build --config tools/real/page.config.mjs --outDir BUILT`. Small files go into packs (x/*.json), what the start needs
// and the host serves by itself stays as it is, what the game never asks for is left out. OUT.json lists every file with its
// size and hash; with --sent (the list of what the page has now: page-sent.json) it says which files have to be sent and which to be removed.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto";
const [BUILT, OUT, ...flags] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname), MB = 1e6;
if (!BUILT || !OUT) { console.log("node tools/real/pack_game.mjs BUILT OUT [--sent=LIST.json]"); process.exit(1); }

// Where each file goes. The first rule that fits counts: null: left out; "": stays a file of its own; else the pack's name.
// A pack over its size is split (name-2, name-3 ...). Only what is needed at the same time belongs into one.
const FIRST = new Set(["cast", "marks", "lines", ...JSON.parse(fs.readFileSync(path.join(here, "../../src/game/real/rooms/plans.json"), "utf8")).airport.npcs.map((n) => n.npc)]); // (what all faces share, and who is in the airport)
const fresh = new Set(), tier = (p) => (/-s\.\w+$/.test(p) ? "phone" : "pc"), RULES = [
  // never asked for: sources, texts beside the fonts, an older kind of the same fonts, letters nobody writes here (Greek ones stand in the sound signs, which have a font of their own), the other town's title pictures, the phrases for Lithuanians, the list of the recorded voices
  [/\.(ts|map|txt|woff)$|^(brand|title)\/|-(cyrillic|cyrillic-ext|greek-ext)-.*\.woff2$|(garamond|nunito)-(greek|vietnamese)-.*\.woff2$|^assets\/phrase-game\.pc-lt\.js$|^audio-es\/phrase-clip-index\.json$/, null],
  // what a style sheet, the title page or the first minute asks for, and what the host serves as it is
  [/^scenes-es\/s63-party\/welcome\.webp$|^loteria\/back\.webp$|^scenes\/|^real\/veil\/|^real\/(light-|clouds|field|skin|man-skin|woman-skin)[^/]*\.webp$/, ""],
  [/^assets\/pc-.*\.bin$/, "town"],
  [/\.(html|js|css|woff2|json|svg)$/, ""],
  // the pictures of the talks, situation by situation
  [/^scenes-es\/([^/]+)\//, (m) => `scenes/${m[1]}`, 1.5 * MB],
  // the new look
  [/^real\/rooms\/[^/]*-in\.webp$/, ""] /* (the view through a window: one at a time, as one walks past) */, [/^real\/rooms\/[^/]*-in-s\.webp$/, "real/windows-phone"], [/^real\/rooms\/[^/]*-f\.webp$/, "real/rooms-air"],
  [/^real\/rooms\/(.+?)(-(front|back|left|right))?(-s)?\.webp$/, (m) => `rooms/${m[1]}-${tier(m.input)}`, 3 * MB],
  [/^real\/cars\//, (m) => `real/cars-${tier(m.input)}`, 4 * MB],
  [/^real\/cast\/hands-man\./, "real/cast"] /* (the officer's at the airport) */, [/^real\/cast\/(hands|cloth)-|^real\/cast\/\w+-locks(-s)?\.webp$/, ""] /* (large pictures, each asked for by itself: a pack would only make them a third larger) */, [/^real\/cast\/(\w+)-(wear|hair|face|zone|ear|light)[^/]*$/, (m) => `people/${m[1]}`, 2 * MB], [/^real\/cast\/(skin|skin-m|relief)(-s)?\.webp$/, (m) => `real/faces-${tier(m.input)}`], [/^real\/cast\/(\w+)\./, (m) => (FIRST.has(m[1]) ? "real/cast" : "real/people"), 2.5 * MB], [/^real\/folk\/(?:face-)?([a-z_]+?)(-up|-sit)?(-s)?\.(bin|webp)$/, (m) => `people/folk-${m[1]}-${tier(m.input)}`],
  [/^real\/grotto-(light-)?(\d)(-s)?\.\w+$/, (m) => `real/grotto-${m[2]}-${tier(m.input)}`, 3 * MB], [/^real\/grotto/, "real/grotto"],
  [/^real\/west-(cenote|rock|ruins)(-s)?\./, (m) => `real/west-${tier(m.input)}`, 3 * MB],
  [/^real\/places\//, "real/places"], [/^real\/desert/, (m) => `real/desert-${tier(m.input)}`, 3 * MB], [/^real\/surf/, "real/surf", 3 * MB],
  [/^real\/folk(-(far|skin|marks))?(-s)?\.\w+$/, "real/folk"] /* (what all townspeople share) */, [/^real\/swim-/, "real/swim"], [/^real\/hero-(man|woman)/, (m) => `real/hero-${m[1]}`], [/^real\/([^/]+)\.bin$/, (m) => `real/${m[1]}`], [/^real\/[^/]+\.webp$/, ""],
  // sounds: the long ones by themselves, the short ones with those of the same place
  [/^sfx\/(road|sea)\//, (m) => `sounds/${m[1]}`], [/^audio-es\/bundled\//, "sounds/songs"],
  [/^sfx\/(pool|cue|chalk)/, "sounds/pool"], [/^sfx\/(card|loteria|bean|shutter|photo|paper|book)/, "sounds/cards"], [/^sfx\/(espresso|milk|cup|lid|pastry|steam|register|glass|bloop)/, "sounds/cafe"], [/^sfx\/(mat|effort|crowd|karaoke|cinema|applause)/, "sounds/gym"],
  [/^sfx\/(surf|wave|buoy|boat|bow|ball|underwater|water|wade|gull|seagull)/, "sounds/sea"], [/^sfx\/(arcade|gag|right|wrong|win|score|pair|sparkle|glyph|stone|gate)/, "sounds/games"], [/^sfx\//, "sounds/town"],
  [/^loteria\//, "loteria", 1.5 * MB], [/^photowalk\//, "photowalk"], [/^models\//, "models"], [/^ads\//, "ads", 1.2 * MB],
  // what is new since these rules were written: one pack for each folder and kind of device (look whether that suits it: is it asked for with fetch or as a picture? all of it at once?)
  [/^(.*?)\/?[^/]+$/, (m) => { fresh.add(m[1] || "."); return `new/${(m[1] || "top").replace(/\//g, "-")}-${tier(m.input)}`; }, 1.5 * MB],
];
// What comes down while the title page is still being filled in: first what the flight waits for (from a list of requests with this list emptied: what is asked for before it begins),
// and when that is here, `then`: what the airport and the first talk need. `who`: their own figure, as soon as it is known which. (The game asks for all of it by itself, later. Last measured on 25 December at 22:58.)
const START = {
  code: "Game cinematic veil shore characters world ads-pc carModelLoader GLTFLoader talks-s65 life animals airs wheels chase mode4 mode5 wheel-kit".split(" "), // (and whatever these import)
  both: ["assets/pc-fleet.bin", "real/places/airport.webp", "assets/cast-worker.js", "assets/game-town-collision.worker.js", "real/rigo.bin", "real/folk.bin", "real/field.webp", "real/field-side.webp", "sfx/birds.mp3", ..."script hand tall next".split(" ").map((n) => `real/fonts/${n}.woff2`)],
  pc: ["real/shaders.bin" /* (the graphics card's programs, made behind the title page: shaders/prewarm.ts) */, "real/veil/sea.webp", "real/cars/bus.bin", "real/clouds.webp", ..."west south centre east beach".split(" ").map((n) => `real/light-${n}.webp`), "real/skin.webp", "real/skin-h.webp", "real/veil/square.webp", "real/life.bin"],
  phone: ["real/shaders-s.bin", "real/veil/sea-s.webp", "real/cars/bus-s.bin", "real/clouds-s.webp", ..."west south centre east beach".split(" ").map((n) => `real/light-${n}-s.webp`), "real/skin-s.webp", "real/skin-h-s.webp", "real/veil/square-s.webp", "real/life-s.bin"],
  who: { m: ["real/hero-man.bin"], f: ["real/hero-woman.bin"] },
  then: { code: "rooms-1 cast talks-s62 talks-s69 places".split(" "), both: ["real/cast/cast.bin", "real/cast/diaz-face.webp", "assets/sound-worker.js", "real/rooms/airport-f.webp"], pc: ["real/rooms/airport.webp", "real/cast/skin.webp", "real/photos.webp"], phone: ["real/rooms/airport-s.webp", "real/cast/skin-s.webp", "real/photos-s.webp"] },
};

const all = []; (function walk(d) { for (const e of fs.readdirSync(path.join(BUILT, d), { withFileTypes: true })) { const p = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) walk(p); else if (!e.name.startsWith(".")) all.push(p); } })(""); all.sort();
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
/** The ads without what only their makers need: the notes on each and the orders for pictures still to be made. */
const ads = (b) => { const t = b.toString("utf8"), m = /JSON\.parse\((`[\s\S]*`)\)/.exec(t); if (!m) throw new Error("the ads have another form now: look at ads() in pack_game.mjs"); let n = 0; const l = JSON.parse(new Function(`return ${m[1]}`)()); for (const a of l) { if ("notes" in a) { delete a.notes; n++; } if (a.picture) delete a.picture.prompt; } console.log(n, "notes on the ads left out"); return t.replace(m[1], () => JSON.stringify(JSON.stringify(l))); };
const put = (p, data) => { fs.mkdirSync(path.dirname(path.join(OUT, p)), { recursive: true }); fs.writeFileSync(path.join(OUT, p), data); }, read = (p) => fs.readFileSync(path.join(BUILT, p));
const packs = new Map(), left = []; let single = 0;
for (const p of all) {
  const rule = RULES.find(([re]) => re.test(p));
  let to = rule[1]; if (typeof to === "function") to = to(rule[0].exec(p)); const size = fs.statSync(path.join(BUILT, p)).size;
  if (to === null) { left.push(p); continue; }
  if (to && /\.mp3$/.test(p) && size > 60e3) to = ""; // (long sounds: the host serves them as they are)
  if (!to) { single++; if (p !== "index.html") put(p, /^audio-es\/(manifest|repair-versions)\.json$/.test(p) ? "{}\n" /* (no recorded voice comes along: the game uses the device's own) */ : /^assets\/ads-pc[^/]*\.js$/.test(p) ? ads(read(p)) : read(p)); continue; }
  const max = rule[2] ?? 6 * MB; let n = 1, name = to; for (;;) { const q = packs.get(name); if (!q || (q.size + size <= max && q.files.length < 60)) break; name = `${to}-${++n}`; }
  const q = packs.get(name) ?? { size: 0, files: [] }; q.size += size; q.files.push(p); packs.set(name, q);
}
if (fs.existsSync(path.join(OUT, "loteria/back.webp"))) put("assets/loteria/back.webp", read("loteria/back.webp")); // (a relative address inside a CSS variable counts from the style sheet)
const index = {};
for (const [name, q] of packs) {
  put(`x/${name}.json`, "{\n" + q.files.map((p) => `${JSON.stringify(p)}: "${read(p).toString("base64")}"`).join(",\n") + "\n}\n");
  const by = (index[name] = {}); for (const p of q.files) { const i = p.lastIndexOf("/") + 1, d = p.slice(0, i); by[d] = by[d] ? `${by[d]} ${p.slice(i)}` : p.slice(i); }
}

// index.html: its own title, what the page is, and the helper before everything else
const have = new Set(all), pieces = new Set(["assets/index.js"]);
const there = (l) => l.filter((p) => { if (!have.has(p)) console.log("START names a file that isn't there:", p); return have.has(p); }), each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, l]) => [k, f(l)]));
const listed = ({ code, then, who, ...ahead }) => {
  const todo = code.map((n) => `assets/${n}.js`), mine = []; while (todo.length) { const p = todo.shift(); if (pieces.has(p)) continue; pieces.add(p); mine.push(p); if (have.has(p)) for (const m of read(p).toString("utf8").matchAll(/(?:from|import) ?"\.\/([\w.-]+\.js)"/g)) todo.push(`assets/${m[1]}`); }
  return { ...each({ ...ahead, both: [...ahead.both, ...mine] }, there), ...(who ? { who: each(who, there) } : {}), ...(then ? { then: listed(then) } : {}) };
}, start = listed(START);
const shim = fs.readFileSync(path.join(here, "page-shim.js"), "utf8").replace("/*PACKS*/{}", () => "{\n" + Object.entries(index).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n  }").replace("/*START*/{}", () => JSON.stringify(start)); if (/<\/script/i.test(shim)) throw new Error("the helper would end its own tag");
const about = "Puerto Colibrí is a game for learning Spanish: a small Mexican beach town in warm afternoon light that one walks through as in an open-world adventure game. One lands at the airport, talks with officers, café owners and neighbours in Spanish, and does errands for them. There are small games too: billiards, a shift as a barista, surfing. This page shows the town in its new, realistic look.";
let html = read("index.html").toString("utf8"); const change = (a, b) => { if (!html.match(a)) throw new Error(`index.html has no ${a}`); html = html.replace(a, b); };
change(/<title>[^<]*<\/title>/, () => ""); change(/<meta name="description"[^>]*>\s*/, () => ""); change(/<meta charset="UTF-8" \/>/i, () => `<meta charset="UTF-8" />\n    <title>Puerto Colibrí, new look</title>\n    <meta name="claude:search" content="${about}" />\n    <script>\n${shim}</script>`);
put("index.html", html);

// the list, and what has changed since the last time
const files = {}; let bytes = 0; (function walk(d) { for (const e of fs.readdirSync(path.join(OUT, d), { withFileTypes: true })) { const p = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) walk(p); else { const b = fs.readFileSync(path.join(OUT, p)); bytes += b.length; files[p] = [b.length, crypto.createHash("sha256").update(b).digest("hex").slice(0, 16)]; } } })("");
fs.writeFileSync(`${OUT.replace(/\/$/, "")}.json`, "{\n" + Object.keys(files).sort().map((p) => `${JSON.stringify(p)}: ${JSON.stringify(files[p])}`).join(",\n") + "\n}\n");
const n = Object.keys(files).length; if (n > 500) console.log(`CAREFUL: ${n} files; a version of a page may hold 512`); const big = Object.entries(files).sort((a, b) => b[1][0] - a[1][0]).slice(0, 5).map(([p, [s]]) => `${p} ${(s / MB).toFixed(1)}`).join(", ");
console.log(`${all.length} files of the game: ${packs.size} packs with ${[...packs.values()].reduce((a, q) => a + q.files.length, 0)}, ${single} as they are, ${left.length} left out. The page: ${n} files, ${(bytes / MB).toFixed(1)} MB; the biggest: ${big} MB`);
if (fresh.size) console.log("new folders without a rule of their own:", [...fresh].join(", "));
const sent = flags.find((f) => f.startsWith("--sent="))?.slice(7);
if (sent) {
  // (one call of publish_files takes 256 files, those to be removed included, and 64 MiB; a version of the page never holds more than 512. The page itself and all code go first.)
  const old = fs.existsSync(sent) ? JSON.parse(fs.readFileSync(sent, "utf8")) : {}, gone = Object.keys(old).filter((p) => !files[p]).sort(), rank = (p) => (p === "index.html" ? 0 : p.startsWith("assets/") ? 1 : 2), send = Object.keys(files).filter((p) => old[p]?.[1] !== files[p][1]).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
  const calls = [[]]; let size = 0; for (const p of send) { if (calls.at(-1).length + (calls.length === 1 ? gone.length : 0) >= 256 || size + files[p][0] > 66.4 * MB) { calls.push([]); size = 0; } calls.at(-1).push(p); size += files[p][0]; }
  console.log(`to send: ${send.length} files, ${(send.reduce((a, p) => a + files[p][0], 0) / MB).toFixed(1)} MB in ${calls.length} call(s); to remove: ${gone.length ? gone.join(" ") : "none"}`); calls.forEach((c, i) => console.log(`call ${i + 1}: ${c.join(" ")}`));
}
