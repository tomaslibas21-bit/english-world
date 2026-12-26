// The parked cars where they stand in town, as somebody beside them sees them: REAL_PORT=5241 node tools/real/cars_street.mjs OUT_DIR [NUMBER of PARKED or "taxi",…] [--phone]
//   VIEW=2.6,1.6,3.9,45: how far to its left, how high, how far ahead of it the eye is, and its angle (more than one: with ";")
import fs from "node:fs";
import { open, save } from "./browser.mjs";
const [out, which] = process.argv.slice(2).filter((a) => !a.startsWith("--")), views = (process.env.VIEW ?? "2.6,1.6,3.9,45").split(";").map((v) => v.split(",").map(Number)); fs.mkdirSync(out, { recursive: true });
const { page, close } = await open(`http://localhost:${process.env.REAL_PORT ?? 5241}/real-sample.html?who=none&folk=0${process.argv.includes("--phone") ? "&tier=phone" : ""}`, { wait: 400000 }); await page.waitForTimeout(2500);
try { for (const n of (which ?? "11,22,18,13").split(",")) for (const [i, v] of views.entries()) { const r = await page.evaluate(async ([n, v]) => {
  const L = S.stage.cars.list ?? S.stage.cars.cars, P = (await import("/src/game/real/town/plan.ts")).PARKED[+n], c = P ? { x: P[1], z: P[2], rot: P[3] } : L.find((q) => q.model === n), f = [Math.cos(c.rot), -Math.sin(c.rot)], l = [Math.sin(c.rot), Math.cos(c.rot)].map((k) => -k), at = [c.x + f[0] * v[2] + l[0] * -v[0], v[1], c.z + f[1] * v[2] + l[1] * -v[0]], to = [c.x + f[0] * Math.sign(v[2]) * 0.4, 0.68, c.z + f[1] * Math.sign(v[2]) * 0.4];
  S.shot(at, to, v[3], 160, 90, { run: 3 }); return S.shot(at, to, v[3], 1280, 720, { film: true, run: 0.4 }); }, [n, v]); save(`${out}/${n}-${i}.jpg`, r.url); console.log(n, i, r.tris, "triangles", r.calls, "calls"); } } finally { await close(); } process.exit(0);
