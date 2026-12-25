// How a car trembles over laid bricks, in numbers and without a browser: npx tsx tools/real/tremble.ts [speed m/s] [model]
// Drives along avenida Juárez (bricks) and along the asphalt east of it; prints how far the body moves on top of its slow springs, how often, and each wheel by itself.
import { Stance, rideOf, type Wheels } from "../../src/game/real/drive/stance";
const [v = "7", model = "taxi"] = process.argv.slice(2), W: Wheels = { front: 1.33, back: -1.36, side: 0.74, r: 0.33 }, dt = 1 / 120;
for (const [name, x0, z] of [["bricks", -60, -8], ["asphalt", -60, 38]] as const) {
  const S = new Stance(), y: number[] = [], w: number[][] = [[], [], [], []], p: number[] = [], r: number[] = []; S.ride = rideOf(model);
  for (let i = 0; i < 960; i++) { S.place(dt, { x: x0 + Math.max(0, i - 60) * +v * dt, z, heading: Math.PI / 2, up: 0, pitch: 0, roll: 0, side: 0, ahead: 0 }, W); if (i > 360) { y.push(S.y + S.body.y); p.push(S.body.pitch); r.push(S.body.roll); S.wheel.forEach((q, k) => w[k].push(q)); } }
  // what is quicker than 4 Hz: the signal less its own mean over a quarter of a second
  const fast = (a: number[]) => a.map((q, i) => { const n = a.slice(Math.max(0, i - 15), i + 16); return q - n.reduce((s, k) => s + k, 0) / n.length; }).slice(20, -20), span = (a: number[]) => Math.max(...a) - Math.min(...a), hz = (a: number[]) => { let n = 0; for (let i = 1; i < a.length; i++) if (a[i - 1] < 0 && a[i] >= 0) n++; return n / (a.length * dt); };
  const f = fast(y); console.log(name.padEnd(8), "body", (span(f) * 1000).toFixed(1), "mm from lowest to highest,", hz(f).toFixed(1), "Hz; nod", (span(fast(p)) * 57.3).toFixed(2) + "°, lean", (span(fast(r)) * 57.3).toFixed(2) + "°; wheels", w.map((a) => (span(fast(a)) * 1000).toFixed(1) + " mm " + hz(fast(a)).toFixed(0) + " Hz").join(", "));
}
