// How the iguana, the crab and the butterfly move (shapes: tools/real/life_crawl.py).
import * as THREE from "three";
import type { Beast } from "./zoo";
import { mix, ss } from "./legs";

const foot = new THREE.Vector3(), pole = new THREE.Vector3(), was = new THREE.Vector3(), E = new THREE.Euler(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);
export interface Creep { t: number; v: number; way: number; /** chest up on its arms */ up: number; /** nods quickly: the iguana's greeting */ bob: number; yaw: number; /** lies flat, soaking up the sun */ flat: number; /** which way the tail curves */ curl: number }
export const lazy = (): Creep => ({ t: Math.random() * 40, v: 0, way: 0, up: 0.4, bob: 0, yaw: 0, flat: 0, curl: 0.3 });
export function creep(b: Beast, p: Creep) {
  b.rest(); const J = b.K.J, at = b.K.at, T = p.t, go = ss(0.02, 0.2, p.v), run = ss(0.6, 1.8, p.v), step = mix(0.20, 0.36, run), ph = p.way / b.size / step, w = Math.sin(ph * 6.2832) * go, up = p.up * (1 - p.flat); const nod = p.bob * (Math.sin(T * 13) * 0.10 * (0.6 + 0.4 * Math.sin(T * 2.2)));
  b.hip.set(0, -p.flat * 0.034 + go * 0.014 - (1 - go) * 0.012, 0); b.tilt.identity(); b.turn("root", -up * 0.10 - go * 0.05, w * 0.20); b.turn("chest", -up * 0.24 + nod * 0.4 + Math.sin(T * 1.7) * 0.006, -w * 0.42); b.turn("neck", -up * 0.10 + p.flat * 0.10 + nod, p.yaw * 0.5 + w * 0.16); b.turn("head", up * 0.36 + nod * 0.8, p.yaw * 0.5 + w * 0.08); b.turn("jaw", -0.05);
  for (let i = 1; i <= 5; i++) b.turn("tail" + i, i === 1 ? up * 0.10 + go * 0.05 + p.flat * 0.10 : i === 2 ? p.flat * -0.0 : 0, p.curl * (0.10 + i * 0.09) * (1 - go * 0.7) + Math.sin(ph * 6.2832 - i * 0.9) * go * 0.24 + (i > 3 ? Math.sin(T * 0.6 + i) * 0.04 : 0));
  b.solve(); for (let i = 1; i <= 5; i++) { const k = at["tail" + i], low = J[k * 3 + 1] * 0.75; if (b.P[k].y < low) b.P[k].y = low; }
  for (const [A, B, C, off, sd] of LIMBS) {
    const f = A[0] === "a", ia = at[A], ib = at[B], ic = at[C], u = (((ph + off) % 1) + 1) % 1, duty = mix(0.6, 0.45, run), down = u < duty, r = step * duty * 0.5, z = (down ? mix(r, -r, u / duty) : mix(-r, r, ss(duty, 1, u))) * go, y = (down ? 0 : Math.sin(((u - duty) / (1 - duty)) * Math.PI) * 0.022) * go;
    foot.set(J[ic * 3] + sd * p.flat * 0.018, J[ic * 3 + 1] + y, J[ic * 3 + 2] + z + (f ? 0 : -p.flat * 0.05) + (off ? 0.012 : -0.01) * (1 - go)); pole.set(sd * 0.75, 0.42 - p.flat * 0.25, f ? -0.35 : 0.35); was.set(sd * 0.75, 0.42, f ? -0.35 : 0.35); b.reach(ia, ib, ic, foot, pole, was); b.whole(ic, q.setFromEuler(E.set(down ? 0 : go * 0.6, 0, 0))); }
  b.done();
}
const LIMBS = [["armL", "foreL", "handL", 0, 1], ["armR", "foreR", "handR", 0.5, -1], ["thighL", "shinL", "footL", 0.5, 1], ["thighR", "shinR", "footR", 0, -1]] as const;

export interface Scuttle { t: number; /** sideways, to its left (m/s), and the way so far */ v: number; way: number; /** down on its belly */ low: number; /** a claw to the mouth, by turns */ eat: number; /** claws raised at whoever comes */ dare: number }
export function scuttle(b: Beast, p: Scuttle) {
  b.rest(); const at = b.K.at, T = p.t, go = ss(0.02, 0.15, Math.abs(p.v)), ph = (p.way / b.size) / 0.075; b.hip.set(0, -p.low * 0.017 + Math.abs(Math.sin(ph * 12.566)) * 0.0022 * go, 0); b.tilt.setFromEuler(E.set(-p.dare * 0.35, 0, Math.sign(p.v) * go * 0.06)); const tw = Math.sin(T * 1.1) > 0.93 ? Math.sin(T * 17) * 0.12 : 0; b.turn("eyeL", p.low * 0.9 + tw, 0, 0); b.turn("eyeR", p.low * 0.9, 0, -tw);
  for (const [e, sd] of [["L", 1], ["R", -1]] as const) { const m = p.eat * Math.max(0, Math.sin(T * 3.2 + (sd > 0 ? 0 : Math.PI))); b.turn("claw1" + e, -m * 0.45 - p.dare * 0.55, sd * (p.dare * 0.45 - m * 0.5 - p.low * 0.3)); b.turn("claw2" + e, -m * 0.55 - p.dare * 0.5, sd * -m * 0.9); b.turn("pinch" + e, 0, sd * (0.12 + 0.25 * Math.max(0, Math.sin(T * 5 + sd)) * Math.max(p.eat, p.dare)));
    "abcd".split("").forEach((n, i) => { const c = ph * 6.2832 + i * 1.9 + (sd > 0 ? 0 : 2.6), lift = Math.max(0, Math.sin(c)) * go, sw = Math.cos(c) * go * Math.sign(p.v || 1); b.turn(n + "1" + e, 0, 0, sd * (lift * 0.38 - sw * sd * 0.16 + p.low * 0.35)); b.turn(n + "2" + e, 0, 0, sd * (-lift * 0.25 + sw * sd * 0.42 - p.low * 0.05)); }); void at; }
  b.solve(); b.done();
}
export interface Flit { t: number; /** the wings: 0 flat out, 1 shut over the back; they beat by `beat` */ shut: number; beat: number; amp: number; pitch: number; roll: number }
export function flit(b: Beast, p: Flit) { b.rest(); const f = Math.sin(p.beat), a = p.shut * 1.45 + f * p.amp * 0.95 + p.amp * 0.25; b.tilt.setFromEuler(E.set(-p.pitch, 0, p.roll, "YXZ")); b.hip.set(0, -f * p.amp * 0.007, 0); b.turn("wL", f * -0.1 * p.amp, 0, a); b.turn("wR", f * -0.1 * p.amp, 0, -a); b.solve(); b.done(); void UP; }
