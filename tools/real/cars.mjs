// Pictures of the cars (src/game/real/sample/cars.ts, its head says what each picture can ask for):
//   REAL_PORT=5241 npx vite --config tools/real/sample.config.ts
//   REAL_PORT=5241 node tools/real/cars.mjs OUT_DIR '{"name":"a","put":{"model":"taxi","paint":"#fff"},"view":"q"}' '{"name":"b","view":"seat","w":640,"h":360}' ...   (or files with lists of them)
// `put`: a car first (`more`: beside the others), `spin`: so many pictures round it, `dent`: [[at], [dir], k], `run`: code for the page; TIER=phone, QUERY="shade&place=3,4".
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [dir, ...jobs] = process.argv.slice(2), L = jobs.flatMap((j) => (j.endsWith(".json") ? JSON.parse(fs.readFileSync(j, "utf8")) : [JSON.parse(j)])), t0 = Date.now(); fs.mkdirSync(dir, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5241}/real-cars.html?${process.env.TIER === "phone" ? "tier=phone&" : ""}${process.env.QUERY ?? ""}`, { ready: "window.S" }); console.log("open", ((Date.now() - t0) / 1000).toFixed(1), "s");
try { for (const [i, { name = "p" + i, put, run, spin, dent, ...s }] of L.entries()) { const r = await page.evaluate(async ({ put, run, spin, dent, s }) => { const S = window.S; for (const p of put ? [put].flat() : []) S.put(p); if (run) await (0, eval)(`(async () => { ${run} })()`); if (dent) S.dent(...dent); return spin ? S.spin(spin, s.r, s.y, s) : S.shot(s); }, { put, run, spin, dent, s }); save(`${dir}/${name}.jpg`, r.url); console.log(name, r.tris, "triangles", r.calls, "calls", r.ms, "ms"); } } finally { await close(); } process.exit(0);
