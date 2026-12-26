// What would be published, including the files Vite copies without an import.
// node tools/real/check_dist.mjs dist es [--styles]   (or en, with --v1 for the older voices)
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const [dir, edition, ...args] = process.argv.slice(2);
assert.ok(edition === "es" || edition === "en");
const es = edition === "es", styles = args.includes("--styles");
const files = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
const size = (f) => statSync(path.join(dir, f)).size;
const voices = es ? "audio-es" : args.includes("--v1") ? "audio" : "audio-v2";
const bad = files.filter((f) =>
  /\.(map|md|ts|tsx|py|mjs)$|^real-en\/|^real-.*\.html$|^scenes-es\/ref\//.test(f) ||
  (/^audio[^/]*\//.test(f) && !f.startsWith(voices + "/")) ||
  (!styles && (f.startsWith("real/") || /^assets\/(cinematic|veil|title)-/.test(f))) ||
  (es ? /^(title\/|scenes\/(?!road\/)|assets\/mh-)/ : /^(scenes-es\/|loteria\/|ads\/pictures\/pc-ad-|assets\/pc-)/).test(f));
const shared = ["cover", "lighthouse", "mailbox"];
for (const name of ["pool-call-left", "loteria-bean-1", "birds", "plaza-night", "card-deal-1", "room-cantina"]) {
  assert.equal(files.includes("sfx/" + name + ".mp3"), es, name);
}
assert.equal(files.includes("sfx/card-slide-1.mp3"), !es);
assert.ok(files.includes("sfx/ball-splash-1.mp3"));
if (!es) assert.deepEqual(files.filter((f) => f.startsWith("photowalk/")).sort(), shared.map((k) => "photowalk/" + k + ".webp"));
const index = readFileSync(path.join(dir, "index.html"), "utf8");
assert.doesNotMatch(index, /\b(real\/|cinematic-)/);
assert.equal(bad.length, 0, `${bad.length} unexpected files including ${bad.slice(0, 6).join(", ")}`);
assert.equal(files.includes("real/hero-woman.bin"), styles);
if (styles) {
  // The English overlay takes the same URLs as the shared town.
  for (const name of ["hero-woman.bin", "hero-man.bin", "field.webp", "shaders.bin", "shaders-s.bin"]) {
    assert.ok(readFileSync(path.join(dir, "real", name)).equals(readFileSync(path.join(es ? "public/real" : "public/real-en", name))), name);
  }
}
assert.ok(files.includes(voices + "/manifest.json"));
assert.ok(files.includes("photowalk/mailbox.webp"));
assert.ok(files.some((f) => f.startsWith(es ? "scenes-es/" : "title/")));
console.log(dir, files.length, "files,", files.reduce((s, f) => s + size(f), 0), "bytes");
