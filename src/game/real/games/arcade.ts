// The two machines in Cantina La Buchaca, and the learner playing at them: they step up, take the stick and lay their fingers on the
// buttons, or take the wheel, and move them as they go through the menu; the picture shines on their hands and face. The machines
// stand there all the time (this scene is loaded with the room). The game (arcade/mode.ts) says what is chosen; the things: arcade-things.ts.
import * as THREE from "three";
import { pixels } from "../six";
import { CABINETS, cabinetPose, TOWN_GAMES, type Cabinet } from "../../arcade/cabinets";
import type { ArcadeView } from "../../arcade/mode";
import { CALF, HAND, LOW, PEL, Q4, S3, SIDE, THIGH, V3, clamp, frame, mix, near, ss, type V } from "../cars/puppet";
import { lamp, towards, type Lamp } from "../cast/lamp";
import { SHINE } from "../person";
import { breath, warm } from "../rooms/room";
import type { RGB } from "../rooms/set";
import { curve } from "../rooms/shapes";
import { AXIS, DECK, IDS, course, LOOK, PLAY, RIM, STICK, TUBE, deck, lay, makeMachine, makeNear, mirrored, place, type Machine, type Near } from "./arcade-things";
import { Me, turnBy, type Figure, type Grip } from "./figure";
import { HandAt, type Pose } from "./hands";
import { contact } from "./small";
import type { Frame, Lens, Scene, Stage } from "./types";

/** How far from the machine's middle one stands to play, and how much one leans on it. */
export const STAND: Record<Cabinet, { z: number; x: number; lean: number }> = { billiards: { z: 0.885, x: 0.11, lean: 0.085 }, road: { z: 0.915, x: 0.055, lean: 0.075 } }, GAIN = 1.0, UP = V3(0, 1, 0), X = V3(1, 0, 0), va = V3(), vb = V3(), vc = V3(), qa = Q4(), PRESS = 0.0042, /** how far the hand over the buttons dips ahead */ TILT = 0.16;

type Rect = { left: number; top: number; width: number; height: number };
interface Shot { pos: V; q: THREE.Quaternion; tan: number; x: number; y: number }
/** Where in the room each machine is filmed from (its own metres): over the learner's left shoulder, nearly straight on to the glass, for the picture is what one plays; what has to be seen:
 *  the whole glass and the hands under it, or, to read the list, the glass alone. */
const eye = (x: number, y: number, z: number, b: number): [V, V] => [V3(x, y, z), V3(0, b, 0.2)];
const EYES: Record<Cabinet, { wide: [V, V]; near: [V, V]; tall: [V, V]; drive: [V, V] }> = {
  road: { wide: eye(-1.36, 1.62, 1.74, 1.45), near: eye(-1.00, 1.60, 1.36, 1.27), tall: eye(-0.72, 1.93, 1.50, 1.38), drive: eye(-0.98, 1.90, 1.34, 1.26) },
  billiards: { wide: eye(-1.32, 1.62, 1.74, 1.45), near: eye(-0.86, 1.70, 1.36, 1.28), tall: eye(-0.70, 1.93, 1.48, 1.38), drive: eye(-0.98, 1.90, 1.34, 1.26) },
};
const glass = (e: number, low: number): V[] => [[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([a, b]) => TUBE.at.clone().add(V3(a * (TUBE.w + e), 0, 0)).addScaledVector(TUBE.up, b > 0 ? TUBE.h + e : -TUBE.h - low));
const SEEN = { /* (the lit sign over the glass, too, as on the photograph) */ wide: [...glass(0.02, 0.05), V3(-0.37, 2.39, 0.30), V3(0.37, 2.39, 0.30), V3(...deck(-0.27, 0.0)), V3(...deck(0.27, 0.0))], near: [...glass(0.02, 0.05), V3(...deck(-0.24, 0.02)), V3(...deck(0.2, 0.02))], tall: [...glass(0.015, 0.05), V3(...deck(-0.2, 0.10)), V3(...deck(0.2, 0.10))], /* (at the wheel: glass, wheel, both hands and their face) */ drive: [...glass(0.03, 0.05), V3(...deck(-0.30, 0.02)), V3(0.16, 1.86, 0.98), V3(0.30, 1.10, 1.0)] };

/** Fingers that lie on three buttons, the palm raised a little over the deck. `down`: how far the first finger is pressed (m). */
export function fingertips(f: Figure, s: 0 | 1): (down: number, tap?: number) => Grip {
  const w = f.paw(s), tilt = TILT, high = 0.062, top = 0.0092, ch: V[] = [], over = (p: V) => high - (p.dot(w.palm) * Math.cos(tilt) + p.dot(w.along) * Math.sin(tilt)), SP = -7, find = (i: number, h: number) => { const more = w.fingers[i].j.length > 2; let best = 9, a = 0; for (let q = -34; q <= 40; q += 0.5) { w.set(i, more ? [q, 10, 6] : [q, 14], SP); w.chain(i, ch); const e = Math.abs(over(ch[ch.length - 1]) - w.round * 0.62 - h); if (e < best) { best = e; a = q; } } return more ? [a, 10, 6] : [a, 14]; };
  const up = [[-10, 16, 4, 6], ...[1, 2, 3, 4].map((i) => find(i, i === 4 ? 0.004 : top))], low = [up[0], find(1, top - PRESS), ...up.slice(2)], raised = [up[0], up[1], find(2, top + 0.010), find(3, top + 0.005), up[4]]; w.set(1, up[1], SP); w.chain(1, ch); const c = ch[ch.length - 1].clone(), hold = frame(Q4(), w.thumb, w.palm).invert(); return (down, tap = 0) => ({ deg: up.map((d, i) => d.map((x, j) => mix(mix(x, low[i][j] ?? x, down), raised[i][j] ?? x, tap))), c, hold, spread: SP });
}
/** One finger put out to press something. */
export function pointer(f: Figure, s: 0 | 1): Grip { const w = f.paw(s), ch: V[] = [], deg = [[-6, 20, 14, 18], [-16, -4, -3], [50, 60, 36], [54, 64, 38], [58, 66, 40]]; w.set(1, deg[1]); w.chain(1, ch); return { deg, c: ch[ch.length - 1].clone().addScaledVector(w.palm, w.round * 0.7), hold: frame(Q4(), w.thumb, w.palm).invert() }; }

/** The learner at a machine. */
class Player {
  readonly fig: Me; readonly L: HandAt; readonly R: HandAt; private tips: ReturnType<typeof fingertips>; private point: Grip; private stickGrip: Grip; private rim: [Grip, Grip]; speed = 0; private t = 0; /** which way the stick leans, how far the wheel is turned, how far the first button is down */ tilt = 0; wheel = 0; press = 0; private late: number[] = [0]; private poke = false; private way = 0; private until = 0; private pushes: { t: number; done: boolean; go: () => void }[] = []; private tap = 0;
  constructor(fig: Me) { this.fig = fig; this.L = new HandAt(fig, 0); this.R = new HandAt(fig, 1); this.tips = fingertips(fig, 1); this.point = pointer(fig, 1); this.stickGrip = fig.grip(0, STICK.r, { deep: 1.02, slant: 0.16 }); this.rim = [fig.grip(0, RIM.t, { slant: 0.155 }), fig.grip(1, RIM.t, { slant: 0.155 })]; }
  get root() { return this.fig.root; }
  put(p: V, rot: number) { this.root.position.copy(p); this.root.rotation.y = rot; this.speed = 0; }
  /** Walks to `p` (the last step is a small one) and turns to the machine. Returns how fast they turn. */
  walk(dt: number, p: V, rot: number): number { const r = this.root, dx = p.x - r.position.x, dz = p.z - r.position.z, d = Math.hypot(dx, dz), to = d > 0.004 ? Math.min(1.5, 0.25 + d * 2.8) : 0; this.speed = near(this.speed, to, dt, 8); const s = Math.min(d, this.speed * dt); if (d > 1e-5) { r.position.x += (dx / d) * s; r.position.z += (dz / d) * s; } if (d < 0.004) this.speed = 0; const want = d > 0.45 ? Math.atan2(dx, dz) : rot, v = clamp(turnBy(r.rotation.y, want) * 8, -6, 6); r.rotation.y += v * dt; return v; }
  forget() { this.L.forget(); this.R.forget(); this.L.idle = this.R.idle = null; this.pushes = []; this.tilt = this.wheel = this.press = 0; this.poke = false; this.speed = 0; }
  /** Up (-1) or down (1) the list, then the button. */
  choose(dir: number) { const t = this.t; if (dir) { this.way = dir; this.until = t + 0.20; } this.pushes.push({ t: t + (dir ? 0.26 : 0.02), done: false, go: () => { this.press = 1; this.poke = true; } }); }
  update(dt: number, M: Machine, there: boolean, drive: boolean) {
    this.t += dt; const t = this.t; for (const p of this.pushes) if (!p.done && t >= p.t) { p.done = true; p.go(); } this.pushes = this.pushes.filter((p) => !p.done); const lean = t < this.until ? this.way : 0, idle = 0.02 * Math.sin(t * 1.3) * Math.sin(t * 0.37);
    this.tilt = near(this.tilt, lean * 0.20 + idle, dt, t < this.until ? 30 : 18); const D = M.tube.drive; /* (while they drive the wheel goes with the road on the glass: 25 to 35 degrees each way, with a small touch back now and then; the car answers within three pictures) */ const cruise = drive && D ? -(0.56 * course(D.t) - 0.30 * D.x + 0.05 * Math.sin(t * 5.3) * Math.sin(t * 1.1)) : 0.05 * Math.sin(t * 0.6); this.wheel = near(this.wheel, -lean * 0.42 + cruise, dt, t < this.until ? 14 : drive ? 9 : 6); this.late.push(this.wheel); if (this.late.length > Math.max(2, Math.round(0.13 / Math.max(dt, 0.004)))) this.late.shift(); const old = this.late[0]; this.fig.side = near(this.fig.side, drive ? old * 0.17 : 0, dt, 9); this.fig.twist = near(this.fig.twist, drive ? old * 0.13 : 0, dt, 9);
    if (D) { D.t += dt; D.wheel = near(D.wheel, -this.wheel, dt, 22); D.fast = near(D.fast, 4.6, dt, 0.7); D.far += D.fast * dt * 1.15; D.x = clamp(D.x + (D.wheel * 1.5 - course(D.t) * 0.84) * dt * 1.6, -0.9, 0.9); } this.press = Math.max(0, this.press - dt / 0.17); this.tap = near(this.tap, Math.sin(t * 0.83) > 0.86 ? Math.max(0, Math.sin(t * 17)) : 0, dt, 30);
    const down = Math.sin(Math.PI * Math.min(1, this.press * 1.05));
    if (M.id === "billiards") {
      const s = M.stick!; qa.setFromUnitVectors(UP, DECK.n); s.quaternion.copy(qa).multiply(Q4().setFromAxisAngle(X, this.tilt)); s.updateMatrixWorld(true); const h = { p: V3(0, STICK.grip, 0), up: UP, palm: V3(0.80, 0, -0.60), r: STICK.r }; M.buttons.forEach((b, i) => { b.position.set(...PLAY.buttons[i]).addScaledVector(DECK.n, i === 0 ? -PRESS * down : 0); });
      this.L.idle = there ? this.onStick ??= () => { const S = this.at!.stick!; S.updateWorldMatrix(true, false); const w = S.matrixWorld; return { at: h.p.clone().applyMatrix4(w), up: h.up.clone().transformDirection(w), palm: h.palm.clone().transformDirection(w), grip: this.stickGrip }; } : null;
      this.R.idle = there ? this.onButtons ??= () => { const mm = this.at!.group.matrixWorld, dn = Math.sin(Math.PI * Math.min(1, this.press * 1.05)), al = V3().copy(DECK.up).applyAxisAngle(DECK.n, 0.10), T = V3().crossVectors(DECK.n, al), at = V3(...PLAY.buttons[0]).addScaledVector(DECK.n, 0.0092); return { at: at.applyMatrix4(mm), up: T.transformDirection(mm), palm: V3().copy(DECK.n).multiplyScalar(-Math.cos(TILT)).addScaledVector(al, -Math.sin(TILT)).transformDirection(mm), grip: this.tips(dn, this.tap), elbow: V3(-0.55, -1, -0.1).transformDirection(this.root.matrixWorld) }; } : null;
    } else {
      const w = M.wheel!; w.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, V3(0, AXIS.z, -AXIS.y), AXIS)).multiply(qa.setFromAxisAngle(V3(0, 0, 1), this.wheel)); w.updateMatrixWorld(true);
      const onRim = (s: 0 | 1) => (): Pose => { const W = this.at!.wheel!; W.updateWorldMatrix(true, false); const q = W.matrixWorld, a = s ? 0.40 : Math.PI - 0.40, R = V3(Math.cos(a), Math.sin(a), 0), T = V3(-Math.sin(a), Math.cos(a), 0).multiplyScalar(s ? 1 : -1), f = 1.12; return { at: R.clone().multiplyScalar(RIM.r).applyMatrix4(q), up: T.transformDirection(q), palm: V3(0, 0, -Math.cos(f)).addScaledVector(R, -Math.sin(f)).transformDirection(q), grip: this.rim[s] }; };
      this.L.idle = there ? this.rimL ??= onRim(0) : null; this.R.idle = there ? this.rimR ??= onRim(1) : null;
      // (the right hand lets go for a moment and presses the lit button)
      if (this.poke && there && !this.R.busy) { const to = (h: number) => (): Pose => { const mm = this.at!.group.matrixWorld, al = V3(0.14, 0, 0).addScaledVector(DECK.up, 0.82).addScaledVector(DECK.n, -0.56).normalize(), n = V3().copy(DECK.n).addScaledVector(al, -DECK.n.dot(al)).normalize(), T = V3().crossVectors(n, al); return { at: V3(...PLAY.start.road).addScaledVector(DECK.n, 0.0103 + h).applyMatrix4(mm), up: T.transformDirection(mm), palm: n.negate().transformDirection(mm), grip: this.point }; }; this.R.do({ d: 0.26, to: to(0.018), lift: 0.02 }, { d: 0.08, to: to(-0.0035), during: (u) => { this.dip = u; } }, { d: 0.10, to: to(0.012), during: (u) => { this.dip = 1 - u; } }); }
    }
    this.poke = false; M.start.group.position.set(...PLAY.start[M.id]).addScaledVector(DECK.n, -0.0035 * this.dip); this.at = M; this.L.update(dt); this.R.update(dt);
  }
  /** Their arms, hands and body, for the shade they throw on the machine. */
  caps(N: Near) {
    const a = N.a.value, b = N.b.value, P = this.fig.p.P, M = this.root.matrixWorld, put = (i: number, p: V, q: V, r0: number, r1: number) => { if (i < a.length) { a[i].set(p.x, p.y, p.z, r0); b[i].set(q.x, q.y, q.z, r1); } }, w = (i: number, out: V) => out.copy(P[i]).applyMatrix4(M); put(1, w(PEL, va), w(S3, vb), 0.13, 0.15);
    for (const s of [0, 1] as const) { const o = s * SIDE, at = P[HAND + o], G = this.fig.p.G[HAND + o], h = this.fig.paw(s); put(2 + s * 2, w(LOW + o, va), w(HAND + o, vb), 0.040, 0.026); va.copy(vb); put(3 + s * 2, va, vc.copy(h.along).applyQuaternion(G).transformDirection(M).multiplyScalar(h.deep * 0.9).add(vb), 0.022, 0.018); if (a.length > 8) { put(6 + s, w(THIGH + o, va), w(CALF + o, vb), 0.085, 0.06); for (let i = 1; i < 5; i++) { const c = h.chain(i, this.ch), n = c.length; va.copy(c[1]).applyQuaternion(G).add(at).applyMatrix4(M); vb.copy(c[n - 1]).applyQuaternion(G).add(at).applyMatrix4(M); put(7 + s * 4 + i, va, vb, h.round * 1.1, h.round * 0.85); } } }
  }
  private ch: V[] = []; dip = 0; private at: Machine | null = null; private onStick?: () => Pose; private onButtons?: () => Pose; private rimL?: () => Pose; private rimR?: () => Pose;
}

/** The room's own light for people, as numbers (rooms/room.ts `field`): what comes to a place from six sides. */
function skyOf(S: Stage): (x: number, z: number) => RGB[] {
  const P = S.room.plan, dim: RGB[] = [[0.2, 0.2, 0.19], [0.25, 0.23, 0.2], [0.3, 0.33, 0.35], [0.06, 0.045, 0.04], [0.34, 0.38, 0.44], [0.14, 0.12, 0.1]]; if (!(S.room.field?.map.image as { width?: number } | undefined)?.width) return () => dim; const { d: A, w: W, h } = pixels(S.room.field!.map), H = h / 6;
  return (x, z) => { const u = clamp((x / P.w + 0.5) * W - 0.5, 0, W - 1.001), v = clamp((z / P.d + 0.5) * H - 0.5, 0, H - 1.001), a = Math.floor(u), b = Math.floor(v), s = u - a, t = v - b; return [0, 1, 2, 3, 4, 5].map((k): RGB => { const q = (I: number, J: number, e: number) => (A[((k * H + J) * W + I) * 4 + e] / 255) ** 2 * 0.8; return [0, 1, 2].map((e) => mix(mix(q(a, b, e), q(a + 1, b, e), s), mix(q(a, b + 1, e), q(a + 1, b + 1, e), s), t)) as RGB; }); };
}

/** The light on whoever plays: warm from the sunlit wall at their right, the room's own a little back, so that the shirt has a round back and folds (as on the photograph). */
const glowOf = (hero: Stage["hero"], rot: number) => { const K = hero.lamp, c = Math.cos(rot), s = Math.sin(rot), at = (x: number, y: number, z: number, o: V) => o.set(x * c + z * s, y, -x * s + z * c).normalize(); K.fill.value = 0.42; at(-0.62, 0.52, -0.58, K.dir.value); K.col.value.set(...((hero.who === "man" ? [1.86, 1.36, 0.62] : [1.30, 1.00, 0.62]) as RGB)); /* (beside the photograph the shirt was blue, theirs is grey in this warm room) */ at(0.55, 0.35, 0.75, K.back.value); K.backC.value.set(0.24, 0.16, 0.08); K.own.value = 0; };
export function arcadeScene(S: Stage): Scene<ArcadeView> {
  const { r, tier, room, hero } = S, dark = lamp(), pc = tier === "pc", root = new THREE.Group(); root.name = "real-arcade"; const M = {} as Record<Cabinet, Machine>, close0 = {} as Record<Cabinet, Near>, sky = skyOf(S); let me: Player | null = null, on = false, now: ArcadeView | null = null, gone = false;
  const shadeStick = (m: Machine, N: Near) => { if (!m.stick) return; va.set(0, 0.002, 0).applyMatrix4(m.stick.matrixWorld); vb.set(0, 0.10, 0).applyMatrix4(m.stick.matrixWorld); N.a.value[0].set(va.x, va.y, va.z, 0.006); N.b.value[0].set(vb.x, vb.y, vb.z, 0.0155); };
  const old = (show: boolean) => room.group.traverse((o) => { if (o.name.includes("#arcade")) o.visible = show; });
  const ready = (async () => {
    for (const id of IDS) { const m = (M[id] = makeMachine(r, room, S.time, id, GAIN)); await breath(); if (gone) return; root.add(m.group); m.group.updateMatrixWorld(true); const N = (close0[id] = makeNear(pc ? 16 : 6)); if (m.wheel) { va.setFromMatrixPosition(m.wheel.matrixWorld); N.ring.value.set(va.x, va.y, va.z, RIM.r); N.axis.value.copy(AXIS).transformDirection(m.group.matrixWorld); } shadeStick(m, N); for (const o of m.group.children) { lay(o, id, sky, pc ? 40 : 20); mirrored(o, m.tube, id, GAIN * 0.8, N); await breath(); if (gone) return; } }
    { const c = contact(0.34, 0.20, 0.55), p = V3(0.02, 0.003, 0.36).applyMatrix4(place("road")); c.position.copy(p); c.rotation.y = CABINETS.road.yaw; root.add(c); }
    // (their cables, along the floor behind them to the socket in the wall)
    root.add(M.road.T.make("arcade-cables", (k) => { const flat: RGB = [0.022, 0.021, 0.02], A = V3(0.12, 0.10, -0.365).applyMatrix4(place("road")), B = V3(-0.1, 0.10, -0.365).applyMatrix4(place("billiards")); k.tube("rubber", curve([[A.x, A.y, A.z], [A.x + 0.02, 0.024, A.z - 0.07], [3.62, 0.0185, 2.07], [4.02, 0.0185, 2.11], [4.55, 0.0185, 2.04], [4.88, 0.0185, 2.12], [5.02, 0.0065, 2.17], [5.36, 0.0065, 2.36], [5.455, 0.05, 2.43], [5.472, 0.20, 2.435], [5.468, 0.272, 2.44]], 7), 0.0042, 7, { tint: flat }); k.tube("rubber", curve([[B.x, B.y, B.z], [B.x + 0.02, 0.024, B.z - 0.08], [4.52, 0.0185, 2.10], [4.86, 0.0185, 2.04], [5.03, 0.0065, 2.09], [5.38, 0.0065, 2.30], [5.46, 0.06, 2.47], [5.474, 0.22, 2.47], [5.468, 0.300, 2.462]], 7), 0.0042, 7, { tint: flat }); for (const [y, z] of [[0.285, 2.44], [0.313, 2.462]]) k.box("gloss", 5.476, y - 0.011, z, 0.034, 0.024, 0.026, { tint: flat, bevel: 0.004, skip: "" }); }, 0)); if (gone) return; root.visible = false; room.scene.add(root); await warm(r, pc, root, room.scene, new THREE.PerspectiveCamera()).catch(() => undefined); if (gone) return; root.visible = true; old(false);
  })();
  // (the pictures run on while nobody plays, too)
  const tick = () => { const t = S.time.value, h = hero.root.position, far = !on && Math.hypot(h.x - 3.7, h.z - 2.9) > 5; for (const id of IDS) { const m = M[id]; if (!m) continue; const v = on && now?.cabinet === id ? now : null; if (id === "road") { if (!v?.starting) m.tube.drive = null; else m.tube.drive ??= { t: 0, wheel: 0, x: 0, far: 0, fast: 0.6 }; } { const dim = on && now?.starting && !v ? 0.58 : 1, s = m.screen.material as THREE.MeshStandardMaterial; s.emissiveIntensity = near(s.emissiveIntensity, GAIN * dim, 1 / 60, 4); } m.tube.draw(t + (id === "road" ? 0 : 3.1), v, far); const lit = 0.55 + 0.45 * Math.sin(t * (v ? 6.5 : 3.2) + (id === "road" ? 0 : 1)); m.start.lamp.color.setRGB(...((id === "road" ? [0.25 + 1.1 * lit, 0.13 + 0.55 * lit, 0.04 + 0.12 * lit] : [0.35 + 0.95 * lit, 0.33 + 0.90 * lit, 0.27 + 0.72 * lit]) as RGB)); } };
  // ---- the camera
  const lens = new THREE.PerspectiveCamera(), shotOf = (c: THREE.PerspectiveCamera): Shot => ({ pos: c.position.clone(), q: c.quaternion.clone(), tan: Math.tan((c.fov * Math.PI) / 360) / c.zoom, x: c.view?.enabled ? c.view.offsetX : 0, y: c.view?.enabled ? c.view.offsetY : 0 }), blend = (a: Shot, b: Shot, k: number): Shot => ({ pos: a.pos.clone().lerp(b.pos, k), q: a.q.clone().slerp(b.q, k), tan: mix(a.tan, b.tan, k), x: mix(a.x, b.x, k), y: mix(a.y, b.y, k) });
  /** A camera at `pos` looking to `to`, so that everything in `see` lies in the free part `a` of the screen. */
  const fitted = (pos: V, to: V, see: V[], a: Rect, w: number, h: number): Shot => { const c = lens; c.position.copy(pos); c.lookAt(to); c.fov = 45; c.aspect = w / h; c.updateProjectionMatrix(); c.updateMatrixWorld(true); let x0 = 9e9, x1 = -9e9, y0 = 9e9, y1 = -9e9; for (const p of see) { va.copy(p).project(c); const x = (va.x * w) / 2, y = (-va.y * h) / 2; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } const k = Math.min(a.width / (x1 - x0), a.height / (y1 - y0)), tan = clamp(Math.tan((45 * Math.PI) / 360) / k, 0.16, 1.15), q = Math.tan((45 * Math.PI) / 360) / tan; return { pos: pos.clone(), q: c.quaternion.clone(), tan, x: ((x0 + x1) / 2) * q + w / 2 - (a.left + a.width / 2), y: ((y0 + y1) / 2) * q + h / 2 - (a.top + a.height / 2) }; };
  /** What the game's panel leaves free of the screen: beside it, or over it on a phone. */
  let panel: Rect | null = null, asked = 0, shown: Rect | null = null; const free = (w: number, h: number): Rect => { if (--asked <= 0) { asked = 6; const e = document.querySelector(".arcade-panel, .word-gate-start section, .road-lift"), b = e?.getBoundingClientRect(), W = innerWidth || w, H = innerHeight || h; panel = b && b.width > 40 ? { left: (b.left / W) * w, top: (b.top / H) * h, width: (b.width / W) * w, height: (b.height / H) * h } : null; } const p = panel, all = { left: w * 0.05, top: h * 0.05, width: w * 0.9, height: h * 0.9 }; if (!p) return all; const L = p.left, R = w - p.left - p.width, T = p.top, best = Math.max(L * h, R * h, T * w); if (best < 0.16 * w * h) return { left: w * 0.05, top: h * 0.02, width: w * 0.9, height: Math.max(T, h * 0.30) }; const m = Math.min(w, h) * 0.025; return best === L * h ? { left: m, top: m, width: L - 2 * m, height: h - 2 * m } : best === R * h ? { left: p.left + p.width + m, top: m, width: R - 2 * m, height: h - 2 * m } : { left: m, top: m, width: w - 2 * m, height: T - 2 * m }; };
  let from: Shot | null = null, move = 1, /* how far the camera has come to the place beside the wheel */ drove = 0, close = 0, was = "", count = -1, chosen = -1, look = V3(); const eyes = V3();
  const stand = (id: Cabinet) => V3(STAND[id].x, -0.012, STAND[id].z).applyMatrix4(place(id));
  const scene: Scene<ArcadeView> & { me(): Player | null; machines: Record<Cabinet, Machine> } = {
    ready, soft: true, me: () => me, machines: M, idle: tick,
    enter() { on = true; me ??= new Player(new Me(hero)); me.fig.on(); me.fig.folds = true; hero.things = false; hero.chat = false; was = ""; count = -1; asked = 0; shown = null; },
    leave() { if (!on) return; on = false; now = null; if (me) me.fig.folds = false; towards(hero.lamp, dark, 1); me?.forget(); me?.fig.off(); for (const id of IDS) if (close0[id]) for (const q of close0[id].a.value.slice(1)) q.w = 0; hero.things = true; hero.look = null; SHINE.a.value.w = 0; },
    update(f: Frame<ArcadeView>): Lens {
      const v = (now = f.now), dt = f.dt, id = v.cabinet, m = M[id], p = me!, P = stand(id), rot = cabinetPose(id).rot, w = f.size.x, h = f.size.y; hero.ground = () => 0;
      if (was !== id) { const d = Math.hypot(p.root.position.x - P.x, p.root.position.z - P.z), far = d > 1.7; p.forget(); if (far) p.put(P, rot); from = !far && f.from ? { pos: f.from.position.clone(), q: f.from.quaternion.clone(), tan: Math.tan((f.from.fov * Math.PI) / 360), x: f.from.view?.enabled ? f.from.view.offsetX : 0, y: f.from.view?.enabled ? f.from.view.offsetY : 0 } : null; move = from ? 0 : 1; close = v.page === "featured" ? 0 : 1; drove = v.starting ? 1 : 0; was = id; count = v.count; chosen = -1; }
      // ---- what is chosen, and how the hands go along
      const list = TOWN_GAMES[id], at = v.selected && v.page !== "featured" ? list.indexOf(v.selected) : -1; if (v.count !== count) { const dir = at === chosen ? 0 : chosen < 0 ? 1 : Math.sign(at - chosen); count = v.count; p.choose(dir); } else if (at !== chosen && at >= 0) p.choose(Math.sign(at - chosen)); chosen = at;
      const turn = p.walk(dt, P, rot), there = Math.hypot(p.root.position.x - P.x, p.root.position.z - P.z) < 0.16 && Math.abs(turnBy(p.root.rotation.y, rot)) < 0.5, lean = near(p.fig.lean, there ? STAND[id].lean : 0, dt, 5); p.fig.lean = lean; p.root.updateMatrixWorld(true); p.update(dt, m, there, v.starting);
      tick(); const glow = LOOK[id].glow, page = v.page === "featured" ? 0 : 1, pulse = 1 + 0.05 * Math.sin(S.time.value * 7.1) + 0.04 * Math.sin(S.time.value * 13.7), c = TUBE.at.clone().applyMatrix4(m.group.matrixWorld), n = TUBE.n.clone().transformDirection(m.group.matrixWorld); SHINE.a.value.set(c.x, c.y, c.z, 1); SHINE.n.value.copy(n); SHINE.c.value.setRGB(glow[0], glow[1], glow[2]).multiplyScalar((id === "road" ? 1.35 : 0.85) * pulse * (1 - 0.18 * page));
      // (their eyes go over the picture, now and then down to their hands)
      const t = S.time.value, down = p.press > 0 || Math.sin(t * 0.47) > 0.93; va.set(0.08 * Math.sin(t * 0.7), down ? -0.42 : 0.05 + 0.10 * Math.sin(t * 0.43), 0.03); vb.copy(TUBE.at).add(va).applyMatrix4(m.group.matrixWorld); if (look.lengthSq() < 0.01 || f.fresh) look.copy(vb); look.lerp(vb, 1 - Math.exp(-dt * 7)); hero.look = look; hero.update(dt, p.speed, turn, f.cam, h); glowOf(hero, p.root.rotation.y); shadeStick(m, close0[id]); p.caps(close0[id]);
      // ---- the camera goes from behind them round to their side; nearer when they read
      const cam = f.cam; eyes.copy(hero.head).setY(hero.head.y + 0.05); if (!cam.userData.fixed) {
        const tall = w < h * 0.8, a0 = free(w, h), a = (shown = shown && !f.fresh ? { left: near(shown.left, a0.left, dt, 14), top: near(shown.top, a0.top, dt, 14), width: near(shown.width, a0.width, dt, 14), height: near(shown.height, a0.height, dt, 14) } : a0); close = clamp(close + (page && !v.starting ? dt : -dt) / 0.34, 0, 1); const E = EYES[id], go = (k: "wide" | "near" | "tall" | "drive") => { const mm = place(id), [e, l] = E[k]; return fitted(e.clone().add(V3(0.018 * Math.sin(t * 0.23), 0.010 * Math.sin(t * 0.31), 0)).applyMatrix4(mm), l.clone().applyMatrix4(mm), SEEN[k].map((q) => q.clone().applyMatrix4(mm)), a, w, h); };
        drove = clamp(drove + (v.starting ? dt : -dt) / 0.6, 0, 1); let s = tall ? go("tall") : close <= 0 ? go("wide") : close >= 1 ? go("near") : blend(go("wide"), go("near"), ss(0, 1, close)); if (drove > 0) s = blend(s, go("drive"), ss(0, 1, drove)); if (move < 1 && from) { move = Math.min(1, move + dt / 0.55); s = blend(from, s, ss(0, 1, move)); }
        cam.position.copy(s.pos); cam.quaternion.copy(s.q); cam.zoom = 1; cam.fov = (Math.atan(s.tan) * 360) / Math.PI; cam.aspect = w / h; cam.setViewOffset(w, h, s.x, s.y, w, h); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
      va.set(-0.06, 1.12, 0.46).applyMatrix4(m.group.matrixWorld); return { focus: mix(cam.position.distanceTo(va), cam.position.distanceTo(eyes), 0.45), aperture: 0.0035, stop: 0.56 }; /* (the sun lies on their back and on the wall behind: the eye goes by the glass) */
    },
    dispose() { gone = true; this.leave(); old(true); root.removeFromParent(); for (const id of IDS) M[id]?.dispose(); },
  };
  return scene;
}
