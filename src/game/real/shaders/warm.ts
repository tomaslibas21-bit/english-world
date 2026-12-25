// Asks for shader programs long before a picture needs them: many side by side take little longer than one, while a picture that comes upon a new one stands still
// until it is there, for each of them again.
import * as THREE from "three";

/** Lets the page breathe between two pieces of work: a picture can be drawn, a tap can be heard. */
export const breath = () => new Promise<void>((ok) => setTimeout(ok, 0));
let film4: THREE.WebGLRenderTarget | null = null;
/** Has the shaders of `what` ready before they are needed, without stopping the page: made for `scene`'s light, as the picture will be drawn (`pc`: into the film, without a curve). `share`: how far it is (0 to 1). */
export async function warm(r: THREE.WebGLRenderer, pc: boolean, what: THREE.Object3D, scene: THREE.Scene, cam: THREE.Camera, share?: (k: number) => void) {
  film4 ??= new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }); const t = r.getRenderTarget(), tone = r.toneMapping, on = r.shadowMap.enabled, type = r.shadowMap.type; r.setRenderTarget(pc ? film4 : null); r.toneMapping = pc ? THREE.NoToneMapping : THREE.CustomToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap;
  let all: THREE.Material[] = []; try { all = [...(r.compile(what, cam, scene) as unknown as Set<THREE.Material>)]; } finally { r.setRenderTarget(t); r.toneMapping = tone; r.shadowMap.enabled = on; r.shadowMap.type = type; }
  // (one after the other: they come about in the order they were asked for, and each question costs a little)
  const of = (m: THREE.Material) => (r.properties.get(m) as { currentProgram?: { isReady(): boolean } }).currentProgram; for (let i = 0, end = performance.now() + 20000; i < all.length; ) { const p = of(all[i]); if (!p || p.isReady()) { i++; continue; } if (performance.now() > end || r.getContext().isContextLost()) return; share?.(i / all.length); await new Promise((ok) => setTimeout(ok, 20)); }
  share?.(1);
}
