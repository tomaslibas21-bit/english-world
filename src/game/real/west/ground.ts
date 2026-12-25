// The ground west of the town: the meadow's grass, the white path, the jungle's floor under its leaves, trodden earth. One
// surface; what lies where is a small picture worked out here (`paint`), and the edges between two follow their relief.
import { outWest, turnout } from "../drive/exits";
import * as THREE from "three";
import type { Kit, V3 } from "../kit";
import { MORE, type Look } from "../materials";
import { BRANCH, CEN, HOLE, HUT, OJO, RU, SACBE, TRAIL, WEST, base, crowns, noise, segment, ss } from "./plan";
import "./surfaces";

/** What lies where, seen from above, `K` points a metre: red the white path, green fallen leaves, blue bare earth, the rest grass; how high the ground is and how tall the grass. */
export interface Cover { what: THREE.DataTexture; lie: THREE.DataTexture; at: THREE.Vector4; grass(x: number, z: number): number }
/** (`rest`: lets a picture through, asked for every so many rows) */
export async function paint(rest: () => Promise<void> = async () => {}): Promise<Cover> {
  const K = 5, W = (WEST.x1 - WEST.x0) * K, H = (WEST.z1 - WEST.z0) * K, a = new Uint8Array(W * H * 4), C = crowns(), k = 2, w2 = W / K * k, h2 = H / K * k, b = new Float32Array(w2 * h2 * 4), at = new THREE.Vector4(WEST.x0, WEST.z0, 1 / (WEST.x1 - WEST.x0), 1 / (WEST.z1 - WEST.z0)), hut: [number, number][] = [[HUT.x + 1, HUT.z - 2], [DECK_FOOT, CEN.z]];
  const near = new Float32Array(w2 * h2).fill(9); for (let j = 0; j < h2; j++) { if (j % 64 === 63) await rest(); for (let i = 0; i < w2; i++) { const x = WEST.x0 + (i + 0.5) / k, z = WEST.z0 + (j + 0.5) / k; let d = 9; for (const [cx, cz, s] of C) d = Math.min(d, Math.hypot(x - cx, z - cz) - s * 0.9); near[j * w2 + i] = d; } }
  for (let j = 0; j < H; j++) { if (j % 48 === 47) await rest(); for (let i = 0; i < W; i++) {
    const x = WEST.x0 + (i + 0.5) / K, z = WEST.z0 + (j + 0.5) / K, c = Math.hypot(x - CEN.x, z - CEN.z), n = noise(x * 0.9, z * 0.9), m = noise(x * 2.7 + 5, z * 2.7), q = (n - 0.5) * 0.7 + (m - 0.5) * 0.35, o = (j * W + i) * 4, d = near[Math.min(h2 - 1, Math.floor((j / K) * k)) * w2 + Math.min(w2 - 1, Math.floor((i / K) * k))];
    const path = Math.max(ss(1.45, 0.95, segment(x, z, SACBE) + q * 0.5), ss(0.95, 0.5, segment(x, z, BRANCH) + q * 0.4)), rx = x - RU.x, rz = z - RU.z, yard = rx > RU.w - 1.4 && rx < RU.e + 1.4 && rz > 4 && rz < RU.s + 1.4;
    let leaf = ss(1.4, -0.4, d + q * 1.4) * (yard ? 0 : 1), soil = ss(0.85, 0.3, segment(x, z, TRAIL) + q * 0.6) * 0.9; leaf = Math.max(leaf, x < CEN.x + 1 ? ss(12.8, 10.4, c + q * 2) * ss(6, 7, c) * 0.9 : 0); leaf = Math.max(leaf, ss(-150, -156, x + q * 3) * (z > -52 ? 1 : 0), ss(2.4, 1.2, Math.hypot(x - HOLE[0], z - HOLE[1]) + q));
    soil = Math.max(soil, x > CEN.x - 1 ? ss(10.4, 8.2, c + q * 2.2) : 0, ss(1.6, 0.6, Math.hypot(x - hut[0][0], z - hut[0][1]) * 0.5 + q)); if (yard) { leaf = yardLeaves(rx, rz, q); soil = Math.max(soil, ss(0.60, 0.80, noise(x * 0.42 + 2, z * 0.42 + 7) + (m - 0.5) * 0.3) * 0.42, ss(0.9, 0.1, foot(rx, rz) + q) * 0.45, ss(0.75, 0.25, segment(x, z, [[RU.x + RU.e + 1.4, RU.z + RU.gate], [RU.x, RU.z + RU.gate], [RU.x, RU.z + RU.stairs.foot]]) * 0.6 + q * 0.8) * 0.75, ss(0.8, 0.2, segment(x, z, [[RU.x - 0.9, RU.z + 8], [RU.x + RU.stela.x + 1.6, RU.z + RU.stela.z - 1.6]]) * 0.8 + q) * 0.6); }
    leaf *= 1 - path; soil *= (1 - path) * (1 - leaf * 0.6); a[o] = path * 255; a[o + 1] = leaf * 255; a[o + 2] = soil * 255; a[o + 3] = 255 * Math.min(1, n * 0.6 + m * 0.4);
  } }
  await rest(); for (let j = 0; j < h2; j++) for (let i = 0; i < w2; i++) { const x = WEST.x0 + (i + 0.5) / k, z = WEST.z0 + (j + 0.5) / k, o = (Math.min(H - 1, Math.floor(((j + 0.5) / k) * K)) * W + Math.min(W - 1, Math.floor(((i + 0.5) / k) * K))) * 4, g = Math.max(0, 1 - (a[o] + a[o + 1] * 1.1 + a[o + 2] * 0.9) / 255), rx = x - RU.x, rz = z - RU.z, yard = rx > RU.w - 1.6 && rx < RU.e + 1.6 && rz > 4 && rz < RU.s + 1.6, c = Math.hypot(x - CEN.x, z - CEN.z), q = (j * w2 + i) * 4;
    b[q] = z < -68.6 || c < 7.6 || z > 33.2 || outWest(x, z, 0.5) || turnout(x, z, 0) ? 0 : g; b[q + 1] = base(x, z); b[q + 2] = yard ? 0.12 + 0.62 * ss(0.95, 0.15, foot(rx, rz) + (noise(x * 1.7, z * 1.7) - 0.5) * 0.7) + 0.3 * ss(0.62, 0.78, noise(x * 0.8 + 4, z * 0.8)) : ss(2.2, 7, segment(x, z, SACBE)) * (0.35 + 0.65 * noise(x * 0.21, z * 0.21)) * ss(-113, -118, x); }
  const tex = (d: Uint8Array | Float32Array, w: number, h: number, type: THREE.TextureDataType) => { const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, type); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; }, half = new Uint16Array(b.length); for (let i = 0; i < b.length; i++) half[i] = THREE.DataUtils.toHalfFloat(b[i]);
  return { what: tex(a, W, H, THREE.UnsignedByteType), lie: tex(half as unknown as Uint8Array, w2, h2, THREE.HalfFloatType), at, grass: (x, z) => { const i = Math.floor((x - WEST.x0) * k), j = Math.floor((z - WEST.z0) * k); return i < 0 || j < 0 || i >= w2 || j >= h2 ? 0 : b[(j * w2 + i) * 4]; } };
}
const DECK_FOOT = CEN.x + CEN.R + 4;
/** In the ruins' own metres: how far it is to the foot of the next wall, the platform, the kerb, the stela (nobody mows or walks there). */
const foot = (x: number, z: number) => { const P = RU.platform, a = P.w / 2; return Math.min(RU.e - x, x - RU.w, RU.s - z, Math.abs(z - RU.n) + (Math.abs(x) < 2.6 ? 3 : 0), Math.hypot(Math.max(0, Math.abs(x - P.x) - a), Math.max(0, Math.abs(z - P.z) - a)), Math.hypot(Math.max(0, Math.abs(x - RU.stela.x) - 0.65), Math.max(0, Math.abs(z - RU.stela.z) - 0.45)), Math.hypot(x - RU.rock.x, z - RU.rock.z) - 0.7, ...RU.drums.map(([a, b]) => Math.hypot(x - a, z - b) - 0.35)); };
/** Fallen leaves on the lawn: under the fig and the trees that lean over the west and the south wall, blown together at the walls' feet. */
const yardLeaves = (x: number, z: number, q: number) => Math.max(ss(3.6, 0.6, Math.hypot(x - RU.w, z - 12.1) + q * 2.2) * 0.62, ss(1.5, 0.1, Math.min(x - RU.w, RU.s - z, RU.e - x) + q * 1.6) * 0.62, ss(1.7, 0.3, Math.hypot(x - RU.palm[0], z - RU.palm[1]) + q) * 0.5);

/** The ground's own material: the four surfaces by the cover's picture, each in the town's metres. */
export function groundMaterial(cover: Cover) {
  MORE["w-ground"] = { surf: "grass", special: "ground", env: 0.1, bump: 0.3, more: { key: "w-ground",
    head: "\nuniform sampler2D uWhat, uLeafC, uLeafN, uPathC, uPathN, uSoilC; uniform vec4 uCover; float wP, wL, wS; vec4 gMix;",
    alb: `{ if (distance(vW.xz, vec2(${HOLE.map((v) => v.toFixed(3)).join()})) < ${(OJO.r - 0.06).toFixed(2)} + .16 * (mn(vW.xz * 2.1) - .5)) hidePixel=true; vec4 w = texture2D(uWhat, (vW.xz - uCover.xy) * uCover.zw); vec4 lc = texture2D(uLeafC, vW.xz * vec2(.5, -.5)), pc = texture2D(uPathC, vW.xz * vec2(.41667, -.41667)), sc = texture2D(uSoilC, vW.xz * vec2(.66667, -.66667)); float lh = texture2D(uLeafN, vW.xz * vec2(.5, -.5)).a, ph = texture2D(uPathN, vW.xz * vec2(.41667, -.41667)).a;
      // (meadow: greener in the hollows, dry and yellow on the rises)
      float dry = smoothstep(.42, .72, mn(vW.xz * .13 + 3.) * .6 + mn(vW.xz * .47) * .4); { vec3 fg = texture2D(map, vW.zx * 1.13 + .37).rgb; alb = mix(alb, fg * fg, .6); } /* (once more, finer and turned: as large as it is painted its blades looked like worms) */ alb = mix(alb * vec3(.84, 1.0, .64), alb * vec3(1.5, 1.24, .86) + vec3(.028, .02, .006), dry * .75); { float old = smoothstep(.40, .74, mn(vW.xz * 2.3 + 7.) * .5 + mn(vW.xz * 9.) * .3 + (1. - gH) * .3); alb = mix(alb, vec3(.185, .150, .080) * (.55 + .8 * gH), old * .32); } /* (last year's straw between the blades) */ alb *= .74 + .30 * mn(vW.xz * .9 + 21.) + .22 * mn(vW.xz * 3.7 + 4.); /* (thicker here, thinner there: from afar too) */
      { /* (where no blades stand, by the road and from 8 to 12 m on: tufts, lit at their tips and dark at their feet, straw between them; each size goes before it would flicker) */ float gd = distance(vW, cameraPosition), far = .55 + .45 * smoothstep(4., 10., gd), px = length(fwidth(vW.xz)), t1 = mn(vW.xz * 4.1 + 13.), t2 = mn(vW.xz * 11.3 + 31.), t3 = mn(vW.xz * 29. + 3.), k2 = 1. - smoothstep(.03, .09, px), k3 = 1. - smoothstep(.012, .035, px); alb *= mix(1., (.70 + .60 * t1) * mix(1., .55 + .90 * t2, k2) * mix(1., .60 + .80 * t3, k3), far * .85); alb = mix(alb, alb * vec3(1.55, 1.28, .70), smoothstep(.56, .80, t2 * .6 + mn(vW.xz * 1.7 + 5.) * .4) * far * .55 * k2); }
      wS = smoothstep(.36, .62, w.b + (gH - .5) * -.35 + (mn(vW.xz * 6.) - .5) * .3); alb = mix(alb, mix(sc.rgb * sc.rgb * vec3(1.35, 1.25, 1.1), vec3(.33, .262, .178), .68) * (.62 + .5 * mn(vW.xz * 3.) + .22 * mn(vW.xz * 23.)), wS);
      wL = smoothstep(.34, .6, w.g + (lh - .5) * .5 + (mn(vW.xz * 4. + 9.) - .5) * .35); alb = mix(alb, lc.rgb * lc.rgb * (.85 + .4 * mn(vW.xz * .7)), wL);
      wP = smoothstep(.32, .66, w.r + (ph - .4) * .4 + (mn(vW.xz * 7. + 2.) - .5) * .28); alb = mix(alb, pc.rgb * pc.rgb * (.86 + .22 * mn(vW.xz * .8)), wP); }`,
    rough: " roughnessFactor = mix(roughnessFactor, .95, max(wP, wL));",
    edit: (sh, L: Look) => {
      const l = L.surfaces.litter, p = L.surfaces.sascab, s = L.surfaces.soil; Object.assign(sh.uniforms, { uWhat: { value: cover.what }, uCover: { value: cover.at }, uLeafC: { value: l.map }, uLeafN: { value: l.normal }, uPathC: { value: p.map }, uPathN: { value: p.normal }, uSoilC: { value: s.map } });
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        { vec3 ln = texture2D(uLeafN, vW.xz * vec2(.5, -.5)).xyz * 2. - 1., pn = texture2D(uPathN, vW.xz * vec2(.41667, -.41667)).xyz * 2. - 1.; vec3 gn = normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), base = inverseTransformDirection(normal, viewMatrix); vec3 wn = mix(base, normalize(vec3(ln.x, ln.z, -ln.y)), wL); wn = mix(wn, normalize(vec3(pn.x, pn.z, -pn.y)), wP); wn = mix(wn, normalize(vec3(base.x * .4, 1., base.z * .4)), wS * .8); normal = normalize((viewMatrix * vec4(normalize(wn), 0.)).xyz); }`); } } };
}

/** The ground's shape: tiles of a metre's net, a round opening for the cenote (what lies within 8.6 m of its middle is cenote.ts). */
export function buildGround(K: { cenote: Kit; ruins: Kit }) {
  const tile = (x0: number, z0: number, x1: number, z1: number, lm: number) => { const nx = Math.max(1, Math.round((x1 - x0) / 13)), nz = Math.max(1, Math.round((z1 - z0) / 13)); for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const a = Math.round(x0 + ((x1 - x0) * i) / nx), b = Math.round(x0 + ((x1 - x0) * (i + 1)) / nx), c = Math.round(z0 + ((z1 - z0) * j) / nz), d = Math.round(z0 + ((z1 - z0) * (j + 1)) / nz), rows: V3[][] = []; for (let z = d; z >= c; z--) { const r: V3[] = []; for (let x = a; x <= b; x++) r.push([x, base(x, z), z]); rows.push(r); } (d <= -50 ? K.ruins : K.cenote).grid("w-ground", rows, { lm, off: [a, -d], noCast: true }); } };
  tile(-176, -50, -148, 34, 3); tile(-148, -50, -124, -18, 5); tile(-148, 6, -124, 34, 5); tile(-124, -50, -112, 34, 6); tile(-176, -69, -140, -50, 2.5); tile(-140, -69, -112, -50, 7);
  // round the cenote: from its rim's circle out to the square the tiles leave
  const n = 96, side = (i: number): [number, number] => { const s = Math.floor(i / 24) % 4, t = (i % 24) - 12; return s === 0 ? [12, t] : s === 1 ? [-t, 12] : s === 2 ? [-12, -t] : [t, -12]; };
  for (let q = 0; q < 8; q++) { const rows: V3[][] = []; for (let j = 6; j >= 0; j--) { const t = Math.pow(j / 6, 1.15), r: V3[] = []; for (let i = q * 12; i <= q * 12 + 12; i++) { const [a, b] = side(i % n), l = Math.hypot(a, b), x = CEN.x + (a / l) * 8.6 * (1 - t) + a * t, z = CEN.z + (b / l) * 8.6 * (1 - t) + b * t; r.push([x, base(x, z), z]); } rows.push(r); } K.cenote.grid("w-ground", rows, { lm: 9, noCast: true, flip: true }); }
}
