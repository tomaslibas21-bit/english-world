// The light on the people one talks to. Indoors light comes from everywhere at once, and a face lit like that looks flat. As in
// a film, part of it is gathered into one soft lamp: up to the side, on the side the room is brighter on, in that side's colour.
// It throws their own soft shadows (hair on the neck, chin, collar) and gives the eyes their spark; the rest gets a little darker.
import * as THREE from "three";
import type { Field } from "../person";

export interface Lamp { dir: { value: THREE.Vector3 }; col: { value: THREE.Vector3 }; fill: { value: number }; /** from behind, for the edge of hair and shoulders */ back: { value: THREE.Vector3 }; backC: { value: THREE.Vector3 } }
export const lamp = (): Lamp => ({ dir: { value: new THREE.Vector3(0.4, 0.6, 0.7).normalize() }, col: { value: new THREE.Vector3() }, fill: { value: 1 }, back: { value: new THREE.Vector3(-0.4, 0.5, -0.77).normalize() }, backC: { value: new THREE.Vector3() } });
/** Lets a person's material be lit by it. */
export function lit<M extends THREE.Material>(m: M, K: Lamp): M {
  const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); Object.assign(sh.uniforms, { uKey: K.dir, uKeyC: K.col, uFill: K.fill, uBack: K.back, uBackC: K.backC });
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 uKey, uKeyC, uBack, uBackC; uniform float uFill;").replace("#include <lights_fragment_end>", `if (uFill < .999) { iblIrradiance *= uFill; irradiance *= uFill; radiance *= mix(1., uFill, .6); IncidentLight kl; kl.visible = true; kl.direction = normalize((viewMatrix * vec4(uKey, 0.)).xyz); kl.color = uKeyC * gOwn; RE_Direct(kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight);
      kl.direction = normalize((viewMatrix * vec4(uBack, 0.)).xyz); kl.color = uBackC; gOwn = 1.; RE_Direct(kl, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight); }\n#include <lights_fragment_end>`); };
  m.customProgramCacheKey = () => key.call(m) + ":lit"; return m;
}
const seen = new WeakMap<object, { d: Uint8ClampedArray | Uint8Array; w: number; h: number }>();
/** The light at a place in a room from +x, -x, above, below, +z, -z (as the shaders reckon it). */
function around(F: Field, x: number, z: number): THREE.Vector3[] | null {
  const u = F.u; if (!u || u.uFieldSix.value < 0.5) return null; const im = u.uField.value.image as { data?: Uint8Array; width: number; height: number } | null; if (!im?.width) return null; let s = seen.get(im); if (!s) { if (im.data) s = { d: im.data, w: im.width, h: im.height }; else { const c = document.createElement("canvas"); c.width = im.width; c.height = im.height; const g = c.getContext("2d", { willReadFrequently: true })!; g.drawImage(im as unknown as CanvasImageSource, 0, 0); s = { d: g.getImageData(0, 0, im.width, im.height).data, w: im.width, h: im.height }; } seen.set(im, s); }
  const A = u.uFieldAt.value, fx = Math.min(1, Math.max(0, (x - A.x) * A.z)), fz = Math.min(1, Math.max(0, (z - A.y) * A.w)), S = s; return [0, 1, 2, 3, 4, 5].map((i) => { const X = Math.min(S.w - 1, Math.floor(fx * S.w)), Y = Math.min(S.h - 1, Math.floor(((i + 0.02 + fz * 0.96) / 6) * S.h)), o = (Y * S.w + X) * 4, c = (k: number) => ((S.d[o + k] / 255) ** 2 * u.uFieldK.value) ** 0.88; return new THREE.Vector3(c(0), c(1), c(2)); });
}
const lum = (c: THREE.Vector3) => c.x * 0.3 + c.y * 0.55 + c.z * 0.15;
/** Goes softly over from one lamp to another (somebody films them now: the light comes from the other side). */
export function towards(K: Lamp, A: Lamp, u: number) { K.dir.value.lerp(A.dir.value, u).normalize(); K.back.value.lerp(A.back.value, u).normalize(); K.col.value.lerp(A.col.value, u); K.backC.value.lerp(A.backC.value, u); K.fill.value += (A.fill.value - K.fill.value) * u; }
/** Sets the lamp for somebody at (x, z) who looks towards `rot`. `side`: where the camera isn't (1 their left, -1 their right, 0 nobody films them): from there, unless the room is dark on that side. */
export function setLamp(K: Lamp, F: Field | undefined, x: number, z: number, rot: number, side0 = 0) {
  const S = F && around(F, x, z); if (!S) { K.fill.value = 1; K.col.value.set(0, 0, 0); K.backC.value.set(0, 0, 0); return false; }
  const side = (a: number) => { const q = [Math.max(0, Math.sin(a)), Math.max(0, -Math.sin(a)), 0, 0, Math.max(0, Math.cos(a)), Math.max(0, -Math.cos(a))], o = new THREE.Vector3(); q.forEach((k, i) => o.addScaledVector(S[i], k * k)); return o; }, L = side(rot + 1.2), R = side(rot - 1.2), s = side0 ? (lum(side0 > 0 ? L : R) > 0.3 * lum(side0 > 0 ? R : L) ? side0 : -side0) : lum(L) >= lum(R) ? 1 : -1, all = S.reduce((a, c) => a + lum(c), 0) / 6, a = rot + s * 0.72, tint = side(rot + s * 0.8).multiplyScalar(0.7).addScaledVector(S[2], 0.3), g = lum(tint); tint.multiplyScalar(1 / Math.max(g, 1e-4)); const grey = 0.35; tint.set(1 + (tint.x - 1) * (1 - grey), 1 + (tint.y - 1) * (1 - grey), 1 + (tint.z - 1) * (1 - grey));
  K.fill.value = 0.62; K.dir.value.set(Math.sin(a) * 0.80, 0.60, Math.cos(a) * 0.80).normalize(); K.col.value.copy(tint).multiplyScalar(all * (side0 ? 1.55 : 1.18)); const b = rot - s * 2.45, bt = side(b); K.back.value.set(Math.sin(b) * 0.86, 0.50, Math.cos(b) * 0.86).normalize(); K.backC.value.copy(bt).multiplyScalar(0.55); return true;
}
