// A whole part of the country that comes in or is left out (the west, seen from the town): in fine points over a second or so, never in one picture.
import * as THREE from "three";
/** Everything `root` is painted with goes along with `there` (0 = nothing of it, 1 = all). Before it is drawn for the first time. */
export class Arrival {
  private u = { value: 0 }; private want = 0;
  constructor(readonly root: THREE.Object3D, private seconds = 1.3) { const done = new Set<THREE.Material>(); root.traverse((o) => { const m = (o as THREE.Mesh).material; for (const q of Array.isArray(m) ? m : m ? [m] : []) if (!done.has(q)) { done.add(q); this.wrap(q); } }); }
  private wrap(m: THREE.Material) {
    const before = m.onBeforeCompile, key = m.customProgramCacheKey, U = this.u;
    m.onBeforeCompile = (sh, r) => { before.call(m, sh, r); sh.uniforms.uThere = U; sh.fragmentShader = "uniform float uThere;\n" + sh.fragmentShader.replace(/void\s+main\s*\(\s*(void)?\s*\)\s*\{/, "$&\n if (uThere < .999 && fract(52.9829189 * fract(dot(gl_FragCoord.xy + 3., vec2(.06711056, .00583715)))) >= uThere) discard;"); };
    m.customProgramCacheKey = () => key.call(m) + ":there"; m.needsUpdate = true;
  }
  get there() { return this.u.value; }
  /** `on`: it should be there. `at once`: nobody sees it (something else fills the picture, or they stand in it). */
  set(on: boolean, atOnce = false) { this.want = on ? 1 : 0; if (atOnce) this.u.value = this.want; this.root.visible = this.u.value > 0 || on; }
  /** (true while something changes) */
  update(dt: number): boolean { const u = this.u, w = this.want; if (u.value === w) return false; const s = Math.min(dt, 0.1) / this.seconds; u.value = w > u.value ? Math.min(w, u.value + s) : Math.max(w, u.value - s); this.root.visible = u.value > 0 || w > 0; return true; }
}
