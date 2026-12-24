// Where the town is used and where dirt gathers, for all its ground at once: one picture as large as the town, drawn when it loads (nothing to
// download). Red: dirt (gutters, the foot of walls, under trees, oil). Green: worn smooth (wheels, the ways people take). Blue: sand and dust.
// materials.ts mixes it into streets, pavements, kerbs and the lowest part of the walls.
import * as THREE from "three";
import { sheetOnce } from "../thrift";
import { rng } from "../kit";
import { WEAR, type Tier } from "../materials";
import { TREES } from "../plants";
import { BENDS, EW, LOTS, NS, PARKED, STEPS } from "./plan";
import { BLOCKS } from "./ground";

/** x from, z from, width, depth (metres) */
const AREA = [-116, -90, 304, 190] as const;
type P2 = [number, number];

export function makeWear(tier: Tier): THREE.Texture {
  const px = tier === "pc" ? 10 : 6, c = document.createElement("canvas"); c.width = Math.round(AREA[2] * px); c.height = Math.round(AREA[3] * px);
  const g = c.getContext("2d")!, r = rng(2027); g.fillStyle = "#000"; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = "lighter";
  // (three soft dabs, one a colour, laid down again and again: quick on phones, and it needs no blur, which Safari lacks)
  const dab = ["255,0,0", "0,255,0", "0,0,255"].map((q) => { const d = document.createElement("canvas"); d.width = d.height = 48; const x = d.getContext("2d")!, a = x.createRadialGradient(24, 24, 0, 24, 24, 24); a.addColorStop(0, `rgba(${q},1)`); a.addColorStop(0.45, `rgba(${q},.62)`); a.addColorStop(1, `rgba(${q},0)`); x.fillStyle = a; x.fillRect(0, 0, 48, 48); return d; });
  const DIRT = 0, WORN = 1, SAND = 2, put = (k: number, x: number, z: number, w: number, d: number, a: number, rot = 0) => { g.globalAlpha = Math.min(0.85, a * 1.9); if (!rot) { g.drawImage(dab[k], (x - w / 2 - AREA[0]) * px, (z - d / 2 - AREA[1]) * px, w * px, d * px); return; } g.save(); g.translate((x - AREA[0]) * px, (z - AREA[1]) * px); g.rotate(rot); g.drawImage(dab[k], (-w / 2) * px, (-d / 2) * px, w * px, d * px); g.restore(); };
  /** dabs along a line, moved `off` to its left, unevenly strong */
  const line = (k: number, a: P2, b: P2, off: number, w: number, s: number, step = 0.55, loose = 0.12) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 0.05) return; const u: P2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: P2 = [u[1], -u[0]], rot = Math.atan2(u[1], u[0]); let slow = r(); for (let t = 0; t < l; t += step) { slow += (r() - slow) * 0.16; const o = off + (r() - 0.5) * loose * 2, m = w * (0.7 + r() * 0.6); put(k, a[0] + u[0] * t + n[0] * o, a[1] + u[1] * t + n[1] * o, step * 2.6, m, s * (0.35 + slow * 1.1), rot); } };
  const path = (k: number, p: P2[], off: number, w: number, s: number, step?: number, loose?: number) => { for (let i = 1; i < p.length; i++) line(k, p[i - 1], p[i], off, w, s, step, loose); };
  const cloudy = (k: number, x0: number, z0: number, x1: number, z1: number, n: number, size: number, s: number) => { for (let i = 0; i < n; i++) { const q = size * (0.4 + r() * 1.1); put(k, x0 + r() * (x1 - x0), z0 + r() * (z1 - z0), q, q * (0.5 + r() * 0.6), s * (0.3 + r() * 0.9), r() * 3.1 + 0.01); } };

  /** a block's kerb as built (ground.ts): its sides with a pavement, the corners at the crossings rounded */
  const kerbs = BLOCKS.map((b) => { const n = b.p.length, w = b.p.map((q, i) => b.walk(i, q, b.p[(i + 1) % n])), dir = b.p.map((q, i): P2 => { const e = b.p[(i + 1) % n], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1; return [(e[0] - q[0]) / l, (e[1] - q[1]) / l]; }), runs: P2[][] = []; let run: P2[] = [];
    for (let i = 0; i <= n; i++) { const k = i % n, a = dir[(k + n - 1) % n], c = dir[k], q = b.p[k], round = a[0] * c[1] - a[1] * c[0] < -0.9 && w[k] && w[(k + n - 1) % n]; if (round) { const o: P2 = [q[0] - a[0] * 2.4 + c[0] * 2.4, q[1] - a[1] * 2.4 + c[1] * 2.4]; for (let j = 0; j <= 6; j++) { const s = (j / 6) * Math.PI / 2, u = Math.cos(s), v = Math.sin(s); run.push([o[0] - c[0] * 2.4 * u + a[0] * 2.4 * v, o[1] - c[1] * 2.4 * u + a[1] * 2.4 * v]); } if (i === 0) run = run.slice(-1); } else run.push([q[0], q[1]]); if (i < n && !w[k]) { if (run.length > 1) runs.push(run); run = []; } }
    if (run.length > 1) runs.push(run); return runs; }).flat();
  // ---- gutters: water carries dirt along every kerb, and leaves it where it stands longest; the kerb's own edge and a strip of the pavement get a little
  for (const p of kerbs) { path(DIRT, p, -0.16, 0.55, 0.3, 0.6, 0.06); path(DIRT, p, -0.5, 1.5, 0.09, 1.1, 0.25); path(SAND, p, -0.2, 0.5, 0.16, 0.9, 0.1); path(DIRT, p, 0.12, 0.35, 0.1, 0.5, 0.05); }
  // ---- wheels: two smooth ways a lane, oil between them, more of it before the crossings
  const lanes = (p: P2[], w: number, s = 1) => { for (const q of [-1, 1]) { const m = q * w * 0.24; for (const e of [-0.78, 0.78]) path(WORN, p, m + e, 0.62, 0.2 * s, 1.3, 0.16); path(DIRT, p, m, 0.7, 0.07 * s, 1.5, 0.12); } };
  for (const [z, w, a, b] of EW) lanes([[Math.max(a, AREA[0]), z], [Math.min(b, AREA[0] + AREA[2]), z]], w); for (const [x, w, a, b] of NS) lanes([[x, a], [x, b]], w); for (const b of BENDS) lanes(b.p, b.w);
  for (const [z, w] of EW) for (const [x, v] of NS) { if (z === 76 && x !== 0) continue; for (const s of [-1, 1]) { for (let i = 0; i < 7; i++) { put(DIRT, x + s * (v / 2 + 4 + r() * 5), z + s * w * 0.24 + (r() - 0.5) * 0.7, 0.5 + r(), 0.3 + r() * 0.5, 0.2 + r() * 0.25); put(DIRT, x - s * v * 0.24 + (r() - 0.5) * 0.7, z + s * (w / 2 + 4 + r() * 5), 0.3 + r() * 0.5, 0.5 + r(), 0.2 + r() * 0.25); }
    // (the turn round each corner)
    for (const t of [-1, 1]) { const cx = x + s * (v / 2 + 2.4), cz = z + t * (w / 2 + 2.4); for (const q of [3.4, 4.9]) { const p: P2[] = []; for (let i = 0; i <= 9; i++) { const a = (i / 9) * Math.PI * 0.5; p.push([cx - s * Math.cos(a) * q, cz - t * Math.sin(a) * q]); } path(WORN, p, 0, 0.5, 0.13, 0.8, 0.1); } } } }
  // ---- where cars stand they drip
  const drips = (x: number, z: number, rot: number, s = 1) => { const u: P2 = [Math.cos(rot), Math.sin(rot)]; for (let i = 0; i < 6; i++) { const t = 1.3 + (r() - 0.5) * 1.1, o = (r() - 0.5) * 0.7; put(DIRT, x + u[0] * t - u[1] * o, z + u[1] * t + u[0] * o, 0.25 + r() * 0.6, 0.25 + r() * 0.5, (0.25 + r() * 0.4) * s); } put(DIRT, x, z, 3.4, 1.7, 0.12 * s, rot + 0.01); };
  for (const [, x, z, rot] of PARKED) drips(x, z, -rot); for (const x of [78.5, 82, 86, 90]) for (let i = 0; i < 2; i++) drips(x, 20 + r(), Math.PI / 2, 0.8); for (const x of [107.4, 111.4, 115.4]) for (const s of [-1.9, 1.9]) { drips(x + s, 7, Math.PI / 2, 1.2); line(WORN, [x + s, -3], [x + s, 13], 0, 2.2, 0.12, 1.2); }
  // ---- the foot of every house: splashes from the rain, dust where nobody walks; the way out of each door is trodden smooth
  for (const l of LOTS) { const x0 = l.x - l.w / 2, x1 = l.x + l.w / 2, z0 = l.z - l.d / 2, z1 = l.z + l.d / 2, p: P2[] = [[x0, z1], [x1, z1], [x1, z0], [x0, z0], [x0, z1]]; path(DIRT, p, -0.18, 0.7, 0.26, 0.6, 0.06); path(SAND, p, -0.12, 0.4, 0.2, 0.7, 0.05);
    for (const [x, z] of p.slice(0, 4)) { put(SAND, x, z, 1.4, 1.4, 0.4); put(DIRT, x, z, 1.1, 1.1, 0.25); }
    const f: P2 = ({ s: [0, 1], n: [0, -1], e: [1, 0], w: [-1, 0] } as Record<string, P2>)[l.face], right: P2 = [f[1], -f[0]], W = f[0] ? l.d : l.w, D = f[0] ? l.w : l.d, o = l.door - W / 2, dx = l.x + f[0] * (D / 2) + right[0] * o, dz = l.z + f[1] * (D / 2) + right[1] * o;
    for (let i = 0; i < 9; i++) put(WORN, dx + f[0] * (0.4 + i * 0.32) + (r() - 0.5) * 0.4, dz + f[1] * (0.4 + i * 0.32) + (r() - 0.5) * 0.4, 1.5 + i * 0.14, 1.5 + i * 0.14, 0.17 - i * 0.012); }
  // ---- the middle of every pavement is walked bright; gum, spills and stains beside it
  for (const p of kerbs) { path(WORN, p, 1.75, 1.7, 0.13, 1.4, 0.3); path(DIRT, p, 0.95, 0.9, 0.08, 2.1, 0.5); }
  // ---- the square: worn round the kiosk and along the ways across it, dark where the stalls stand
  { const K: P2 = [30, -31]; for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 7 + r() * 3; put(WORN, K[0] + Math.cos(a) * d, K[1] + Math.sin(a) * d, 2.6, 2.2, 0.12); } for (const q of [[8, -47], [8, -16], [62, -47], [50, -16], [30, -14], [30, -49]] as P2[]) line(WORN, K, q, 0, 2.8, 0.13, 1.2, 0.5); cloudy(DIRT, 7, -48, 48, -15, 130, 1.5, 0.2); cloudy(DIRT, 7, -49, 66, -44, 70, 1.6, 0.3); cloudy(DIRT, -62, -31, -42, -27, 34, 1.5, 0.3); }
  for (const [x, z, s] of TREES) { if (z < -62) continue; for (let i = 0; i < 14; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * 2.8 * s; put(DIRT, x + Math.cos(a) * d, z + Math.sin(a) * d, 0.5 + r() * 1.3, 0.5 + r(), 0.11); } }
  // ---- sand: blown up from the beach, thinner with every street, lying longest in gutters and corners
  for (let i = 0; i < (tier === "pc" ? 1500 : 900); i++) { const t = r() ** 1.9, z = -65.6 + t * 26, q = 0.8 + r() * 2.6; put(SAND, -112 + r() * 236, z, q * 1.7, q * 0.6, 0.3 * (1 - t) * (0.3 + r())); } for (const [a, b] of STEPS) for (let i = 0; i < 26; i++) put(SAND, (a + b) / 2 + (r() - 0.5) * 6, -65.2 + r() * r() * 8, 1.6, 1, 0.3);
  cloudy(DIRT, AREA[0], -60, AREA[0] + AREA[2], 82, 1100, 2.2, 0.12); cloudy(DIRT, AREA[0], -60, AREA[0] + AREA[2], 82, 260, 5.5, 0.1); cloudy(SAND, AREA[0], -60, AREA[0] + AREA[2], 82, 420, 3, 0.12);

  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.flipY = false; t.anisotropy = 4; t.name = "real-wear"; sheetOnce(t); WEAR.map.value = t; WEAR.at.value.set(AREA[0], AREA[1], 1 / AREA[2], 1 / AREA[3]); return t;
}
