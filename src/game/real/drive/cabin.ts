// The light on somebody who sits in a closed car: the sun comes in through one window and off the seats and the lining, so no hard line of a cap's brim runs across the
// face; more of the light comes from the panes round about, a stop more under the brim. `CABIN` (0 to 1) says how much of that there is just now (drive/talk.ts sets it).
import * as THREE from "three";

export const CABIN = { value: 0 };
const done = new WeakSet<THREE.Material>();
/** Lets everything a person is made of know about it (once). */
export function inCabin(root: THREE.Object3D) {
  root.traverse((o) => { const L = (o as THREE.Mesh).material; for (const m of L ? [L].flat() : []) { if (done.has(m)) continue; done.add(m); const f = m.onBeforeCompile, key = m.customProgramCacheKey; m.onBeforeCompile = (sh, r) => { f.call(m, sh, r); if (!sh.fragmentShader.includes("gOwn = ownShade()")) return; sh.uniforms.uCabin = CABIN;
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform float uCabin;").replace("gOwn = ownShade()", "gOwn = mix(1., .30, uCabin) * mix(ownShade(), 1., .5 * uCabin)").replace("#include <lights_fragment_end>", "{ vec3 cab = mix(vec3(1.), vec3(1.52, 1.42, 1.32) * (.79 + .33 * dot(geometryNormal, vec3(.73,.38,.55))), uCabin); iblIrradiance *= cab; irradiance *= cab; }\n#include <lights_fragment_end>"); };
    m.customProgramCacheKey = () => key.call(m) + ":cabin"; m.needsUpdate = true; } });
}
