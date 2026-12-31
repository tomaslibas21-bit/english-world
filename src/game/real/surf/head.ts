// The head of whoever surfs: the main character's own (hero.ts: the same face, lids, eyes, brows and skin, from the same file,
// which the game has loaded already), set on the surfer's neck. Nayeli's is made the same way from a small file of her own
// (tools/real/surf_head.py). The seam lies under the rash vest's collar.
import * as THREE from "three";
import { contextEpoch, pictureBeside } from "../thrift";
import { Unwanted } from "../turns";
import { LINE, fineMaterial } from "../hero-hair";
import { brows, edgeAt, lashes, lidLashes } from "../hero-face";
import { HeroPack } from "../hero-pack";
import { BASE, TAN, faceSheets, heroEye, heroSkin, onSheets, type FaceMap } from "../hero-skin";
import { facePic, heroFiles, type Who } from "../hero";
import { breath, steps } from "./pace";
import { Strands, normalFrom, normals, personMaterial, random, refine, refined, shaped, type Body, type PersonLook, type Surf } from "../person";

type N3 = [number, number, number];
type F32 = Float32Array<ArrayBuffer>;
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, lin = (hex: string): N3 => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
export interface HeadHost {
  L: PersonLook; who: Who | "coach"; /** where the files lie */ at: string; /** the surfer's joints and bones (the first 22 are the same as the main character's) */ J: Record<string, N3>; bones: THREE.Bone[]; k: number;
  skinned(g: THREE.BufferGeometry, m: THREE.Material, name: string): THREE.SkinnedMesh;
  /** how far inside the vest a place lies (m, below 0: bare) */ vest(x: number, y: number, z: number, arm: number): number;
  off?: () => boolean;
}
/** skin under the hair, the skin's own colour, how the sun has coloured it, eyes, how dark the brows are */
const LOOKS: Record<"man" | "woman" | "coach", { under: N3; base: N3; sun: N3; iris: [string, string, string]; brow: number }> = {
  man: { under: [0.33, 0.29, 0.265], base: BASE.man, sun: TAN.man, iris: ["#1f100a", "#46290f", "#7a4d24"], brow: 1 }, woman: { under: [0.19, 0.185, 0.20], base: BASE.woman, sun: TAN.woman, iris: ["#23170d", "#5e3f22", "#95622f"], brow: 1 },
  coach: { under: [0.20, 0.19, 0.19], base: [0.374, 0.166, 0.088], sun: [1, 1, 1], iris: ["#120a06", "#2c170b", "#4f2c14"], brow: 0.34 },
};
export interface Head { /** head and neck as a body of their own (for what grows on it) */ body: Body; EY: number; hc: N3; /** below 0: what belongs to an ear, by the body's points */ mark?: Float32Array; ear: { lo: N3; hi: N3 }; skin: THREE.MeshStandardMaterial; eyes: THREE.Object3D[]; meshes: THREE.SkinnedMesh[]; now: Record<string, number>; /** one movement of the face, 0 to 1: smile, open, wide, round, press, blink, brows, frown, worry, squint */ set(name: string, v: number): void; /** once a picture, when the eyes have been turned */ settle(): void; dispose(): void }

export async function makeHead(r: THREE.WebGLRenderer, H: HeadHost): Promise<Head> {
  const ep = contextEpoch(), dead = () => ep !== contextEpoch() || !!H.off?.();
  const { L, who, k, J } = H, pc = L.tier === "pc", man = who === "man", LK = LOOKS[who], A = who === "coach" ? { shape: `${H.at}surf-coach-head.bin`, skin: `${H.at}surf-coach-head.webp`, relief: `${H.at}surf-coach-head-h.webp` } : heroFiles(H.at, who), pic = (url: string, srgb: boolean) => pictureBeside(url).then((t) => { t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8; return t; });
  const [pack, map, relief, facing] = await Promise.all([HeroPack.load(A.shape), pic(A.skin, true), pic(A.relief, false), who === "coach" ? null : pic(facePic(A, pc), false)]);
  const stopEarly = () => { if (ep === contextEpoch()) { map.dispose(); relief.dispose(); facing?.dispose(); } throw new Unwanted(); };
  if (dead()) stopEarly();
  const I = pack.info, K = I.bones.length, hb = I.bones.indexOf("head"), hj = I.joints[hb], D: N3 = [0, J.head[1] - hj[1], J.head[2] - hj[2]], mv = (p: number[]): N3 => [p[0], p[1] + D[1], p[2] + D[2]];
  // ---- head and neck, down to what the vest hides for certain
  const P0 = pack.points("skin"), W0 = pack.weights("skin"), n0 = P0.length / 3, F0 = pack.faces("skin_f"), T0 = pack.faces("skin_t", "skin_f"), uv0 = pack.points("skin_uv", 2), M0 = pack.morphs(n0), ao0 = pack.bytes("skin_ao"), li0 = pack.signed("skin_lip"), ld0 = pack.signed("skin_lid"), ns0 = A.shape.includes("coach") ? new Int8Array(n0) : pack.signed("skin_nos"); for (let i = 0; i < n0; i++) { P0[i * 3 + 1] += D[1]; P0[i * 3 + 2] += D[2]; }
  const arm = (i: number) => W0[i * K + 7] + W0[i * K + 8] + W0[i * K + 15] + W0[i * K + 16], keep = new Uint8Array(n0); for (let i = 0; i < n0; i++) { const y = P0[i * 3 + 1], x = Math.abs(P0[i * 3]); keep[i] = y > J.neck_01[1] - 0.13 && x < 0.15 && arm(i) < 0.35 && H.vest(P0[i * 3], y, P0[i * 3 + 2], arm(i)) < 0.026 ? 1 : 0; }
  const f: number[] = [], t: number[] = [], id = new Map<number, number>(), of: number[] = []; for (let i = 0; i < F0.length; i += 4) { if (!keep[F0[i]] || !keep[F0[i + 1]] || !keep[F0[i + 2]] || !keep[F0[i + 3]]) continue; for (let j = 0; j < 4; j++) { const v = F0[i + j]; let q = id.get(v); if (q === undefined) { q = of.length; id.set(v, q); of.push(v); } f.push(q); t.push(T0[i + j]); } }
  const n = of.length, pick = (a: ArrayLike<number>, c: number, s = 1) => { const o = new Float32Array(n * c); of.forEach((v, i) => { for (let x = 0; x < c; x++) o[i * c + x] = a[v * c + x] * s; }); return o as F32; };
  let S: Surf = { n, f: Uint32Array.from(f) }, T: Surf = { n: uv0.length / 2, f: Uint32Array.from(t) }, p = pick(P0, 3), uv: F32 = uv0, ao = pick(ao0, 1, 1 / 255), lip = pick(li0, 1, 0.2), lid = pick(ld0, 1, 0.2).map(Math.abs) as F32, nos = pick(ns0, 1, 1 / 127), mo = M0.d.map((d) => pick(d, 3)), w = new Float32Array(n * k) as F32; of.forEach((v, i) => { let s = 0; for (let j = 0; j < k; j++) s += W0[v * K + j]; for (let j = 0; j < k; j++) w[i * k + j] = W0[v * K + j] / (s || 1); });
  const eye = { l: { c: mv(I.eye.l.c), r: I.eye.l.r }, r: { c: mv(I.eye.r.c), r: I.eye.r.r } }, EY = eye.l.c[1], hc = mv(I.hc), fm: FaceMap = { ...I.face, mouth: { y: I.face.mouth.y + D[1], z: I.face.mouth.z + D[2], half: I.face.mouth.half, corner: I.face.mouth.corner }, nose: mv(I.face.nose), chin: I.face.chin + D[1] };
  for (let i = 0; i < n; i++) if (w[i * k + hb] > 0.9) { const d = Math.hypot(Math.abs(p[i * 3]) - eye.l.c[0], p[i * 3 + 1] - EY, (p[i * 3 + 2] - eye.l.c[2]) * 0.6); ao[i] += (1 - ao[i]) * 0.55 * ss(0.034, 0.016, d); }
  for (let i = 0; i < n; i++) if (nos[i] > 0) ao[i] *= 1 - 0.88 * nos[i]; // (inside the nostrils it is dark)
  await breath(); if (pc) { const a = await steps(refined(S, [{ a: p, k: 3 }, { a: w, k }, { a: ao, k: 1 }, { a: lip, k: 1 }, { a: lid, k: 1 }, { a: nos, k: 1 }, ...mo.map((d) => ({ a: d, k: 3 }))])), b = await steps(refined(T, [{ a: uv, k: 2 }], true)); S = a.s; T = b.s; [p, w, ao, lip, lid, nos] = a.sets.slice(0, 6).map((x) => x.a as F32); mo = a.sets.slice(6).map((x) => x.a as F32); uv = b.sets[0].a as F32; }
  // (under the vest the neck goes in a little, so that nothing comes through the cloth)
  { const m = normals(S, p); for (let i = 0; i < S.n; i++) { const a = w[i * k + 7] + w[i * k + 8] + w[i * k + 15] + w[i * k + 16], d = H.vest(p[i * 3], p[i * 3 + 1], p[i * 3 + 2], a), e = 0.009 * ss(-0.002, 0.02, d); if (e > 0) for (let j = 0; j < 3; j++) p[i * 3 + j] -= m[i * 3 + j] * e; } }
  await breath(); if (dead()) stopEarly(); const N = normals(S, p), mn: Float32Array<ArrayBuffer>[] = []; for (const d of mo) { const q = normals(S, p.map((x, i) => x + d[i])) as Float32Array<ArrayBuffer>; for (let i = 0; i < q.length; i++) q[i] -= N[i]; mn.push(q); await breath(); if (dead()) stopEarly(); } const body: Body = { s: S, p, n: N, w, k, m: mo, mn, ao };
  await breath(); if (dead()) stopEarly(); const rel = normalFrom(r, relief, 1024, 5); await breath(); if (dead()) { if (ep === contextEpoch()) rel.dispose(); stopEarly(); } const sheets = faceSheets(r, { p, n: N, f: S.f, lip, lid, nos, base: LK.base, eye: eye.l, hc, map: fm, man, pic: facing }, pc), skin = heroSkin(L, map, rel, sheets, LK.under, LK.sun), shape = await steps(shaped(body, T, uv)); if (dead()) { if (ep === contextEpoch()) { shape.dispose(); skin.dispose(); rel.dispose(); sheets.dispose(); } stopEarly(); } const face = H.skinned(onSheets(shape, EY, hc, hb, man ? edgeAt : LINE, man, { p, mark: nos }), skin, "surfer-head"); if (ep === contextEpoch()) { relief.dispose(); facing?.dispose(); }
  // ---- brows and lashes, eyes, teeth
  await breath(); const rnd = random(17), hairs = new Strands(); brows(hairs, body, man, EY, hc[2] + 0.05, rnd, pc, who !== "coach"); await breath(); const on = (L: number[]) => L.map((v) => id.get(v) ?? 0); if (I.rim) lidLashes(hairs, body, { l: { up: on(I.rim.l.up), low: on(I.rim.l.low) }, r: { up: on(I.rim.r.up), low: on(I.rim.r.low) } }, eye, man, rnd, pc); else for (const [nm, up] of [["lash2", true], ["lash1", false]] as const) { const q = pack.points(nm); for (let i = 0; i < q.length; i += 3) { q[i + 1] += D[1]; q[i + 2] += D[2]; } lashes(hairs, body, q, eye.l.c, up, man, rnd, pc); }
  const g = await steps(hairs.built(body)); if (LK.brow !== 1) { const c = g.getAttribute("aC"); for (let i = 0; i < c.count; i++) c.setXYZ(i, c.getX(i) * LK.brow, c.getY(i) * LK.brow, c.getZ(i) * LK.brow); } const q0 = g.getAttribute("aQ"), q3 = new Float32Array(q0.count * 3); for (let i = 0; i < q0.count; i++) q3.set([q0.getX(i), q0.getY(i), 0.62], i * 3); g.setAttribute("aQ", new THREE.BufferAttribute(q3, 3)); const B1: PersonLook = { ...L, ao: false }, fine = H.skinned(g, fineMaterial(B1, 0.22, 1.7), "surfer-brows");
  const head = H.bones[hb], h0 = J.head, turned = { value: new THREE.Matrix3() }, shut = { value: 0 }, eyeM = heroEye(B1, LK.iris.map(lin) as [N3, N3, N3], fm.lids, eye.l.r, turned, shut, undefined, who === "coach" ? undefined : sheets.colour);
  const eyes = (["l", "r"] as const).map((sd) => { const e = eye[sd], G = new THREE.SphereGeometry(e.r * 0.985, pc ? 40 : 18, pc ? 28 : 12).rotateX(Math.PI / 2), Q = G.getAttribute("position"); for (let i = 0; i < Q.count; i++) { const l = Math.hypot(Q.getX(i), Q.getY(i)) / e.r, u = Q.getZ(i) > 0 ? Math.max(0, 1 - (l / 0.47) ** 2) : 0, z = 1 + 0.062 * u ** 1.25; Q.setXYZ(i, Q.getX(i) * z, Q.getY(i) * z, Q.getZ(i) * z); } G.computeVertexNormals(); G.setAttribute("aSide", new THREE.BufferAttribute(new Float32Array(Q.count).fill(sd === "l" ? 1 : -1), 1)); const o = new THREE.Mesh(G, eyeM); o.name = "surfer-eye"; o.position.set(e.c[0] - h0[0], e.c[1] - h0[1], e.c[2] - h0[2]); o.receiveShadow = true; head.add(o); return o; });
  const toothM = personMaterial(B1, { color: new THREE.Color("#e9e2d4"), roughness: 0.2, envMapIntensity: 0.5, side: THREE.DoubleSide }, "teeth", { color: "{ float a = atan(vB.x, vB.z - .02) * 17.; float g = abs(fract(a) - .5) * 2.; diffuseColor.rgb *= mix(.62, 1., smoothstep(-1.,-.92,-g)); diffuseColor.rgb *= mix(.45, 1., smoothstep(-.036,-.012,-abs(vB.x))); }", ambient: "irradiance *= .45; iblIrradiance *= .45; radiance *= .3;" }), tongueM = personMaterial(B1, { color: new THREE.Color("#a34e46"), roughness: 0.35, envMapIntensity: 0.3 }, "tongue", { ambient: "irradiance *= .4; iblIrradiance *= .4; radiance *= .3;" });
  const inside = (nm: string, m: THREE.Material) => { const P = pack.points(nm), sf: Surf = { n: P.length / 3, f: pack.list(nm + "_f") }, z = pc ? refine(sf, [{ a: P, k: 3 }]) : { s: sf, sets: [{ a: P, k: 3 }] }, G = new THREE.BufferGeometry(), x: number[] = []; for (let i = 0; i < z.s.f.length; i += 4) x.push(z.s.f[i], z.s.f[i + 1], z.s.f[i + 2], z.s.f[i], z.s.f[i + 2], z.s.f[i + 3]); G.setAttribute("position", new THREE.BufferAttribute(z.sets[0].a, 3)); G.setAttribute("normal", new THREE.BufferAttribute(normals(z.s, z.sets[0].a), 3)); G.setIndex(x); G.translate(-hj[0], -hj[1], -hj[2]); const o = new THREE.Mesh(G, m); o.name = "surfer-" + nm; o.receiveShadow = true; head.add(o); return o; };
  const jaw = new THREE.Vector3(...I.parts.jaw), low = [inside("teethU", toothM), inside("teethL", toothM), inside("tongue", tongueM)].slice(1), now: Record<string, number> = {}, names = M0.names;
  return {
    body, EY, hc, mark: who === "coach" ? undefined : nos, ear: { lo: mv(I.ears.l.lo), hi: mv(I.ears.l.hi) }, skin, eyes, now, meshes: [face, fine],
    set(name, v) { now[name] = v; const i = names.indexOf(name); if (i >= 0) for (const m of [face, fine]) if (m.morphTargetInfluences) m.morphTargetInfluences[i] = v; if (name === "open") for (const o of low) o.position.copy(jaw).multiplyScalar(v); },
    settle() { eyes[0].updateMatrix(); turned.value.setFromMatrix4(eyes[0].matrix); shut.value = now.blink ?? 0; },
    dispose() { map.dispose(); rel.dispose(); sheets.dispose(); },
  };
}
