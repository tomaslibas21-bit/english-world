// The learner in the cenote: wading down the steps, swimming, diving; the water bends and colours what is under it of them
// as it does with the stone (pool.ts), rings run out from hands and chest, clothes stay dark for a while. The strokes are the bay's (sea/crew.ts).
import * as THREE from "three";
import type { Hero } from "../hero";
import { makeSeafarer, type Seafarer } from "../sea/crew";
import { CEN, DECK, base, floor } from "./plan";
import { WY, under, type Water } from "./pool";
import { foresee } from "../shaders/warm";

const clamp = THREE.MathUtils.clamp, mix = THREE.MathUtils.lerp;
export interface Stroke { /** how fast (m/s), how fast they turn (rad/s) */ v: number; turn: number; /** the game's: how far into swimming, into a dive (0 to 1) */ swim: number; dive: number }
/** A material that knows about the cenote's water; what comes back makes it as it was. */
function dipped(m: THREE.Material, u: Record<string, THREE.IUniform>): () => void {
  const old = m.onBeforeCompile, key = m.customProgramCacheKey;
  m.onBeforeCompile = (sh, r) => { old.call(m, sh, r); Object.assign(sh.uniforms, u); if (sh.vertexShader.includes("varying vec3 vCw")) return; /* (made from one that had it) */ under(sh, "vCw"); sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCw;").replace("#include <fog_vertex>", "#include <fog_vertex>\nvCw = (modelMatrix * vec4(transformed, 1.)).xyz;"); sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCw; uniform vec2 uDamp;").replace("#include <opaque_fragment>", "outgoingLight *= 1. - .36 * uDamp.y * smoothstep(.06, -.05, vCw.y - uDamp.x);\n#include <opaque_fragment>"); };
  m.customProgramCacheKey = () => key.call(m) + "cenote"; m.needsUpdate = true; return () => { m.onBeforeCompile = old; m.customProgramCacheKey = key; m.needsUpdate = true; };
}
export class Swim {
  private who: Seafarer | null = null; private hero: Hero | null = null; private swam = false; private at = new THREE.Vector3(1e6, 0, 0); private last = 0; private y = 0; /** how fast they come down (m/s) */ private fall = 0; private t = 0; private undo: (() => void)[] = []; private done = new Set<THREE.Material>(); private worn: unknown = null; private u = { uDamp: { value: new THREE.Vector2(-9, 0) } };
  constructor(private water: Water, private r: THREE.WebGLRenderer, private pc: boolean) {}
  /** Makes the learner's own materials ready for this water (when they come near; once more for the swimwear, when that has come: hero-swim.ts). */
  ready(hero: Hero) {
    const worn = hero.root.userData.swimwear; if (this.hero === hero && this.worn === worn) return; if (this.hero !== hero) this.free(); this.hero = hero; this.worn = worn; const done = this.done; hero.root.traverse((o) => { const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (!m || Array.isArray(m) || done.has(m) || !m.isMeshStandardMaterial) return; done.add(m); this.undo.push(dipped(m, this.u)); }); const go = this.twins; this.twins = null; if (go) setTimeout(go, 3000);
  }
  /** (that is a new shader for each of them: made beforehand, on the way there) */ private asked: [Hero, unknown] | null = null; private may = false; private twins: (() => void) | null = null;
  private ahead(hero: Hero) {
    const worn = hero.root.userData.swimwear; if (this.asked && this.asked[0] === hero && this.asked[1] === worn) return; this.asked = [hero, worn]; this.may = false; let top: THREE.Object3D = hero.root; while (top.parent) top = top.parent; if (!(top as THREE.Scene).isScene) { this.asked = null; return; }
    void foresee(this.r, this.pc, [hero.root], top as THREE.Scene, new THREE.PerspectiveCamera(), (m) => { if ((m as THREE.MeshStandardMaterial).isMeshStandardMaterial) dipped(m, {}); }).then((go) => { this.twins = go; }, () => 0).then(() => { this.may = true; });
  }
  /** Each moment with the learner at `p` (as the game has them). True while they swim: then their figure is posed and placed here. */
  step(hero: Hero, dt: number, p: THREE.Vector3, heading: number, s: Stroke, cam: THREE.PerspectiveCamera, h: number): boolean {
    const d = Math.hypot(p.x - CEN.x, p.z - CEN.z); this.t += dt; if (d < 45) this.ahead(hero); if (d < (this.may ? 13 : 8)) this.ready(hero); if (hero.root.userData.bathing) this.u.uDamp.value.y = 0; /* (swimwear and wet skin know themselves how wet they are) */ const f = d < 8 ? floor(p.x, p.z) : null, y0 = base(p.x, p.z) + (f ?? 0), deep = WY - y0, wet = d < 7.6 && f !== null && deep > 0.02 && p.y < WY + 0.3; if (wet && this.fall < -2.5) this.water.ring(p.x, p.z, 0.5); this.fall = dt > 0 && !wet ? (p.y - this.y) / dt : 0; this.y = p.y; if (this.u.uDamp.value.y > 0 && !wet) this.u.uDamp.value.y = Math.max(0, this.u.uDamp.value.y - dt / 45);
    if (!wet) { this.leave(); return false; }
    if (s.swim > 0.001) {
      const w = (this.who ??= makeSeafarer(hero)), k = s.swim, dive = Math.min(1, Math.max(0, s.dive)), room = Math.max(0, deep - 0.75); hero.root.position.set(p.x, y0 + deep * k, p.z); hero.root.rotation.set(0, heading, 0); hero.root.updateMatrixWorld(true); w.swim(dt, k, { v: s.v, turn: s.turn, water: WY, dive, sink: 0, deep: Math.min(2.5, room) * dive, bed: deep }, cam, h); this.swam = true; this.u.uDamp.value.set(WY + 0.12, hero.root.userData.bathing ? 0 : 1); this.down += ((dive > 0.35 ? 1 : 0) - this.down) * (1 - Math.exp(-dt * 3.5)); this.p.set(p.x, WY - Math.min(2.5, room) * dive, p.z);
      if (dive < 0.4) { for (const i of [0, 1] as const) { const q = w.hands[i]; if (Math.abs(q.y - WY) < 0.1 && this.t - this.last > 0.25) { this.last = this.t; this.water.ring(q.x, q.z, 0.05 + 0.05 * Math.min(1, s.v)); } } if (this.t - this.last > 0.55) { this.last = this.t; this.water.ring(w.chest.x, w.chest.z, 0.05 + 0.04 * Math.min(1, s.v)); } if (w.stroke >= 0) { const q = w.stroke === 2 ? w.chest : w.hands[w.stroke as 0 | 1]; this.water.ring(q.x, q.z, 0.12); this.b.copy(q).setY(WY); (hero.root.userData.spray as ((p: THREE.Vector3, n: number, up: number, out: number) => void) | undefined)?.(this.b, 22, 1.4, 0.8); } } return true;
    }
    this.leave(); this.u.uDamp.value.set(Math.max(WY + 0.05, this.u.uDamp.value.y > 0.5 ? this.u.uDamp.value.x : 0), hero.root.userData.bathing ? 0 : 1);
    if (Math.hypot(p.x - this.at.x, p.z - this.at.z) > 0.38 || (this.t - this.last > 1.6 && deep > 0.1)) { this.at.copy(p); this.last = this.t; this.water.ring(p.x, p.z, 0.05 + 0.07 * Math.min(1, s.v / 1.5)); } return false;
  }
  private p = new THREE.Vector3(); private down = 0; private since = 0; private a = new THREE.Vector3(); private c = new THREE.Vector3(); private camP = new THREE.Vector3(); private to = new THREE.Vector3(); private b = new THREE.Vector3(); private fov = 52;
  /** The camera for whoever swims here, as in the bay (sea/shore.ts): low behind them, high enough to see them through the water; in a dive under it with them. */
  film(dt: number, cam: THREE.PerspectiveCamera, rig: { yaw: number; pitch: number }, aspect: number, free: (a: THREE.Vector3, b: THREE.Vector3) => number, fresh: boolean) {
    const tall = aspect < 0.9, k = this.down, yaw = rig.yaw, pt = clamp(mix(0.30, 0.20, k) + (rig.pitch - 0.47) * 0.85, mix(0.10, -0.5, k), 1.1), d = mix(tall ? 4.5 : 3.6, tall ? 3.8 : 3.1, k), a = this.a.copy(this.p).addScaledVector(this.b.set(Math.sin(yaw), 0, Math.cos(yaw)), 0.25), c = this.c; a.y += 0.12;
    c.set(a.x - Math.sin(yaw) * Math.cos(pt) * d, a.y + Math.sin(pt) * d, a.z - Math.cos(yaw) * Math.cos(pt) * d); { const x = c.x - CEN.x, z = c.z - CEN.z, r = Math.hypot(x, z), most = c.y < WY + 0.7 ? 5.55 : c.x < CEN.x ? 5.8 : 99; if (r > most) { c.x = CEN.x + (x / r) * most; c.z = CEN.z + (z / r) * most; } } c.lerpVectors(a, c, clamp(free(a, c), 0.4, 1)); if (k < 0.5) { const over = THREE.MathUtils.smoothstep(c.x, DECK.x - 5.6, DECK.x - 4.4) * (1 - THREE.MathUtils.smoothstep(Math.abs(c.z - CEN.z), 1.5, 2.3)); c.y = Math.max(c.y, WY + 0.34, WY + 0.34 + 2 * over); /* (over the deck and its rails, never in among its beams) */ } else c.y = clamp(c.y, WY - 0.45 - 2.4 * (1 - Math.min(1, Math.hypot(c.x - CEN.x, c.z - CEN.z) / 5.9) ** 2), WY - 0.3);
    if (fresh) { this.camP.copy(c); this.to.copy(a); this.fov = tall ? 62 : 54; this.since = 9; } else if (this.since === 0) { this.camP.copy(cam.position); cam.getWorldDirection(this.b); this.to.copy(cam.position).addScaledVector(this.b, d); this.fov = cam.fov; } this.since += dt; const q = 2.2 + 6 * THREE.MathUtils.smoothstep(this.since, 0, 1.2), n = (v: number, w: number, s: number) => v + (w - v) * (1 - Math.exp(-dt * s));
    this.camP.set(n(this.camP.x, c.x, q), n(this.camP.y, c.y, Math.min(q, 4)), n(this.camP.z, c.z, q)); this.to.set(n(this.to.x, a.x, q * 1.3), n(this.to.y, a.y + (tall ? 0 : 0.22) * (1 - k), Math.min(q, 5)), n(this.to.z, a.z, q * 1.3)); this.fov = n(this.fov, tall ? 62 : 54, 3); cam.position.copy(this.camP); if (k > 0.04 && k < 0.96 && Math.abs(cam.position.y - WY) < 0.06) cam.position.y = WY + (cam.position.y < WY ? -0.06 : 0.06); cam.lookAt(this.to); cam.fov = this.fov; cam.aspect = aspect;
  }
  leave() { this.since = 0; if (this.swam) { this.who?.leave(); this.swam = false; } }
  private free() { for (const f of this.undo) f(); this.undo = []; this.done.clear(); this.who = null; }
  dispose() { this.leave(); this.free(); }
}
