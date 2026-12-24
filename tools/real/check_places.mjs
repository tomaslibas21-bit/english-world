// Looks for people who float or stand in the road, and for things that stand in the roadway (the sample server and a Chrome
// with --remote-debugging-port=9333 running): node tools/real/check_places.mjs
import { chromium } from "playwright-core";
const b = await chromium.connectOverCDP("http://localhost:9333"), p = await b.contexts()[0].newPage(); p.setDefaultTimeout(280000); p.on("pageerror", (e) => console.log("ERR", String(e).slice(0, 300)));
await p.goto("http://localhost:5202/real-sample.html?tier=phone&light=0&w=64&h=64&who=none"); await p.waitForFunction(() => window.S, null, { timeout: 250000 });
console.log(await p.evaluate(async () => {
  const { folk, stage, THREE } = window.S, { onRoad } = await import("/src/game/real/town/ground.ts"), v = new THREE.Vector3(), out = [];
  for (const o of folk.people) { let lo = 9; for (const dt of [0, 1.3, 2.1, 1.7]) { o.pose(null, dt); o.root.updateMatrixWorld(true); const m = o.far; for (let i = 0; i < m.geometry.attributes.position.count; i++) { m.getVertexPosition(i, v); lo = Math.min(lo, v.applyMatrix4(m.matrixWorld).y); } }
    const gap = lo - folk.height(o.x, o.z), at = `${o.s.who} (${o.s.move}) at ${o.x.toFixed(1)}, ${o.z.toFixed(1)}`; if (!o.s.lie && (gap > 0.04 || gap < -0.13)) out.push(`${at}: lowest point ${gap.toFixed(2)} m over the ground`); if (!o.s.way && onRoad(o.x, o.z)) out.push(`${at}: stands in the road`); }
  const seen = new Set(); for (const k of Object.values(stage.kits)) for (const q of k.pieces) { const a = [1e9, 1e9, 1e9], c = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.pos.length; i += 3) for (let j = 0; j < 3; j++) { a[j] = Math.min(a[j], q.pos[i + j]); c[j] = Math.max(c[j], q.pos[i + j]); }
    const x = (a[0] + c[0]) / 2, z = (a[2] + c[2]) / 2; if (a[1] > 0.5 || c[1] < 0.25 || c[1] - a[1] < 0.2 || c[0] - a[0] > 6 || c[2] - a[2] > 6 || !onRoad(x, z)) continue; const key = Math.round(x / 1.5) + "," + Math.round(z / 1.5); if (!seen.has(key)) { seen.add(key); out.push(`${q.mat} in the road at ${x.toFixed(1)}, ${z.toFixed(1)}, ${c[1].toFixed(1)} m high`); } }
  return out.join("\n") || "nothing found"; })); await p.close(); process.exit(0);
