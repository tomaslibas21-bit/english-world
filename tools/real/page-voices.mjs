// The recorded voices on the owner's sample pages (briefs/page.md, "Sample pages with the talks as film"): far too many files for a page (33,690 in Maple Harbor, 145,931 in Puerto Colibrí), so they lie in the
// store its host keeps for a page's own files, as a few zip files (nothing in them is pressed together). The page reads each clip out of them by its place (page-shim.js, `VOICES`).
//     node tools/real/page-voices.mjs CLIPS OUT [--voice=es_ --lines=FOLDER]
//        CLIPS: the folder with the clips and their manifest.json. OUT gets voices-0.zip, voices-1.zip … (at most 33 MB each: upload_asset takes files up to 32 MiB, two of them in a call), and for the page itself manifest.json (the clips that come along, and how
//        long each is), sizes.bin (three bytes for each, in the same order), repair-versions.json and voices.json (the zip files: their hash, and which clip is the first in each).
//        --voice: only the clips of voices whose name begins like this. A page's store holds 1 GiB; Puerto Colibrí's three kinds of Spanish are 2.1 GB, and es_ is the Mexican one, with which the game begins. Who speaks a clip stands in the
//        lists of lines in FOLDER (lines*.json); for those in none of them recorded.json says what kind of Spanish was asked for.
//     node tools/real/page-voices.mjs OUT LIST.json     LIST.json: what list_assets answered; writes the zip files' addresses into OUT/voices.json. pack_game.mjs takes it with --voices=OUT.
import fs from "node:fs"; import path from "node:path"; import crypto from "node:crypto"; import { crc32 } from "node:zlib"; import { audioKey } from "../../src/audio-key.ts";
const [a, b, ...flags] = process.argv.slice(2), opt = (n) => flags.find((f) => f.startsWith(`--${n}=`))?.slice(n.length + 3), json = (f) => JSON.parse(fs.readFileSync(f, "utf8")), MOST = 33e6;
if (!a || !b) { console.log("node tools/real/page-voices.mjs CLIPS OUT [--voice=es_ --lines=FOLDER]  or  OUT LIST.json"); process.exit(1); }
if (b.endsWith(".json")) {
  const V = json(path.join(a, "voices.json")), got = json(b), by = new Map((got.assets ?? got).map((x) => [x.sha256, x.url])); for (const f of V) f.at = by.get(f.hash) ?? f.at; fs.writeFileSync(path.join(a, "voices.json"), JSON.stringify(V, null, 1) + "\n");
  console.log(`${V.length} zip files; without an address: ${V.filter((f) => !f.at).map((f) => f.name).join(" ") || "none"}`); process.exit(0);
}
const all = json(path.join(a, "manifest.json")), voice = opt("voice"), from = opt("lines"); let come = Object.keys(all);
if (voice) {
  const who = new Map(); for (const f of fs.readdirSync(from).filter((f) => /^lines.*\.json$/.test(f))) { const L = json(path.join(from, f)); if (Array.isArray(L)) for (const l of L) if (l.voice && l.say) who.set(audioKey(l.voice, l.speed ?? 1, l.say), l.voice); }
  const KIND = { es_: /Mexican Spanish/, esn_: /neutral Latin American/, esp_: /Castilian/ }[voice], asked = fs.existsSync(path.join(from, "recorded.json")) ? json(path.join(from, "recorded.json")) : {};
  come = come.filter((k) => (who.has(k) ? who.get(k).startsWith(voice) : !!KIND?.test(asked[k]?.style ?? "")));
}
fs.mkdirSync(b, { recursive: true }); const V = [], sizes = Buffer.alloc(come.length * 3); let parts = [], list = [], size = 0, bytes = 0;
// (before each clip its line in the zip file, 30 bytes and its name; at the end the zip file's own list)
const line = (sign, d, name, at) => { const n = Buffer.from(name), h = Buffer.alloc((at === undefined ? 30 : 46) + n.length); let o = h.writeUInt32LE(sign, 0); if (at !== undefined) o = h.writeUInt16LE(20, o); o = h.writeUInt16LE(20, o); o = h.writeUInt32LE(0, o); o = h.writeUInt32LE(0x5b210000 /* (1 September 2025; the same file from the same clips) */, o); o = h.writeUInt32LE(crc32(d), o); o = h.writeUInt32LE(d.length, o); o = h.writeUInt32LE(d.length, o); h.writeUInt16LE(n.length, o); if (at !== undefined) h.writeUInt32LE(at, 42); n.copy(h, h.length - n.length); return h; };
const close = () => { if (!list.length) return; const own = Buffer.concat(list), end = Buffer.alloc(22); end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(list.length, 8); end.writeUInt16LE(list.length, 10); end.writeUInt32LE(own.length, 12); end.writeUInt32LE(size, 16); const d = Buffer.concat([...parts, own, end]), name = `voices-${V.length - 1}.zip`; fs.writeFileSync(path.join(b, name), d); Object.assign(V.at(-1), { name, hash: crypto.createHash("sha256").update(d).digest("hex") }); parts = []; list = []; size = 0; };
come.forEach((k, i) => { const d = fs.readFileSync(path.join(a, `${k}.mp3`)), n = `${k}.mp3`; if (!V.length || size + d.length + (list.length + 2) * 110 > MOST) { close(); V.push({ first: i }); } const h = line(0x04034b50, d, n); list.push(line(0x02014b50, d, n, size)); parts.push(h, d); size += h.length + d.length; bytes += d.length; sizes.writeUIntLE(d.length, i * 3, 3); }); close();
fs.writeFileSync(path.join(b, "manifest.json"), JSON.stringify(Object.fromEntries(come.map((k) => [k, all[k]])))); fs.writeFileSync(path.join(b, "sizes.bin"), sizes); fs.writeFileSync(path.join(b, "voices.json"), JSON.stringify(V, null, 1) + "\n");
const mended = path.join(a, "repair-versions.json"); fs.writeFileSync(path.join(b, "repair-versions.json"), fs.existsSync(mended) ? JSON.stringify(Object.fromEntries(Object.entries(json(mended)).filter(([k]) => come.includes(k)))) : "{}\n");
console.log(`${come.length} of ${Object.keys(all).length} clips, ${(bytes / 1e6).toFixed(0)} MB in ${V.length} zip files`);
