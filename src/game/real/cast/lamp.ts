// The light on the people one talks to. Indoors light comes from everywhere at once, and a face lit like that looks flat. As in
// a film, part of it is gathered into one soft lamp: up to the side, on the side the room is brighter on, in that side's colour.
// It throws their own soft shadows (hair on the neck, chin, collar) and gives the eyes their spark; the rest gets a little darker.
import * as THREE from "three";
import { SUN } from "../light";
import type { Field } from "../person";

export interface Lamp { dir: { value: THREE.Vector3 }; col: { value: THREE.Vector3 }; fill: { value: number }; /** how far their own shade (the sun's view of them) counts for it: 1 all, 0 not (it comes from somewhere else) */ own: { value: number }; /** from behind, for the edge of hair and shoulders */ back: { value: THREE.Vector3 }; backC: { value: THREE.Vector3 }; /** how much of the sun itself falls on them: filmed in a patch of sun by a window a face would burn out, so it comes as through a thin curtain */ sun: { value: number } }
export const lamp = (): Lamp => ({ dir: { value: new THREE.Vector3(0.4, 0.6, 0.7).normalize() }, col: { value: new THREE.Vector3() }, fill: { value: 1 }, own: { value: 1 }, back: { value: new THREE.Vector3(-0.4, 0.5, -0.77).normalize() }, backC: { value: new THREE.Vector3() }, sun: { value: 1 } });
/** Lets a person's material be lit by it. */
export function lit<M extends THREE.Material>(m: M, K: Lamp): M {
  const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); Object.assign(sh.uniforms, { uKey: K.dir, uKeyC: K.col, uFill: K.fill, uKeyOwn: K.own, uBack: K.back, uBackC: K.backC, uSunK: K.sun });
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uKey, uKeyC, uBack, uBackC; uniform float uFill, uKeyOwn, uSunK;").replaceAll("directLight.color *= gOwn;", "directLight.color *= gOwn * uSunK;").replace("#include <lights_fragment_end>", `if (uFill < .999) { iblIrradiance *= uFill; irradiance *= uFill; radiance *= mix(1., uFill, .6); IncidentLight kl; kl.visible = true; kl.direction = normalize((viewMatrix * vec4(uKey, 0.)).xyz); kl.color = uKeyC * mix(1., gOwn, uKeyOwn); RE_Direct(kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      kl.direction = normalize((viewMatrix * vec4(uBack, 0.)).xyz); kl.color = uBackC; gOwn = 1.; RE_Direct(kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }\n#include <lights_fragment_end>`); };
  m.customProgramCacheKey = () => key.call(m) + ":lit"; return m;
}
const seen = new WeakMap<object, { d: Uint8ClampedArray | Uint8Array; w: number; h: number }>();
/** The light at a place in a room from +x, -x, above, below, +z, -z (as the shaders reckon it). */
function around(F: Field, x: number, z: number, /** (0.2: out of doors too) */ from = 0.5): THREE.Vector3[] | null {
  const u = F.u; if (!u || u.uFieldSix.value < from) return null; const im = u.uField.value.image as { data?: Uint8Array; width: number; height: number } | null; if (!im?.width) return null; let s = seen.get(im); if (!s) { if (im.data) s = { d: im.data, w: im.width, h: im.height }; else { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im as unknown as CanvasImageSource, 0, 0); s = { d: g.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }; } seen.set(im, s); }
  const A = u.uFieldAt.value, fx = Math.min(1, Math.max(0, (x - A.x) * A.z)), fz = Math.min(1, Math.max(0, (z - A.y) * A.w)), S = s; return [0, 1, 2, 3, 4, 5].map((i) => { const X = Math.min(S.w - 1, Math.floor(fx * S.w)), Y = Math.min(S.h - 1, Math.floor(((i + 0.02 + fz * 0.96) / 6) * S.h)), o = (Y * S.w + X) * 4, c = (k: number) => ((S.d[o + k] / 255) ** 2 * u.uFieldK.value) ** 0.88; return new THREE.Vector3(c(0), c(1), c(2)); });
}
const lum = (c: THREE.Vector3) => c.x * 0.3 + c.y * 0.55 + c.z * 0.15;
/** Goes softly over from one lamp to another (somebody films them now: the light comes from the other side). */
export function towards(K: Lamp, A: Lamp, u: number) { K.dir.value.lerp(A.dir.value, u).normalize(); K.back.value.lerp(A.back.value, u).normalize(); K.col.value.lerp(A.col.value, u); K.backC.value.lerp(A.backC.value, u); K.fill.value += (A.fill.value - K.fill.value) * u; K.own.value += (A.own.value - K.own.value) * u; K.sun.value += (A.sun.value - K.sun.value) * u; }
/** For the learner on their way: the lamp stands where most light comes from there, a window, the open side of a street. It belongs to the place, not to them: whoever turns round turns their other side to it. */
export function dayLamp(K: Lamp, F: Field | null | undefined, x: number, z: number, fill = (F?.u?.uFieldSix.value ?? 1) > 0.5 ? 0.78 : 0.92) {
  const S = F && around(F, x, z, 0.2); if (!S) { K.fill.value = 1; K.col.value.set(0, 0, 0); K.backC.value.set(0, 0, 0); return false; }
  const l = S.map(lum), dx = l[0] - l[1], dz = l[4] - l[5], h = Math.hypot(dx, dz), all = l.reduce((a, c) => a + c, 0) / 6, d = K.dir.value.set(dx, Math.max(0.55 * h, l[2] - l[3], 0.12 * all), dz).normalize(), q = [Math.max(0, d.x), Math.max(0, -d.x), Math.max(0, d.y), 0, Math.max(0, d.z), Math.max(0, -d.z)]; K.col.value.set(0, 0, 0); q.forEach((k, i) => K.col.value.addScaledVector(S[i], k * k));
  K.col.value.multiplyScalar(1.12 - fill); K.fill.value = fill; K.backC.value.set(0, 0, 0); K.own.value = THREE.MathUtils.smoothstep(d.dot(SUN), 0.45, 0.85); return true;
}
/** Sets the lamp for somebody at (x, z) who looks towards `rot`. `side`: where the camera isn't (1 their left, -1 their right, 0 nobody films them): from there, unless the room is dark on that side. */
export function setLamp(K: Lamp, F: Field | undefined, x: number, z: number, rot: number, side0 = 0) {
  const S = F && around(F, x, z); K.sun.value = S && side0 ? 0.4 : 1; if (!S) { K.fill.value = 1; K.col.value.set(0, 0, 0); K.backC.value.set(0, 0, 0); return false; }
  const side = (a: number) => { const q = [Math.max(0, Math.sin(a)), Math.max(0, -Math.sin(a)), 0, 0, Math.max(0, Math.cos(a)), Math.max(0, -Math.cos(a))], o = new THREE.Vector3(); q.forEach((k, i) => o.addScaledVector(S[i], k * k)); return o; }, L = side(rot + 1.2), R = side(rot - 1.2), s = side0 ? (lum(side0 > 0 ? L : R) > 0.3 * lum(side0 > 0 ? R : L) ? side0 : -side0) : lum(L) >= lum(R) ? 1 : -1, all = S.reduce((a, c) => a + lum(c), 0) / 6, a = rot + s * 0.72, tint = side(rot + s * 0.8).multiplyScalar(0.7).addScaledVector(S[2], 0.3), g = lum(tint); tint.multiplyScalar(1 / Math.max(g, 1e-4)); const grey = 0.35; tint.set(1 + (tint.x - 1) * (1 - grey), 1 + (tint.y - 1) * (1 - grey), 1 + (tint.z - 1) * (1 - grey));
  K.own.value = 1; K.fill.value = 0.62; K.dir.value.set(Math.sin(a) * 0.80, 0.60, Math.cos(a) * 0.80).normalize(); K.col.value.copy(tint).multiplyScalar(all * (side0 ? 1.55 : 1.18)); const b = rot - s * 2.45, bt = side(b); K.back.value.set(Math.sin(b) * 0.86, 0.50, Math.cos(b) * 0.86).normalize(); K.backC.value.copy(bt).multiplyScalar(0.55); return true;
}
