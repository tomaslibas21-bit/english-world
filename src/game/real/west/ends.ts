// Where the town's streets end and the meadow begins: avenida Juárez comes to the mirador, the small wooden lookout with its sign, and to a row
// of stone posts; crushed white stone from the old path lies over the last of the asphalt. The road by the beach ends the same way, in blown sand.
import type { Kit, RGB, V3 } from "../kit";
import { MORE } from "../materials";
import { SACBE, noise, segment, ss, type P2 } from "./plan";
import { BOARDS, DARK, WOOD } from "./site";
import { lump, n3 } from "./stone";

/** The lookout: its middle, its turn, half its length and width, how high its boards lie (over the road). */
export const MIRADOR = { x: -107, z: -7.5, rot: -Math.PI / 2, a: 2, b: 1.5, top: 0.5 };
/** Stone posts across the ends of the two streets (x, z): one goes round them. */
export const POSTS: P2[] = [[-109.15, -12.0], [-109.2, -10.3], [-109.15, -4.75], [-109.25, -3.6], [-109.1, -58.4], [-109.2, -56.6], [-109.1, -54.8], [-109.2, -53.0], [-109.15, -51.4]];
const ROAD = 0.02;
// what lies loose over the asphalt: it goes out in crumbs towards its edge (how much of it: the colour's first number)
MORE["w-drift"] = { surf: "sascab", env: 0.1, bump: 0.9, more: { key: "w-drift", alb: "{ float cv = vColor.r, cr = (gH - .4) * .5 + (mn(vW.xz * 6.) - .5) * .5 + (mn(vW.xz * 23.) - .5) * .45; if (cv + cr * .75 < .5) discard; alb = mix(alb * .72, alb, smoothstep(.5, .85, cv + cr * .5)) / max(vColor.rgb, vec3(.02)); }" } };
MORE["w-blown"] = { surf: "sand", env: 0.1, bump: 0.9, more: { key: "w-blown", alb: "{ float cv = vColor.r, cr = (mn(vW.xz * vec2(1.4, 4.)) - .5) * .7 + (mn(vW.xz * 13.) - .5) * .4 + (mn(vW.xz * 41.) - .5) * .3; if (cv + cr * .8 < .5) discard; alb = alb * 1.05 / max(vColor.rgb, vec3(.02)); }" } };

export function buildEnds(k: Kit) {
  const M = MIRADOR, wood = (s: number): RGB => [WOOD[0] * s * 1.05, WOOD[1] * s, WOOD[2] * s * 0.95];
  k.at(M.x, ROAD, M.z, M.rot, () => {
    // boards over beams, two steps at the back, a rail round the other three sides
    const n = 28, w = 4 / n; for (let i = 0; i < n; i++) { const s = 0.82 + 0.34 * n3(i * 3.7, 2, 1); k.box("wood", -2 + (i + 0.5) * w, 0.455 + 0.006 * n3(i * 5.1, 7, 2), 0.02 * (n3(i, 1, 8) - 0.5), w - 0.011, 0.04, 3.02 + 0.03 * n3(i, 4, 4), { tint: wood(s), lm: 9, bevel: 0.005, skip: "b", rot: true }); }
    for (const z of [-1.44, 0, 1.44]) k.box("wood", 0, 0.3, z, 3.94, 0.155, 0.07, { tint: DARK, lm: 6 }); for (const x of [-1.96, 1.96]) k.box("wood", x, 0.3, 0, 0.05, 0.155, 2.95, { tint: DARK, lm: 6 }); for (const x of [-1.9, -0.65, 0.65, 1.9]) for (const z of [-1.4, 0, 1.4]) k.tube("wood", [[x, -0.05, z], [x, 0.46, z]], 0.055, 8, { tint: DARK, lm: 5 });
    for (const [y, z] of [[0.18, -1.96], [0.35, -1.68]]) k.box("wood", 0, y - 0.045, z, 1.42, 0.045, 0.3, { tint: wood(0.95), lm: 9, bevel: 0.006, skip: "" }); for (const x of [-0.64, 0.64]) k.poly("wood", [x, 0, -2.08], [0, 0, 1], [0, 1, 0], [[0, 0], [0.6, 0], [0.6, 0.32], [0.3, 0.3], [0.28, 0.13], [0, 0.13]], [], { tint: DARK, lm: 8, flip: x > 0 }); for (const x of [-0.6, 0.6]) k.poly("wood", [x, 0, -2.08], [0, 0, 1], [0, 1, 0], [[0, 0], [0.6, 0], [0.6, 0.32], [0.3, 0.3], [0.28, 0.13], [0, 0.13]], [], { tint: DARK, lm: 8, flip: x < 0 });
    const post = (x: number, z: number) => { k.box("wood", x, 0.02, z, 0.085, 1.36, 0.085, { tint: wood(0.8), lm: 9, bevel: 0.008 }); }; for (const x of [-1.93, -0.65, 0.65, 1.93]) post(x, 1.43); for (const x of [-1.93, 1.93]) for (const z of [-1.43, 0]) post(x, z);
    k.box("wood", 0, 1.375, 1.43, 4.05, 0.042, 0.13, { tint: wood(1.0), lm: 10, bevel: 0.008, skip: "" }); for (const x of [-1.93, 1.93]) k.box("wood", x, 1.375, -0.03, 0.13, 0.042, 2.92, { tint: wood(0.95), lm: 10, bevel: 0.008, skip: "", rot: true });
    for (const y of [0.72, 0.98, 1.2]) { k.tube("wood", Array.from({ length: 13 }, (_, i): V3 => { const u = (i / 12) * 3, f = u - Math.floor(Math.min(2.999, u)); return [-1.93 + (i / 12) * 3.86, y - 0.035 * Math.sin(f * Math.PI), 1.43]; }), 0.013, 6, { tint: [0.95, 0.82, 0.6], lm: 5 }); for (const x of [-1.93, 1.93]) k.tube("wood", Array.from({ length: 9 }, (_, i): V3 => { const u = (i / 8) * 2, f = u - Math.floor(Math.min(1.999, u)); return [x, y - 0.03 * Math.sin(f * Math.PI), -1.43 + (i / 8) * 2.86]; }), 0.013, 6, { tint: [0.95, 0.82, 0.6], lm: 5 }); }
    // the bench, looking out
    for (let i = 0; i < 3; i++) k.box("wood", 0, 0.95 - 0.045, -0.73 + i * 0.135, 1.62, 0.042, 0.122, { tint: wood(0.95 + i * 0.05), lm: 10, bevel: 0.006, skip: "" }); for (const x of [-0.66, 0.66]) { k.box("wood", x, 0.495, -0.6, 0.075, 0.41, 0.34, { tint: DARK, lm: 7, bevel: 0.006 }); }
    // the sign on its post
    k.tube("wood", [[1.6, -0.05, -1.62], [1.6, 2.46, -1.62]], 0.055, 10, { tint: DARK, lm: 7 }); k.box("wood", 1.6, 1.87, -1.7, 1.7, 0.6, 0.045, { tint: [0.3, 0.42, 0.24], lm: 10, bevel: 0.008, skip: "" });
    k.at(1.6, 2.17, -1.724, Math.PI, () => { const q = k.place([0, 0, 0.001]); BOARDS.push({ p: q.p, rot: q.rot, w: 1.6, h: 0.5, text: "Mirador · Cenote Ka'an", bg: "#fff3d0", fg: "#2f6b34", edge: "#1d4a22" }); });
  });
  // the posts: limestone, cut round, their heads worn
  POSTS.forEach(([x, z], i) => { const h = 0.62 + 0.1 * n3(i * 3.1, 5, 5); lump(k, x, -0.08, z, 0.33, h + 0.08, 0.33, i * 1.3, 4100 + i, { round: 0.2, plan: 1, rough: 0.45, seg: 18, lm: 11, tilt: [(n3(i, 1, 2) - 0.5) * 0.12, (n3(i, 2, 7) - 0.5) * 0.12] }); });
  // the asphalt's edge: long flat stones, some sunk, some gone; open where the path begins
  const edge = (z0: number, z1: number, gap: P2 | null, seed: number) => { let z = z0; for (let i = 0; z < z1; i++) { const l = 0.55 + 0.5 * n3(i * 2.3, seed, 3); if (!(gap && z + l / 2 > gap[0] && z + l / 2 < gap[1]) && n3(i * 5.7, seed, 9) > 0.2) lump(k, -112.1 + (n3(i, seed, 1) - 0.5) * 0.12, -0.12, z + l / 2, 0.34, 0.2 + 0.05 * n3(i, seed, 4), l - 0.03, (n3(i, seed, 6) - 0.5) * 0.09, seed + i, { round: 0.22, rough: 0.8, seg: 16, lm: 8, tilt: [(n3(i, 3, seed) - 0.5) * 0.06, (n3(i, 8, seed) - 0.5) * 0.08] }); z += l; } }; edge(-12.95, -3.1, [-8.1, -5.1], 4200); edge(-59.4, -50.6, null, 4300);
  // white stone from the path over the road, sand over the other
  const lay = (mat: string, x0: number, z0: number, x1: number, z1: number, c: number, y: number, f: (x: number, z: number) => number) => { const nx = Math.round((x1 - x0) / c), nz = Math.round((z1 - z0) / c), P: V3[][] = [], cols: number[] = []; for (let j = 0; j <= nz; j++) { const r: V3[] = []; for (let i = 0; i <= nx; i++) { const x = x0 + ((x1 - x0) * i) / nx, z = z1 - ((z1 - z0) * j) / nz, v = Math.max(0, Math.min(1, f(x, z))); r.push([x, y + 0.014 * v, z]); cols.push(v, v, v); } P.push(r); } k.grid(mat, P, { cols, lm: 6, noCast: true }); };
  const path: P2[] = [[-111.4, -6.6], ...SACBE.slice(1)]; lay("w-drift", -112.15, -12.6, -106.2, -2.9, 0.3, ROAD + 0.004, (x, z) => { const e = ss(-107.2, -111.9, x + (noise(x * 0.7, z * 0.9) - 0.5) * 2.4); return Math.max(ss(3.4, 0.9, segment(x, z, path) + (noise(x * 1.3, z * 1.3) - 0.5) * 1.2), ss(-110.9, -112, x) * 0.62) * 0.95 * e; });
  lay("w-blown", -112.15, -59.3, -104.5, -50.7, 0.3, ROAD + 0.004, (x, z) => { const e = ss(-105, -111.8, x + (noise(x * 0.5, z * 0.4 + 9) - 0.5) * 5); return e * (0.35 + 0.65 * ss(-52, -58.5, z + (noise(x * 0.4, z * 0.4) - 0.5) * 4)); });
}
