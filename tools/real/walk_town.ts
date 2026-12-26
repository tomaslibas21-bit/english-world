// Walks through the town as a player would (the same keys, the same code: play.ts Walk) and checks that nothing that looks
// open stops them and nothing solid lets them through:  npx tsx tools/real/walk_town.ts [how many random places] [seed]
// (no browser: only the walking, not the picture)
import { Follow, Walk } from "../../src/game/real/play";
import { townGround, townWays } from "../../src/game/real/town/solid";
import { NO } from "../../src/game/real/town/ways";
import { CELL, FAR } from "../../src/game/real/walkable";
import { shapes } from "./walkmap";

const N = +(process.argv[2] ?? 300), g = townGround(), W = townWays(), m = W.m, follow = new Follow(), me = new Walk(g, follow); let s = +(process.argv[3] ?? 7); const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
// ---- the shapes themselves, to measure the body against (not the map: that is what is being tested)
const { tri: T, soft } = shapes(), G = 1, X0 = -114, Z0 = -90, gw = 300, gh = 188, bins: number[][] = Array.from({ length: gw * gh }, () => []); for (let i = 0; i < T.length / 9; i++) { const o = i * 9; if (Math.max(T[o + 1], T[o + 4], T[o + 7]) < 0.3 || Math.min(T[o + 1], T[o + 4], T[o + 7]) > 3.4) continue; const f = (a: number, b: number, n: number) => Math.min(n - 1, Math.max(0, Math.floor((a - b) / G))); for (let k = f(Math.min(T[o + 2], T[o + 5], T[o + 8]), Z0, gh); k <= f(Math.max(T[o + 2], T[o + 5], T[o + 8]), Z0, gh); k++) for (let j = f(Math.min(T[o], T[o + 3], T[o + 6]), X0, gw); j <= f(Math.max(T[o], T[o + 3], T[o + 6]), X0, gw); j++) bins[k * gw + j].push(i); }
/** how far the body's middle line is from the nearest shape between knee and brow */
function near(x: number, y: number, z: number): number {
  let best = 9; const lo = y + 0.42, hi = y + 1.55, j = Math.floor((x - X0) / G), k = Math.floor((z - Z0) / G); for (let b = k - 1; b <= k + 1; b++) for (let a = j - 1; a <= j + 1; a++) for (const i of bins[b * gw + a] ?? []) { if (soft[i]) continue; const o = i * 9; if (Math.max(T[o + 1], T[o + 4], T[o + 7]) < lo || Math.min(T[o + 1], T[o + 4], T[o + 7]) > hi) continue;
    // (points strewn over the part of the triangle at that height)
    for (let u = 0; u <= 8; u++) for (let v = 0; v <= 8 - u; v++) { const p = u / 8, q = v / 8, r = 1 - p - q, Y = T[o + 1] * r + T[o + 4] * p + T[o + 7] * q; if (Y < lo || Y > hi) continue; const dx = T[o] * r + T[o + 3] * p + T[o + 6] * q - x, dz = T[o + 2] * r + T[o + 5] * p + T[o + 8] * q - z; if (dx * dx + dz * dz < best * best) best = Math.hypot(dx, dz); } }
  return best;
}
// ---- the way from place to place: over cells with room for a body, by steps of at most 30 cm
const w = m.w, h = m.h, ok = new Uint8Array(w * h); for (let i = 0; i < w * h; i++) ok[i] = m.high[i] !== NO && Math.min(m.wall[i], m.low[i]) >= 34 ? 1 : 0; const cell = (x: number, z: number) => Math.floor((z - m.z0) / CELL) * w + Math.floor((x - m.x0) / CELL), at = (i: number): [number, number] => [m.x0 + ((i % w) + 0.5) * CELL, m.z0 + (Math.floor(i / w) + 0.5) * CELL];
// Reuse the search space on long runs. Only cells touched by this search count.
const from = new Int32Array(w * h), cost = new Float32Array(w * h), used = new Int32Array(w * h);
let search = 0;
const offsets = [-1, 1, -w, w, -w - 1, w - 1, -w + 1, w + 1];
function route(a: number, b: number): number[] | null {
  const stamp = ++search, [bx, bz] = at(b), H: [number, number][] = [], up = (n: number) => { while (n) { const p = (n - 1) >> 1; if (H[p][0] <= H[n][0]) break; [H[p], H[n]] = [H[n], H[p]]; n = p; } }, down = () => { let n = 0; for (;;) { let c = n * 2 + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[n][0] <= H[c][0]) break; [H[n], H[c]] = [H[c], H[n]]; n = c; } }; cost[a] = 0; from[a] = a; H.push([0, a]);
  while (H.length) { const [, i] = H[0], e = H.pop()!; if (H.length) { H[0] = e; down(); } if (used[i] === -stamp) continue; used[i] = -stamp; if (i === b) { const L = [b]; let q = b; while (q !== a) L.push((q = from[q])); return L.reverse(); } for (let k = 0; k < offsets.length; k++) {
      const q = i + offsets[k]; if (!ok[q] || used[q] === -stamp || Math.abs(m.high[q] - m.high[i]) > 30) continue;
      const dx = q % w - i % w; if (Math.abs(dx) > 1 || (k >= 4 && (!ok[i + dx] || !ok[q - dx]))) continue;
      const c = cost[i] + (k < 4 ? 1 : Math.SQRT2) + (Math.min(m.wall[q], m.low[q]) < FAR ? 0.6 : 0);
      if (used[q] !== stamp || c < cost[q]) { used[q] = stamp; cost[q] = c; from[q] = i; const [x, z] = at(q); H.push([c + Math.hypot(x - bx, z - bz) / CELL, q]); up(H.length - 1); } } }
  return null;
}
// Keep the samples for a climb (where knees and hands go over the edge) apart from level running.
const phases = { walking: [0, 0], climbing: [0, 0], flying: [0, 0] };
const seen: { x: number; z: number; d: number }[] = []; let steps = 0, tight = 0, jumps = 0, worst = 9;
/** One picture's worth of walking, with everything that must hold. */
function step(dt: number, x: number, y: number, run: boolean) {
  const ax = me.at.x, ay = me.at.y, az = me.at.z, v0 = me.speed, wasUp = me.rise1, wasAir = me.air, before = jumps; me.step(dt, x, y, run); steps++; const moved = Math.hypot(me.at.x - ax, me.at.z - az); if (moved > (Math.max(v0, me.speed, 1.2) * 1.15 + (me.air ? 2.6 : 0)) * dt + 0.02) { jumps++; if (jumps < 6) console.log(`  a leap of ${moved.toFixed(2)} m sideways at ${me.at.x.toFixed(2)}, ${me.at.z.toFixed(2)}`); } if (!me.air && Math.abs(me.at.y - ay) > 0.075 * (dt * 60) + 0.02) { jumps++; if (jumps < 6) console.log(`  the height jumps by ${(me.at.y - ay).toFixed(2)} m at ${me.at.x.toFixed(2)}, ${me.at.z.toFixed(2)}`); }
  const phase = wasUp || me.rise1 ? phases.climbing : wasAir || me.air ? phases.flying : phases.walking;
  phase[0] += jumps - before;
  if (steps % 6 === 0) { const d = near(me.at.x, me.feet, me.at.z); worst = Math.min(worst, d); if (d < 0.2) { phase[1]++; tight++; if (!seen.some((q) => Math.hypot(q.x - me.at.x, q.z - me.at.z) < 0.6)) seen.push({ x: me.at.x, z: me.at.z, d }); } }
}
/** Goes there by the keys, as somebody who knows the way; false: did not get there. */
function walkTo(x: number, z: number, run = false, dt = 1 / 60, again = 2, way?: number[]): boolean {
  const a = cell(me.at.x, me.at.z), c = cell(x, z), b = ok[c] ? c : nearest(c), L = way ?? route(ok[a] ? a : nearest(a, Math.round(me.feet * 100)), b); if (!L) return false; let i = 0; const max = (L.length * CELL) / (run ? 2 : 0.9) + 4;
  for (let t = 0; t < max; t += dt) { while (i < L.length - 1 && Math.hypot(at(L[i])[0] - me.at.x, at(L[i])[1] - me.at.z) < (again < 2 ? 0.3 : 0.55)) i++; const [tx, tz] = at(L[i]); if (i === L.length - 1 && Math.hypot(tx - me.at.x, tz - me.at.z) < 0.3) return true; follow.yaw = Math.atan2(tx - me.at.x, tz - me.at.z); step(dt, 0, 1, run); if (process.env.TRACE && Math.round(t / dt) % 60 === 0) console.log(me.at.x.toFixed(2), me.at.z.toFixed(2), me.speed.toFixed(2), "->", tx.toFixed(2), tz.toFixed(2)); } return again > 0 ? walkTo(x, z, false, dt, again - 1) : false; // (slipped off a ledge on the way: once more, slowly)
}
/** the nearest cell with room for a body that one gets to from cell `i` without going through anything (feet `y` cm high, if they matter) */
const nearest = (i: number, y = NO) => { const x = i % w, z = Math.floor(i / w); let best = i, d = 1e9; for (let b = -12; b <= 12; b++) for (let a = -12; a <= 12; a++) { const q = (z + b) * w + x + a, l = Math.hypot(a, b); if (l >= d || !ok[q] || (y !== NO && Math.abs(m.high[q] - y) > 25)) continue; let free = true; for (let t = 1; t < l * 2 && free; t++) { const c = Math.round(z + (b * t) / (l * 2)) * w + Math.round(x + (a * t) / (l * 2)); free = m.wall[c] > 4 || l < 3; } if (free) { d = l; best = q; } } return best; };

// Exact approaches from seeds 7 and 19. Starting again at the last stuck point can hide the problem.
if (process.env.APPROACHES) {
  for (const [a, b, x, z, run, hz] of [
    [125.2877, 56.2877, 131.8877, 41.8877, 0, 60],
    [135.6877, -56.5123, 142.4877, 81.2877, 0, 30],
    [0.2877, 4.0877, 27.8877, -30.5123, 1, 12],
  ]) {
    me.put(a, b, 0);
    if (!walkTo(x, z, !!run, 1 / hz)) throw Error(`stopped from ${a}, ${b} at ${me.at.x}, ${me.at.z}`);
    console.log("reached", x, z);
  }
  process.exit(0);
}

// ---- every staircase, terrace and platform: up, across, down, and the other way round
const PLACES: [string, [number, number][]][] = [["the bandstand, up its stairs and round inside", [[30, -23.6], [30, -26.6], [27.4, -29], [30, -32.6], [32.6, -29], [29, -26.4], [31, -23.6]]], ["the church's steps", [[44.2, -40.6], [46.7, -40.9], [46.7, -39.4], [44.2, -39.8]]], ["the museum's steps", [[-26, -16.4], [-26, -18.6], [-24, -18.6], [-23.4, -16.4]]], ["the bank's steps", [[13, -2.2], [13, 0.0], [10.2, 0.0], [10, -2.2]]], ["the tourist office's porch", [[-56, -13.2], [-56, -15.2], [-60.6, -15.3], [-51.4, -15.3], [-51.6, -13.2]]], ["the hotel's arcade", [[-87, -15.6], [-87, -19.8], [-96.6, -19.6], [-77.6, -19.6], [-82.6, -16]]], ["the market's hall", [[-52, -47.4], [-52, -43.4], [-55.8, -43.2], [-48, -43.4], [-52, -47.4]]], ["the town hall's arcade", [[90, 46.4], [90, 50.2], [85, 50.2], [95, 50.2], [94, 46.4]]], ["El Muelle's boards, terrace and hall", [[-30, -63], [-30, -67], [-36.2, -70], [-39.6, -69.4], [-30, -70], [-23.8, -70], [-20.4, -69.4], [-30, -72.6], [-30, -76], [-31.4, -79.2], [-31.2, -82.2], [-31.4, -79.2], [-30, -73], [-30, -63]]], ...([-96, -72, -48, -12, 12, 36, 60, 84, 108].map((x) => [`the promenade's steps to the sand at x ${x}`, [[x, -64.8], [x, -68.4], [x + 1.4, -68.6], [x, -64.4]]]) as [string, [number, number][]][]), ["the hotel's pool", [[-104.5, -23.4], [-104.6, -25.6], [-110.4, -26], [-101.6, -38], [-104.6, -23]]], ["Ximena's garden", [[-44.6, 61], [-47.4, 61.2], [-52, 66], [-60.6, 63], [-47.4, 61], [-44.4, 61.4]]], ["the bus stop and the station's front", [[-10, 43.6], [-7.4, 45.6], [38.2, 44.6], [45, 47.4], [52, 45.6]]], ["the taxi stand", [[124.2, 0], [129, 2.4], [130.6, 0.6], [132.4, -8]]]];
if (process.env.FROM) { const [a, b, c, d, r] = process.env.FROM.split(",").map(Number); me.put(a, b, 0); console.log(walkTo(c, d, !!r, 1 / 12, 0), me.at); process.exit(0); }
let failed = 0; for (const [name, way] of PLACES) for (const back of [false, true]) { const L = back ? [...way].reverse() : way; me.put(L[0][0], L[0][1], 0); let stuck = ""; for (const [x, z] of L.slice(1)) if (!walkTo(x, z)) { stuck = `did not get to ${x}, ${z}; stopped at ${me.at.x.toFixed(2)}, ${me.at.z.toFixed(2)}, ${me.at.y.toFixed(2)} high`; break; } if (stuck) { failed++; console.log(`STUCK: ${name}${back ? ", backwards" : ""}: ${stuck}`); } } console.log(`${PLACES.length * 2} ways over stairs and platforms, ${failed} failed`);
// ---- places picked at random, one after the other, walking or running, on fast and slow devices
const all: number[] = []; for (let i = 0; i < w * h; i++) if (ok[i]) all.push(i); me.put(0, -8, 0); let lost = 0, far = 0; for (let n = 0; n < N; n++) { let b = all[Math.floor(rnd() * all.length)]; if (n % 2) { const [x, z] = at(b); if (Math.hypot(x - me.at.x, z - me.at.z) > 60) { b = all[Math.floor(rnd() * all.length)]; } } const [x, z] = at(b), a = cell(me.at.x, me.at.z); const way = route(ok[a] ? a : nearest(a, Math.round(me.feet * 100)), b); if (!way) { far++; me.put(0, -8, 0); continue; } if (!walkTo(x, z, rnd() < 0.6, [1 / 60, 1 / 30, 1 / 12][n % 3], 2, way)) { lost++; if (lost < 12) console.log(`STUCK on the way to ${x.toFixed(1)}, ${z.toFixed(1)}: at ${me.at.x.toFixed(2)}, ${me.at.z.toFixed(2)}`); me.put(0, -8, 0); } } console.log(`${N} random places: ${N - lost - far} reached, ${lost} not, ${far} only by a jump`);
// ---- running straight at things: nobody gets through
console.log("seed at wall runs", s); let through = 0, tries = 0; for (let n = 0; n < N * 10; n++) { const i = all[Math.floor(rnd() * all.length)]; if (m.wall[i] >= FAR && rnd() < 0.9) continue; const [x, z] = at(i); me.put(x, z, 0); const y0 = me.feet, dir = rnd() * 6.283, dt = [1 / 60, 1 / 20, 1 / 10][n % 3]; tries++; let px = me.at.x, pz = me.at.z; for (let t = 0; t < 1.6; t += dt) { follow.yaw = dir + (rnd() - 0.5) * 0.4; step(dt, 0, 1, true); for (let q = 1; q <= 8; q++) { const X = px + ((me.at.x - px) * q) / 8, Z = pz + ((me.at.z - pz) * q) / 8; if (W.room(X, Z, me.feet, 0.3) < 0.03 && !me.air) { through++; if (through < 8) console.log(`THROUGH something at ${X.toFixed(2)}, ${Z.toFixed(2)} (from ${x.toFixed(1)}, ${z.toFixed(1)}, ${y0.toFixed(2)} high)`); break; } } px = me.at.x; pz = me.at.z; } } console.log(`${tries} runs at walls, rails and tables: ${through} got into something`);
// ---- Space at whatever can be jumped on: they must come to stand on it, or it does not count as something to jump on
console.log("seed at ledges", s); let tried = 0, up = 0; const not: string[] = []; for (let n = 0; n < N * 400 && tried < N; n++) { const i = all[Math.floor(rnd() * all.length)], [x, z] = at(i), t = m.top[i], y = m.high[i]; if (m.low[i] > 48 || m.low[i] >= m.wall[i] || t - y < 32) continue; const f = (q: number) => Math.min(FAR, m.low[q]), gx = f(i - 1) - f(i + 1), gz = f(i - w) - f(i + w); if (Math.hypot(gx, gz) < 20) continue; const dir = Math.atan2(gx, gz); if (m.wall[i] < 45) continue;
  tried++; let best = -9; for (const run of [false, true]) { me.put(x - (run ? Math.sin(dir) * 1.4 : 0), z - (run ? Math.cos(dir) * 1.4 : 0), dir); if (Math.abs(me.feet - y / 100) > 0.31) continue; for (let k = 0; k < 90; k++) { follow.yaw = dir; if (k === (run ? 14 : 3)) me.jump(); step(1 / 60, 0, k < 60 ? 1 : 0, run); if (!me.air) best = Math.max(best, me.feet); } } if (best > t / 100 - 0.06) up++; else not.push(`${x.toFixed(1)}, ${z.toFixed(1)} (${(t - y) / 100} m)`); }
console.log(`${tried} ledges tried: ${up} got up${not.length ? "; not at " + not.slice(0, 24).join("; ") : ""}`);
console.log("[jerks, close looks]", phases);
seen.sort((a, b) => a.d - b.d); console.log(`closest to any shape: ${worst.toFixed(2)} m; nearer than 0.2 m in ${tight} of ${Math.round(steps / 6)} looks${seen.length ? ": " + seen.slice(0, 14).map((q) => `${q.x.toFixed(1)}, ${q.z.toFixed(1)} (${q.d.toFixed(2)})`).join("; ") : ""}; ${jumps} jerks`); process.exit(failed + lost + through ? 1 : 0);
