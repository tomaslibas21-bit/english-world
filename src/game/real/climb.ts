// Up onto something and down again, as people do it: no hop that ends on top all at once, but a step. Up to 0.7 m one foot goes onto it, takes the weight and lifts the
// other after it; higher than that both hands go on top first. Down from a bench or a low wall one foot reaches for the ground while the other knee gives. This file knows
// where the body is at each moment (one even curve); hero-move.ts puts feet and hands to it. Both ways of steering use it: the page's (play.ts Walk) and the game's (feet.ts).
import type { Ground } from "./play";

/** On the way: `t` seconds since the first foot leaves (below 0: still walking or running up to it), of `T`. */
export interface Rise {
  t: number; T: number; /** how much higher it is (below 0: down) */ h: number; /** 1 a step, 2 with the hands, 0 down */ kind: 0 | 1 | 2;
  /** where they set out, how high their feet were; which way they go */ x: number; z: number; y: number; dir: number; X: number; Z: number;
  /** how far on the edge is, the body when the first foot leaves, and at the end */ edge: number; /** how much further on it is at one side of them (they come at it aslant) */ slant: number; from: number; to: number; /** speeds then */ v0: number; v1: number;
}
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const LOWEST = 0.3, HIGHEST = 1.05, HANDS = 0.72;
const make = (o: Omit<Rise, "X" | "Z" | "t"> & { lead: number }): Rise => { const { lead, ...q } = o; return { ...q, X: Math.sin(o.dir), Z: Math.cos(o.dir), t: -lead }; };

// During the animation there is no wall solver. Check the whole path for a post or a chair back.
function clear(g: Ground, x: number, z: number, X: number, Z: number, y: number, to: number) {
  const n = Math.ceil(to / 0.05);
  for (let i = 1; i <= n; i++) if (g.room!(x + X * to * i / n, z + Z * to * i / n, y) < 0.16) return false;
  return true;
}

/** Is there something ahead that they can get onto from here? */
export function planRise(g: Ground, x: number, z: number, feet: number, dir: number, speed: number): Rise | null {
  if (!g.floor || !g.room) return null; const X = Math.sin(dir), Z = Math.cos(dir);
  for (let s = 0.15; s < 0.85 + speed * 0.3; s += 0.025) {
    const f = g.floor(x + X * s, z + Z * s); if (f === null) return null; const h = f - feet; if (h <= LOWEST) continue; if (h > HIGHEST) return null;
    // (flat, and room for a body on it: a bench needs less than a wall one goes on along)
    let far = 0; for (const d of [0.2, 0.3, 0.42, 0.55]) { const q = g.floor(x + X * (s + d), z + Z * (s + d)); if (q === null || Math.abs(q - f) > 0.12 || g.room(x + X * (s + d), z + Z * (s + d), f) < 0.1) break; far = d; } if (!far) return null;
    const at = (w: number) => { let q = s; const up = (d: number) => { const e = g.floor!(x + X * d + Z * w, z + Z * d - X * w); return e !== null && e - feet > LOWEST; }; if (up(q)) while (q > s - 0.2 && up(q - 0.025)) q -= 0.025; else while (q < s + 0.2 && !up(q)) q += 0.025; return q; }, L = at(0.14), N = at(-0.14), low = Math.max(0.12, Math.min(s, L, N)), slant = Math.max(s, L, N) - low, run = ss(0.8, 4, speed), kind = h > HANDS ? 2 : 1, near = speed < 0.6 ? low : Math.min(low, 0.42 + 0.34 * run), v = Math.min(Math.max(speed, 0.6), 3.4), T = (kind === 2 ? mix(1.05, 0.92, run) : mix(0.72, 0.54, run) + 0.2 * (h - 0.5)) + 0.25 * Math.max(0, near - 0.42) * (1 - run);
    // Finish short of a backrest instead of letting the next step shove the body off it.
    const reach = Math.min(far, kind === 2 ? 0.32 : 0.30 + 0.28 * run);
    let to = 0, best = 0;
    for (let d = reach; d >= 0.095; d -= 0.025) {
      const a = x + X * (s + d), b = z + Z * (s + d), q = g.floor(a, b);
      if (q === null || Math.abs(q - f) > 0.12) continue;
      const room = g.room(a, b, q);
      if (room > best) { to = s + d; best = room; }
      if (best >= 0.3) break;
    }
    if (!to || !clear(g, x, z, X, Z, f, to)) return null;
    return make({ T, h, kind, x, z, y: feet, dir, edge: low, slant, from: low - near, to, v0: speed < 0.6 ? 0 : Math.min(speed, 3.4), v1: speed > 0.8 ? (kind === 2 ? Math.min(1.5, speed) : 0.72 * speed) : 0, lead: Math.max(0, low - near) / v });
  }
  return null;
}
/** The edge they are about to walk over: down with one foot first, if it is not too deep and they are not too fast. */
export function planDrop(g: Ground, x: number, z: number, feet: number, dir: number, speed: number): Rise | null {
  if (!g.floor || !g.room || speed > 2.4) return null; const X = Math.sin(dir), Z = Math.cos(dir), at = (s: number) => g.floor!(x + X * s, z + Z * s), here = at(0); if (here === null || Math.abs(here - feet) > 0.1) return null;
  for (let s = 0.03; s < 0.24 + 0.16 * Math.min(1.5, speed); s += 0.025) { const f = at(s); if (f === null) return null; const h = f - feet; if (h > -LOWEST) continue; if (h < -0.66) return null; const e = at(s + 0.38); if (e === null || Math.abs(e - f) > 0.1 || g.room(x + X * (s + 0.36), z + Z * (s + 0.36), f) < 0.2 || !clear(g, x, z, X, Z, feet, s + 0.36)) return null; return make({ T: 0.56 + 0.35 * (-h - 0.3) + 0.45 * Math.max(0, s - 0.1), h, kind: 0, x, z, y: feet, dir, edge: s, slant: 0, from: 0, to: s + 0.36, v0: Math.min(1.2, speed), v1: Math.min(1.5, speed), lead: 0 }); }
  return null;
}
/** Where the body is: how far on, how high its feet's level is over where they set out, how fast it goes on. */
export function rising(r: Rise, t = r.t): { s: number; y: number; v: number } {
  if (t <= 0) { const v = r.v0; return { s: Math.max(0, r.from + t * v), y: 0, v }; }
  const u = Math.min(1, t / r.T), D = r.to - r.from, most = (2.8 * D) / r.T, warp = r.kind ? 1 + 0.45 * (1 - (r.kind === 2 ? 0.4 : 1) * ss(0.5, 2.5, r.v0)) : 1, q = Math.pow(u, warp), a = warp > 1.01 ? 0 : Math.min(r.v0, most) * r.T, b = (Math.min(r.v1, most) * r.T) / warp, u2 = q * q, u3 = u2 * q; /* (from a stand the body rises before it goes on, or the knee would be in the wall) */
  const s = r.from + D * (3 * u2 - 2 * u3) + a * (u3 - 2 * u2 + q) + b * (u3 - u2), v = ((D * 6 * (q - u2) + a * (3 * u2 - 4 * q + 1) + b * (3 * u2 - 2 * q)) * warp * Math.pow(Math.max(u, 1e-4), warp - 1)) / r.T;
  return { s, y: r.h * (r.kind === 0 ? ss(clamp(0.8 * r.edge / D - 0.05, 0.08, 0.42), 0.92, u) : r.kind === 1 ? ss(0.26, 1.0, u) : ss(0.12, 0.96, u)), v: Math.max(0, v) };
}
/** When each foot is on its way (shares of T): the first one, the other one. */
export const STEPS_UP: Record<0 | 1 | 2, [number, number, number, number]> = { 0: [0.06, 0.72, 0.62, 1.0], 1: [0.0, 0.40, 0.50, 0.98], 2: [0.22, 0.58, 0.32, 0.94] };
export { clamp };
