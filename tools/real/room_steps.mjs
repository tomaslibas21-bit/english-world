// Puts the pauses into rooms: `build(R) {` becomes `*build(R) {` with a `yield;` before each of its statements (and before each part of the room that stands on the same line as another), so
// that it is put together bit by bit while one walks up to its door (rooms/room.ts, turns.ts). Parts that are functions of the same file and are called only as statements of `build` get theirs
// too. The shapes stay the same, in the same order. It can be run again: only what has no pause yet gets one.
//   node tools/real/room_steps.mjs src/game/real/rooms                      (or another folder of rooms, or single files)
// A folder with a room.ts of its own needs there what src/game/real/rooms/room.ts does in `putTogether` and at the beginning of `createRoom`: nobody goes through the pauses otherwise,
// and the room stays empty.
import fs from "node:fs"; import path from "node:path";

/** Does what has been read so far end outside of any bracket, string or template, so that a statement can begin on the next line? (`ends`: is told where a statement ends outside of all of them) */
function closed(s, ends) {
  const open = []; let i = 0; const n = s.length;
  while (i < n) {
    const c = s[i];
    if (open.at(-1) === "`") { if (c === "\\") i += 2; else if (c === "`") { open.pop(); i++; } else if (s.startsWith("${", i)) { open.push("${"); i += 2; } else i++; continue; }
    if (s.startsWith("//", i)) { i = s.indexOf("\n", i); if (i < 0) i = n; continue; }
    if (s.startsWith("/*", i)) { i = s.indexOf("*/", i) + 2; continue; }
    if (c === '"' || c === "'") { i++; while (i < n && s[i] !== c) i += s[i] === "\\" ? 2 : 1; i++; continue; }
    if (c === "`") { open.push(c); i++; continue; }
    if (c === "/" && /[(,=:[!&|?{};]\s*$/.test(s.slice(Math.max(0, i - 20), i))) { let set = false; i++; while (i < n && (s[i] !== "/" || set)) { if (s[i] === "\\") i++; else if (s[i] === "[") set = true; else if (s[i] === "]") set = false; i++; } i++; continue; } // (a regular expression)
    if ("([{".includes(c)) open.push(c); else if (")]}".includes(c)) open.pop(); else if (c === ";" && !open.length) ends?.(i);
    i++;
  }
  return !open.length;
}
/** Does a statement begin on this line, `d` spaces in? (A comment that stands alone doesn't.) */
const begins = (l, d) => { const s = " ".repeat(d); if (!l.startsWith(s) || l[d] === " " || l[d] === undefined) return false; const r = l.slice(d); return r.startsWith("/*") ? /\*\/\s*\S/.test(r) : !/^[})\].:?&|+*/`]/.test(r); };
/** Lines from `a` to before `b`: a pause before each statement but the first, and between parts (`desk(R, …); shop(k, …);`) on one line. */
const pauses = (L, a, b, d) => {
  let n = 0, first = true; for (let i = a; i < b; i++) if (begins(L[i], d) && closed(L.slice(a, i).join("\n"))) { if (!first && !L[i].slice(d).startsWith("yield")) { L[i] = " ".repeat(d) + "yield; " + L[i].slice(d); n++; } first = false; }
  let s = L.slice(a, b).join("\n"); const at = []; closed(s, (i) => { if (/^; (yield\* )?\w+\([Rk][,)]/.test(s.slice(i, i + 60)) && !/\byield$/.test(s.slice(0, i))) at.push(i + 2); }); for (const i of at.reverse()) { s = s.slice(0, i) + "yield; " + s.slice(i); n++; }
  L.splice(a, b - a, ...s.split("\n")); return n;
};

let all = 0, hint = null;
for (const file of process.argv.slice(2).flatMap((f) => (fs.statSync(f).isDirectory() ? fs.readdirSync(f).filter((n) => n.endsWith(".ts")).map((n) => path.join(f, n)) : [f]))) {
  let L = fs.readFileSync(file, "utf8").split("\n"); if (/(?<!= )spec\.build\(R\);/.test(L.join("\n"))) hint = file;
  const at = L.flatMap((l, i) => (/^ {2}\*?build\(R\) \{$/.test(l) ? [i] : [])); if (at.length !== 1) continue;
  const a = at[0], b = L.findIndex((l, i) => i > a && (l === "  }," || l === "  }")); L[a] = "  *build(R) {"; let n = pauses(L, a + 1, b, 4); const did = [];
  const names = new Set([...L.slice(a, b).join("\n").matchAll(/(?:yield; |; |\{ |^ {4})(\w+)\(R(?=[,)])/gm)].map((m) => m[1]));
  for (const m of [...names].sort()) {
    const head = L.flatMap((l, i) => (new RegExp(`^(export )?function ${m}\\(`).test(l) ? [i] : [])); if (head.length !== 1 || L[head[0]].startsWith("export") || !L[head[0]].endsWith(") {")) continue;
    // (every call has to stand at a statement's beginning, right in `build`: not in a closure, not in the middle of something)
    const s = L.join("\n"), from = s.indexOf("  *build(R) {"), to = s.indexOf("\n  }", from), calls = [...s.matchAll(new RegExp(`(?<![\\w.*"'\`])${m}\\(`, "g"))].filter((c) => !/function\*? $/.test(s.slice(0, c.index).slice(-12)));
    const fine = calls.every((c) => { const before = s.slice(s.lastIndexOf("\n", c.index - 1) + 1, c.index); return /^ {4}(yield; )?(\w[^`]*; )*(yield; )?$/.test(before) && !before.includes("=>") && c.index > from && c.index < to; }); if (!fine || !calls.length) continue;
    const i = head[0]; L[i] = L[i].replace("function ", "function* ").slice(0, -2) + ": Generator<void, void> {"; let e = i + 1; while (L[e] !== "}") e++; n += pauses(L, i + 1, e, 2);
    L = L.join("\n").replace(new RegExp(`(?<![\\w.*"'\`])${m}\\((?=R[,)])`, "g"), (x, k, whole) => (/function\* $/.test(whole.slice(0, k).slice(-12)) ? x : "yield* " + x)).split("\n"); did.push(m);
  }
  fs.writeFileSync(file, L.join("\n")); all += n; console.log(path.basename(file).padEnd(18), String(n).padStart(4), "pauses", did.length ? `(${did.join(", ")} too)` : "");
}
console.log(all, "pauses in all"); if (hint) console.log(`${hint} still calls spec.build(R) as if it had no pauses: see the head of this file`);
