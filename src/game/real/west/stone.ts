// Stones laid by hand: walls, floors, steps, columns. Every stone is there as a shape (its edges worn, its face a little out or in,
// a little askew), with the joints between them deep and dark; what is finer is painted (surfaces.ts "limestone") and what the weather
// has done to them is worked out where they stand (moss where it is damp, lichen in the sun, black streaks under the edges).
import * as THREE from "three";
import { rng, type Kit, type RGB, type V3 } from "../kit";
import { MORE, type Look } from "../materials";
import { noise, type P2 } from "./plan";

/** One layer of stones. `h`: how high, `out`: how far it stands out (mouldings), `len`: how long its stones are, `vs`: its own rows instead of the usual five: how far up, and what is there (joint, edge, middle), more out there. */
export interface Course { h: number; out?: number; len?: [number, number]; tone?: number; joint?: number; vs?: [number, "j" | "e" | "m", number?][]; /** how uneven its stones stand */ rough?: number }
export interface Laid { mat?: string; /** how long it is, and what comes at `s` along it, `v` up, `out` from its face */ L: number; map(s: number, v: number, out: number): V3; courses: Course[]; seed: number; /** places along it that need points (corners), how far each side of them, and how much is worn off there */ at?: number[]; side?: number; worn?: number; /** it closes to a ring */ ring?: boolean; joint?: number; len?: [number, number]; tint?: RGB; lm?: number; /** how many stones are missing (0 to 1) */ miss?: number; rough?: number; /** pieces no longer than this */ cut?: number; /** the first stone's v */ v0?: number; /** how much greener and darker towards its foot */ damp?: number; /** 0: no joints filled with mortar */ mortar?: number; fine?: boolean; noCast?: boolean; pc?: boolean; /** a broken wall: how high it still stands there (v). Stones that would stand higher are gone: one sees the top of those under them, going in `shelf` metres */ stands?(s: number): number; shelf?: number; /** changes a point's colour */ dye?(s: number, v: number, c: RGB): RGB }

const TONES: RGB[] = [[1.06, 1.02, 0.94], [0.94, 0.92, 0.87], [1.16, 1.10, 0.99], [0.84, 0.83, 0.80], [1.08, 1.0, 0.86], [0.99, 0.98, 0.95]];
export const n3 = (x: number, y: number, z: number) => noise(x + y * 0.71 + 17, z - y * 0.93 + 5);
/** Lays courses of stones over whatever `map` says. */
export function laid(k: Kit, o: Laid) {
  const r = rng(o.seed), side = o.side ?? 0.05, tint = o.tint ?? [1, 1, 1], at = (o.at ?? []).slice().sort((a, b) => a - b); let v = o.v0 ?? 0, up0: { v: number; on: [number, number][] }[] = []; const under = (s: number) => { for (let i = up0.length - 1; i >= 0; i--) if (up0[i].on.some(([a, b]) => s >= a - 1e-6 && s < b - 1e-6 + (b >= o.L - 1e-6 ? 1 : 0))) return up0[i].v; return o.v0 ?? 0; };
  o.courses.forEach((c, row) => {
    const [l0, l1] = c.len ?? o.len ?? [0.34, 0.62], J = c.joint ?? o.joint ?? 0.045, e = Math.min(0.03, c.h * 0.14), rough = c.rough ?? o.rough ?? 1;
    // where the stones end
    const B: number[] = [0]; let s = o.ring || row % 2 ? l0 + r() * (l1 - l0) * 0.6 : (l0 + r() * (l1 - l0)); while (s < o.L - l0 * 0.55) { const near = at.find((a) => Math.abs(a - s) < Math.max(0.13, side + 0.07)); if (near !== undefined) { const t = near + Math.max(0.15, side + 0.09) * (1 + r()); if (t > o.L - l0 * 0.5 || t - B[B.length - 1] > l1 * 2.2) { /* (a long corner stone) */ } s = Math.min(t, o.L); if (s >= o.L - l0 * 0.4) break; } B.push(s); s += l0 + r() * (l1 - l0) + (r() < 0.12 ? l0 * 0.7 : 0); } B.push(o.L);
    // its points along: joint, edge, some in the middle, edge
    interface Col { s: number; k: "j" | "e" | "m" | "c"; q: number } const C: Col[] = [], S: { d: number; a: number; b: number; t: RGB; u: number; w: number; up: number; dn: number; gone: boolean; /** 1: gone, one sees what it lay on */ off: number }[] = [];
    for (let i = 0; i < B.length - 1; i++) {
      const a = B[i], b = B[i + 1], w = b - a, g = Math.min(0.032, w * 0.13), gone = !!o.miss && r() < o.miss && w < l1 * 1.3, T = TONES[Math.floor(r() * TONES.length)], q = (0.9 + r() * 0.2) * (c.tone ?? 1) * (gone ? 0.5 : 1);
      S.push({ d: gone ? -0.1 - r() * 0.12 : (r() - 0.42) * 0.034 * rough, a: (r() - 0.5) * 0.03 * rough, b: (r() - 0.5) * 0.03 * rough, t: [T[0] * q, T[1] * q, T[2] * q], u: r() * 4.2, w: r() * 4.2, up: r() * Math.min(0.035, c.h * 0.12) * rough, dn: r() * Math.min(0.02, c.h * 0.08) * rough, gone, off: o.stands && o.stands((a + b) / 2) < v + c.h * 0.6 ? 1 : 0 });
      C.push({ s: a, k: "j", q: i }, { s: a + g, k: "e", q: i }); const mid: Col[] = at.filter((x) => x > a + g && x < b - g).flatMap((x): Col[] => [...(x - side > a + g + 0.02 ? [{ s: x - side, k: "m", q: i } as Col] : []), { s: x, k: "c", q: i }, ...(x + side < b - g - 0.02 ? [{ s: x + side, k: "m", q: i } as Col] : [])]);
      if (!mid.length || w > 0.7) for (let m = 1, n = Math.max(1, Math.round(w / 0.42)); m <= n; m++) { const x = a + (w * m) / (n + 1); if (!mid.some((y) => Math.abs(y.s - x) < 0.09)) mid.push({ s: x, k: "m", q: i }); } C.push(...mid.sort((x, y) => x.s - y.s), { s: b - g, k: "e", q: i });
    } C.push({ s: o.L, k: "j", q: B.length - 2 });
    const vs = c.vs ?? ([[-0.012, "j"], [e, "e"], [c.h * (0.42 + r() * 0.16), "m"], [c.h - e, "e"], [c.h + 0.012, "j"]] as [number, "j" | "e" | "m", number?][]), out = c.out ?? 0, below = row ? Math.min(out, o.courses[row - 1].out ?? 0) : out, above = row < o.courses.length - 1 ? Math.min(out, o.courses[row + 1].out ?? 0) : out;
    const put = (from: number, to: number) => {
      if (o.stands && C.slice(from, to + 1).every((p) => S[p.q].off && (under(p.s) < v - 0.01 || under(p.s) <= (o.v0 ?? 0) + 0.01))) return; // (what lies under it is gone too: seen already)
      const P: V3[][] = [], cols: number[] = [], uvs: number[] = []; vs.forEach(([y, kind, more], j) => { P.push(C.slice(from, to + 1).map((p) => {
        const q = S[p.q], full = o.mortar === 0 ? 0 : Math.min(1, Math.max(0, (n3((o.ring && p.s > o.L - 1e-6 ? 0 : p.s) * 0.55 + o.seed * 1.3, (v + y) * 0.8, o.seed) - 0.56) * 6)), inJ = p.k === "j" || kind === "j", u = (p.s - B[p.q]) / (B[p.q + 1] - B[p.q]) - 0.5, w = y / c.h - 0.5, up = !inJ && kind === "e" ? (w > 0 ? -q.up : q.dn) : 0; let d = out + (more ?? 0); if (kind === "j") d = (j === 0 ? below : j === vs.length - 1 ? above : out) + (more ?? 0); if (inJ) d -= (p.k === "j" && kind === "j" ? J * 1.15 : J) * (kind === "j" ? 1 : 1 - 0.55 * full); else { d += q.d + q.a * u + q.b * w + (n3(p.s * 3.1 + o.seed, (v + y) * 3.3, row * 0.7) - 0.5) * 0.034 * rough; if (p.k === "e" || kind === "e") d -= 0.006 + 0.008 * r(); if (p.k === "c") d -= (o.worn ?? 0.03) * (0.4 + r() * 1.1); }
        const flat = q.off ? j / (vs.length - 1) : 0; if (q.off && under(p.s) <= (o.v0 ?? 0) + 0.01) { cols.push(0.5, 0.5, 0.5); uvs.push(p.s, 0); return o.map(p.s, (o.v0 ?? 0) + 0.02, -(o.shelf ?? 0.6) * 0.5); } // (nothing stands there at all)
        const x = q.off ? o.map(p.s, under(p.s) - 0.035 + (inJ && j < vs.length - 1 ? 0 : 0.05 * n3(p.s * 2.7 + o.seed, j * 1.3, v)) * (j ? 1 : 0), (j ? 0.0 : -0.01) + below - flat * (o.shelf ?? 0.6)) : o.map(p.s, v + y + up, d), f = q.off ? 0.62 + 0.3 * n3(p.s * 4, j * 2.1, v * 3) : inJ ? (p.k === "j" && kind === "j" ? 0.48 + 0.34 * full : 0.6 + 0.3 * full) : p.k === "e" || kind === "e" ? 0.98 + 0.12 * r() : 0.94 + 0.12 * r(), low = o.damp ? Math.max(0, 1 - (v + y) / o.damp) : 0; let t: RGB = [q.t[0] * f * (1 - 0.28 * low), q.t[1] * f * (1 - 0.18 * low), q.t[2] * f * (1 - 0.36 * low)]; if (o.dye) t = o.dye(p.s, v + y, t); cols.push(...t); uvs.push(p.s + q.u, v + (q.off ? flat * (o.shelf ?? 0.6) : y) + q.w); return x; })); });
      k.grid(o.mat ?? "w-stone", P, { tint, cols, uvs, lm: (o.lm ?? 9) * 1.4, fine: o.fine, noCast: o.noCast, pc: o.pc });
    };
    let from = 0; for (let i = 1; i < C.length; i++) if (i === C.length - 1 || (C[i].k === "j" && C[i].s - C[from].s > (o.cut ?? 4.4) - 0.6)) { put(from, i); from = i; }
    v += c.h;
    up0.push({ v: v, on: S.flatMap((q, i): [number, number][] => (q.off ? [] : [[B[i], B[i + 1]]])) });
  }); return v;
}

/** A wall's foot: its line (outside is on the right), closed or not. Corners are cut round a little. */
export function line(path: P2[], closed = true) {
  const n = path.length, m = closed ? n : n - 1, E = Array.from({ length: m }, (_, i) => { const a = path[i], b = path[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return { a, l, t: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as P2 }; }), S = [0]; for (const e of E) S.push(S[S.length - 1] + e.l); const L = S[m];
  const nor = (i: number): P2 => { const t = E[i].t; return [-t[1], t[0]]; };
  /** the place `s` along it, `out` from it */
  const p = (s: number, out: number): P2 => { let i = 0; const eps = 1e-6; while (i < m - 1 && s > S[i + 1] + eps) i++; const e = E[i], u = s - S[i], N = nor(i); let x = e.a[0] + e.t[0] * u, z = e.a[1] + e.t[1] * u, j = -1, q = -1; if (u < eps && (i > 0 || closed)) { j = (i + m - 1) % m; q = i; } else if (e.l - u < eps && (i < m - 1 || closed)) { j = i; q = (i + 1) % m; } if (j >= 0) { const a = nor(j), b = nor(q), k = 1 + a[0] * b[0] + a[1] * b[1]; x += ((a[0] + b[0]) / k) * out; z += ((a[1] + b[1]) / k) * out; return [x, z]; } return [x + N[0] * out, z + N[1] * out]; };
  return { L, p, at: closed ? S.slice(1, m) : S.slice(1, m), corners: S };
}
export const rect = (x0: number, z0: number, x1: number, z1: number): P2[] => [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
/** A wall round a line. `lean`: how far it leans in for each metre up; `top`: how high it still stands at a place (broken walls). */
export function wall(k: Kit, path: P2[], y: number, o: Omit<Laid, "L" | "map" | "at" | "ring"> & { closed?: boolean; lean?: number; top?(x: number, z: number): number; /** its top follows `top` exactly instead of stone by stone (under a coping) */ smooth?: boolean }) {
  const l = line(path, o.closed ?? true), T = o.top; return laid(k, { ...o, stands: T && !o.smooth ? (s) => { const [x, z] = l.p(s, -0.15); return T(x, z) - y; } : undefined, L: l.L, ring: o.closed ?? true, at: l.at, map: (s, v, out) => { const [x, z] = l.p(s, out - v * (o.lean ?? 0)), h = y + v; return [x, T && o.smooth ? Math.min(h, T(x, z)) : h, z]; } });
}
/** Slabs on the ground or on a roof, their rows along x; `at(x, z)`: how high they lie. */
export function paving(k: Kit, x0: number, z0: number, x1: number, z1: number, at: (x: number, z: number) => number, o: Omit<Laid, "L" | "map" | "courses"> & { row?: [number, number] }) {
  const r = rng(o.seed + 7), C: Course[] = [], [a, b] = o.row ?? [0.42, 0.7]; let v = 0; const D = z1 - z0; while (v < D - 0.02) { let h = a + r() * (b - a); if (D - v - h < a * 0.6) h = D - v; C.push({ h }); v += h; }
  laid(k, { joint: 0.03, len: [0.45, 0.95], rough: 0.7, noCast: true, ...o, L: x1 - x0, courses: C, map: (s, w, out) => [x0 + s, at(x0 + s, z1 - w) + out, z1 - w] });
}
/** A stone by itself, lying about: a block with worn corners, or (`round`) a boulder. */
export function lump(k: Kit, x: number, y: number, z: number, w: number, h: number, d: number, rot: number, seed: number, o: { mat?: string; tilt?: [number, number]; round?: number; /** how round it is seen from above, if otherwise (1: a drum) */ plan?: number; tint?: RGB; lm?: number; seg?: number; sink?: number; pc?: boolean; /** how uneven (1) */ rough?: number; /** its turn when it lies on its side (a drum) */ lie?: boolean } = {}) {
  const r = rng(seed), n = o.seg ?? 14, m = Math.max(5, Math.round(n * 0.55)), pw = o.round ?? 0.32, ph = o.plan ?? pw, ro = o.rough ?? 1, T = TONES[Math.floor(r() * TONES.length)], P: V3[][] = [], cols: number[] = [], uvs: number[] = [], sg = (c: number, p: number) => Math.sign(c) * Math.pow(Math.abs(c), p), e = new THREE.Euler((o.lie ? Math.PI / 2 : 0) + (o.tilt?.[0] ?? (r() - 0.5) * 0.2), rot, o.tilt?.[1] ?? (r() - 0.5) * 0.2, "YXZ"), v = new THREE.Vector3();
  for (let j = 0; j <= m; j++) { const row: V3[] = [], a = -Math.PI / 2 + (Math.PI * j) / m; for (let i = 0; i <= n; i++) { const b = -((i % n) / n) * Math.PI * 2, cx = sg(Math.cos(a), pw) * sg(Math.cos(b), ph), cz = sg(Math.cos(a), pw) * sg(Math.sin(b), ph), cy = sg(Math.sin(a), pw), q = 1 + (n3(cx * 1.7 + seed, cy * 1.9, cz * 1.7 + seed * 0.3) - 0.5) * 0.34 * ro + (n3(cx * 4.7 + seed, cy * 4.3, cz * 4.9) - 0.5) * 0.12 * ro; v.set((cx * w * q) / 2, (cy * h * q) / 2, (cz * d * q) / 2).applyEuler(e); row.push([x + v.x, y + h / 2 + v.y - (o.sink ?? 0), z + v.z]); const s = (0.72 + 0.3 * Math.min(1, (cy + 1) * 0.8)) * (0.94 + 0.1 * r()); cols.push(T[0] * s, T[1] * s, T[2] * s); uvs.push((i / n) * (w + d) * 1.5 + seed * 0.37, (j / m) * (h + w) + seed * 0.71); } P.push(row); }
  k.grid(o.mat ?? "w-block", P, { tint: o.tint, cols, uvs, lm: (o.lm ?? 6) * 1.4, pc: o.pc });
}

/** What the weather does to stone (GLSL, before the colour is used). `vColor.rgb` is the stone's own tone, dark in the joints. */
const WEATHER = (pc: boolean, wet: boolean, carved: boolean) => `
  { vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); float up = wn.y, joint = 1. - smoothstep(.42, .8, dot(vColor.rgb, vec3(.34)));
    vec2 sp = abs(wn.y) > .7 ? vW.xz : vec2(abs(wn.x) > abs(wn.z) ? vW.z : vW.x + 40., vW.y); float big = mn(vW.xz * .37 + vW.y * .21 + 3.) * .6 + mn(sp * 1.1 + 11.) * .4, mid = mn(sp * 3.3 + 5.), fine = mn(sp * 13.) * .6 + mn(sp * 31.) * .4;
    ${wet ? "alb *= vec3(1.12, 1.07, .98);" : `alb = mix(vec3(.475, .445, .375), alb * vec3(1.36, 1.3, 1.2), ${carved ? ".22" : ".5"});`} float shy = smoothstep(.25, -.5, dot(wn, vec3(-.66, .1, .55)));
    // black where water has run and dried, longest under the edges
    float run = smoothstep(.47, .74, mn(vec2(sp.x * 5.1, sp.y * .55 + 7.)) * .62 + mn(vec2(sp.x * 13., sp.y * 1.1)) * .2 + big * .32) * (1. - smoothstep(.35, .75, up)); alb = mix(alb, alb * vec3(.36, .35, .345), run * ${carved ? ".3" : ".66"});
    float pat = smoothstep(.50, .74, big * .58 + mid * .28 + fine * .26); alb = mix(alb, alb * vec3(.50, .49, .47), pat * ${carved ? ".25" : ".55"});
    // what is left of the plaster and its paint: it has come off in flakes
    { float lum = dot(vColor.rgb, vec3(.34)), pr = clamp((vColor.r / max(vColor.g, .02) - 1.13) * 4., 0., 1.), pb = clamp((vColor.b / max(vColor.r, .02) - .96) * 4., 0., 1.), pt = max(pr, pb), fl = smoothstep(.53, .60, mn(sp * 5.3 + 2.) * .4 + mn(sp * 17.) * .28 + mn(sp * 47.) * .16 + gH * .22 + (pt - .5) * .3); alb = mix(alb, alb * (lum * vec3(1.02, 1., .95)) / max(vColor.rgb, vec3(.05)), pt * (1. - fl)); alb = mix(alb, vec3(dot(alb, vec3(.34))) * vec3(1.05, 1., .94) * 1.06, pt * fl * .5); }
    // lichen: pale rings and patches, a few orange
    vec2 lc = sp * ${pc ? "7.3" : "6."}; vec2 li = floor(lc), lf = fract(lc) - .5; float lh = mh(li + 3.7), lr = .12 + .34 * mh(li + 9.1), ld = length(lf - (vec2(mh(li + 1.3), mh(li + 5.9)) - .5) * .4) + (fine - .5) * .36 + (mid - .5) * .16; float li1 = smoothstep(lr, lr - .09, ld) * step(.62 - .25 * big, lh) * smoothstep(.35, .6, big + .1 * up); alb = mix(alb, lh > .965 ? vec3(.62, .30, .07) : vec3(.62, .62, .54) * (.75 + .5 * fine), li1 * ${carved ? ".16" : ".4"} * (1. - joint));
    // moss and small green things: in the joints, on what lies flat, on the sides that see no sun, near the ground
    float low = smoothstep(1.1, .05, vW.y) * .14 + smoothstep(.3, .0, vW.y) * .08, mo = smoothstep(.62, .88, big * .42 + mid * .26 + fine * .18 + joint * .34 + max(up, 0.) * .13 + shy * .15 + low)${carved ? " * .5" : ""}; vec3 mc = mix(vec3(.040, .056, .016), vec3(.105, .125, .038), fine) * (.8 + .5 * mid); alb = mix(alb, mc / max(vColor.rgb, vec3(.35)), mo * .86); gMoss = mo;
    alb *= .74 + .36 * smoothstep(.15, .7, gH);${wet ? `
    // the sea: a dark wet band, green weed below it, white salt over it
    float sea = -.125 + .09 * sin(uTime * .8 + vW.x * .5) + (mid - .5) * .5, wt = smoothstep(.36, .08, vW.y - sea), al = smoothstep(.2, -.12, vW.y - sea); gWet = wt; alb = mix(alb, alb * vec3(.34, .33, .30), wt * .9); alb = mix(alb, vec3(.045, .055, .018) * (.6 + fine), al * .7);` : ""}
  }`;
const TRI = (o: { wet?: boolean }) => `{ vec3 wn = inverseTransformDirection(normalize(vNormal), viewMatrix); vec3 w3 = pow(abs(wn), vec3(5.)); w3 /= w3.x + w3.y + w3.z; vec3 q = vW * ${o.wet ? ".3333" : ".42"}; vec4 a = texture2D(map, q.zy), b = texture2D(map, q.xz), c = texture2D(map, q.xy); gTx = a * w3.x + b * w3.y + c * w3.z; alb = gTx.rgb * gTx.rgb; vec4 na = texture2D(normalMap, q.zy), nb = texture2D(normalMap, q.xz), nc = texture2D(normalMap, q.xy); gH = na.a * w3.x + nb.a * w3.y + nc.a * w3.z; vec3 d = vec3(0.); vec2 t = na.xy * 2. - 1.; d += w3.x * vec3(0., t.y, t.x); t = nb.xy * 2. - 1.; d += w3.y * vec3(t.x, 0., t.y); t = nc.xy * 2. - 1.; d += w3.z * vec3(t.x, t.y, 0.); gBend = d; }`;
/** `w-stone` laid blocks, `w-block` loose ones, `w-carved` what is carved (calmer, so that one can read it), `w-rock` the point (wet where the sea reaches it). */
const kind = (name: string, env: number, bump: number, o: { tri?: number; wet?: boolean; carved?: boolean }) => { MORE[name] = { surf: o.wet ? "karst" : "hewn", env, bump, more: { key: name, head: "\nfloat gMoss = 0., gWet = 0.; vec3 gBend = vec3(0.);", alb: (o.tri ? TRI(o) : "") + "/*W*/", rough: o.wet ? " roughnessFactor = mix(mix(roughnessFactor, 1., gMoss), .28, gWet * .85);" : " roughnessFactor = mix(roughnessFactor, 1., gMoss);", edit: (sh, L) => weather(sh, L, o) } }; };
kind("w-stone", 0.14, 0.75, {}); kind("w-block", 0.14, 1, { tri: 1.1 }); kind("w-carved", 0.12, 0.35, { carved: true }); kind("w-rock", 0.35, 1, { tri: 1.45, wet: true });
function weather(sh: { fragmentShader: string }, L: Look, o: { tri?: number; wet?: boolean; carved?: boolean }) {
  const pc = L.tier === "pc"; sh.fragmentShader = sh.fragmentShader.replace("/*W*/", WEATHER(pc, !!o.wet, !!o.carved)).replace("#include <normal_fragment_maps>", `${o.tri ? `normal = normalize((viewMatrix * vec4(normalize(inverseTransformDirection(normalize(vNormal), viewMatrix) + gBend * ${o.tri.toFixed(2)}), 0.)).xyz);` : "#include <normal_fragment_maps>"}
    ${pc && !o.tri ? "{ vec3 dn = texture2D(normalMap, vNormalMapUv * 3.7 + .31).xyz * 2. - 1.; normal = normalize(normal + tbn * vec3(dn.xy * .28, 0.) * (1. - smoothstep(4., 11., length(vViewPosition)))); }" : ""} normal = normalize(mix(normal, normalize(vNormal), gMoss * .55));`);
}
