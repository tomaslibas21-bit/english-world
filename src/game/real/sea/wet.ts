// What the water does to whoever is in it: seen through the surface they take on its colour, the more the deeper; clothes and
// skin that were in it stay dark for a while. Added to the learner's own materials (they are compiled once more for it), so
// that nothing of the person itself changes.
import * as THREE from "three";
import { LEVEL, SWELL } from "../town/swell";
import type { SurfWater } from "../surf/water";

/** How a material was before water was added to it. Whoever copies one takes it from here: with the water in it twice its shader
 *  can't be made, and that part of the person is not drawn. */
const DRY = new WeakMap<THREE.Material, Pick<THREE.Material, "onBeforeCompile" | "customProgramCacheKey">>();
export const dryOf = (m: THREE.Material) => DRY.get(m) ?? { onBeforeCompile: m.onBeforeCompile, customProgramCacheKey: m.customProgramCacheKey };

type Water = Record<string, THREE.IUniform>;
/** A material that knows about the water it goes into; what comes back makes it as it was. */
function soaked(m: THREE.Material, u: Water): () => void {
  const dark = ((m.userData.dark as number | undefined) ?? 0.34).toFixed(3), old = m.onBeforeCompile, key = m.customProgramCacheKey; DRY.set(m, { onBeforeCompile: old, customProgramCacheKey: key });
  m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
        varying float vSeaY; varying vec3 vSeaP;
        uniform vec4 uSea; uniform vec3 uWet; uniform float uBay;
        ${SWELL}`).replace("#include <project_vertex>", `#include <project_vertex>
        vSeaP = (modelMatrix * vec4(transformed, 1.)).xyz;
        vSeaY = vSeaP.y;
        if (uBay >= 0.) {
          float surface = ${LEVEL} + swell(vSeaP.xz, uBay);
          vSeaY += uSea.x - surface;
          // Through water the legs look shorter. A passing ripple shifts their outline.
          float d = clamp(surface - vSeaP.y, 0., .95);
          if (d > 0. && cameraPosition.y > surface) {
            vec2 q = vSeaP.xz + (cameraPosition.xz - vSeaP.xz) * d / (cameraPosition.y - vSeaP.y);
            vec2 bend = sin(q.xy * 10. + q.yx * 5. - uBay * vec2(3.2, 4.7));
            vec2 shift = bend * min(d * .031, .014);
            vec4 stepP = projectionMatrix * viewMatrix * vec4(shift.x, d * .14, shift.y, 0.);
            // Keep the sole together with its shadow on the bottom.
            gl_Position.xy += stepP.xy * (uWet.y > 8. ? 1. : smoothstep(.01, .28, vSeaP.y - uWet.x));
          }
        }`);
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vSeaY; uniform vec4 uSea; uniform vec3 uWet, uSeaC; uniform float uSeaT; varying vec3 vSeaP;").replace("#include <tonemapping_fragment>", `{ gl_FragColor.rgb *= 1. - ${dark} * uWet.z * smoothstep(.05, -.03, vSeaY - uWet.x - uWet.y); float d = uSea.x - vSeaY; if (uSea.y > 0. && d > 0.) { vec2 cq = vSeaP.xz * 4.2 + vSeaP.y * vec2(3.1, -2.2); for (int i = 1; i < 4; i++) cq += vec2(sin(cq.y * 1.3 + uSeaT * 1.1 + float(i) * 1.7), cos(cq.x * 1.2 - uSeaT * .9 + float(i))) * .62; float cn = pow(1. - abs(sin(cq.x) * cos(cq.y)), 5.); gl_FragColor.rgb *= 1. + smoothstep(.0, .3, d) * (cn * 1.5 - .22); gl_FragColor.rgb *= mix(vec3(1.), exp(-vec3(1.5, .16, .13) * d), uSea.y); gl_FragColor.rgb = mix(gl_FragColor.rgb, uSeaC, (1. - exp(-d * 1.05)) * uSea.z); } }\n#include <tonemapping_fragment>`); };
  m.customProgramCacheKey = () => key.call(m) + "wet" + dark; m.needsUpdate = true; return () => { DRY.delete(m); m.onBeforeCompile = old; m.customProgramCacheKey = key; m.needsUpdate = true; };
}
/** The sea's floor, further out. */
function sandy(m: THREE.Material, u: Water): () => void {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); Object.assign(sh.uniforms, u); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vSeaZ;").replace("#include <project_vertex>", "#include <project_vertex>\nvSeaZ = (modelMatrix * vec4(transformed, 1.)).z;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vSeaZ; uniform vec4 uSea; uniform vec3 uSeaC;").replace("#include <tonemapping_fragment>", "gl_FragColor.rgb = mix(gl_FragColor.rgb, uSeaC, uSea.w * smoothstep(7.9, 15., -72. - vSeaZ));\n#include <tonemapping_fragment>"); };
  m.customProgramCacheKey = () => key.call(m) + "bed"; m.needsUpdate = true; return () => { m.onBeforeCompile = old; m.customProgramCacheKey = key; m.needsUpdate = true; };
}
/** What a `Wet` will do to a material, for its shader's sake alone (shaders/warm.ts, `foresee`). */
export const soak = (m: THREE.Material, o: THREE.Object3D) => { if (o.name === "real-seafloor") sandy(m, {}); else if (o.name !== "real-deep" && (m as THREE.MeshStandardMaterial).isMeshStandardMaterial) soaked(m, {}); };

export class Wet {
  private u = { uBay: { value: -1 }, uSea: { value: new THREE.Vector4(0, 0, 0, 0) }, uWet: { value: new THREE.Vector3(0, 0, 0) }, uSeaC: { value: new THREE.Color() }, uSeaT: { value: 0 } }; private undo: (() => void)[] = []; private high = 0; private k = 0; private inIt = false; private low: { c: THREE.Color; was: THREE.Color } | null = null;
  constructor(root: THREE.Object3D, bed: THREE.Object3D[], sun: THREE.Vector3, /** the water's own colour */ tint: readonly number[] = [0.014, 0.29, 0.32]) {
    const e = [0, 1, 2].map((i) => (sun.getComponent(i) * 0.56 + [0.42, 0.55, 0.7][i] * 1.3) * 0.3183 * 0.72 * 1.12); this.u.uSeaC.value.setRGB(tint[0] * e[0], tint[1] * e[1], tint[2] * e[2]);
    root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m && !Array.isArray(m)) this.take(m); });
    this.floor(bed);
  }
  /** the town's own sea floor is sand all the way: further out it goes over into the deep's colour */
  floor(bed: readonly THREE.Object3D[]) {
    for (const o of bed) { const m = (o as THREE.Mesh).material as THREE.Material; if (o.name === "real-deep") { const c = (m as THREE.MeshBasicMaterial).color; this.low = { c, was: c.clone() }; continue; } this.undo.push(sandy(m, this.u)); }
  }
  private done = new Set<THREE.Material>();
  /** one more material that goes into the water (`userData.dark`: how much darker it gets when wet; what shows that by itself says 0) */
  take(m: THREE.Material) { if (this.done.has(m) || !(m as THREE.MeshStandardMaterial).isMeshStandardMaterial) return; this.done.add(m); this.undo.push(soaked(m, this.u)); }
  /** on foot in `deep` m of water; `veil`: how much of the water's own colour lies over what is in it */
  stand(floor: number, surf: number, deep: number, veil = 0.5) { this.u.uBay.value = -1; this.high = Math.max(this.high, deep + 0.07); this.k = 1; this.inIt = true; this.u.uWet.value.set(floor, this.high, 1); this.u.uSea.value.set(surf, 1, veil, 1); }
  bay(W: SurfWater) { this.u.uBay.value = W.uniforms.uT.value; }
  swim(W: SurfWater, x: number, z: number, surf: number, k: number, below: boolean) { this.bay(W); this.high = 2.2; this.k = 1; this.inIt = true; this.u.uWet.value.set(surf - 1, 9, 1); this.u.uSea.value.set(surf, below ? 0.35 : 1, below ? 0 : 1, 1); (W.uniforms.uBody.value as THREE.Vector4).set(x, z, .24, below ? 0 : 0.9 * Math.min(1, k * 1.5)); }
  /** out of the water */
  off(W: SurfWater) { this.u.uBay.value = -1; this.u.uSea.value.y = 0; (W.uniforms.uBody.value as THREE.Vector4).w = 0; }
  /** the finer sea lies over the bay: what is far below it takes its colour */
  deep(on: boolean) { if (this.low) this.low.c.copy(on ? this.u.uSeaC.value : this.low.was); this.u.uSea.value.w = on ? 1 : 0; }
  /** each moment: what is wet dries */
  dry(dt: number) { this.u.uSeaT.value += dt; if (!this.inIt && this.k > 0) { this.k = Math.max(0, this.k - dt / 50); if (!this.k) this.high = 0; this.u.uWet.value.z = Math.min(1, this.k * 1.6); } this.inIt = false; }
  /** the height of what they stand on, for the line up to which they are wet */
  foot(y: number) { this.u.uWet.value.x = y; this.u.uWet.value.y = this.high; }
  dispose() { this.deep(false); for (const f of this.undo) f(); }
}
