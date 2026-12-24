// What grows west of the town: the low jungle that closes the cenote's grounds, the ceibas over it, palms that lean to the
// water, scrub in the meadow, ferns and big leaves in the shade; and the grass itself, blade by blade round the camera.
// The shapes are the town's (green/), the places the game's own where it has them (plan.ts).
import * as THREE from "three";
import { rng, type V3 } from "../kit";
import { Plants, type Place, type Version } from "../green/herd";
import { SHEET, SPRIG, sprigs, type Sheet } from "../green/leaves";
import { leafMaterial, type Light } from "../green/look";
import type { Shape } from "../green/shape";
import { BUSHES, bush, clump, type Clump } from "../green/shrubs";
import { grow, leaves, palm, wood, TREE_KINDS } from "../green/trees";
import { paintSurfaces, type SurfaceTextures } from "../surfaces";
import { outWest, turnout } from "../drive/exits";
import type { Cover } from "./ground";
import { CEIBAS, CEN, DECK, HOLE, HUT, PALMS, RU, SACBE, BRANCH, SIGN, TRAIL, WEST, base, crowns, inGap, noise, polar, segment } from "./plan";

const both = (a: Shape, b: Shape): Shape => { const o = a.p.length / 3; a.p.push(...b.p); a.n.push(...b.n); a.c.push(...b.c); a.o.push(...b.o); a.s.push(...b.s); a.t.push(...b.t); for (const i of b.i) a.i.push(i + o); return a; };
export const sheets = (r: THREE.WebGLRenderer, pc: boolean): { sheet: Sheet; barks: Record<string, SurfaceTextures> } => { const b = paintSurfaces(r, pc ? 1024 : 512, ["barkSmooth", "barkRidged", "barkPalm"]); return { sheet: sprigs(r, pc ? 512 : 256), barks: { smooth: b.barkSmooth, ridged: b.barkRidged, palm: b.barkPalm } }; };
/** Places for plants, by kind: a tree ("mango0"), a palm ("palm1"), a bush of green/shrubs.ts ("dark") or a clump ("fern"). */
export type Beds = Map<string, Place[]>;
/** (nothing grows on the roads out of town and their turnouts) */
export const plant = (B: Beds, k: string, p: Place) => { if (outWest(p.p[0], p.p[2], 0.5) || turnout(p.p[0], p.p[2], 0.2)) return; (B.get(k) ?? B.set(k, []).get(k)!).push(p); };
/** Kinds a part brings along (cenote: vines that hang): its shape near (0), farther (1), simple for its shade (2). */
export const OWN = new Map<string, (d: 0 | 1 | 2) => Shape>();
const PC = ["mango0", "mango1", "laurel0", "almond0", "grape0"];

export async function buildGreen(renderer: THREE.WebGLRenderer, L: Light, own: { sheet: Sheet; barks: Record<string, SurfaceTextures> }, more: (B: Beds, r: () => number) => void): Promise<Plants> {
  const pc = L.tier === "pc", P = new Plants(L, own.sheet, own.barks), r = rng(4021), B: Beds = new Map(), tint = (): [number, number] => [0.82 + r() * 0.3, (r() - 0.45) * 0.24];
  const tree = (k: string, x: number, z: number, s: number, o: Partial<Place> = {}) => plant(B, k, { p: [x, base(x, z) - 0.06, z], yaw: r() * 6.28, s: [s * (0.9 + r() * 0.2), s * (0.9 + r() * 0.22), s * (0.9 + r() * 0.2)], lean: [(r() - 0.5) * 0.12, (r() - 0.5) * 0.12], tint: tint(), ...o });
  const low = (k: string, x: number, z: number, s: number, o: Partial<Place> = {}) => plant(B, k, { p: [x, base(x, z) - 0.03, z], yaw: r() * 6.28, s: [s * (0.88 + r() * 0.24), s * (0.85 + r() * 0.3), s * (0.88 + r() * 0.24)], tint: tint(), ...o });
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length)], open = (x: number, z: number, m: number) => segment(x, z, SACBE) > 1.6 + m && segment(x, z, BRANCH) > 1 + m && segment(x, z, TRAIL) > 0.7 + m && Math.hypot(x - HUT.x, z - HUT.z) > 3 + m && Math.hypot(x - SIGN.x, z - SIGN.z) > 1.8 + m && Math.hypot(x - HOLE[0], z - HOLE[1]) > 2.6 + m && Math.hypot(x - CEN.x, z - CEN.z) > 8.6 + m && !(Math.abs(z - CEN.z) < 2 + m && x > CEN.x - 14.5 && x < DECK.x + 5) && !(x > RU.x + RU.w - 2.2 - m && x < RU.x + RU.e + 4 + m && z > RU.z - 12 && z < RU.z + RU.s + 2.2 + m) && !(x > -118 && z < -58) && x < -112.6 - m && !outWest(x, z, 0.8 + m) && !turnout(x, z, 1 + m);
  // ---- the wall of low jungle: the game's crowns, each a tree with what grows at its foot
  const C = crowns(); C.forEach(([x, z, s], i) => { const inner = i >= C.length - 3; if (outWest(x, z, 0.5) || turnout(x, z, 0.2)) return; tree(inner ? "grape0" : PC[(i * 7 + (i >> 2)) % 5], x, z, s * (inner ? 0.42 : 0.29)); const ax = CEN.x - x, az = CEN.z - z, l = Math.hypot(ax, az); for (let k = 0; k < (inner ? 2 : 4); k++) { const t = (k - 1.5) * 1.05 + r() * 0.7, d = s * (0.35 + r() * 0.35), bx = x + (ax / l) * d - (az / l) * t, bz = z + (az / l) * d + (ax / l) * t; if (open(bx, bz, 0.35)) low(pick(["dark", "green", "monstera", "dark", "palmlet", "fern", "grape", "green"]), bx, bz, 0.8 + r() * 0.55); } });
  CEIBAS.forEach(([x, z], i) => tree("ceiba0", x, z, i ? 1.02 : 1.5, { lean: i ? [-0.05, 0.12] : [0.01, 0.015] }) /* (the southern one lower: the sun comes over it onto the water) */);
  // behind it, thinner, out to where the forest's pictures begin
  for (let i = 0; i < (pc ? 210 : 150); i++) { const x = WEST.x0 - 6 + r() * 62, z = -57 + r() * 88, c = Math.max(Math.abs(z - CEN.z) - 24, CEN.x - 25 - x); if (c < 0 || !open(x, z, 1.5) || z < -56.4) continue; if (C.some(([a, b]) => Math.hypot(a - x, b - z) < 2.6)) continue; tree(PC[i % 5], x, z, 0.8 + r() * 0.5, { near: 0.8 }); if (r() < 0.8) low(pick(["dark", "green", "grape"]), x + 1.5, z + (r() - 0.5) * 3, 1.2 + r() * 0.6, { near: 0.8 }); }
  // (what stands thick at their feet, so that nobody looks through under the crowns to the horizon)
  { const n = CEN.z - 23.4, q = CEN.z + 23.4, w = CEN.x - 24.4, line = (x0: number, z0: number, x1: number, z1: number) => { const l = Math.hypot(x1 - x0, z1 - z0); for (let row = 0; row < 3; row++) for (let t = row * 0.6; t < l; t += 1.7 + row * 0.35) { const x = x0 + ((x1 - x0) * t) / l + (r() - 0.5) * 1.3 + (x0 === x1 ? -row * 2.1 : 0), z = z0 + ((z1 - z0) * t) / l + (r() - 0.5) * 1.3 + (z0 === z1 ? Math.sign(z0 - CEN.z) * row * 2.1 : 0); if (open(x, z, 0.8)) low(pick(["dark", "green", "dark", "grape", "green", "palmlet"]), x, z, 1.35 + r() * 0.75 + row * 0.25, { near: 0.75 }); } }; line(-113, n, w, n); line(w, n, w, q); line(w, q, -113, q); }
  // round the ruins' land side
  for (let i = 0; i < 15; i++) { const t = i / 15, x = RU.x + RU.w - 4.5 - r() * 7, z = RU.z + 3 + t * 21; tree(PC[(i * 3) % 5], x, z, 0.62 + r() * 0.34); low(pick(["dark", "green", "grape", "palmlet"]), RU.x + RU.w - 2.9 - r() * 1.2, z + (r() - 0.5), 0.8 + r() * 0.5); }
  for (let i = 0; i < 9; i++) { const x = RU.x + RU.w + i * 2.9 + r(), z = RU.z + RU.s + 4.2 + r() * 2; tree(PC[(i * 2 + 1) % 5], x, z, 0.55 + r() * 0.3); low(pick(["dark", "green", "grape", "croton"]), x + 1.4, RU.z + RU.s + 2.6 + r() * 0.7, 0.75 + r() * 0.4); }
  // ---- scrub in the meadow, in clumps; flowers nearer the path
  for (let i = 0; i < 46; i++) { const x = -151 + r() * 37, z = -27 + r() * 42; if (!open(x, z, 1.2) || noise(x * 0.12 + 3, z * 0.12) < 0.42) continue; const n = 1 + Math.floor(r() * 3); for (let k = 0; k < n; k++) { const bx = x + (r() - 0.5) * 2.2, bz = z + (r() - 0.5) * 2.2; if (open(bx, bz, 0.6)) low(pick(["green", "lantana", "dark", "green", "lantana", "hibiscusRed", "reed"]), bx, bz, 0.6 + r() * 0.55); } }
  for (let i = 0; i < 26; i++) { const t = r(), x = -113.5 - t * 13, s = r() < 0.5 ? -1 : 1, z = -6.4 + s * (2.2 + r() * 1.6); if (open(x, z, 0.25)) low(pick(["lantana", "reed", "lantana", "ixora", "fern", "aloe"]), x, z, 0.45 + r() * 0.4); }
  // ---- in the damp shade round the cenote: ferns and big leaves between the rim's stones and on the slope behind the cliff
  for (let i = 0; i < 90; i++) { const a = r() * 6.283, d = 7.9 + r() * 3.4, [x, z] = polar(a, d); if (inGap(a, 0.12) || Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.36 || Math.abs(z - CEN.z) < 2.6 || segment(x, z, TRAIL) < 0.7 || Math.hypot(x - HUT.x, z - HUT.z) < 3.4 || Math.hypot(x - SIGN.x, z - SIGN.z) < 1.8) continue; const back = Math.cos(a) < 0.1; low(back ? pick(["fern", "monstera", "fern", "palmlet", "heliconia"]) : pick(["fern", "monstera", "heliconia", "fern", "lantana"]), x, z, 0.55 + r() * 0.55); }
  // ---- one almond tree south of the pool: the sun comes through it, so its leaves' shade breaks the light on the big stones, the ledge and the deck
  tree("almond0", -135.4, 6.9, 1.08, { yaw: 1.1 });
  // ---- palms: at the water, leaning over it; among the ruins' stones
  PALMS.forEach(([x, z, h, a, l], i) => plant(B, "palm" + (i % 2), { p: [x, base(x, z) - 0.06, z], yaw: -a, s: [1, h / 8.6, 1], lean: [Math.cos(a) * l * 0.75, Math.sin(a) * l * 0.75], tint: tint() }));
  for (const [i, [x, z, h, a]] of ([[-6, 3, 9.5, -2.2], [8.9, 0.6, 8.5, -0.9], [8.2, -5, 10, -1.2], [-10.2, -3, 8, -2.6], [RU.palm[0], RU.palm[1], 9, 2.4], [-3.4, RU.s + 3.2, 8.5, 1.3], [9, RU.s + 2.9, 9.5, 0.9]] as const).entries()) plant(B, "palm" + (i % 2), { p: [RU.x + x, base(RU.x + x, RU.z + z) - 0.06, RU.z + z], yaw: -a, s: [1, h / 8.6, 1], lean: [Math.cos(a) * 0.1, Math.sin(a) * 0.1], tint: tint() });
  more(B, r);
  // ---- made: as the town's plants are (plants.ts), two versions of leaves and a picture for afar
  const NEAR = pc ? 26 : 11, MID = pc ? 62 : 32; for (const [k, places] of B) {
    await new Promise((ok) => setTimeout(ok, 0)); const X = OWN.get(k); if (X) { P.kind("w-" + k, { lods: [{ leaf: X(0) }, { leaf: X(1) }], reach: pc ? [15, 40] : [8, 20], places, picture: { leaf: X(0) }, solid: X(2), shade: 1 }); continue; } const v = +k.slice(-1) || 0, name = k.replace(/\d$/, ""); if (name === "palm") { P.kind("w-" + k, { lods: [palm(v, pc ? 2 : 1), palm(v, 0)], reach: [NEAR * 0.8, MID], places, picture: palm(v, 1, 1.45), big: true, bark: "palm", solid: both(palm(v, 0, 0.42).leaf, palm(v, 0).wood), shade: pc ? palm(v, 1) : 0 }); continue; }
    if ((TREE_KINDS as readonly string[]).includes(name) && /\d$/.test(k)) { const T = grow(name as (typeof TREE_KINDS)[number], v + 40); { const q = rng(77), z = name === "laurel" || name === "mango" ? 0.7 : 0.6; T.cards = T.cards.flatMap((c) => [0, 1].map((e) => ({ ...c, at: e ? [c.at[0] + (q() - 0.5) * 0.42, c.at[1] + (q() - 0.5) * 0.3, c.at[2] + (q() - 0.5) * 0.42] as typeof c.at : c.at, roll: e ? -(c.roll ?? 0) : c.roll, size: c.size * z }))); } /* (smaller and twice as many: large ones look cut out of paper) */ const w: Version[] = [{ leaf: leaves(T, pc ? 1.35 : 2.6, pc), wood: wood(T, pc ? 0.011 : 0.016, pc ? 14 : 9) }, { leaf: leaves(T, pc ? 4.6 : 8.5, false), wood: wood(T, pc ? 0.028 : 0.04, pc ? 8 : 6) }]; P.kind("w-" + k, { lods: w, reach: [NEAR, MID], places, picture: { leaf: leaves(T, 1.7, false), wood: wood(T, 0.013, 9) }, big: true, bark: T.kind.bark, solid: both(leaves(T, pc ? 3 : 5, false, 0.55), wood(T, 0.04, 6)), shade: 1 }); continue; }
    const q = BUSHES[k], c = q ? null : (k as Clump), bn = pc ? 13 : 6.5, bm = pc ? 34 : 17, mk = (d: 0 | 1, thin = 1): Shape => (c ? clump(c, 3, d === 0, thin) : bush(q, k.length * 3 + 1, (pc ? [1.1, 3.4] : [2.2, 5.5])[d], d === 0 && pc, thin)); P.kind("w-" + k, { lods: [{ leaf: mk(0) }, { leaf: mk(1) }], reach: [bn, bm], places, picture: { leaf: c ? clump(c, 3, true) : bush(q, k.length * 3 + 1, 1.6, false) }, solid: mk(1, 0.6), shade: 1 });
  }
  P.photograph(renderer, pc ? 160 : 128, 6, []); return P;
}

/** Grass blade by blade round the camera, as in the town's lawns (green/grass.ts) but by our own picture of the ground: short within the ruins' walls, knee-high and going to seed in the meadow. */
export function makeBlades(L: Light, sheet: Sheet, cover: Cover): THREE.Mesh {
  const pc = L.tier === "pc", R = pc ? 21 : 12, S = pc ? 0.165 : 0.21, n = Math.ceil((R * 2) / S), [NX, NY] = SHEET, g = new THREE.InstancedBufferGeometry(), P: number[] = [], N: number[] = [], C: number[] = [], W: number[] = [], T: number[] = [], at: number[] = [];
  for (const t of [0, 1]) for (const u of [-0.5, 0.5]) { P.push(u, t, 0); N.push(0, 1, 0); C.push(0.5 + t * 0.21, 0.5 + t * 0.21, 0.5 + t * 0.21, 0.5 + 0.5 * t); W.push(0, 0, 0, t * 0.9); T.push(0.012 + (u + 0.5) * 0.976, 0.012 + t * 0.976); }
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("aCol", new THREE.Float32BufferAttribute(C, 4)); g.setAttribute("aSway", new THREE.Float32BufferAttribute(W, 4)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex([0, 1, 2, 2, 1, 3]);
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (Math.hypot(i + 0.5 - n / 2, j + 0.5 - n / 2) * S < R) at.push(i - n / 2, j - n / 2); g.setAttribute("aCell", new THREE.InstancedBufferAttribute(new Float32Array(at), 2)); g.instanceCount = at.length / 2;
  const cell = (k: number) => `vec2(${(k % NX).toFixed(1)}, ${(NY - 1 - Math.floor(k / NX)).toFixed(1)})`, a = cover.at;
  const m = leafMaterial(L, sheet, { key: "w-lawn", flat: true, rough: 0.8, own: "attribute vec2 aCell; vec4 aI = vec4(1., 0., 1., 0.);", uniforms: { uLie: { value: cover.lie } },
    head: "uniform sampler2D uLie; float gh(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }",
    place: `vec2 id = floor(cameraPosition.xz / ${S.toFixed(3)}) + aCell; float h1 = gh(id), h2 = gh(id + 17.3), h3 = gh(id + 41.7), h4 = gh(id + 77.1); vec2 at = (id + .5 + (vec2(h1, h2) - .5) * .95) * ${S.toFixed(3)}; vec4 lw = texture2D(uLie, (at - vec2(${a.x.toFixed(1)}, ${a.y.toFixed(1)})) * vec2(${a.z.toFixed(6)}, ${a.w.toFixed(6)})); if (at.x > ${(WEST.x1 - 0.05).toFixed(2)}) lw.r = 0.;
      float big = cn(at * .55), k = smoothstep(.3, .7, lw.r + (h4 - .5) * .5) * (1. - smoothstep(.55, 1., distance(at, cameraPosition.xz) / ${R.toFixed(1)})), tall = lw.b, weed = step(.985, h3), seed = step(.72, h4) * step(.3, tall), an = h3 * 6.283; float nest = smoothstep(.56, .78, cn(at * 1.9 + 5.)), own = h2 * h2; /* (no two as high: most are low, some stand out, in tufts they are twice as high) */ float hh = .052 + .05 * h1 + .085 * own + .07 * smoothstep(.5, .8, big) + nest * (.05 + .10 * h4) + tall * (.10 + .20 * h1 + .34 * smoothstep(.3, .8, big) * h2 + .16 * seed); vec2 z0 = vec2((.22 + .15 * h4 + tall * .09)${pc ? "" : " * 1.2"}, hh) * smoothstep(0., .35, k);
      transformed = vec3(position.x * cos(an) * z0.x, position.y * z0.y - .012, -position.x * sin(an) * z0.x); transformed.xz += (vec2(h2, h4) - .5) * position.y * z0.y * (.9 - tall * .3) + at; transformed.y += lw.g; if (k <= .001) transformed = vec3(0., -9., 0.); vMapUv = (uv + (weed > .5 ? ${cell(SPRIG.weed)} : ${cell(SPRIG.grass)})) / vec2(${NX}., ${NY}.); float dry = smoothstep(.42, .72, cn(at * .13 + 3.) * .6 + cn(at * .47) * .4); aI = vec4(1., 0., (.92 + .3 * h1) * (.84 + .3 * big), (dry - .3) * .6 + (h2 - .5) * .42 + step(.92, h1) * .3 + seed * .3);` });
  m.shadowSide = THREE.DoubleSide; const o = new THREE.Mesh(g, m); o.frustumCulled = false; o.receiveShadow = true; o.castShadow = false; o.name = "real-w-blades"; return o;
}
