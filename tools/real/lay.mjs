// Maple Harbor's realistic look is made in the Spanish project: src/game/real (both towns) with src/editions/en/game/real (Maple Harbor's own) over it, public/real with public/real-en
// over it. Here both lie in one folder. This brings them over from a commit of that project (branch realistic-sample; the same repository, so `git fetch` is enough):
//   node tools/real/lay.mjs COMMIT              as it is there now: joins what has changed since the commit in tools/real/laid.json with what has been changed here (git merge-file); says where
//                                               both changed the same lines (the marks stand in the file)
//   node tools/real/lay.mjs COMMIT --fresh      everything as it is there, whatever stands here
//   node tools/real/lay.mjs COMMIT --out=DIR    only lays it out in DIR
// Left out: what only Puerto Colibrí has (OUT). A file of Maple Harbor that builds on the shared one of the same name finds that beside it as NAME-shared.ts.
import fs from "node:fs"; import os from "node:os"; import path from "node:path"; import { execFileSync, spawnSync } from "node:child_process";
const root = path.resolve(import.meta.dirname, "../.."), [commit, ...flags] = process.argv.slice(2), note = path.join(root, "tools/real/laid.json");
/** What only the other town has: folders and files that aren't brought over (paths as they stand here). */
const rules = (k) => (fs.existsSync(note) ? JSON.parse(fs.readFileSync(note, "utf8"))[k] ?? [] : []).map((x) => new RegExp(x)), OUT = rules("out"), /** (of these only Maple Harbor's own are brought over) */ SHARED = rules("shared");
const FROM = ["src/game/real", "src/editions/en/game/real", "public/real", "public/real-en", "tools/real"];
/** The look of one commit as it lies here: path → bytes. */
function laid(at) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lay-")), tar = execFileSync("git", ["archive", "--format=tar", at, ...FROM], { cwd: root, maxBuffer: 2 ** 31 }); execFileSync("tar", ["-x", "-C", tmp], { input: tar, maxBuffer: 2 ** 31 });
  const all = new Map(), walk = (d) => fs.readdirSync(path.join(tmp, d), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => path.relative(path.join(tmp, d), path.join(e.parentPath, e.name))), read = (f) => fs.readFileSync(path.join(tmp, f));
  for (const [base, own] of [["src/game/real", "src/editions/en/game/real"], ["public/real", "public/real-en"]]) {
    for (const f of walk(base)) if (!SHARED.some((x) => x.test(path.join(base, f)))) all.set(path.join(base, f), read(path.join(base, f)));
    for (const f of walk(own)) {
      const to = path.join(base, f), name = f.replace(/\.tsx?$/, ""), self = `"@/${path.join("game/real", name)}"`; let b = read(path.join(own, f));
      if (all.has(to) && /\.tsx?$/.test(f) && b.includes(self)) { all.set(to.replace(/(\.tsx?)$/, "-shared$1"), all.get(to)); b = Buffer.from(b.toString().replaceAll(self, self.replace(/"$/, '-shared"'))); }
      all.set(to, b);
    }
  }
  for (const f of walk("tools/real")) all.set(path.join("tools/real", f), read(path.join("tools/real", f))); fs.rmSync(tmp, { recursive: true, force: true });
  for (const f of [...all.keys()]) if (OUT.some((x) => x.test(f))) all.delete(f); return all;
}
const put = (dir, f, b) => { const p = path.join(dir, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); };
if (!commit) throw new Error("which commit of the Spanish project?");
const now = laid(commit), dir = flags.find((f) => f.startsWith("--out="))?.slice(6);
if (dir) { for (const [f, b] of now) put(dir, f, b); console.log(now.size, "files in", dir); process.exit(0); }
const was = JSON.parse(fs.readFileSync(note, "utf8")), old = flags.includes("--fresh") ? new Map() : laid(was.from); let same = 0, new_ = 0, joined = 0, gone = 0; const clash = [];
const text = (f) => /\.(tsx?|mjs|mts|cjs|js|json|md|py|sh|html|css|c|txt)$/.test(f), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "join-"));
for (const [f, b] of now) {
  const o = old.get(f), p = path.join(root, f), here = fs.existsSync(p) ? fs.readFileSync(p) : null; if (o?.equals(b) || here?.equals(b)) { same++; continue; } // (nothing new there, or here already)
  if (!o || (here && o.equals(here))) { put(root, f, b); new_++; continue; } if (!here) { clash.push(f + " (taken out here, changed there)"); continue; } if (!text(f)) { clash.push(f + " (changed in both)"); continue; }
  const [x, y, z] = ["here", "old", "new"].map((n) => path.join(tmp, n)); fs.writeFileSync(x, here); fs.writeFileSync(y, o); fs.writeFileSync(z, b); const r = spawnSync("git", ["merge-file", "-p", "--diff3", "-L", "here", "-L", "before", "-L", "there", x, y, z], { maxBuffer: 2 ** 28 }); put(root, f, r.stdout); if (r.status) clash.push(`${f} (${r.status} places)`); else joined++;
}
for (const [f, o] of old) if (!now.has(f)) { const p = path.join(root, f); if (!fs.existsSync(p)) continue; if (fs.readFileSync(p).equals(o)) { fs.rmSync(p); gone++; } else clash.push(f + " (changed here, gone there)"); }
fs.writeFileSync(note, JSON.stringify({ ...was, from: execFileSync("git", ["rev-parse", commit], { cwd: root }).toString().trim() }, null, 1) + "\n"); fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${now.size} files there; ${same} nothing new, ${new_} brought over, ${joined} joined, ${gone} gone`); if (clash.length) { console.log("to look at by hand:"); for (const c of clash) console.log("  " + c); process.exitCode = 1; }
