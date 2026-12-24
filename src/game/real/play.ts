// Walking through the realistic town as the character you chose. The camera stays behind the shoulder and comes round by
// itself as you walk; the mouse looks about without a button held; for a conversation it goes over one shoulder, then
// over the other. The page (sample/) and the game's "cinematic" world style both use this.
import * as THREE from "three";
import type { Hero } from "./hero";
import { CLOUDS, SEE, WALKER } from "./materials";

/** What walking needs to know of the place. */
export interface Ground {
  /** moves `p` out of whatever stands there */
  resolve(p: THREE.Vector3, r: number): void; height(x: number, z: number): number;
  /** how much of the way from `a` to `b` is free (0 to 1) */
  free(a: THREE.Vector3, b: THREE.Vector3): number;
}
export const WALK = 1.55, RUN = 4.4;
export const turnTo = (from: number, to: number) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, ease = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** A camera on an arm from the shoulder. `yaw`: the way it looks, as headings go (0 = +z); `pitch`: how far it looks down. */
export class Follow {
  yaw = 0; pitch = 0.12; near = 0; private since = 9; private arm = 3; private focus = new THREE.Vector3(); private ready = false; private t = 0; private fov = 50;
  look(dx: number, dy: number) { this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -0.5, 0.95); this.since = 0; }
  snap() { this.ready = false; this.since = 9; }
  /** `at`: the feet, `v`: speed, `heading`: the way the character goes, `tall`: an upright phone */
  update(dt: number, cam: THREE.PerspectiveCamera, at: THREE.Vector3, height: number, heading: number, v: number, aspect: number, free: Ground["free"], step = 0) {
    this.t += dt; this.since += dt; const tall = aspect < 0.9, run = ss(2.2, 4, v), d = turnTo(this.yaw, heading), k = ss(0.6, 1.5, this.since) * ss(0.2, 1.3, v);
    if (Math.abs(d) < 2.55) this.yaw += d * (1 - Math.exp(-dt * k * (0.95 + 0.9 * run) * (0.35 + 0.65 * ss(0, 0.5, Math.abs(d))))); this.pitch = ease(this.pitch, 0.12, dt, k * 0.55);
    const y = at.y + height * 0.862; if (!this.ready) { this.focus.set(at.x, y, at.z); this.ready = true; } this.focus.x = ease(this.focus.x, at.x, dt, 11); this.focus.z = ease(this.focus.z, at.z, dt, 11); this.focus.y = ease(this.focus.y, y, dt, 7);
    const S = Math.sin(this.yaw), C = Math.cos(this.yaw), side = (tall ? 0.22 : 0.52) * (1 - this.near), up = tall ? 0.06 : 0.02, cp = Math.cos(this.pitch), sp = Math.sin(this.pitch), long = (tall ? 4.5 : 3.85) + run * 0.6, bob = Math.sin(step * 4 * Math.PI) * 0.012 * run;
    A.set(this.focus.x - C * side, this.focus.y + up + bob, this.focus.z + S * side); B.set(A.x - S * cp * long, Math.max(at.y + 0.22, A.y + sp * long), A.z - C * cp * long);
    const f = clamp(free(M.copy(this.focus), B), 0.12, 1) * long; this.arm = f < this.arm ? ease(this.arm, f, dt, 18) : ease(this.arm, f, dt, 2.2); const q = Math.min(this.arm, f + 0.12) / long; this.near = ease(this.near, q < 0.42 ? 0.7 : 0, dt, 5);
    cam.position.lerpVectors(A, B, q); cam.position.y += Math.sin(this.t * 0.9) * 0.004; M.set(A.x + S * cp * 6, A.y - sp * 6, A.z + C * cp * 6); cam.lookAt(M); this.fov = ease(this.fov, (tall ? 62 : 50) + run * 6, dt, 3); cam.fov = this.fov; cam.aspect = aspect;
    // (whatever thin thing still stands between is left out of the picture)
    SEE.a.value.set(cam.position.x, cam.position.y, cam.position.z, 0.34); SEE.b.value.set(this.focus.x, this.focus.y - 0.25, this.focus.z);
  }
}
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), D = new THREE.Vector3(), R = new THREE.Vector3();

/** Two people talking, filmed over a shoulder: on the one who speaks. Both shots keep to the same side of them. */
export function talkShot(cam: THREE.PerspectiveCamera, me: THREE.Vector3, him: THREE.Vector3, onMe: boolean, t: number, aspect: number) {
  const tall = aspect < 0.9; D.subVectors(him, me).setY(0).normalize(); R.set(-D.z, 0, D.x); const from = onMe ? him : me, to = onMe ? me : him, s = onMe ? -1 : 1, slim = Math.max(0, Math.min(1, (1.7 - aspect) / 0.7)), back = tall ? 1.02 : 0.78 + 0.16 * slim, side = tall ? 0.45 : 0.47 - 0.095 * slim, slow = Math.min(1, t / 9);
  cam.position.copy(from).addScaledVector(D, -s * (back - 0.08 * slow)).addScaledVector(R, side + 0.02 * Math.sin(t * 0.35)); cam.position.y = Math.max(from.y, to.y - 0.06) + (tall ? 0.15 : 0.05) + 0.006 * Math.sin(t * 0.6);
  M.copy(to).addScaledVector(R, tall ? 0.05 : -0.02); M.y -= tall ? 0.06 : 0.035; cam.lookAt(M); cam.fov = (tall ? 43 : 28 + 5 * slim) - 1.2 * slow; cam.aspect = aspect;
}

/** The learner on foot: keys or stick in, a character that walks out of it. */
export class Walk {
  readonly at = new THREE.Vector3(); heading = 0; speed = 0; turn = 0; go: { x: number; z: number; face: number; done?: () => void } | null = null; private steps = 0;
  constructor(readonly ground: Ground, readonly follow: Follow) {}
  put(x: number, z: number, heading: number) { this.at.set(x, this.ground.height(x, z), z); this.heading = this.follow.yaw = heading; this.speed = this.turn = 0; this.follow.pitch = 0.1; this.follow.snap(); }
  /** `x`: right, `y`: forward (-1 to 1) */
  step(dt: number, x: number, y: number, run: boolean, still = false) {
    let want = 0, dir = this.heading; const m = Math.min(1, Math.hypot(x, y));
    if (this.go) { const dx = this.go.x - this.at.x, dz = this.go.z - this.at.z, d = Math.hypot(dx, dz); if (d < 0.12 || this.steps++ > 1200) { dir = this.go.face; if (Math.abs(turnTo(this.heading, dir)) < 0.12) { const f = this.go.done; this.go = null; this.steps = 0; f?.(); } } else { dir = Math.atan2(dx, dz); want = Math.min(d > 5 ? RUN : WALK, 0.35 + d * 1.7); } }
    else if (m > 0.08 && !still) { dir = this.follow.yaw - Math.atan2(x, y); want = run ? RUN : WALK * (0.45 + 0.55 * ss(0.1, 0.8, m)); }
    const d = turnTo(this.heading, dir); this.turn = ease(this.turn, clamp(d * 8, -8, 8), dt, 16); this.heading += this.turn * dt; if (Math.abs(d) > 1.5) want *= 0.35;
    this.speed = ease(this.speed, want, dt, want > this.speed ? 4.2 : 8); if (this.speed < 0.01) this.speed = 0; const x0 = this.at.x, z0 = this.at.z; this.at.x += Math.sin(this.heading) * this.speed * dt; this.at.z += Math.cos(this.heading) * this.speed * dt; this.ground.resolve(this.at, 0.33);
    this.at.y = ease(this.at.y, this.ground.height(this.at.x, this.at.z), dt, 13); if (dt > 0) this.speed = Math.min(this.speed, Math.hypot(this.at.x - x0, this.at.z - z0) / dt + 0.25);
  }
}
/** The character's own shadow, for the street to show. */
export function castWalker(r: THREE.WebGLRenderer, h: Hero) { h.shadow(r); WALKER.map.value = h.own.uniforms.ownMap.value; WALKER.m.value.copy(h.own.uniforms.ownM.value); WALKER.on.value = 1; }
/** Clouds over the sun: their shade goes across the town with the wind. */
export function windClouds(time: number, k = 0.5) { CLOUDS.at.value.set(20 + time * 1.9, -8 + time * 0.7); CLOUDS.k.value = k; }
