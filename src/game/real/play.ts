// Walking through the realistic town as the character you chose. The camera stays behind the shoulder and comes round by
// itself as you walk; the mouse looks about without a button held; for a conversation it goes over one shoulder, then
// over the other. The page (sample/) and the game's "cinematic" world style both use this.
import * as THREE from "three";
import type { Hero } from "./hero";
import { planDrop, planRise, rising, type Rise } from "./climb";
import { CLOUDS, SEE, WALKER } from "./materials";

/** What walking needs to know of the place. */
export interface Ground {
  /** moves `p` out of whatever stands there */
  resolve(p: THREE.Vector3, r: number): void;
  /** the floor under feet that are at `y` (nothing given: on the ground) */
  height(x: number, z: number, y?: number): number;
  /** how much of the way from `a` to `b` is free (0 to 1) */
  free(a: THREE.Vector3, b: THREE.Vector3): number;
  /** a room: the same for a talk's camera: only the walls count, what stands about is looked at more closely by itself (rooms/block.ts) */
  open?(a: THREE.Vector3, b: THREE.Vector3): number;
  /** how far it is from `a` to a wall towards `b` that a hand can be laid on (m), or null */
  face?(a: THREE.Vector3, b: THREE.Vector3): number | null;
  // ---- where there are steps, ledges and rails (town/solid.ts); without them everything is flat
  /** the highest floor there, or null: nowhere to stand */
  floor?(x: number, z: number): number | null;
  /** how far to what is in the way of feet at `y` that can step up by `step` (up to half a metre) */
  room?(x: number, z: number, y: number, step?: number, /** gets the way out of it */ out?: { x: number; z: number }): number;
  /** walks on by (dx, dz), sliding along what is in the way, pushed aside by at most `most` metres */
  move?(p: THREE.Vector3, dx: number, dz: number, r: number, step: number, most: number): void;
  /** to the nearest open spot */
  near?(p: THREE.Vector3, r: number): void;
  /** how the camera at `p` should step aside from a post or a trunk between it and the learner at `a` (`now`: where it has stepped already) */
  /** a room: as `free`, but the camera may stand behind one of the room's four walls (that wall is left out: `cut`) as long as it sees nothing but the room through it; `w`, `h`: half the picture's width and height a metre away */
  past?(a: THREE.Vector3, b: THREE.Vector3, yaw: number, pitch: number, w: number, h: number): number;
  /** how near the lens the picture has to begin so that the wall before it is left out (0: no wall) */
  cut?(p: THREE.Vector3, yaw: number, pitch: number, w: number, h: number, least?: number): number;
  /** the same for the walls within, between the lens and the learner */
  hide?(p: THREE.Vector3, a: THREE.Vector3, yaw: number): number;
  /** the same for cupboards, machines and stalls: only left out where that doesn't open the picture past the room */
  pass?(p: THREE.Vector3, a: THREE.Vector3, yaw: number): number;
  /** (rooms) they walk up to the lens and the wall before it, or that leaves it hardly any room: it may stay behind that wall until they are at it (else a hand's breadth more is left out, and what hangs there with it) */
  close?: boolean;
  aside?(a: THREE.Vector3, p: THREE.Vector3, now: { x: number; z: number }, out: { x: number; z: number }): void;
}
export const WALK = 1.55, RUN = 4.4;
export const turnTo = (from: number, to: number) => { let d = (to - from) % (2 * Math.PI); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return d; };
const ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, ease = (a: number, b: number, dt: number, k: number) => a + (b - a) * (1 - Math.exp(-dt * k)), clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** how fast the camera goes round to whoever has turned right round at a run (rad/s at most; and against what is left of it); not for people who asked for little movement */
const SWIFT = [4.05, 17], CALM = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
/** How long the arm is on a wide screen (m), how far down it looks when nobody has turned it (rad; upright phones: less), and between what the wheel may make it: a little above them and far enough back that one sees where one goes. */
export const ARM = 4.75, REST = 0.17, REST_TALL = 0.05, WHEEL = [0.62, 1.7];
/** A camera on an arm from the shoulder. `yaw`: the way it looks, as headings go (0 = +z); `pitch`: how far it looks down. */
export class Follow {
  yaw = 0; pitch = REST; near = 0; /** how long the arm is, against the street's (rooms: shorter) */ reach = 1; /** and as the learner has set it with the wheel (1: as it comes) */ far = 1; private since = 9; private arm = 3; private focus = new THREE.Vector3(); private last = new THREE.Vector3(); private ready = false; private t = 0; private fov = 50; private side = { x: 0, z: 0 }; private drift = { x: 0, z: 0 }; private want = { x: 0, z: 0 }; private wide = 1; /** how fast it turns by itself (rad/s), the way they have been going lately, and to which side it comes round to them */ private spin = 0; private way = { x: 0, z: 0 }; private hand = 1; /** they turned right round at a run: it is on its way behind them again, to this side; which way they faced a picture ago, how fast they have been lately */ private swift = 0; /** how far it is on its way from standing to a full run (0 to 1), and how fast; the arm's length for that; how fast they go over the ground (m/s) */ private pace = 0; private paced = 0; private span = 0; private flow = { x: 0, z: 0 }; private gone = 0; private faced = 0; private quick = 0; /** also comes round to whoever walks straight towards it */ round = false; /** in a room: its walls (Ground.past, cut); the picture begins `clip` metres from the lens */ inside: Pick<Ground, "past" | "cut" | "hide" | "pass" | "close"> | null = null; clip = 0; private lift = 0; private mid = 0; /** the ground under them */ private floor = 0; private glass = 1; private bare = false; /** (in a room) they walk; how long they have stood (s) */ on = false; private stood = 9; /** the lens has hardly any room behind them */ get pressed() { return this.arm < 1.9; } /** how much further beside them it goes (m), so that they do not stand before whom they walk up to; there softly */ step = 0; private stepped = 0;
  /** Where the lens can stand although only `g` metres behind them are free: how far behind them, and how far behind them the picture begins; or null. (`A`, `B`: the way back at pitch `p`.) */
  private behind(free: Ground["free"], g: number, least: number, long: number, tw: number, th: number, p: number, /** an upright phone's picture is narrow: from near by it holds only half of them, so there the lens stands as far behind them as it would in the open */ tall = false): [number, number] | null { if (g > (tall ? long * 0.88 : least) - 0.02) return null; const cp = Math.cos(p), sp = Math.sin(p); // (`p`: how far down it looks)
    for (let t = tall ? long : least * 1.45; t > g + 0.12 && t > least - 0.4; t -= tall ? 0.35 : 0.25) { /* (nor so far before the lens that its lower edge begins under the ground) */ const deep = tall ? (B.y + (A.y - B.y) * (1 - t / long) - this.floor - 0.03) / (th * cp + sp) : 9; for (let c = Math.max(0.2, t - g - 0.22); c < Math.min(t - 0.3, deep); c += 0.06) if (this.open(free, 1 - t / long, c, tw, th, cp, sp)) return [t, t - c]; } return null; }
  /** whether nothing stands between them and the sides and the upper edge of a picture that begins `c` metres before a lens that stands on the way from B to A (`k`: where on it, 1 = at A) */
  private open(free: Ground["free"], k: number, c: number, tw: number, th: number, cp: number, sp: number) { const S = Math.sin(this.yaw), C = Math.cos(this.yaw); for (const [x, y] of [[0, 0], [1.08, 0], [-1.08, 0], [0.9, 1], [-0.9, 1]]) { M.lerpVectors(B, A, k); M.x += (S * cp - C * x * tw + S * sp * y * th) * c; M.z += (C * cp + S * x * tw + C * sp * y * th) * c; M.y += (cp * y * th - sp) * c; if (free(A, M) < 1) return false; } return true; }
  look(dx: number, dy: number) { this.yaw -= dx; this.pitch = clamp(this.pitch + dy, -0.5, 0.95); this.since = this.spin = 0; }
  snap() { this.ready = false; this.since = 9; this.swift = this.spin = this.way.x = this.way.z = this.lift = this.mid = 0; if (this.inside) this.near = 0; this.glass = 1; }
  /** In the game: where a hand turns the game's camera (or the game has put it somewhere, or it is to keep `still`) this one is there at once. Else it turns by itself in `update`, and the game's camera gets the same yaw afterwards, for the keys go by what one sees. */
  by(rig: { yaw: number; manualFollow?: boolean }, still: boolean) { if (still || rig.manualFollow || Math.abs(turnTo(this.yaw, rig.yaw)) > 0.25) { this.yaw = rig.yaw; this.spin = 0; this.since = 0.5; } }
  /** Just out of a car, a wall on one side and the car on the other: turns to where there is room behind them, by no more than it takes. */
  freest(at: THREE.Vector3, height: number, free: Ground["free"], tall: boolean) {
    const long = tall ? 4.2 : ARM * this.far, side = tall ? 0.22 : 0.52; let best = -9, to = 0; for (const d of [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05]) { const S = Math.sin(this.yaw + d), C = Math.cos(this.yaw + d); D.set(at.x, at.y + height * 0.862, at.z); A.set(D.x - C * side, D.y, D.z + S * side); A.lerpVectors(D, A, Math.max(0, free(D, A) - 0.06)); B.set(A.x - S * long, A.y + 0.45, A.z - C * long); const f = Math.min(0.85, free(A, B)) - Math.abs(d) * 0.16; if (f > best + 1e-3) { best = f; to = d; } } this.yaw += to;
  }
  /** `at`: the feet, `v`: speed, `heading`: the way the character goes, `tall`: an upright phone */
  update(dt: number, cam: THREE.PerspectiveCamera, at: THREE.Vector3, height: number, heading: number, v: number, aspect: number, free: Ground["free"], step = 0, aside?: Ground["aside"]) {
    this.t += dt; this.since += dt; const tall = aspect < 0.9, run = ss(2.2, 4, v), go = ss(0.2, 1.3, v), k = ss(0.6, 1.5, this.since) * go;
    // (behind them again after a moment: after the way they have been going for a third of a second, for round a post or a neighbour is no way of its own; and its turning starts, stops and changes sides softly, too)
    this.way.x = ease(this.way.x, Math.sin(heading) * go, dt, 3); this.way.z = ease(this.way.z, Math.cos(heading) * go, dt, 3); let d = this.way.x || this.way.z ? turnTo(this.yaw, Math.atan2(this.way.x, this.way.z)) : 0; if (Math.abs(d) < 2.55) this.hand = Math.sign(d) || 1; else d = this.round ? Math.abs(d) * this.hand : 0;
    // (whoever turns right round at a run sees where they go within a second: it starts a tenth of a second after them and goes round the same way as they do)
    const turning = this.ready && dt > 0 ? turnTo(this.faced, heading) / dt : 0; this.faced = heading; this.quick = Math.max(v, ease(this.quick, v, dt, 2)); if (this.round && !this.swift && !CALM && this.since > 0.6 && v > 1.2 && this.quick > 2.4 && Math.abs(turning) > 11.2) { this.swift = Math.sign(turning); this.gone = 0; } else if (this.since < 0.6) this.swift = 0;
    if (this.swift) { let e = turnTo(this.yaw, heading); if (e * this.swift < 0 && Math.abs(e) > 2.2) e += this.swift * 2 * Math.PI; this.gone += dt; const q = Math.abs(e); this.spin = ease(this.spin, Math.sign(e) * Math.min(SWIFT[0], Math.sqrt(2 * SWIFT[1] * q), 12 * q) * ss(-0.03, 0.2, this.gone), dt, 40); this.way.x = Math.sin(heading); this.way.z = Math.cos(heading); if (Math.abs(e) < 0.04 && Math.abs(this.spin) < 0.3 && Math.abs(turning) < 1) this.swift = 0; } else
    this.spin = ease(this.spin, clamp(d * k * (0.95 + 0.35 * run) * (0.35 + 0.65 * ss(0, 0.5, Math.abs(d))), -1.6, 1.6), dt, 4); this.yaw += this.spin * dt; this.pitch = ease(this.pitch, REST, dt, k * 0.55);
    this.floor = at.y; const y = at.y + height * 0.862; const snap = !this.ready; const flow = this.flow, been = M.copy(this.last); this.last.copy(at); if (snap) { flow.x = flow.z = 0; this.focus.set(at.x, y, at.z); this.ready = true; this.side.x = this.side.z = this.drift.x = this.drift.z = 0; }
    // Easing towards the end of each step trails a steady runner by v * dt / (exp(18 dt) - 1).
    // Keep the lead of the 60 Hz camera even when long and short steps alternate.
    const lead = dt > 0 ? 1 / 18 + (dt / Math.expm1(18 * dt) - lag60) : 1 / 18;
    for (const c of ["x", "z"] as const) { const go1 = snap || dt <= 0 ? 0 : clamp((at[c] - been[c]) / dt, -12, 12); flow[c] = ease(flow[c], go1, dt, 14); this.focus[c] = ease(this.focus[c], at[c] + flow[c] * lead, dt, 18); } this.focus.y = ease(this.focus.y, y, dt, 7);
    // (in a room on an upright phone: higher up, looking down past her into the room, she to one side)
    { const to = clamp(v / 7.4, 0, 1) ** 1.6, k = to > this.pace ? 10 : 8; if (snap) { this.pace = to; this.paced = 0; } else for (let i = 0, m = Math.max(1, Math.ceil(dt / 0.02)); i < m; i++) { const d = dt / m; this.paced += ((to - this.pace) * k * k - this.paced * 2 * k) * d; this.pace += this.paced * d; } } /* (running it goes a little further back and sees a little wider, out in half a second, back in a little more: standing they fill 37 percent of the picture's height, jogging 35, at a full run 33) */
    const In = this.inside, high = tall && !!In, fv = tall ? 62 + this.pace * 3.5 : 50 + this.pace * 4.5, th = Math.tan((fv * Math.PI) / 360), tw = th * aspect, least = tall ? 1.8 : 1.5, P = this.pitch + (high ? 0.05 : 0);
    const S = Math.sin(this.yaw), C = Math.cos(this.yaw), side = ((high ? 0.4 : tall ? 0.22 : 0.52) + (this.stepped = snap ? this.step : ease(this.stepped, this.step, dt, 2.2))) * (1 - this.near), up = high ? 0.3 : tall ? 0.06 : 0.02, long = ((tall ? (high ? 4.5 : 4.2) : ARM * clamp(height / 1.72, 0.92, 1.08)) + this.pace * 0.46) * this.reach * (high ? 1.06 : 1) * (tall ? 1 : this.far), bob = Math.sin(step * 4 * Math.PI) * 0.012 * run;
    // (the shoulder it looks over: closer in where a wall is beside them)
    const over = (k: number) => { A.set(this.focus.x - C * side * k, this.focus.y + bob, this.focus.z + S * side * k); const w = free(this.focus, A); return w; }, back = (p: number, o: THREE.Vector3, yaw = this.yaw) => o.set(A.x - Math.sin(yaw) * Math.cos(p) * long, Math.max(at.y + 0.22, A.y + Math.sin(p) * long), A.z - Math.cos(yaw) * Math.cos(p) * long);
    // (higher up it looks down on them, but less than it has gone up: one still sees where one goes)
    const tight = In ? 0 : 1 - ss(1.7, 2.9, this.arm) /* (right over them it looks at them: else only their head is left at the lower edge) */, low = high ? 0.115 : In ? 0.058 : tall ? 0.035 : 0 /* (in a room it looks a little lower: their feet, and some floor under them, are in the picture) */, see = (p: number) => P + (p - P) * (0.72 + 0.25 * tight) + low, way = (p: number, o: THREE.Vector3) => (In?.past ? In.past(A, o, this.yaw, see(p), tw, th) : free(A, o));
    // (in a corner of a room: right behind them, where there is more room than behind their shoulder)
    if (In) { over(1); A.y += up; let f0 = way(P, back(P, B)) * long, to = 0; if (f0 < least && !In.close) { In.close = true; const f1 = way(P, back(P, B)) * long; if (f1 > f0 + 0.15) f0 = f1; else In.close = false; } if (f0 < least) { over(0.12); A.y += up; to = clamp((way(P, back(P, B)) * long - f0) / 0.5, 0, 1) * ss(least, least - 0.4, f0); } this.mid = snap ? to : ease(this.mid, to, dt, 5); }
    const w = over(1 - 0.88 * this.mid); this.wide = snap ? w : w < this.wide ? ease(this.wide, w, dt, 16) : ease(this.wide, w, dt, 3); A.lerpVectors(this.focus, A, Math.min(this.wide, w + 0.04)); A.y += up;
    // (no room behind them: it goes up and looks down on them, as far as it has to; the way it looks stays theirs)
    let rise = 0; { const enough = tall && !In ? 3.1 : least; let best = way(P, back(P, B)) * long; if (best < enough && (In || !this.behind(free, best, least, long, tw, th, see(P), tall))) for (let d = 0.12; d < 1; d += 0.12) { const p = Math.min(1.02, P + d), f = way(p, back(p, B)) * long; if (f > best + 0.08) { best = f; rise = p - P; } if (f >= enough || p >= 1.02) break; }
      // (standing pressed against a wall: look over their head before letting them disappear; walking the lens is on its way round them, CameraRig.hurry)
      this.stood = this.on ? 0 : this.stood + dt; if (In && best < 1.1 && this.stood > 0.35) { const p = 1.38, f = way(p, back(p, B)) * long; if (f > best + 0.12) rise = p - P; }
      // (nor above: it turns by itself to the freer side, unless somebody has just turned it)
      if (best < least && rise > 0.3 && !In && this.since > 1.2) { let to = 0, m = best + 0.25; for (const d of [0.35, -0.35, 0.7, -0.7]) { const f = free(A, back(P, B, this.yaw + d)) * long; if (f > m) { m = f; to = d; } } this.yaw += clamp(to, -0.9, 0.9) * dt; } }
    if (rise > 0 && P + rise <= 1.02) rise = Math.min(1.02 - P, rise + 0.05); if (rise > 0 && Math.abs(rise - this.lift) < 0.17 && rise < this.lift) rise = this.lift; // (a little to spare, and it doesn't come down for so little)
    this.lift = snap ? rise : ease(this.lift, rise, dt, rise > this.lift ? (In && rise - this.lift > 1 ? 5 : 7) : 2.5); const p = In ? Math.min(1.38, P + this.lift) : P + this.lift, l = see(p), cp = Math.cos(l), sp = Math.sin(l); back(p, B);
    // (a column or a trunk right before the lens: a step aside)
    if (aside) {
      aside(this.focus, M.lerpVectors(A, B, Math.min(1, this.arm / long)), this.side, this.want); if (this.want.x || this.want.z) { M.copy(B); M.x += this.want.x; M.z += this.want.z; if (free(A, M) < free(A, B) - 0.1) this.want.x = this.want.z = 0; /* (a wall there) */ }
      for (const c of ["x", "z"] as const) { const to = this.want[c], e = Math.exp(-dt * 9), o = this.side[c] - to, m = this.drift[c] + 9 * o; this.side[c] = snap ? to : to + (o + m * dt) * e; this.drift[c] = snap ? 0 : (this.drift[c] - 9 * m * dt) * e; } B.x += this.side.x; B.z += this.side.z; // (softly, too: there in a quarter of a second)
    }
    let f = clamp(way(p, B), 0.12, 1) * long, n = 9;
    // (a wall, a roof or a car so close behind them that nothing of that helps: the lens stands in it, and the picture begins on this side of it; `n`: how far behind them that is)
    if (!In) { const g = this.behind(free, f, least, long, tw, th, l, tall); if (g) { f = g[0]; n = g[1]; } }
    if (!snap && this.span > 0) this.arm *= long / this.span; this.span = long; if (snap) this.arm = f; else { this.arm = f < this.arm ? ease(this.arm, f, dt, 15) : ease(this.arm, f, dt, 2.2); /* (behind a room's wall never further than its picture stays in the room) */ if (In?.cut && this.arm > f && In.cut(M.lerpVectors(A, B, this.arm / long), this.yaw, l, tw, th) < 0) this.arm = f; /* (a cupboard that cannot be left out: 9 more on top of the 15 above) */ else if (this.arm > f && In?.pass?.(M.lerpVectors(A, B, this.arm / long), A, this.yaw) && In.cut!(M, this.yaw, l, tw, th, In.pass(M, A, this.yaw)) < 0) this.arm = ease(this.arm, f, dt, 9); } const q = this.arm / long;
    // (on a narrow phone even a step to show a speaker can put the learner outside the picture when the arm shortens)
    const close = 0.7 * (1 - ss(0.55, 1.05, this.arm));
    this.near = ease(this.near, high ? Math.max(close, 1 - 0.75 * tw * this.arm / Math.max(0.01, Math.abs(0.4 + this.stepped))) : close, dt, 5);
    cam.position.lerpVectors(A, B, q); cam.position.y += Math.sin(this.t * 0.9) * 0.004; M.copy(cam.position); M.x += S * cp * 6; M.y -= sp * 6; M.z += C * cp * 6; cam.lookAt(M); this.fov = snap ? fv : ease(this.fov, fv, dt, 12); cam.fov = this.fov; cam.aspect = aspect; { const c = Math.max(In?.cut?.(cam.position, this.yaw, l, tw, th) ?? 0, In?.hide?.(cam.position, A, this.yaw) ?? 0), g = In?.pass?.(cam.position, A, this.yaw) ?? 0; this.clip = Math.max(0, Math.min(this.arm - 0.32, g > c ? Math.max(c, In!.cut!(cam.position, this.yaw, l, tw, th, g)) : c)); }
    // (something has come between: the lens glides past it in a tenth of a second, and what it passes through is left out)
    if (!In && this.arm > f + 0.04) n = Math.min(n, f - 0.14); if (n < this.arm) this.clip = Math.max(this.clip, Math.min(this.arm - n, this.arm - 0.3));
    // (whatever thin thing still stands between is left out of the picture; so near that hair would fill it, the learner themselves turn to fine points)
    this.bare = this.bare ? q * long < 0.98 : q * long < 0.74; /* (wholly there or wholly gone, a fifth of a second between) */ this.glass = snap ? (this.bare ? 0 : 1) : Math.min(1, Math.max(0, this.glass + (this.bare ? -dt : dt) / 0.2)); SEE.me.value.set(at.x, at.z, this.glass);
    SEE.a.value.set(cam.position.x, cam.position.y, cam.position.z, 0.34); SEE.b.value.set(this.focus.x, this.focus.y - 0.25, this.focus.z);
  }
}
const lag60 = (1 / 60) / Math.expm1(18 / 60);
const A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), D = new THREE.Vector3(), R = new THREE.Vector3();

/** Two people talking, filmed over a shoulder: on the one who speaks. Both shots keep to the same side of them. */
export function talkShot(cam: THREE.PerspectiveCamera, me: THREE.Vector3, him: THREE.Vector3, onMe: boolean, t: number, aspect: number, /** over the other shoulder */ left = false) {
  const tall = aspect < 0.9; D.subVectors(him, me).setY(0).normalize(); R.set(-D.z, 0, D.x).multiplyScalar(left ? -1 : 1); const from = onMe ? him : me, to = onMe ? me : him, s = onMe ? -1 : 1, slim = Math.max(0, Math.min(1, (1.7 - aspect) / 0.7)), back = tall ? 1.10 : 0.96 + 0.16 * slim, side = tall ? 0.47 : 0.54 - 0.04 * slim;
  cam.position.copy(from).addScaledVector(D, -s * back).addScaledVector(R, side + 0.02 * Math.sin(t * 0.35)); cam.position.y = Math.max(from.y, to.y - 0.06) + (tall ? 0.15 : 0.05) + 0.006 * Math.sin(t * 0.6);
  M.copy(to).addScaledVector(R, tall ? 0.05 : -0.03 - 0.03 * slim); cam.fov = tall ? 45 : 33 + 2 * slim; cam.aspect = aspect;
  // (the eyes of whoever speaks lie a third of the way down the picture)
  M.y -= cam.position.distanceTo(M) * Math.tan((cam.fov * Math.PI) / 360) * (tall ? 0.2 : 0.3); cam.lookAt(M);
}

/** How far (m) what stands there may push somebody aside in one step: as much as sliding along a wall needs, and out of a tight place they landed in at a walking pace, not in one leap. */
export const shove = (dx: number, dz: number, dt: number, air: boolean) => (air ? 2.6 * dt : 1.05 * Math.hypot(dx, dz) + 1.2 * dt);
/** How a jump goes: gravity as in life; half a metre high standing, a little more from a run; up onto what is no higher than UP. */
export const PULL = 9.81, WIDE = 0.3, STEP = 0.3; const LEAP = 0.5, UP = 1.05;
/** How fast one goes up (m/s) in a jump from x, z towards `dir`: harder if there is something ahead to land on; `push`: how fast one has to go on to get onto it. */
export function leap(g: Ground, x: number, z: number, feet: number, dir: number, speed: number): { up: number; push: number } {
  const X = Math.sin(dir), Z = Math.cos(dir); let up = Math.sqrt(2 * PULL * (LEAP + 0.12 * ss(2.2, 4, speed))), push = 0;
  if (g.floor && g.room) for (let s = 0.2; s < 0.85 + speed * 0.3; s += 0.05) { const f = g.floor(x + X * s, z + Z * s); if (f === null) break; const h = f - feet; if (h <= STEP) continue; const a = x + X * (s + 0.22), b = z + Z * (s + 0.22), q = g.floor(a, b); if (h <= UP && q !== null && Math.abs(q - f) < 0.12 && g.room(a, b, f) > 0.16) { up = Math.max(up, Math.sqrt(2 * PULL * (h + 0.07))); push = 1.5 + h * 0.6; } break; }
  return { up, push };
}
const OFF = { x: 0, z: 0 };
/** Whoever runs along a wall, a rail or a bench keeps their arms and legs clear of it: moves `p` a little further off, as far as there is room on the other side. */
export function keepOff(g: Ground, p: THREE.Vector3, speed: number, dt: number) {
  if (!g.room || speed < 0.4) return; const want = 0.34 + 0.12 * ss(2.2, 4.2, speed), d = g.room(p.x, p.z, p.y, STEP, OFF), l = Math.hypot(OFF.x, OFF.z); if (d >= want || l < 0.3) return; const s = Math.min(want - d, (0.25 + 0.22 * speed) * dt) / l, x = p.x + OFF.x * s, z = p.z + OFF.z * s;
  if (g.room(x, z, p.y, STEP) > d + s * l * 0.4 && (!g.floor || Math.abs((g.floor(x, z) ?? 9) - (g.floor(p.x, p.z) ?? 0)) < 0.05)) { p.x = x; p.z = z; }
}
/** what the last look ahead has found: which way leads out of it */
export const FACE = { x: 0, z: 0 };
/** Something as high as a knee or higher straight ahead: how far on (m) one can still go, else 9. Nobody runs into a wall at full speed, nor on the spot before it. */
export function wallAhead(g: Ground, x: number, z: number, y: number, dir: number): number {
  if (!g.room) return 9; const X = Math.sin(dir), Z = Math.cos(dir); for (let s = 0.3; s < 1.45; s += 0.1) {
    // A second tread can be higher than a step from here. Look from the tread before it.
    const a = x + X * s, b = z + Z * s, f = g.floor?.(a, b);
    if (f != null && f > y && f <= y + STEP + 0.01) y = f;
    const d = g.room(a, b, y, STEP, OFF); if (d > 0.12) continue; const l = Math.hypot(OFF.x, OFF.z); if (l > 0.2 && (OFF.x * X + OFF.z * Z) / l > -0.78) return 9; FACE.x = l > 0.2 ? OFF.x / l : -X; FACE.z = l > 0.2 ? OFF.z / l : -Z; return Math.max(0, s + d - 0.4); } return 9;
}
/** Which way the figure faces: as they are steered, or, pushed aside by a wall, along the way they really go. */
export class Course {
  private off = 0; private x = 0; private z = 0;
  /** `hold`: on their way up or down something they face that way */
  now(dt: number, x: number, z: number, rot: number, fresh: boolean, hold: number | null = null): number { const dx = x - this.x, dz = z - this.z, v = Math.hypot(dx, dz) / Math.max(dt, 1e-3); this.x = x; this.z = z; if (fresh) { this.off = 0; return rot; } const d = v > 0.5 ? turnTo(rot, Math.atan2(dx, dz)) : 0, to = hold !== null ? turnTo(rot, hold) : Math.abs(d) < 0.05 || Math.abs(d) > 1.45 ? 0 : d; { const q = (to - this.off) * (1 - Math.exp(-dt * 13)), most = 7 * dt; this.off += Math.min(most, Math.max(-most, q)); } /* (nobody spins round in a moment) */ return rot + this.off; }
}
/** 1 on stairs and right before them, 0 on the flat (a kerb is no stairs), for feet at `y` that go towards `dir`: there one goes at a pace at which each foot finds its step. */
export function onStairs(g: Ground, x: number, z: number, feet: number, dir: number): number {
  const f = g.floor; if (!f) return 0; const X = Math.sin(dir), Z = Math.cos(dir); let most = 0;
  for (const w of [1, -1]) { let y = feet; for (const s of w > 0 ? [0.3, 0.6, 0.9] : [0.3, 0.55]) { const q = f(x + X * s * w, z + Z * s * w); if (q === null || Math.abs(q - y) > STEP + 0.02) break; y = q; most = Math.max(most, Math.abs(y - feet)); } }
  return ss(0.22, 0.34, most);
}
/** On stairs the body rises evenly, between the step behind and the step ahead (the feet find their own: hero.ts): how high it is over a floor at `h`. */
export function level(g: Ground, x: number, z: number, dir: number, h: number): number { if (!g.floor) return h; let y = 0; for (const k of [-0.2, 0.2]) { const q = g.floor(x + Math.sin(dir) * k, z + Math.cos(dir) * k); y += q !== null && Math.abs(q - h) < 0.26 ? q : h; } return y / 2; }
/** The learner on foot: keys or stick in, a character that walks, climbs steps, jumps and falls out of it. */
export class Walk {
  readonly at = new THREE.Vector3(); heading = 0; speed = 0; turn = 0; go: { x: number; z: number; face: number; done?: () => void } | null = null; private steps = 0;
  /** off the ground; how high the feet are over the floor and how fast they rise (m/s); 1 at a hard landing, then less */
  air = false; lift = 0; rise = 0; shock = 0;
  /** for the figure (hero.ts `air`): null on the ground, { 0, 0 } while it crouches for a jump */
  get leaping(): { up: number; vy: number } | null { return this.air ? { up: this.lift, vy: this.rise } : this.ready > 0 ? { up: 0, vy: 0 } : null; }
  /** the floor the feet are on (or, in the air, how high they are): `at.y` follows it gently */
  feet = 0; /** on their way up onto something, or down from it (climb.ts) */ rise1: Rise | null = null; private ready = 0; private again = 0; private push = 0; private base = 0; private p = new THREE.Vector3();
  constructor(readonly ground: Ground, readonly follow: Follow) {}
  put(x: number, z: number, heading: number) { const g = this.ground; this.at.set(x, 0, z); g.near?.(this.at, WIDE); this.feet = this.at.y = g.floor?.(this.at.x, this.at.z) ?? g.height(this.at.x, this.at.z); this.heading = this.follow.yaw = heading; this.rise1 = null; this.speed = this.turn = this.rise = this.lift = this.shock = this.ready = this.again = this.push = 0; this.air = false; this.follow.pitch = 0.1; this.follow.snap(); }
  /** Space: a moment's crouch, then up; pressed just before landing it goes on into the next jump. */
  jump() { if (this.go || this.rise1) return; if (this.air || this.ready > 0) this.again = 0.2; else if ((this.rise1 = planRise(this.ground, this.at.x, this.at.z, this.feet, this.heading, this.speed))) this.push = 0; else this.ready = 0.14; }
  /** right before a wall that is in the way */ stopped = false; private face: { d: number; x: number; z: number } | null = null;
  /** the wall, rail or bench right beside them (Mover.wall) */
  beside(): { d: number; x: number; z: number } | null { const g = this.ground; if (!g.room || this.rise1) return null; const d = g.room(this.at.x, this.at.z, this.feet, STEP, OFF), f = this.face; if (f) return d < 0.485 ? { d: Math.min(d, f.d), x: f.x, z: f.z } : f; const l = Math.hypot(OFF.x, OFF.z); return d > 0.485 || l < 0.4 ? null : { d, x: OFF.x / l, z: OFF.z / l }; }
  /** on the way up or down: the keys wait till they stand on it */
  private mount(dt: number) { const r = this.rise1!; r.t += dt; const q = rising(r); this.at.x = r.x + r.X * q.s; this.at.z = r.z + r.Z * q.s; this.feet = this.at.y = r.y + q.y; this.speed = q.v; this.turn = 0; this.heading += turnTo(this.heading, r.dir) * (1 - Math.exp(-dt * 12)); this.lift = 0; if (r.t >= r.T) { this.rise1 = null; this.shock = r.kind ? 0 : 0.25; } }
  /** off the ground: higher if there is something ahead to land on */
  private leap(dir: number) { const l = leap(this.ground, this.at.x, this.at.z, this.feet, dir, this.speed); this.push = l.push; this.air = true; this.rise = l.up; this.base = this.feet; }
  /** `x`: right, `y`: forward (-1 to 1) */
  step(dt: number, x: number, y: number, run: boolean, still = false) {
    if (this.rise1) return this.mount(dt); let want = 0, dir = this.heading; const m = Math.min(1, Math.hypot(x, y)), g = this.ground;
    if (this.go) { const dx = this.go.x - this.at.x, dz = this.go.z - this.at.z, d = Math.hypot(dx, dz); if (d < 0.12 || this.steps++ > 1200) { dir = this.go.face; if (Math.abs(turnTo(this.heading, dir)) < 0.12) { const f = this.go.done; this.go = null; this.steps = 0; f?.(); } } else { dir = Math.atan2(dx, dz); want = Math.min(d > 5 ? RUN : WALK, 0.35 + d * 1.7); } }
    else if (m > 0.08 && !still) { dir = this.follow.yaw - Math.atan2(x, y); want = run ? RUN : WALK * (0.45 + 0.55 * ss(0.1, 0.8, m)); }
    if (want > 0.8 && !this.air) { const k = onStairs(g, this.at.x, this.at.z, this.feet, this.heading); if (k > 0) want += ((want > 2.5 ? 1.8 : Math.min(want, 0.9)) - want) * k; }
    this.stopped = false; this.face = null; if (want > 0.6 && !this.air && !this.go) { const c = wallAhead(g, this.at.x, this.at.z, this.feet, this.heading); if (c < 1) { want = Math.min(want, c < 0.06 ? 0 : 0.7 + 3.6 * c); this.stopped = c < 0.12; this.face = { d: c + 0.4, x: FACE.x, z: FACE.z }; } if (want < 2.4 && Math.abs(turnTo(this.heading, dir)) < 0.4 && (this.rise1 = planDrop(g, this.at.x, this.at.z, this.feet, this.heading, this.speed))) return this.mount(dt); }
    this.again = Math.max(0, this.again - dt); if (this.ready > 0) { this.ready -= dt; if (this.ready <= 0) this.leap(dir); } this.shock = Math.max(0, this.shock - dt * 3.2);
    // (in the air one goes on as one was; a turn or a stop comes with the next step)
    const d = turnTo(this.heading, dir), hold = this.air ? 0.3 : 1; this.turn = ease(this.turn, clamp(d * 8, -8, 8) * hold, dt, 16); this.heading += this.turn * dt; if (Math.abs(d) > 1.5) want *= 0.35;
    this.speed = this.air ? Math.max(this.push, ease(this.speed, want, dt, 0.7)) : ease(this.speed, want * (1 - 0.35 * this.shock), dt, want > this.speed ? 4.2 : 8); if (this.speed < 0.01) this.speed = 0;
    const x0 = this.at.x, z0 = this.at.z, dx = Math.sin(this.heading) * this.speed * dt, dz = Math.cos(this.heading) * this.speed * dt, p = this.p.set(x0, this.feet, z0);
    if (g.move) { g.move(p, dx, dz, WIDE, this.air ? 0.12 : STEP, shove(dx, dz, dt, this.air)); if (!this.air) keepOff(g, p, this.speed, dt); } else { p.x += dx; p.z += dz; g.resolve(p, 0.33); } this.at.x = p.x; this.at.z = p.z;
    const floor = g.height(p.x, p.z, this.feet), was = this.feet; if (!this.air && floor < this.feet - STEP - 0.02) { this.air = true; this.rise = 0; this.push = 0; this.base = 9; } // (over an edge)
    if (this.air) {
      this.feet += this.rise * dt - 0.5 * PULL * dt * dt; this.rise -= PULL * dt; if (floor > this.base + STEP) this.push = Math.max(0.5, this.push - dt * 5); // (over what they jumped for: not off its other side)
      if (this.feet <= floor && this.rise < 0.4) { this.shock = Math.max(this.shock, Math.min(1, -this.rise / 4.4)); if (want === 0) this.speed = Math.min(this.speed, 0.4); this.feet = floor; this.rise = this.push = 0; this.air = false; if (this.again > 0) { this.again = 0; this.ready = 0.07; } }
    } else this.feet = floor;
    // (what one sees goes over gently: up a step, down a kerb, onto a bench)
    this.at.y = this.air ? this.feet + (this.at.y - was) * Math.exp(-dt * 12) : ease(this.at.y, level(g, this.at.x, this.at.z, this.heading, floor), dt, 14);
    this.lift = Math.max(0, this.at.y - floor) * (this.air ? 1 : 0); if (dt > 0) this.speed = Math.min(this.speed, Math.hypot(this.at.x - x0, this.at.z - z0) / dt + 0.25);
  }
}
/** Round a corner at a run: the game's own steering turns as hard as it can at once. A body first plants a foot, so the turning gets faster over a sixth of a second (`rush`: how fast it may get
 * faster, rad/s²); walking it stays as quick as it was. For the game's `Gait` (movement.ts): only its limit is set, before each step; `free` gives it back. */
export class Swing {
  private top = 0; constructor(private readonly most = 13, private readonly rush = 44) {}
  set(g: { speed: number; turnVel: number; maxTurn: number }, dt: number) { this.top = Math.max(g.speed, this.top - 9 * dt); const k = ss(2.2, 4.2, this.top); g.maxTurn = Math.min(this.most, this.most + (Math.max(1.3, Math.abs(g.turnVel)) + this.rush * dt - this.most) * k); }
  free(g: { maxTurn: number }) { g.maxTurn = this.most; }
}
/** Before a wall they brake as they do when the key is let go (Gait.braking) and come to rest 46 cm before it. How far on with it they are (`u`) goes by its own clock: what the grid says of the wall
 *  is rough. `now`: how quickly it brakes them (per s), how far they still go (m), whether they saw it coming (a corner they brush against at a run is there at once). */
export class Brake {
  now: { w: number; left: number; seen: boolean } | null = null; private u = -1; private seen = false;
  off() { this.now = null; this.u = -1; }
  /** `c`: how far off the wall is, beyond 40 cm (wallAhead); `v`: as fast as they want to go. What share of that is left. */
  step(dt: number, c: number, v: number): number {
    const w = 14 - 3.4 * ss(4.6, 7.4, v), l = (Math.max(0, c - 0.06) * w) / v; if (c >= 1.2 || (l >= 2 && this.u < 0)) { this.off(); return 1; } let u = 1; for (let i = 0; i < 6; i++) u = Math.max(0, Math.log((2 + u) / Math.max(l, 1e-3)));
    if (this.u < 0) { this.u = u; this.seen = u < 1.2; } else { // Exact fractional steps of the 60 Hz update u' = .88 * (u + w / 60) + .12 * target.
      this.u += (u + (w * 0.88) / (60 * 0.12) - this.u) * (1 - 0.88 ** (dt * 60)); } const e = l > 0 ? Math.exp(-this.u) : 0; this.now = { w, left: Math.max(0, ((2 + this.u) * e) / w - (1 + this.u) * e * dt) * v, seen: this.seen }; /* (from where they are after this picture) */ return (1 + this.u) * e;
  }
}
/** How fast the learner goes, for the figure: as the game steers them, at once, or as far as something in the way lets them; else measured from where they are. */
export class Pace {
  speed = 0; private free = 1; private slow = 0; private held = 0;
  /** `went`: the speed measured in this picture. Tells the figure, too, when they brake to a stop (something in the way only once it has held them up for a moment: a corner they brush past is no reason to stop). */
  now(dt: number, went: number, g: { speed: number; braking: number; left?: number } | null, h: Hero, /** a wall they run at brakes them (Feet.stopped) */ stopped: Brake["now"] = null): number { this.slow += (went - this.slow) * (1 - Math.exp(-dt * 14)); if (g) { const part = Math.min(1, went / Math.max(0.4, g.speed)); this.free += ((part > 0.8 || g.speed < 0.4 ? 1 : part) - this.free) * (1 - Math.exp(-dt * 12)); if (stopped?.seen) this.free += (part - this.free) * (1 - Math.exp(-dt * 45)); this.speed = g.speed * this.free; } else { this.free = 1; this.speed = this.slow; } if (this.speed < 0.02) this.speed = 0; this.held = stopped ? this.held + dt : 0; { const wall = g && stopped && !h.move.air && (stopped.seen ? this.held > 0.03 : this.held > 0.16 && this.speed < 2.5) ? stopped : null; h.move.stop = g ? (wall ? wall.w : g.braking) : null; h.move.room = wall ? wall.left : null; } h.move.toTurn = g ? (g.left ?? 0) : 0; return this.speed; }
}
/** The character's own shadow, for the street to show. */
export function castWalker(r: THREE.WebGLRenderer, h: Hero) { h.shadow(r); WALKER.map.value = h.own.uniforms.ownMap.value; WALKER.m.value.copy(h.own.uniforms.ownM.value); WALKER.on.value = 1; }
/** Clouds over the sun: their shade goes across the town with the wind. */
export function windClouds(time: number, k = 0.5) { CLOUDS.at.value.set(20 + time * 1.9, -8 + time * 0.7); CLOUDS.k.value = k; }
