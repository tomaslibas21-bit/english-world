// What would be published, including the files Vite copies without an import: the regular game must carry nothing of the realistic look.
// node tools/real/check_dist.mjs dist es [--styles]   (or en)
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";

const [dir, edition, ...args] = process.argv.slice(2);
assert.ok(edition === "es" || edition === "en");
const es = edition === "es", styles = args.includes("--styles");
const files = readdirSync(dir, { recursive: true, withFileTypes: true })
  .filter((e) => e.isFile()).map((e) => path.relative(dir, path.join(e.parentPath, e.name)).split(path.sep).join("/"));
const size = (f) => statSync(path.join(dir, f)).size;
const bad = files.filter((f) =>
  /^real-en\/|^real-.*\.html$|^scenes-es\/ref\//.test(f) ||
  (!styles && (f.startsWith("real/") || /^assets\/(cinematic|veil|title)-/.test(f))) ||
  (es ? /^scenes\/(?!road\/)/ : /^scenes-es\//).test(f));
const index = readFileSync(path.join(dir, "index.html"), "utf8");
assert.doesNotMatch(index, /\b(real\/|cinematic-)/);
assert.equal(bad.length, 0, `${bad.length} unexpected files including ${bad.slice(0, 6).join(", ")}`);
assert.equal(files.includes("real/hero-woman.bin"), styles);
console.log(dir, files.length, "files,", files.reduce((s, f) => s + size(f), 0), "bytes");
