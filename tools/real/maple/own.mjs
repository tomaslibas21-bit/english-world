// Gives Maple Harbor its own version of a file of the realistic look, to be changed there:  node tools/real/maple/own.mjs town/centre.ts rooms/market.ts …
// It is copied to src/editions/en/game/real/… (whatever lies there is used instead of the shared file when the game is the English edition), and what it imports is
// written from "@/game/real/…", so that it finds both the shared files and Maple Harbor's own ones. A file that is there already is left alone.
import fs from "node:fs"; import path from "node:path";
const SRC = path.resolve(import.meta.dirname, "../../../src"), BASE = path.join(SRC, "game/real"), OWN = path.join(SRC, "editions/en/game/real");
for (const f of process.argv.slice(2)) {
  const from = path.join(BASE, f), to = path.join(OWN, f); if (!fs.existsSync(from)) { console.log("no such file:", f); process.exitCode = 1; continue; } if (fs.existsSync(to)) { console.log("there already:", f); continue; }
  fs.mkdirSync(path.dirname(to), { recursive: true }); if (!/\.tsx?$/.test(f)) { fs.copyFileSync(from, to); console.log("own:", f); continue; }
  const here = path.dirname(from), way = (q) => { const p = path.resolve(here, q); return p.startsWith(SRC + path.sep) ? "@/" + path.relative(SRC, p).split(path.sep).join("/") : q; };
  const s = fs.readFileSync(from, "utf8").replace(/((?:\bfrom|\bimport)\s*\(?\s*)(["'])(\.{1,2}\/[^"']+)\2/g, (_, a, q, p) => `${a}${q}${way(p)}${q}`)
    .replace(/new URL\((["'])(\.{1,2}\/[^"']+)\1, import\.meta\.url\)/g, (_, q, p) => `new URL(${q}${path.relative(path.dirname(to), path.resolve(here, p)).split(path.sep).join("/")}${q}, import.meta.url)`);
  fs.writeFileSync(to, s); console.log("own:", f, (s.match(/@\//g) ?? []).length, "imports");
}
