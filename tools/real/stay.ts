// Whether feet stay where they stand, seconds, no browser (review-19.md A). For both, for stopping, turning, jumping, running:
//   npx tsx tools/real/stay.ts [man|woman|both] [take,take] [--rows=TAKE]
// slips: how far heel, ball and tip go over the ground while they lie on it (cm, the worst contact); drags: how far a foot on its way goes with less than 1 cm of air under it;
// pops: how far a foot that has landed comes up again before it leaves; late: how long after a knee's highest point the other hand is foremost (ms). `--rows`: the take, picture by picture.
import * as THREE from "three";
import { BALL, CALF, FOOT, HAND, NECK, PEL, SIDE, THIGH, UP, type Mover } from "../../src/game/real/hero-move";
import { Street, type Keys } from "../../src/game/real/sample/check";
import { Follow } from "../../src/game/real/play";
import { mover } from "./gait";
const args = process.argv.slice(2), [who = "both", what] = args.filter((a) => !a.startsWith("--")), rows = args.find((a) => a.startsWith("--rows="))?.slice(7), D = 180 / Math.PI, FPS = 120, V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const TAKES: Record<string, Keys> = {
  "stop-run": [[1.63, 0, 1, true], [1.4, 0, 0]], "stop-run2": [[1.71, 0, 1, true], [1.4, 0, 0]], "stop-run3": [[1.80, 0, 1, true], [1.4, 0, 0]], "stop-run4": [[1.88, 0, 1, true], [1.4, 0, 0]], "stop-jog": [[1.63, 0, 1], [1.4, 0, 0]], "stop-jog2": [[1.75, 0, 1], [1.4, 0, 0]], "stop-jog3": [[1.88, 0, 1], [1.4, 0, 0]], "stop-short": [[0.45, 0, 1], [1.4, 0, 0]],
  turn: [[1.2, 0, 1], [1.2, 0.001, -1], [0.8, 1, 0]], "turn-run": [[1.63, 0, 1, true], [1.4, 0.001, -1, true]], quarter: [[1.63, 0, 1, true], [1.2, 1, 0, true]],
  jump: [[1.2, 0, 1], [0.05, 0, 1, false, true], [1.6, 0, 1]], jump2: [[1.31, 0, 1], [0.05, 0, 1, false, true], [1.6, 0, 1]], "jump-run": [[1.6, 0, 1, true], [0.05, 0, 1, true, true], [1.6, 0, 1, true]], "jump-run2": [[1.7, 0, 1, true], [0.05, 0, 1, true, true], [1.6, 0, 1, true]], "jump-stop": [[1.2, 0, 1], [0.6, 0, 1, false, true], [1.2, 0, 0]], hop: [[0.5, 0, 0], [0.05, 0, 0, false, true], [1.6, 0, 0]],
  curves: [[1, 0, 1, true], [1.2, 0.8, 0.6, true], [1, -1, 0.1, true], [1, 0.3, -1, true]], third: [[1.63, 0, 1, true], [1.2, 1, -0.6, true]], "third-jog": [[1.4, 0, 1], [1.2, 1, -0.9]], start: [[0.5, 0, 0], [1.6, 0, 1]], jog: [[3.5, 0, 1]], run: [[4.5, 0, 1, true]], walk: [[3, 0, 0.35]],
};
interface Shot { t: number; up: number; v: number; h: number; trunk: number; pts: THREE.Vector3[][]; down: boolean[]; knee: number[]; thigh: number[]; hand: number[]; ank: number[]; high: number[]; yaw: number }
function film(M: Mover, keys: Keys): Shot[] {
  const root = new THREE.Object3D(), w = new Street({ resolve: () => {}, height: () => 0, free: () => 1 }, new Follow()), out: Shot[] = []; w.put(0, 0, 0); M.air = null; root.position.set(1e4, 0, 0); M.update(1 / 60, root, 0, 0); root.position.set(0, 0, 0); for (let i = 0; i < 150; i++) M.update(1 / 60, root, 0, 0); const cam = w.follow.yaw, y0 = M.P[PEL].y; let t = 0, air: { up: number; vy: number } | null = null, wait = 0; const dt = 1 / FPS;
  for (const [s, x, y, run, jump] of keys) for (let i = 0, n = Math.round(s * FPS); i < n; i++) {
    t += dt; if (jump && !air && !i) { air = { up: 0, vy: 0 }; wait = 0.14; } if (air) { if (wait > 0) { wait -= dt; if (wait <= 0) air.vy = Math.sqrt(2 * 9.81 * (run ? 0.62 : 0.5)); } else { air.up += air.vy * dt - 0.5 * 9.81 * dt * dt; air.vy -= 9.81 * dt; if (air.up <= 0) air = null; } }
    w.follow.yaw = cam; M.air = air; w.step(dt, x, y, !!run); root.position.copy(w.at); root.position.y += air ? air.up : 0; root.rotation.y = w.heading; M.stop = w.stop; M.toTurn = w.bend; M.update(dt, root, w.speed, w.turn); const P = M.P, W = (p: THREE.Vector3) => p.applyAxisAngle(V(0, 1, 0), root.rotation.y).add(root.position), a = P[NECK].clone().sub(P[PEL]);
    out.push({ t, up: air ? air.up : 0, v: w.speed, h: (P[PEL].y - y0 + (air ? air.up : 0)) * 100, trunk: Math.atan2(a.z, a.y) * D, yaw: root.rotation.y * D, pts: [0, 1].map((s2) => { const o = s2 * SIDE, G = M.G[FOOT + o], B = M.G[BALL + o]; return [W(V(0, -M.J[FOOT + o].y, -0.066).applyQuaternion(G).add(P[FOOT + o])), W(M.J[BALL + o].clone().sub(M.J[FOOT + o]).setY(-M.J[FOOT + o].y).applyQuaternion(G).add(P[FOOT + o])), W(V(0, -M.J[BALL + o].y, 0.074).applyQuaternion(B).add(P[BALL + o]))]; }), down: [M.down(0), M.down(1)],
      knee: [0, 1].map((s2) => { const k = P[CALF + s2 * SIDE]; return 180 - P[THIGH + s2 * SIDE].clone().sub(k).angleTo(P[FOOT + s2 * SIDE].clone().sub(k)) * D; }), thigh: [0, 1].map((s2) => { const p = P[THIGH + s2 * SIDE], k = P[CALF + s2 * SIDE]; return Math.atan2(k.z - p.z, p.y - k.y) * D; }), hand: [0, 1].map((s2) => (P[HAND + s2 * SIDE].z - P[UP + s2 * SIDE].z) * 100), ank: [0, 1].map((s2) => (P[FOOT + s2 * SIDE].z - P[PEL].z) * 100), high: [0, 1].map((s2) => P[CALF + s2 * SIDE].y * 100) });
  }
  return out;
}
const N = ["heel", "ball", "tip"], f0 = (x: number, n = 5) => x.toFixed(0).padStart(n), f1 = (x: number, n = 5) => x.toFixed(1).padStart(n);
for (const w of who === "both" ? ["man", "woman"] : [who]) {
  const M = await mover(w); console.log(`\n${w.padEnd(12)}| slips: heel  ball   tip (at) | drags (at)     | pops (at)      | feet beside each other, least | hands late`);
  for (const [name, keys] of Object.entries(TAKES)) {
    if (what && !what.split(",").includes(name)) continue; const R = film(M, keys), slip = [0, 0, 0], at = [0, 0, 0]; let drag = 0, dragAt = 0, pop = 0, popAt = 0, beside = 99;
    for (const s of [0, 1]) {
      // (a point that lies on the ground, from when it touches until it lifts)
      for (let j = 0; j < 3; j++) { let from: THREE.Vector3 | null = null; for (const r of R) { const p = r.pts[s][j]; if (r.down[s] && p.y < 0.004) { from ??= p.clone(); const d = Math.hypot(p.x - from.x, p.z - from.z) * 100; if (d > slip[j]) { slip[j] = d; at[j] = r.t; } } else from = null; } }
      let run = 0; for (let i = 1; i < R.length; i++) { const low = Math.min(...R[i].pts[s].map((p) => p.y)), j = R[i].pts[s].findIndex((p) => p.y === low), a = R[i - 1].pts[s][j], b = R[i].pts[s][j]; if (!R[i].down[s] && low < 0.01) { run += Math.hypot(b.x - a.x, b.z - a.z) * 100; if (run > drag) { drag = run; dragAt = R[i].t; } } else run = 0; }
      let touch = -1, top = 0; for (let i = 1; i < R.length; i++) { const low = (q: Shot) => Math.min(...q.pts[s].map((p) => p.y)) * 100; if (R[i].down[s] && !R[i - 1].down[s]) { touch = i; top = 0; } if (touch >= 0 && R[i].down[s]) { top = Math.max(top, low(R[i])); if (top > pop) { pop = top; popAt = R[i].t; } } if (touch >= 0 && !R[i].down[s] && i - touch < 5 && i - touch > 0) { let m = 0; for (let k = i; k < Math.min(R.length, i + 14); k++) { if (R[k].down[s]) { if (m > pop) { pop = m; popAt = R[k].t; } break; } m = Math.max(m, low(R[k])); } } if (!R[i].down[s]) touch = -1; }
    }
    for (const r of R) { if (r.up > 0) continue; const m = [0, 1].map((s) => r.pts[s][0].clone().lerp(r.pts[s][1], 0.5)), c = Math.cos(r.yaw / D), n = Math.sin(r.yaw / D); beside = Math.min(beside, ((m[0].x - m[1].x) * c - (m[0].z - m[1].z) * n) * 100); }
    // (knee's highest point against the other hand's foremost)
    let late = 0, k = 0; if (["jog", "run", "walk"].includes(name)) for (const s of [0, 1]) for (let i = R.length - 300; i < R.length - 40; i++) if (R[i].thigh[s] > R[i - 1].thigh[s] && R[i].thigh[s] >= R[i + 1].thigh[s] && R[i].thigh[s] > 15) { let b = i; for (let q = i - 24; q <= i + 24; q++) if (R[q].hand[1 - s] > R[b].hand[1 - s]) b = q; late += ((b - i) / FPS) * 1000; k++; }
    console.log(`${name.padEnd(12)}| ${[0, 1, 2].map((j) => f1(slip[j], 6)).join("")} (${at.map((t) => t.toFixed(2)).join(" ")}) |${f1(drag, 6)} (${dragAt.toFixed(2)}) |${f1(pop, 6)} (${popAt.toFixed(2)}) |${f1(beside, 7)} cm |${k ? f0(late / k, 5) + " ms" : ""}`);
    if (rows === name) for (const [i, r] of R.entries()) if (i % 2 === 0) console.log(`${r.t.toFixed(3)} v${f1(r.v)} up${f0(r.up * 100, 4)} hips${f1(r.h, 6)} trunk${f0(r.trunk, 4)} yaw${f0(r.yaw, 5)} | L ${r.down[0] ? "on " : "   "} knee${f0(r.knee[0], 4)} thigh${f0(r.thigh[0], 4)} ankle${f0(r.ank[0], 4)} low${f1(Math.min(...r.pts[0].map((p) => p.y)) * 100)} ${N.map((q, j) => (r.pts[0][j].y < 0.004 ? q : "")).join(" ").padEnd(14)} | R ${r.down[1] ? "on " : "   "} knee${f0(r.knee[1], 4)} thigh${f0(r.thigh[1], 4)} ankle${f0(r.ank[1], 4)} low${f1(Math.min(...r.pts[1].map((p) => p.y)) * 100)} ${N.map((q, j) => (r.pts[1][j].y < 0.004 ? q : "")).join(" ")} | hands${f0(r.hand[0], 4)}${f0(r.hand[1], 4)}`);
  }
}
