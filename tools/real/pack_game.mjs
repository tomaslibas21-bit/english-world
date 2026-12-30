// Makes a folder ready for the private page out of the built game (briefs/page.md):
//     [EDITION=en] node tools/real/pack_game.mjs BUILT OUT [--sent=LIST.json] [--films=FILMS.json] [--voices=FOLDER]
// BUILT comes from `npx vite build --config tools/real/page.config.mjs --outDir BUILT`. Small files go into packs (x/*.json, x/*.webp), what the start needs
// and the host serves by itself stays as it is, what the game never asks for is left out. OUT.json lists every file with its
// size and hash; with --sent (the list of what the page has now: page-sent.json) it says which files have to be sent and which to be removed.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { EDITION, TOWN } from "./page-editions.mjs";
const [BUILT, OUT, ...flags] = process.argv.slice(2), here = path.dirname(new URL(import.meta.url).pathname), MB = 1e6;
if (!BUILT || !OUT) { console.log("[EDITION=en] node tools/real/pack_game.mjs BUILT OUT [--sent=LIST.json] [--films=FILMS.json] [--voices=FOLDER]"); process.exit(1); }
if (!fs.existsSync(path.join(BUILT, TOWN.mark))) { console.log(`${BUILT} has no ${TOWN.mark}: it isn't a build of ${TOWN.title.split(",")[0]} (EDITION=${EDITION})`); process.exit(1); }

// The talks as film (off unless the game was built with TALK=film, page.config.mjs): their clips don't fit beside the game in one page, so they lie in the store the host keeps for a page's films, and so does the
// film of the first flight. FILMS.json (page-films.mjs) says where each one lies ("real/talk/diaz-hear.mp4": "/_blob/…"); the sheets that go with the clips travel in packs. Without it nothing of the talks comes along.
const filmed = flags.find((f) => f.startsWith("--films="))?.slice(8), FILMS = filmed ? JSON.parse(fs.readFileSync(filmed, "utf8")) : {};
// The recorded voices lie there, too (page-voices.mjs; the game built with VOICES=1): FOLDER has their list, their sizes and the long files' addresses.
const spoken = flags.find((f) => f.startsWith("--voices="))?.slice(9), VOICES = spoken ? { of: TOWN.voices, at: JSON.parse(fs.readFileSync(path.join(spoken, "voices.json"), "utf8")).map((v) => { if (!v.at) throw new Error(`${v.name} has no address yet (page-voices.mjs)`); return [v.at, v.first]; }) } : null;

// Where each file goes. The first rule that fits counts: null: left out; "": stays a file of its own; else the pack's name.
// A pack over its size is split (name-2, name-3 ...). Only what is needed at the same time belongs into one.
const FIRST = new Set(["cast", "marks", "lines", ...JSON.parse(fs.readFileSync(path.join(here, "../../src/game/real/rooms/plans.json"), "utf8")).airport.npcs.map((n) => n.npc)]); // (what all faces share, and who is in the airport)
// who is in the same room comes down together, and so do those in the street who are made as finely as the ones in rooms (town/neighbours.ts)
const ROOM = Object.fromEntries([...Object.entries(JSON.parse(fs.readFileSync(path.join(here, "../../src/game/real/rooms/plans.json"), "utf8"))).filter(([r, p]) => r !== "airport" && p.npcs?.length > 1).flatMap(([r, p]) => p.npcs.map((n) => [n.npc, r])), ...["lucy", "sophie", "mrs_lee", "queta", "renata", "surf", "frank", "custodio", "hana", "earl"].map((n) => [n, "street"])]), near = (n) => ROOM[n.replace(/^mh_/, "")] ?? n; // (mh_…: Maple Harbor's own people by the same names)
const FOLK = /^real\/folk\/(?:face-)?([a-z_]+?)(-up|-sit)?(-s)?\.(bin|webp)$/; let names; const townsfolk = () => (names ??= [...new Set(all.map((p) => FOLK.exec(p)?.[1]).filter(Boolean))].sort());
const fresh = new Set(), tier = (p) => (/-s\.\w+$/.test(p) ? "phone" : "pc"), RULES = [
  // never asked for: sources, texts beside the fonts, an older kind of the same fonts, letters nobody writes here (Greek ones stand in the sound signs, which have a font of their own), and what only the other town has
  [/\.(ts|map|txt|woff)$|^brand\/|-(cyrillic|cyrillic-ext|greek-ext)-.*\.woff2$|(garamond|nunito)-(greek|vietnamese)-.*\.woff2$/, null], [TOWN.leave, null], [new RegExp(`^(?!${TOWN.voices}/bundled/)audio(-\\w+)?/`), null] /* (no recorded voice comes along, see below; only the few clips that belong to this town's game itself) */,
  // what a style sheet, the title page or the first minute asks for, and what the host serves as it is
  [/^scenes-es\/s63-party\/welcome\.webp$|^title\/|^(loteria|gofish)\/back\.webp$|^scenes\/road\/|^real\/veil\/|^real\/(light-|clouds|field|skin|man-skin|woman-skin)[^/]*\.webp$/, ""],
  [/^assets\/(pc|mh)-.*\.bin$/, "town"],
  [/^real\/talk\/(\w+)\.json$/, (m) => (`real/talk/${m[1]}-hear.mp4` in FILMS ? "talk/sheets" : null), 2 * MB] /* (about twenty people to a pack) */, [/^real\/talk\//, null], [/^real\/.+\.(mp4|webm)$/, (m) => (m.input in FILMS ? null : "real/flight"), 40 * MB] /* (the first flight as a film: asked for with fetch, all of it at once) */,
  [/\.(html|js|css|woff2|json|svg)$/, ""],
  // the pictures of the talks, situation by situation
  [new RegExp(`^${TOWN.scenes}/([^/]+)/`), (m) => `scenes/${m[1]}`, 1.5 * MB],
  // the new look
  [/^real\/rooms\/[^/]*-in\.webp$/, ""] /* (the view through a window: one at a time, as one walks past) */, [/^real\/rooms\/[^/]*-in-s\.webp$/, "real/windows-phone"], [/^real\/rooms\/[^/]*-f\.webp$/, "real/rooms-air"],
  [/^real\/rooms\/(.+?)(-(front|back|left|right))?(-s)?\.webp$/, (m) => `rooms/${m[1]}-${tier(m.input)}`, 3 * MB],
  [/^real\/cars\//, (m) => `real/cars-${tier(m.input)}`, 4 * MB],
  [/^real\/cast\/hands-man\./, "real/cast"] /* (the officer's at the airport) */, [/^real\/cast\/(?:mh_)?(brooks|kate|emily|lucy|renata|sophie)-locks\.webp$/, (m) => `people/${near(m[1])}-locks`] /* (three and three: one by one there were more files than a page may hold) */, [/^real\/cast\/(hands|cloth)-|^real\/cast\/\w+-locks\.webp$/, ""] /* (large pictures, each asked for by itself: a pack would only make them a third larger) */, [/^real\/cast\/(\w+)-(wear|hair|face|zone|ear|light|sewn|worn|locks)[^/]*$/, (m) => `people/${near(m[1])}`, 2 * MB], [/^real\/cast\/(skin|skin-m|relief)(-s)?\.webp$/, (m) => `real/faces-${tier(m.input)}`], [/^real\/cast\/(\w+)\./, (m) => (FIRST.has(m[1].replace(/^mh_/, "")) ? "real/cast" : "real/people"), 2.5 * MB], [FOLK, (m) => `people/folk-${tier(m.input)}-${Math.floor(townsfolk().indexOf(m[1]) / 4)}`] /* (four together: they all come within the first minute in town) */,
  [/^real\/grotto-(light-)?(\d)(-s)?\.\w+$/, (m) => `real/grotto-${m[2]}-${tier(m.input)}`, 3 * MB], [/^real\/grotto/, "real/grotto"],
  [/^real\/west-(cenote|rock|ruins)(-s)?\./, (m) => `real/west-${tier(m.input)}`, 3 * MB],
  [/^real\/places\//, "real/places"], [/^real\/desert/, (m) => `real/desert-${tier(m.input)}`, 3 * MB], [/^real\/surf/, "real/surf", 3 * MB],
  [/^real\/folk(-(far|skin|marks))?(-s)?\.\w+$/, "real/folk"] /* (what all townspeople share) */, [/^real\/swim-/, "real/swim"], [/^real\/hero-(man|woman)/, (m) => `real/hero-${m[1]}`], [/^real\/([^/]+)\.bin$/, (m) => `real/${m[1]}`], [/^real\/[^/]+\.webp$/, ""],
  // sounds: the long ones by themselves, the short ones with those of the same place
  [/^sfx\/(road|sea)\//, (m) => `sounds/${m[1]}`], [/^audio-\w+\/bundled\//, "sounds/songs"],
  [/^sfx\/(pool|cue|chalk)/, "sounds/pool"], [/^sfx\/(card|loteria|bean|shutter|photo|paper|book)/, "sounds/cards"], [/^sfx\/(espresso|milk|cup|lid|pastry|steam|register|glass|bloop)/, "sounds/cafe"], [/^sfx\/(mat|effort|crowd|karaoke|cinema|applause)/, "sounds/gym"],
  [/^sfx\/(surf|wave|buoy|boat|bow|ball|underwater|water|wade|gull|seagull)/, "sounds/sea"], [/^sfx\/(arcade|gag|right|wrong|win|score|pair|sparkle|glyph|stone|gate)/, "sounds/games"], [/^sfx\//, "sounds/town"],
  [/^loteria\//, "loteria", 1.5 * MB], [/^gofish\//, "gofish"], [/^photowalk\//, "photowalk"], [/^models\//, "models"], [/^ads\//, "ads", 1.2 * MB],
  // what is new since these rules were written: one pack for each folder and kind of device (look whether that suits it: is it asked for with fetch or as a picture? all of it at once?)
  [/^(.*?)\/?[^/]+$/, (m) => { fresh.add(m[1] || "."); return `new/${(m[1] || "top").replace(/\//g, "-")}-${tier(m.input)}`; }, 1.5 * MB],
];
// What comes down while the title page is still being filled in: TOWN.start (page-editions.mjs). First what the flight waits for (from a list of requests with this list emptied: what is asked for before it
// begins), and when that is here, `then`: what the airport and the first talk need. `who`: their own figure, as soon as it is known which. (The game asks for all of it by itself, later.)
const START = TOWN.start;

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
  if (!to) { single++; if (p !== "index.html") put(p, /^assets\/ads-(pc|mh)[^/]*\.js$/.test(p) ? ads(read(p)) : read(p)); continue; }
  const max = rule[2] ?? 6 * MB; let n = 1, name = to; for (;;) { const q = packs.get(name); if (!q || (q.size + size <= max && q.files.length < 60)) break; name = `${to}-${++n}`; }
  const q = packs.get(name) ?? { size: 0, files: [] }; q.size += size; q.files.push(p); packs.set(name, q);
}
for (const n of ["manifest", "repair-versions"]) put(`${TOWN.voices}/${n}.json`, spoken ? fs.readFileSync(path.join(spoken, `${n}.json`)) : "{}\n"); // (the lists of the recorded voices. Empty ones without --voices: the game uses the device's own voice then, and asks nobody for a recording)
for (const p of ["loteria/back.webp", "gofish/back.webp"]) if (fs.existsSync(path.join(OUT, p))) put(`assets/${p}`, read(p)); // (a relative address inside a CSS variable counts from the style sheet)
// A pack of pictures only travels as one WebP file whose frames are those pictures, none of them encoded anew: page-shim.js takes them out again byte for byte. (As text they would be a third
// larger, and a version of a page may hold 256 MiB: Puerto Colibrí came to 283 on 26 December.) A picture with more in its file than the picture itself (see-through ones) stays in a pack of text.
const plain = (b) => b.toString("latin1", 0, 4) === "RIFF" && b.readUInt32LE(4) === b.length - 8 && /^VP8[ L]$/.test(b.toString("latin1", 12, 16)) && b.readUInt32LE(16) + (b.readUInt32LE(16) & 1) === b.length - 20;
const sides = (b) => { if (b[15] === 0x20) return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff]; const n = b.readUInt32LE(21); return [(n & 0x3fff) + 1, ((n >> 14) & 0x3fff) + 1]; };
const strip = (list) => {
  const few = (n, k) => Buffer.from(Array.from({ length: k }, (_, i) => (n >>> (8 * i)) & 255)), chunk = (id, ...parts) => { const d = Buffer.concat(parts); return Buffer.concat([Buffer.from(id), few(d.length, 4), d, Buffer.alloc(d.length & 1)]); };
  const size = list.map(sides), most = (k) => few(Math.max(...size.map((s) => s[k])) - 1, 3), clear = list.some((b) => b[15] !== 0x20) ? 0x10 : 0;
  const body = Buffer.concat([Buffer.from("WEBP"), chunk("VP8X", few(clear | 2, 4), most(0), most(1)), chunk("ANIM", Buffer.alloc(6)), ...list.map((b, i) => chunk("ANMF", Buffer.alloc(6), few(size[i][0] - 1, 3), few(size[i][1] - 1, 3), few(1000, 3), few(2, 1), b.subarray(12)))]);
  return Buffer.concat([Buffer.from("RIFF"), few(body.length, 4), body]);
};
const index = {}; if (spoken) { index.voices = { [`${TOWN.voices}/`]: "sizes.bin" }; put("x/voices.json", `{\n"${TOWN.voices}/sizes.bin": "${fs.readFileSync(path.join(spoken, "sizes.bin")).toString("base64")}"\n}\n`); }
for (const [name, q] of packs) {
  const by = {}; for (const p of q.files) { const i = p.lastIndexOf("/") + 1, d = p.slice(0, i); by[d] = by[d] ? `${by[d]} ${p.slice(i)}` : p.slice(i); }
  const order = Object.entries(by).flatMap(([d, l]) => l.split(" ").map((n) => d + n)), pictures = TOWN.strips && order.length > 1 && order.every((p) => p.endsWith(".webp")) ? order.map(read) : null;
  if (pictures?.every(plain)) { index[`${name}.webp`] = by; put(`x/${name}.webp`, strip(pictures)); continue; }
  index[name] = by; put(`x/${name}.json`, "{\n" + q.files.map((p) => `${JSON.stringify(p)}: "${read(p).toString("base64")}"`).join(",\n") + "\n}\n");
}

// index.html: its own title, what the page is, and the helper before everything else
const have = new Set(all), pieces = new Set(["assets/index.js"]);
const there = (l) => l.filter((p) => { if (!have.has(p)) console.log("START names a file that isn't there:", p); return have.has(p); }), each = (o, f) => Object.fromEntries(Object.entries(o).map(([k, l]) => [k, f(l)]));
const listed = ({ code, then, who, ...ahead }) => {
  const todo = code.map((n) => `assets/${n}.js`), mine = []; while (todo.length) { const p = todo.shift(); if (pieces.has(p)) continue; pieces.add(p); mine.push(p); if (have.has(p)) for (const m of read(p).toString("utf8").matchAll(/(?:from|import) ?"\.\/([\w.-]+\.js)"/g)) todo.push(`assets/${m[1]}`); }
  return { ...each({ ...ahead, both: [...ahead.both, ...mine] }, there), ...(who ? { who: each(who, there) } : {}), ...(then ? { then: listed(then) } : {}) };
}, start = listed(START);
const shim = fs.readFileSync(path.join(here, "page-shim.js"), "utf8").replace("/*PACKS*/{}", () => "{\n" + Object.entries(index).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n  }").replace("/*START*/{}", () => JSON.stringify(start)).replace("/*FILMS*/{}", () => JSON.stringify(FILMS)).replace("/*VOICES*/null", () => JSON.stringify(VOICES)).replace("/*SAY*/{}", () => JSON.stringify({ ...TOWN.say, store: TOWN.store, course: TOWN.course })); if (/<\/script/i.test(shim)) throw new Error("the helper would end its own tag");
let html = read("index.html").toString("utf8"); const change = (a, b) => { if (!html.match(a)) throw new Error(`index.html has no ${a}`); html = html.replace(a, b); };
change(/<title>[^<]*<\/title>/, () => ""); change(/<meta name="description"[^>]*>\s*/, () => ""); change(/<meta charset="UTF-8" \/>/i, () => `<meta charset="UTF-8" />\n    <title>${TOWN.title}</title>\n    <meta name="claude:search" content="${TOWN.about}" />\n    <script>\n${shim}</script>`);
put("index.html", html);

// the list, and what has changed since the last time
const files = {}; let bytes = 0; (function walk(d) { for (const e of fs.readdirSync(path.join(OUT, d), { withFileTypes: true })) { const p = d ? `${d}/${e.name}` : e.name; if (e.isDirectory()) walk(p); else { const b = fs.readFileSync(path.join(OUT, p)); bytes += b.length; files[p] = [b.length, crypto.createHash("sha256").update(b).digest("hex").slice(0, 16)]; } } })("");
fs.writeFileSync(`${OUT.replace(/\/$/, "")}.json`, "{\n" + Object.keys(files).sort().map((p) => `${JSON.stringify(p)}: ${JSON.stringify(files[p])}`).join(",\n") + "\n}\n");
const n = Object.keys(files).length; if (n > 500) console.log(`CAREFUL: ${n} files; a version of a page may hold 512`); if (bytes > 255 * MB) console.log(`CAREFUL: ${(bytes / MB).toFixed(1)} MB; a version of a page may hold 268.4 (256 MiB), and so must the one halfway, when it goes in several calls`); const big = Object.entries(files).sort((a, b) => b[1][0] - a[1][0]).slice(0, 5).map(([p, [s]]) => `${p} ${(s / MB).toFixed(1)}`).join(", ");
console.log(`${all.length} files of the game: ${packs.size} packs with ${[...packs.values()].reduce((a, q) => a + q.files.length, 0)}, ${single} as they are, ${left.length} left out. The page: ${n} files, ${(bytes / MB).toFixed(1)} MB; the biggest: ${big} MB`);
if (fresh.size) console.log("new folders without a rule of their own:", [...fresh].join(", "));
const sent = flags.find((f) => f.startsWith("--sent="))?.slice(7);
if (sent) {
  // (one call of publish_files takes 256 files, those to be removed included, and 64 MiB; a version of the page never holds more than 512. The page itself and all code go first.)
  const old = fs.existsSync(sent) ? JSON.parse(fs.readFileSync(sent, "utf8")) : {}, gone = Object.keys(old).filter((p) => !files[p]).sort(), rank = (p) => (p === "index.html" ? 0 : p.startsWith("assets/") ? 1 : 2), send = Object.keys(files).filter((p) => old[p]?.[1] !== files[p][1]).sort((a, b) => rank(a) - rank(b) || (a < b ? -1 : 1));
  const calls = [[]]; let size = 0; for (const p of send) { if (calls.at(-1).length + (calls.length === 1 ? gone.length : 0) >= 256 || size + files[p][0] > 66.4 * MB) { calls.push([]); size = 0; } calls.at(-1).push(p); size += files[p][0]; }
  console.log(`to send: ${send.length} files, ${(send.reduce((a, p) => a + files[p][0], 0) / MB).toFixed(1)} MB in ${calls.length} call(s); to remove: ${gone.length ? gone.join(" ") : "none"}`); calls.forEach((c, i) => console.log(`call ${i + 1}: ${c.join(" ")}`));
}
