// What a car does to the world round it: marks and smoke where its tyres slip, dust off sand and earth, blades and clods off
// the lawns, leaves whirled up under the trees, sparks, paint and glass where it hits something, steam from a broken front,
// spray and foam in the sea and water running off it afterwards.
import * as THREE from "three";
import { BRUSH } from "../materials";
import { TREES } from "../plants";
import type { Stage } from "../stage";
import { ADOQUIN } from "../town/plan";
import type { Fleet, Hit, Live } from "./fleet";
import { Spray } from "./spray";
import { ground } from "./stance";
import { Traces, type Kind } from "./trace";

const v = new THREE.Vector3(), w = new THREE.Vector3(), rnd = (k: number) => (Math.random() - 0.5) * 2 * k, LEAF = ["#8a6a34", "#6e5a2c", "#a07a3a", "#7f7434"], PETAL = ["#c8321a", "#d8481f", "#e0642a"], clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
type Under = "road" | "brick" | "sand" | "grass" | "water";
export class Effects {
  readonly group = new THREE.Group(); readonly spray: Spray; readonly traces: Traces; private foam: THREE.Mesh; private foamU = { uT: { value: 0 }, uK: { value: 0 }, uV: { value: 0 } }; private far = [0, 0, 0, 0]; private at = Array.from({ length: 4 }, () => new THREE.Vector3()); private steam = 0; private scrape = { t: 9, side: 1, hit: null as Hit | null }; private wet = 0; private drip = 0; private was = { x: 1e6, z: 0, in: false }; private litter = 0; private near: (typeof TREES)[number][] = [];
  constructor(readonly stage: Stage, readonly fleet: Fleet) {
    const pc = stage.tier === "pc"; this.spray = new Spray(pc, stage.time); this.traces = new Traces(pc, stage.time); this.traces.linear = pc; this.group.name = "real-effects";
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.foamU, vertexShader: "varying vec2 vP; varying vec3 vW; void main(){ vP = position.xz; vec4 q = modelMatrix * vec4(position, 1.); vW = q.xyz; gl_Position = projectionMatrix * viewMatrix * q; }",
      fragmentShader: `varying vec2 vP; varying vec3 vW; uniform float uT, uK, uV; float h(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
        void main(){ vec2 q = vP; float wake = max(0., -q.y - 1.6), side = .98 + wake * .22 * uV; float d = length(max(abs(q) - vec2(.78, 2.0), 0.)) - .1; if (q.y < -2.) d = min(d, abs(q.x) - side); float ring = exp(-pow(max(0., d) / (.16 + .32 * uK), 1.3)) * smoothstep(5.2, 2.2, wake); vec2 p = vW.xz + vec2(0., uT * .25); float l = abs(n(p * 2.3 + uT * .3) - .5) + abs(n(p * 5.7 - uT * .4) - .5) * .8 + abs(n(p * 13.) - .5) * .4; float a = ring * uK * smoothstep(.12 + .3 * (1. - ring), .55, l + ring * .4); if (a < .01) discard; gl_FragColor = vec4(vec3(1.9, 1.95, 1.9), a * .9);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` });
    this.foam = new THREE.Mesh(new THREE.PlaneGeometry(6, 12).rotateX(-Math.PI / 2), m); this.foam.renderOrder = 3; this.foam.visible = false; this.foam.name = "real-foam"; this.group.add(this.spray.group, this.traces.mesh, this.foam);
  }
  under(x: number, z: number, sea: boolean): Under { if (sea && z < -70.9) return "water"; if (z < -66.35) return "sand"; if (this.stage.lawn.on(x, z)) return "grass"; return ADOQUIN.some(([a, b, c, d]) => x > a && x < c && z > b && z < d) ? "brick" : "road"; }
  /** the car the learner drives (or null); `surface`: how high the water stands round it, when it is in the water */
  update(dt: number, l: Live | null, surface: number | null) {
    const S = this.spray, T = this.traces; if (dt > 0) { if (l?.shown && l.ride) this.own(dt, l, surface); else { T.lift(); this.foam.visible = false; } for (const h of this.fleet.hits) this.crash(h); this.broken(dt); } S.update(dt); T.update();
    if (l?.shown && l.ride) { // blades and twigs under the car and at its sides give way
      const s = l.stance, c = Math.cos(l.ride.m.heading), q = Math.sin(l.ride.m.heading), hl = l.car!.size[0] - 0.5; BRUSH.on.value = 1; [[0.5, 0], [-0.5, 0], [0.5, hl], [-0.5, hl], [0.5, -hl], [-0.5, -hl]].forEach(([a, b], i) => BRUSH.at.value[i].set(s.at.x + q * b + c * a, s.at.y - 0.1, s.at.z + c * b - q * a, 1.35)); }
  }
  private own(dt: number, l: Live, surface: number | null) {
    const m = l.ride!.m, S = this.spray, T = this.traces, W = l.W, fx = m.fx, fz = m.fz, pace = m.pace, st = l.stance, back = m.speed < 0 ? -1 : 1, slide = pace > 2.5 && m.sliding ? clamp(0.3 + Math.abs(m.slip) / 5, 0, 1) : 0, brake = l.going.brake && m.surge < -9 && pace > 5 ? clamp((-m.surge - 8) / 7, 0, 1) : 0, jump = Math.hypot(st.at.x - this.was.x, st.at.z - this.was.z) > 3; this.was.x = st.at.x; this.was.z = st.at.z; if (jump) { T.lift(); this.at.forEach((p) => p.set(1e6, 0, 0)); }
    const wide = l.model === "convertible" ? 0.19 : 0.2, wetting = surface !== null; if (wetting) this.wet = 12; else this.wet = Math.max(0, this.wet - dt);
    for (let i = 0; i < 4; i++) {
      const u = i < 2 ? W.front : W.back, a = i % 2 ? -W.side : W.side, x = st.at.x + fx * u + fz * a, z = st.at.z + fz * u - fx * a, p = this.at[i], d = Math.min(1, Math.hypot(x - p.x, z - p.z)), g = this.under(x, z, wetting), rear = i > 1, y = ground(x, z); p.set(x, 0, z); this.far[i] += d; let kind: Kind = 0, k = 0;
      if (g === "road" || g === "brick") { k = Math.max(rear ? slide : slide * 0.4, brake * (rear ? 0.55 : 0.85)) * (g === "brick" ? 0.75 : 1); if (k < 0.1 && this.wet > 0 && this.wet < 11.9) { kind = 3; k = this.wet / 14; } } else if (g === "sand") { kind = 1; k = pace > 0.05 ? 0.75 + 0.25 * slide : 0; } else if (g === "grass") { kind = 2; k = pace > 0.05 ? 0.32 + 0.6 * Math.max(slide, brake) + 0.1 * Math.min(1, pace / 6) : 0; }
      T.mark(l.id + i, x, z, wide * (kind === 1 ? 1.5 : 1), k, kind); const every = (n: number) => { if (this.far[i] < n) return false; this.far[i] = 0; return true; }, vx = m.vx, vz = m.vz;
      if (g === "water") { if (pace > 0.7 && every(0.22)) { const h = surface ?? y, f = clamp(pace / 4, 0.3, 1.4); for (let j = 0; j < 3; j++) S.bit("drop", x + rnd(0.2), h + 0.05, z + rnd(0.2), vx * 0.35 + fz * Math.sign(a) * (0.8 + Math.random() * 1.8) * f, 1 + Math.random() * 2.2 * f, vz * 0.35 - fx * Math.sign(a) * (0.8 + Math.random() * 1.8) * f, "#d8ecef", h - 0.05); if (Math.random() < 0.4) S.cloud("mist", x, h + 0.05, z, vx * 0.3 + fz * Math.sign(a) * f, 0.5 * f, vz * 0.3 - fx * Math.sign(a) * f, 0.45 + 0.2 * f, 0.3); } continue; }
      if (!rear) continue;
      if (g === "road" || g === "brick") { const s = Math.max(slide, brake * 0.7); if (s > 0.18 && every(0.30)) S.cloud("smoke", x - fx * 0.2 * back, y + 0.16, z - fz * 0.2 * back, vx * 0.22 + rnd(0.4), 0.35, vz * 0.22 + rnd(0.4), 0.65 + 0.45 * s, 0.3 + 0.75 * s); else if (pace > 9 && every(1.7)) S.cloud("dust", x, y + 0.08, z, vx * 0.15, 0.1, vz * 0.15, 0.5, 0.22); }
      else if (g === "sand") { if (pace > 1 && every(0.34)) { const f = clamp(pace / 6.5, 0.2, 1.2); S.cloud("dust", x - fx * 0.25 * back, y + 0.12, z - fz * 0.25 * back, vx * 0.2 + rnd(0.5), 0.5 * f, vz * 0.2 + rnd(0.5), 0.5 + 0.6 * f, 0.35 + 0.6 * f); if (pace > 3) for (let j = 0; j < 2; j++) S.bit("clod", x, y + 0.08, z, -fx * back * pace * 0.22 + rnd(0.7), 1 + Math.random() * 1.8, -fz * back * pace * 0.22 + rnd(0.7), "#b89a6a", y, 0.5); } }
      else if (g === "grass" && pace > 1.5 && every(0.42)) { const f = clamp(pace / 6.5, 0.2, 1), s = Math.max(slide, brake); if (s > 0.1 || Math.random() < 0.45 * f) S.cloud("earth", x, y + 0.1, z, vx * 0.18, 0.4, vz * 0.18, 0.7 + 0.5 * s, 0.3 + 0.7 * s); for (let j = 0; j < 2 + s * 3; j++) S.bit(Math.random() < 0.3 + s * 0.3 ? "clod" : "blade", x + rnd(0.1), y + 0.08, z + rnd(0.1), -fx * back * pace * 0.25 + rnd(0.8), 1.1 + Math.random() * 1.7, -fz * back * pace * 0.25 + rnd(0.8), Math.random() < 0.35 ? "#4a3a26" : "#5d7a2c", y); }
    }
    // leaves and petals under the trees, in the car's wake
    this.litter -= dt; if (this.litter < 0) { this.litter = 0.4; this.near = TREES.filter(([x, z]) => Math.hypot(x - st.at.x, z - st.at.z) < 9); } if (pace > 4.5 && this.near.length && Math.random() < dt * (pace - 3) * 1.5) { const t = this.near[Math.floor(Math.random() * this.near.length)], hot = t[3] === 0 || t[3] === 3, a = rnd(1), x = st.at.x - fx * (l.car!.size[0] + 0.1) * back + fz * a, z = st.at.z - fz * (l.car!.size[0] + 0.1) * back - fx * a, y = ground(x, z); S.bit("leaf", x, y + 0.06, z, m.vx * 0.5 + rnd(1.1), 1.2 + Math.random() * 1.7, m.vz * 0.5 + rnd(1.1), hot && Math.random() < 0.7 ? PETAL[Math.floor(Math.random() * 3)] : LEAF[Math.floor(Math.random() * 4)], y, hot ? 0.8 : 1.2); }
    // along a wall: sparks as long as it scrapes
    const q = this.scrape; q.t += dt; if (q.hit && q.t < 0.8 && m.bump > 0.05 && pace > 2.2) { v.copy(q.hit.dir); const hl = l.car!.size[0] * 0.8, hw = l.car!.size[1]; for (let j = 0; j < 2; j++) { const b = rnd(hl), sd = v.x * fz - v.z * fx > 0 ? -1 : 1; w.set(st.at.x + fx * b + fz * hw * sd, st.at.y + 0.45 + Math.random() * 0.35, st.at.z + fz * b - fx * hw * sd); S.spark(w.x, w.y, w.z, m.vx * 0.55 + v.x * 1.5 + rnd(0.8), rnd(1.2) + 0.8, m.vz * 0.55 + v.z * 1.5 + rnd(0.8), st.at.y); } }
    // the water it stands in, and what runs off it afterwards
    this.foam.visible = wetting; if (wetting) { this.foamU.uT.value += dt; this.foamU.uV.value = clamp(pace / 3, 0, 1.6); this.foamU.uK.value += (clamp(0.12 + pace * 0.28, 0, 1.0) - this.foamU.uK.value) * (1 - Math.exp(-dt * 3)); this.foam.position.set(st.at.x, surface! + 0.03, st.at.z); this.foam.rotation.y = m.heading + (m.speed < -0.2 ? Math.PI : 0); if (!this.was.in && pace > 1.2) for (let j = 0; j < 26; j++) { const a = rnd(1.1), f = 0.6 + Math.random(); S.bit("drop", st.at.x + fx * 1.9 * back + fz * a, surface! + 0.1, st.at.z + fz * 1.9 * back - fx * a, m.vx * 0.7 + fz * a * 2.4, 1.6 + 2.4 * f, m.vz * 0.7 - fx * a * 2.4, "#dcecee", surface! - 0.05, 1.3); if (j % 4 === 0) S.cloud("mist", st.at.x + fx * 1.7 * back + fz * a, surface! + 0.2, st.at.z + fz * 1.7 * back - fx * a, m.vx * 0.5 + fz * a * 1.6, 1.3, m.vz * 0.5 - fx * a * 1.6, 0.8, 0.6); } }
    this.was.in = wetting; this.drip -= dt; if (!wetting && this.wet > 0 && this.drip < 0) { this.drip = 0.03 + (12 - this.wet) * 0.03; const a = Math.random() < 0.5 ? 1 : -1, b = rnd(l.car!.size[0] * 0.85), hw = l.car!.size[1] - 0.06; v.set(a * hw, 0.3 + Math.random() * 0.12, b).applyMatrix4(l.car!.body.matrixWorld); S.bit("drop", v.x, v.y, v.z, m.vx * 0.9, -0.3, m.vz * 0.9, "#cfe3e6", ground(v.x, v.z), 0.7); }
  }
  private crash(h: Hit) {
    const S = this.spray, p = h.at, n = h.dir, y = ground(p.x, p.z), k = h.k, paint = h.car.paint; if (h.mine) { this.scrape.t = 0; this.scrape.hit = h; } const r = h.car.ride, vx = r?.m.vx ?? 0, vz = r?.m.vz ?? 0;
    for (let i = 0; i < 6 + k * 22; i++) { const a = rnd(1), f = 1.5 + Math.random() * 4 * (0.4 + k); S.spark(p.x, p.y + rnd(0.15), p.z, n.x * f * 0.6 - n.z * a * f + vx * 0.2, 0.6 + Math.random() * 3 * k, n.z * f * 0.6 + n.x * a * f + vz * 0.2, y); }
    for (let i = 0; i < 4 + k * 12; i++) { const a = rnd(1); S.bit(i % 3 ? "paint" : "bark", p.x, p.y + rnd(0.2), p.z, n.x * (0.6 + Math.random() * 2) - n.z * a * 2.4 * (0.4 + k), 0.8 + Math.random() * 2.4 * k, n.z * (0.6 + Math.random() * 2) + n.x * a * 2.4 * (0.4 + k), i % 3 ? paint : "#1c1d1f", y); }
    if (k > 0.28 && (h.side === "front" || h.side === "back")) for (let i = 0; i < 10 + k * 14; i++) S.bit("glass", p.x, p.y + 0.05 + rnd(0.1), p.z, n.x * (0.4 + Math.random() * 1.6) - n.z * rnd(1.8), 0.4 + Math.random() * 1.8, n.z * (0.4 + Math.random() * 1.6) + n.x * rnd(1.8), h.side === "back" ? "#b01512" : Math.random() < 0.2 ? "#e08a1f" : "#e4eef0", y);
    for (let i = 0; i < 1 + k * 4; i++) S.cloud("dust", p.x + n.x * 0.1, p.y - 0.2 + rnd(0.2), p.z + n.z * 0.1, n.x * 0.9 + rnd(0.5), 0.4, n.z * 0.9 + rnd(0.5), 0.5 + k * 0.5, 0.35 + k * 0.4);
  }
  /** steam out of a broken front for a good while, thinner and thinner */
  private broken(dt: number) {
    this.steam -= dt; if (this.steam > 0) return; this.steam = 0.13; const C = this.fleet.G.rides["crashEffects"], now = C["now"];
    for (const l of this.fleet.live) { if (!l.broken || !l.shown) continue; const d = C["damage"].get((l.ride ?? l.traffic)!), q = d?.dents.findLast?.((e) => e.side === "front" && e.k >= 0.6); if (!d || !q) continue; const age = now - d.last, k = 1 - age / 14; if (k <= 0 || Math.random() > k + 0.15) continue; v.set(q.x * 0.4 + rnd(0.25), 0.86, l.car!.size[0] - 0.35).applyMatrix4(l.car!.body.matrixWorld); const vx = l.ride?.m.vx ?? 0, vz = l.ride?.m.vz ?? 0; this.spray.cloud("steam", v.x, v.y, v.z, vx * 0.5 + rnd(0.25), 0.9, vz * 0.5 + rnd(0.25), 0.8, 0.35 + 0.65 * k); }
  }
  dispose() { this.group.removeFromParent(); this.spray.dispose(); this.traces.dispose(); this.foam.geometry.dispose(); (this.foam.material as THREE.Material).dispose(); }
}
