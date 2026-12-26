// Whoever sits in the traffic: drivers and passengers of cars, taxis, colectivos and the bus, up to some forty at a time.
// They are the townspeople's lighter figures (folk.ts), put into a seat once and for all, without what a car hides (shins,
// feet, skin under clothes) and with fewer triangles still; one drawing for all who share a figure, each with their own
// colours. Their heads turn, a driver's hands go with the wheel, everybody sways a little in a bend.
//
//   const crowd = makeCrowd(folk, field);  scene.add(crowd.group);          // once the townspeople are there (folk.ts)
//   const id = crowd.board(seed, seat, wheel);                              // somebody takes a seat: `seed`: who (any number; the same number, the same person),
//                                                                           // `seat`: a Seat of the car's cockpit, `wheel`: cockpit.wheel for the driver, else nothing
//   crowd.place(id, car.body.matrixWorld, going.steer, side);               // every frame while the car moves
//   crowd.look(id, yaw, pitch);  crowd.leave(id);
//   crowd.update(dt);                                                       // every frame, after all have their places
import * as THREE from "three";
import type { Folk } from "../folk";
import { CLOUDS, CLOUD_GLSL, FAR, FAR_R, MOVES, farGlsl } from "../materials";
import { DIRECT, personMaterial, type PersonLook } from "../person";
import { pack, simplify } from "./simplify";
import { CALF, HAND, HEAD, LOW, NECK, SIDE, puppetOf, V3, drift, near } from "./puppet";
import { Sitter, type Drive } from "./seat";
import { tuck } from "./tuck";
import { atOnce } from "../turns";
import { CONVERTIBLE, type Cockpit, type Seat } from "./types";

// (colours as numbers: the shader takes them apart)
const WHO = ["luis", "sophie", "rene", "ana", "beto", "pili"], EACH = 16;
const SKIN = [0xc98f66, 0xa86b43, 0x8a5431, 0xb97a50, 0x6e4226, 0xd8a27c], HAIR = [0x1c120c, 0x2a1a10, 0x140e0b, 0x3b2415, 0x57504a, 0x0f0c0b], TOP = [0xe9e4d6, 0x2f6f8f, 0xc9503a, 0xefc24a, 0x5b8f5a, 0x8a4f7d, 0xd98aa0, 0x3b4a63, 0xf2efe6, 0xc77a3a], BOTTOM = [0x2f3c4e, 0x5a4a3a, 0x8b826c, 0x3a5a52, 0x1f2a3a];
const STILL: Drive = { going: { v: 0, steer: 0 }, side: 0, ahead: 0 };

/** A figure in its seat: the points as a driver has them, and how far they are from there as a passenger. */
function* seated(folk: Folk, who: string, tris: number) {
  const { g: g0, f, map, mean } = folk.figure(who)!, g = tuck(g0, 0.024), p = puppetOf(f, folk.parents), C: Cockpit = { ...CONVERTIBLE, passenger: CONVERTIBLE.driver }, n = g.getAttribute("position").count;
  const P0 = g.getAttribute("position"), N0 = g.getAttribute("normal"), I = g.getAttribute("skinIndex"), W = g.getAttribute("skinWeight"), rest = f.joints.map((j) => V3(...j)), v = V3(), sum = V3(), q = V3(), bone = (i: number) => { let b = 0, w = -1; for (let k = 0; k < 4; k++) if (W.getComponent(i, k) > w) { w = W.getComponent(i, k); b = I.getComponent(i, k); } return b; };
  /** the shape as the bones lie now */
  const shape = () => { const G = p.G.slice(), at = p.P.slice(); p.hands.forEach((h, s) => { h!.turns.forEach((T, i) => { let gq = p.G[HAND + s * SIDE].clone(), o = p.P[HAND + s * SIDE].clone(), from = rest[HAND + s * SIDE]; T.forEach((t, k) => { const j = 22 + s * 10 + i * 2 + k; o = rest[j].clone().sub(from).applyQuaternion(gq).add(o); gq = gq.clone().multiply(t); G[j] = gq; at[j] = o; from = rest[j]; }); }); }); const P = new Float32Array(n * 3), N = new Float32Array(n * 3); for (let i = 0; i < n; i++) { sum.set(0, 0, 0); q.set(0, 0, 0); for (let k = 0; k < 4; k++) { const w = W.getComponent(i, k), b = I.getComponent(i, k); if (!w) continue; sum.addScaledVector(v.fromBufferAttribute(P0, i).sub(rest[b]).applyQuaternion(G[b]).add(at[b]), w); q.addScaledVector(v.fromBufferAttribute(N0, i).applyQuaternion(G[b]), w); } q.normalize(); P.set([sum.x, sum.y, sum.z], i * 3); N.set([q.x, q.y, q.z], i * 3); } return { P, N }; };
  const sit = (where: "driver" | "passenger") => { const s = new Sitter(p, f.man, 1); if (where === "passenger") s.arms = [{ do: "lap" }, { do: "lap" }]; s.time = 0.3; for (let i = 0; i < 40; i++) s.update(0.05, C, where, STILL, 0); return shape(); }; yield; const B = sit("passenger"); yield; const A = sit("driver"), neck = p.P[NECK].clone().lerp(p.P[HEAD], 0.35); yield;
  // what is seen of them: from the knees up, no skin under clothes
  const K = g.getAttribute("aK"), X = g.index!, keep: number[] = [], shin = (i: number) => [CALF + 1, CALF + 2, CALF + 1 + SIDE, CALF + 2 + SIDE, CALF, CALF + SIDE].includes(bone(i)) && A.P[i * 3 + 1] < CONVERTIBLE.driver.hip[1] - 0.02; for (let i = 0; i < X.count; i += 3) { const t = [X.getX(i), X.getX(i + 1), X.getX(i + 2)]; if (t.every(shin)) continue; if (t.every((j) => K.getX(j) < 1.5 && hidden(g0, g, j))) continue; keep.push(...t); }
  const part = new Uint16Array(n); for (let i = 0; i < n; i++) part[i] = K.getX(i) * 16 + K.getY(i); const face = (i: number) => (K.getX(i) < 0.5 && bone(i) === HEAD ? (P0.getZ(i) > f.joints[HEAD][2] + 0.03 && Math.abs(P0.getX(i)) < 0.062 ? 200 : 4) : bone(i) >= 22 ? 0.25 : bone(i) === HEAD ? 2 : 1); yield; const left = simplify(P0.array, keep, part, tris, face, g.getAttribute("aFu").array); yield;
  // the figure's own room: the middle between the hips at 0
  const h = CONVERTIBLE.driver.hip[1], lap = new Float32Array(n * 3), lapN = new Float32Array(n * 3), how = new Float32Array(n * 3); for (let i = 0; i < n; i++) { A.P[i * 3 + 1] -= h; for (let c = 0; c < 3; c++) { lap[i * 3 + c] = B.P[i * 3 + c] - (c === 1 ? h : 0) - A.P[i * 3 + c]; lapN[i * 3 + c] = B.N[i * 3 + c] - A.N[i * 3 + c]; } let hd = 0, hn = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); if (b === HEAD) hd += w; if (b === NECK) hd += w * 0.45; if (b === HAND || b === HAND + SIDE || (b >= 22 && b < 42)) hn += w; if (b === LOW || b === LOW + SIDE) hn += w * 0.55; } let rt = 0; for (let k = 0; k < 4; k++) { const b = I.getComponent(i, k), w = W.getComponent(i, k); if (b === HAND + SIDE || (b >= 32 && b < 42)) rt += w; if (b === LOW + SIDE) rt += w * 0.55; } how.set([hd, hn, rt], i * 3); }
  const o = new THREE.BufferGeometry(); o.setAttribute("position", new THREE.BufferAttribute(A.P, 3)); o.setAttribute("normal", new THREE.BufferAttribute(A.N, 3)); o.setAttribute("aLap", new THREE.BufferAttribute(lap, 3)); o.setAttribute("aLapN", new THREE.BufferAttribute(lapN, 3)); o.setAttribute("aHow", new THREE.BufferAttribute(how, 3)); for (const k of ["color", "aO"]) o.setAttribute(k, g.getAttribute(k)); { const U = g.getAttribute("aFu"), a = new Float32Array(n * 4); for (let i = 0; i < n; i++) a.set([K.getX(i), K.getY(i), U.getX(i), U.getY(i)], i * 4); o.setAttribute("aKF", new THREE.BufferAttribute(a, 4)); } const out = pack(o, left); g.dispose(); neck.y -= h; return { g: out, f, map, mean, neck };
}
/** was this point drawn in under the clothes? */
const hidden = (a: THREE.BufferGeometry, b: THREE.BufferGeometry, i: number) => { const p = a.getAttribute("position"), q = b.getAttribute("position"); return Math.abs(p.getX(i) - q.getX(i)) + Math.abs(p.getY(i) - q.getY(i)) + Math.abs(p.getZ(i) - q.getZ(i)) > 0.015; };

export interface Crowd { group: THREE.Group; /** triangles of one of them */ tris: number; board(seed: number, seat: Seat, wheel?: Cockpit["wheel"]): number; place(id: number, car: THREE.Matrix4, steer?: number, side?: number): void; look(id: number, yaw: number, pitch?: number): void; /** a driver lifts the right hand from the wheel (1) or not (0) */ wave(id: number, on: number): void; leave(id: number): void; update(dt: number): void; dispose(): void }
interface Rider { k: number; i: number; seat: Seat; drives: boolean; off: THREE.Vector3; seed: number; steer: number; sway: number; yaw: number; pitch: number; told: number; wave: number }
export const makeCrowd = (folk: Folk, field: PersonLook["field"]): Crowd => atOnce(riders(folk, field));
/** (bit by bit: a figure's shape for a seat takes some 40 ms) */
export function* riders(folk: Folk, field: PersonLook["field"]): Generator<void, Crowd> {
  const pc = folk.tier === "pc", group = new THREE.Group(), t0 = pc ? 1700 : 1000, own = { uniforms: { ownMap: MOVES.map, ownM: MOVES.m, ownR: { value: new THREE.Vector2(0.0007, 0.0007) } } } as unknown as PersonLook["own"], L: PersonLook = { tier: "phone", own, px: { value: 0.001 }, clear: 0.02, field, ao: true }; group.name = "riders"; let time = 0, tris = 0; const W0 = CONVERTIBLE.wheel, H0 = CONVERTIBLE.driver.hip, wheel0 = V3(W0.at[0] - H0[0], W0.at[1] - H0[1], W0.at[2] - H0[2]);
  const kinds: { mesh: THREE.InstancedMesh; A: Record<"tint" | "look" | "sit", THREE.InstancedBufferAttribute>; taken: boolean[] }[] = []; for (const who of WHO) {
    if (!folk.figure(who)) continue; const S = yield* seated(folk, who, t0), inst = (n: number) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(EACH * n), n); a.setUsage(THREE.DynamicDrawUsage); return a; }, g = S.g, m = personMaterial(L, { vertexColors: true, envMapIntensity: 0.5, side: THREE.DoubleSide }, "crowd", {
      vert: "attribute vec4 aKF; attribute vec3 aLap, aLapN, aHow; attribute vec4 iTint, iLook, iSit; vec3 tint(float c){ return pow(vec3(floor(c / 65536.), mod(floor(c / 256.), 256.), mod(c, 256.)) / 255., vec3(2.2)); } varying vec2 vK, vFu; varying vec3 vC; uniform vec3 uNeck, uWheel; uniform float uTip; mat3 about(vec3 a, float t){ float c = cos(t), s = sin(t), d = 1. - c; return mat3(a.x * a.x * d + c, a.y * a.x * d + a.z * s, a.z * a.x * d - a.y * s, a.x * a.y * d - a.z * s, a.y * a.y * d + c, a.z * a.y * d + a.x * s, a.x * a.z * d + a.y * s, a.y * a.z * d - a.x * s, a.z * a.z * d + c); }",
      move: "transformed += aLap * max(0., iSit.x); { float wv = max(0., -iSit.x), dr = (1. - max(0., iSit.x)) * aHow.y; transformed = mix(transformed, uWheel + about(vec3(0., sin(uTip), -cos(uTip)), iLook.z * 1.5) * (transformed - uWheel), dr * smoothstep(0., .6, aHow.y)) + iSit.yzw * dr; { float g = wv * aHow.z; transformed += g * vec3(.03, .15, -.07); transformed.xy += g * smoothstep(.6, 1., aHow.z) * vec2(-.02, .015); } mat3 hd = about(vec3(0., 1., 0.), iLook.x * aHow.x) * about(vec3(1., 0., 0.), -iLook.y * aHow.x); transformed = uNeck + hd * (transformed - uNeck); transformed.x -= iLook.w * max(0., transformed.y + .05) * 1.1; }",
      late: "{ vec4 ip = instanceMatrix * vec4(transformed, 1.); vOwn = (ownM * modelMatrix * (ip + vec4(normalize(mat3(instanceMatrix) * objectNormal) * .0022, 0.))).xyz; vWp = (modelMatrix * ip).xyz; } vK = aKF.xy; vFu = aKF.zw; vC = aKF.y < .5 ? tint(iTint.x) : aKF.y < 1.5 ? tint(iTint.y) : aKF.y < 2.5 ? tint(iTint.z) : aKF.y < 3.5 ? tint(iTint.w) : vec3(.5);",
      frag: "varying vec2 vK, vFu; varying vec3 vC; uniform sampler2D uFace; uniform vec3 uMean; uniform vec4 uHead;",
      color: "{ vec3 rel = vColor.rgb * 2.55; if (vK.x < .5) { vec3 t = texture2D(uFace, vFu).rgb; diffuseColor.rgb = max(min(t / uMean, vec3(1.7)), vec3(.16)) * vC; } else if (vK.y > .5 && vK.y < 1.5) diffuseColor.rgb = vC * rel * (.45 + .95 * pn(vec2(atan(vB.x, vB.z - uHead.y) * 34., vB.y * 26.))); else diffuseColor.rgb = vC * rel * (.93 + .1 * pn(vB.xy * 40. + vB.z * 17.)); }",
      rough: "roughnessFactor = vK.y > .5 && vK.y < 1.5 ? .86 : vK.x < 1.5 ? .54 : vK.x < 2.5 ? .5 : vK.x < 5.5 ? .92 : vK.x < 7.5 ? .12 : .28;", ambient: "iblIrradiance = mix(vec3(dot(iblIrradiance, vec3(.3, .5, .2))), iblIrradiance, .62) * 1.18;",
      direct: DIRECT("if (vK.x < 1.5) { float nb = dot(geometryNormal, L); vec3 w = vec3(.34, .12, .06), d = clamp((vec3(nb) + w) / ((1. + w) * (1. + w)), 0., 1.); reflectedLight.directDiffuse += directLight.color * d * BRDF_Lambert(material.diffuseContribution); } else RE_Direct_Physical(directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);"),
      uniforms: { uNeck: { value: S.neck }, uWheel: { value: wheel0 }, uTip: { value: W0.tilt }, uFace: { value: S.map }, uMean: { value: new THREE.Vector3(...S.mean) }, uHead: { value: new THREE.Vector4(S.f.eye, S.f.joints[5][2] + 0.01, 0, 0) }, uCloudAt: CLOUDS.at, uCloudK: CLOUDS.k, uFarMap: FAR.map, uFarM: FAR.m, uFarR: FAR_R } }), base = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => { base.call(m, sh, r); sh.vertexShader = sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nobjectNormal = normalize(objectNormal + aLapN * max(0., iSit.x)); objectNormal = about(vec3(0., 1., 0.), iLook.x * aHow.x) * objectNormal;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\nuniform float uFarR; ${CLOUD_GLSL}`).replace("void main() {", `${farGlsl(4)}\nvoid main() {`).replace("gOwn = ownShade();", "gOwn = ownShade() * cloudSun(vWp.xz) * farSun(vWp, vec3(0.));"); };
    const mesh = new THREE.InstancedMesh(g, m, EACH), A = { tint: inst(4), look: inst(4), sit: inst(4) }; g.setAttribute("iTint", A.tint); g.setAttribute("iLook", A.look); g.setAttribute("iSit", A.sit); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.frustumCulled = false; mesh.count = 0; mesh.castShadow = false; mesh.receiveShadow = true; mesh.name = "riders-" + who; group.add(mesh); tris = Math.max(tris, g.index!.count / 3); kinds.push({ mesh, A, taken: new Array<boolean>(EACH).fill(false) }); yield;
  }
  const all: (Rider | null)[] = [], m4 = new THREE.Matrix4(), none = new THREE.Matrix4().makeScale(0, 0, 0), pick = (seed: number, k: number, n: number) => { const s = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return Math.floor((s - Math.floor(s)) * n); };
  return {
    group, tris,
    board(seed, seat, wheel) {
      let k = pick(seed, 0, kinds.length); for (let q = 0; q < kinds.length && kinds[k].taken.every(Boolean); q++) k = (k + 1) % kinds.length; const K = kinds[k], i = K.taken.indexOf(false); if (i < 0) return -1; K.taken[i] = true; K.mesh.count = Math.max(K.mesh.count, i + 1); K.mesh.setMatrixAt(i, none); K.mesh.instanceMatrix.needsUpdate = true;
      K.A.look.setXYZW(i, 0, 0, 0, 0); K.A.sit.setXYZW(i, wheel ? 0 : 1, 0, 0, 0);
      K.A.tint.setXYZW(i, SKIN[pick(seed, 1, SKIN.length)], HAIR[pick(seed, 2, HAIR.length)], TOP[pick(seed, 3, TOP.length)], BOTTOM[pick(seed, 4, BOTTOM.length)]); K.A.tint.needsUpdate = true;
      const off = V3(); if (wheel) off.set(wheel.at[0] - seat.hip[0], wheel.at[1] - seat.hip[1], wheel.at[2] - seat.hip[2]).sub(wheel0); const r: Rider = { k, i, seat, drives: !!wheel, off, seed, steer: 0, sway: 0, yaw: 0, pitch: 0, told: 0, wave: 0 }; let id = all.indexOf(null); if (id < 0) id = all.length; all[id] = r; return id;
    },
    place(id, car, steer = 0, side = 0) { const r = all[id]; if (!r) return; const h = r.seat.hip; m4.makeTranslation(h[0], h[1], h[2]).premultiply(car); kinds[r.k].mesh.setMatrixAt(r.i, m4); kinds[r.k].mesh.instanceMatrix.needsUpdate = true; r.steer = steer; r.sway = side; },
    look(id, yaw, pitch = 0) { const r = all[id]; if (r) { r.yaw = yaw; r.pitch = pitch; r.told = 0.4; } }, wave(id, on) { const r = all[id]; if (r) r.wave = on; },
    leave(id) {
      const r = all[id]; if (!r) return;
      all[id] = null;
      const K = kinds[r.k], last = --K.mesh.count;
      K.taken[last] = false;
      // Fill the empty place with the last rider. Drawing empty seats still costs a whole person.
      if (r.i !== last) {
        const move = all.find((q) => q?.k === r.k && q.i === last)!;
        move.i = r.i;
        K.mesh.getMatrixAt(last, m4); K.mesh.setMatrixAt(r.i, m4);
        K.mesh.instanceMatrix.needsUpdate = true;
        for (const a of Object.values(K.A)) { a.copyAt(r.i, a, last); a.needsUpdate = true; }
      }
    },
    update(dt) {
      time += dt; for (const r of all) if (r) { const K = kinds[r.k], T = time * (0.7 + (r.seed % 5) * 0.08) + r.seed * 3.1; r.told -= dt; const y = r.told > 0 ? r.yaw : r.drives ? r.steer * 0.45 + 0.14 * drift(T * 0.6, 1) + (drift(T * 0.35, 4) > 0.62 ? 0.5 : 0) : 0.58 * drift(T * 0.33, 2) + 0.31 * Math.sign(r.seat.hip[0]) * drift(r.seed * 2.1, 3), pt = r.told > 0 ? r.pitch : 0.06 * drift(T * 0.5, 3) + (r.drives ? 0 : 0.14 * drift(T * 0.25, 4)), a = K.A.look, s = K.A.sit; a.setXYZW(r.i, near(a.getX(r.i), y, dt, 4), near(a.getY(r.i), pt, dt, 4), near(a.getZ(r.i), r.drives ? Math.max(-0.6, Math.min(0.6, r.steer)) : 0, dt, 9), near(a.getW(r.i), Math.max(-0.12, Math.min(0.12, r.sway * 0.013)), dt, 4)); s.setXYZW(r.i, r.drives ? near(s.getX(r.i), -r.wave * (0.88 + 0.12 * Math.sin(time * 9)), dt, 7) : 1, r.off.x, r.off.y, r.off.z); a.needsUpdate = s.needsUpdate = true; }
    },
    dispose() { group.removeFromParent(); for (const K of kinds) { K.mesh.geometry.dispose(); (K.mesh.material as THREE.Material).dispose(); K.mesh.dispose(); } },
  };
}
