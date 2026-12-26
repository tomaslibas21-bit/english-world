// Don Rigo's lift at the edge of town (road/lift.ts), as a film. The game says when: he comes, he offers a ride, one answers, he
// drives off or takes one along to the desert road. Here each way out of town has a turnout of its own where that can happen (a strip
// of gravel at the road's right side and the sign for the desert road), and the taxi from the stand comes there: it passes the learner
// and stops, he stands beside it and talks, over the learner's shoulder; for the way to the desert both sit in it, the learner
// at the wheel. After a no he drives off, and goes on doing so while one walks back into town.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { ROAD_EDGES } from "../../../content/road";
import { THROUGH_LANES, trafficPose, type ThroughLane } from "../../world/trafficRoad";
import { ROADS } from "../far/plan";
import type { RoadMode } from "../../road/mode";
import { useRoad } from "../../road/store";
import type { Driver } from "../cars/riders";
import type { Hero } from "../hero";
import { MORE, looseMaterial, materials } from "../materials";
import { talkShot } from "../play";
import type { Rigo } from "../rigo";
import type { Stage } from "../stage";
import type { Effects } from "./effects";
import { cells } from "../thrift";
import { clearExits, STOPS } from "./exits";
import type { Fleet, Led } from "./fleet";
import { ground } from "./stance";
import type { TaxiTalk } from "./talk";

/** Where a pavement goes along, so no gravel; where the signs stand if not beside the end of the turnout (ahead of the stop, right of the middle). */
const PAVED = new Set(["oak-east"]), SIGNS: Record<string, [number, number]> = { "oak-east": [5.2, 7.2], "harbor-west": [9, 5.9] }, /** how deep the gravel goes, if not 4.1 m */ DEEP: Record<string, number> = { "harbor-west": 1.4 };
/** The taxi's way in and out: from so far back, in so many seconds; how fast it pulls away. */
const FROM = 8.2, TIME = 1.9, PULL = 3, CRUISE = 11, OUT = TIME + 0.75;
/** Where the learner and he stand, from the taxi's middle: ahead, to the right. */
const ME = [-2.0, 2.3], HIM = [-0.12, 1.42];
const A = new THREE.Vector3(), B = new THREE.Vector3(), ss = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
type Shot = "kerb" | "talk" | "wheel";

MORE.gravel = { surf: "soil", env: 0.15, more: { key: "gravel", alb: "{ float ed = vColor.a + (mn(vW.xz * 1.7) - .5) * .5 + (mn(vW.xz * 7.) - .5) * .4 + (gH - .5) * .35; diffuseColor.a = smoothstep(.42, .62, ed) / max(vColor.a, .02); }" } };
/** gravel that ends raggedly in whatever lies round it: its fourth colour says how much of it there is */
export const gravelOf = (stage: Stage) => { const m = materials({ ...stage.look, lightMap: null })("gravel") as THREE.MeshStandardMaterial; m.transparent = true; m.depthWrite = false; m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -3; return m; };

export class LiftFilm {
  /** what the camera is sharp on (m), 0: everything */ focus = 0; aperture = 0; /** both sit in the taxi, the learner at the wheel */ aboard = false; /** where the learner stands, which way they look */ readonly at = new THREE.Vector3(); face = 0; /** Don Rigo's eyes, while he stands there */ readonly eyes = new THREE.Vector3();
  private lane?: ThroughLane;
  private t = 0; private left = 0; private phase = ""; private said = 0; private shot: Shot | null = null; private shotT = 0; private n = { x: 0, z: 1 }; private o = new THREE.Vector3(); private seat = 0; private led: Led = { x: 0, z: 0, h: 0, v: 0, a: 0, blink: 0, doors: [0, 0] }; private dust = 0; private card = 1; private side = { x0: 0, x1: 1 }; private look = 0; private stood = false;
  constructor(private talk: () => TaxiTalk | null, private fleet: () => Fleet | null, private effects: () => Effects | null, private hero: Hero, private rigo: Rigo, private driver: Driver, private mode: () => RoadMode | undefined, private stage: Stage) {}
  /** the game's lift, while there is one and it is not yet the desert that is drawn */
  private get lift() { const m = this.mode(); return m && !m["run"] ? m["lift"] : undefined; }
  /** the learner is part of it just now */
  get on(): boolean { return !!this.lift; }
  /** Don Rigo is with it, not at his stand (also while he drives off) */
  get busy(): boolean { return this.on || this.left > 0; }
  /** the game's figure of him, whose mouth moves with his voice */
  get voice() { return this.lift?.driver; }
  /** a place `ahead` and to the `right` of where the taxi stops */
  private spot(ahead: number, right: number, to: THREE.Vector3) { const { x, z } = this.n; to.set(this.o.x + x * ahead - z * right, 0, this.o.z + z * ahead + x * right); to.y = ground(to.x, to.z); return to; }
  /** the learner's place, instead of the game's */
  stand(v: THREE.Vector3, cam: THREE.PerspectiveCamera) { const L = this.lift; if (!L) return; const first = !this.phase; if (first) this.start(L.edge.exit.id); v.copy(this.spot(ME[0], ME[1], this.at)); if (first) { /* (they stand there already: no half step out of the walk before) */ const H = this.hero; H.air = null; H.root.position.copy(v); H.root.rotation.y = this.face; for (let i = 0; i < 24; i++) H.update(0.05, 0, 0, cam, 400); } }
  /** first of all in a picture: where everybody is */
  begin(dt: number) {
    const L = this.lift, F = this.fleet(), m = this.mode();
    if (!L) {
      if (this.phase) {
        // Town frames can stop for the whole run. On return the mode
        // has already cleared its run and put a drivable cab in town.
        const tookLift = this.aboard && m?.["returnedTaxi"];
        this.phase = ""; this.shot = null; this.aboard = false; this.focus = 0; this.driver.leave();
        if (m?.["run"] || tookLift) this.end();
        else if (!this.left) this.off();
      }
      if (this.left > 0 && this.drive(dt) > 130) this.end();
      if (F) F.led = this.left > 0 ? this.led : null;
      return;
    }
    const now = m!["phase"] as string; if (!this.phase) this.start(L.edge.exit.id); this.t += dt;
    if (now !== this.phase) { this.phase = now; if (now === "depart") this.off(); if (now === "briefing" || now === "loading" || now === "unavailable") { if (!this.aboard) { this.aboard = true; this.seat = 0; } } }
    // ---- the taxi
    const q = this.led, D = q.doors; if (this.left > 0) this.drive(dt); else { const k = Math.min(1, this.t / TIME), s = -FROM * (1 - k) ** 2; q.v = ((2 * FROM) / TIME) * (1 - k); q.a = k < 1 ? (-2 * FROM) / TIME ** 2 : 0; q.blink = this.t < TIME + 1.6 && !this.aboard ? -1 : 0; this.spot(s, -0.55 * ss(0, -FROM, s), A); q.x = A.x; q.z = A.z; q.h = Math.atan2(this.n.x, this.n.z) - 0.1 * Math.sin(Math.PI * ss(0, -FROM, s)) * (k < 1 ? 1 : 0); this.puff(dt, q.v * 0.8); }
    // (his door as he gets out; the other one, which he opens for himself after a yes)
    this.said = useRoad.getState().line?.key === "rd_start" ? this.said + dt : this.aboard ? this.said : 0; if (this.aboard) this.seat += dt; D[0] = this.left > 0 ? 0 : ss(TIME + 0.1, TIME + 0.6, this.t) * ss(OUT + 0.5, OUT, this.t); D[1] = this.aboard ? ss(0.55, 0.1, this.seat) : ss(0.5, 1.2, this.said); if (F) F.led = q;
    // ---- the learner
    this.spot(ME[0], ME[1], this.at); this.spot(HIM[0], HIM[1], B); this.face = this.t < OUT || this.left > 0 ? Math.atan2(q.x - this.at.x, q.z - this.at.z) : Math.atan2(B.x - this.at.x, B.z - this.at.z);
  }
  private start(id: string) {
    const e = ROAD_EDGES.find((x) => x.id === id)!, [a, r] = STOPS[id] ?? [3, 4.6]; this.n = { x: Math.sin(e.outward), z: Math.cos(e.outward) }; if (this.left > 0) this.end(); this.o.set(e.x + this.n.x * a - this.n.z * r, 0, e.z + this.n.z * a + this.n.x * r); this.lane = THROUGH_LANES.find(l => l.street === e.street && l.dir === this.n.x); this.t = this.said = this.seat = 0; this.shot = null; this.aboard = false; this.phase = "-"; this.led.doors[0] = this.led.doors[1] = 0; this.talk()?.hide(); this.spot(ME[0], ME[1], this.at); this.face = Math.atan2(-this.n.x, -this.n.z) + 0.6; this.stood = false;
  }
  /** he drives off */
  private off() { this.left = 1e-3; this.aboard = false; this.shot = null; this.led.v = 0; }
  /** Pull out of the turnout into the same lane as outbound traffic.
   * Beyond the crest a straight course would take the taxi off the road. */
  private outbound(s: number, at: THREE.Vector3) {
    const k = ss(0.5, 14, s);
    at.set(this.o.x + this.n.x * s, 0, this.o.z + this.n.z * s);
    if (this.lane) at.z += (trafficPose(this.lane, at.x).z - at.z) * k;
    else {
      // Center Street has no through traffic. Stay right of its yellow line.
      const p = ROADS.find(r => r.id === "sur")!.p, i = p.findIndex(([_, z]) => z >= at.z);
      let x = 0;
      if (i > 0) {
        const [x0, z0] = p[i - 1], [x1, z1] = p[i];
        x = x0 + (x1 - x0) * (at.z - z0) / (z1 - z0);
      }
      at.x += (x - 2 - at.x) * k;
    }
  }
  private drive(dt: number): number {
    const q = this.led; this.left += dt;
    const t = this.left, u = Math.max(0, t - 0.25), k = CRUISE / PULL, s = u < k ? (PULL * u * u) / 2 : CRUISE * (u - k / 2);
    q.v = Math.min(CRUISE, PULL * u); q.a = u > 0 && u < k ? PULL : 0; q.blink = t < 1.6 ? 1 : 0;
    q.doors[0] = q.doors[1] = 0;
    this.outbound(s, A); this.outbound(s + 0.15, B);
    q.x = A.x; q.z = A.z; q.h = Math.atan2(B.x - A.x, B.z - A.z);
    this.puff(dt, Math.min(5, q.v + 2) * ss(6, 1, s)); return s;
  }
  private end() { this.left = 0; const T = this.talk(); if (T) { T.guest?.leave(); T.show(); } }
  private puff(dt: number, v: number) { const S = this.effects()?.spray, q = this.led; if (!S || v < 1 || dt <= 0 || (this.dust -= dt * v) > 0) return; this.dust = 0.55; for (const w of [-0.75, 0.75]) S.cloud("dust", q.x - this.n.x * 1.3 - this.n.z * w, ground(q.x, q.z) + 0.1, q.z - this.n.z * 1.3 + this.n.x * w, this.n.x * v * 0.12 + (Math.random() - 0.5) * 0.5, 0.35, this.n.z * v * 0.12 + (Math.random() - 0.5) * 0.5, 0.55 + 0.05 * v, 0.2 + 0.05 * v); }
  /** once the taxi has its place: he at the wheel, beside it, or in it next to the learner */
  him(dt: number, cam: THREE.PerspectiveCamera, h: number) {
    const F = this.fleet(), T = this.talk(), l = F?.live.find((x) => x.id === "taxi"), c = l?.car, R = this.rigo; if (!l || !c || !T) { R.root.visible = false; return; }
    const out = this.on && !this.aboard && !this.left && this.t >= OUT, G = T.seat(); if (!out) { if (this.stood) { this.stood = false; this.stage.again(); } G.where = this.aboard ? "passenger" : "driver"; const far = G.far; if (this.on) G.far = 9; G.ride(dt, c, { going: l.going, side: 0, ahead: l.ahead, bump: l.stance.bump }, cam, h, this.aboard ? null : this.on && this.t > TIME ? A.copy(this.at).setY(this.at.y + 1.6) : null); G.far = far; return; }
    if (R.over) G.leave(); if (!this.stood) { this.stood = true; this.stage.again(); } // (his shade, as he stands there)
    this.spot(HIM[0], HIM[1], B); R.root.position.copy(B); R.root.rotation.set(0, Math.atan2(this.at.x - B.x, this.at.z - B.z), 0); R.root.visible = true; R.look = A.copy(this.hero.head).setY(this.hero.head.y + 0.055); R.update(dt, cam, h); this.eyes.copy(B).setY(B.y + 1.58);
  }
  /** the learner at the wheel (instead of hero.update) */
  sit(dt: number, cam: THREE.PerspectiveCamera, h: number) { const l = this.fleet()?.live.find((x) => x.id === "taxi"); if (l?.car) { this.hero.root.visible = true; this.hero.chat = false; this.hero.look = null; this.driver.look = null; this.driver.drive(dt, l.car, { going: l.going, side: 0, ahead: 0, bump: l.stance.bump }, cam, h); } }
  /** its camera: past the learner at the taxi, over their shoulder at him, from ahead at the two of them */
  film(dt: number, cam: THREE.PerspectiveCamera, w: number, h: number) {
    const want: Shot = this.aboard ? "wheel" : this.left > 0 || this.t < OUT ? "kerb" : "talk"; if (want !== this.shot) { this.shot = want; this.shotT = 0; } this.shotT += dt; if ((this.look -= dt) < 0) { this.look = 0.3; this.measure(); }
    const aspect = w / h, high = this.card, tall = aspect < 0.9, t = this.shotT, slow = Math.min(1, t / 10); cam.near = 0.08; cam.far = 1200; cam.up.set(0, 1, 0); this.focus = this.aperture = 0;
    if (this.shot === "talk") { A.copy(this.hero.head).setY(this.hero.head.y + 0.055); talkShot(cam, A, this.eyes, false, t, aspect / high); cam.fov = (2 * Math.atan(Math.tan((cam.fov * Math.PI) / 360) / high) * 180) / Math.PI; this.focus = cam.position.distanceTo(this.eyes) - 0.06; this.aperture = 0.0085; }
    else if (this.shot === "kerb") { const back = tall ? 7.6 : 5.6; this.spot(-back + 0.25 * slow, tall ? 1.75 : 1.55, cam.position); cam.position.y += 1.62; this.spot(1.2, tall ? 1.15 : 0.75, A); if (this.left > 0) A.lerp(B.set(this.led.x, A.y, this.led.z), 0.35 * ss(0, 2, this.left)); cam.lookAt(A.setY(A.y + 1.0)); cam.fov = tall ? 54 : 50; }
    else { const d = tall ? 6.6 : 4.7; this.spot(d - 0.45 * slow, tall ? -1.5 : -1.75, cam.position); cam.position.y += 1.32; this.spot(0.2, tall ? 0 : 0.05, A); cam.lookAt(A.setY(A.y + 0.92)); cam.fov = tall ? 48 : 42; this.focus = d - 0.4; this.aperture = 0.004; }
    cam.aspect = aspect; cam.setViewOffset(w, h, w * (0.5 - (this.side.x0 + this.side.x1) / 2), h * (0.5 - high / 2) * (this.shot === "talk" ? 1 : 0.7), w, h);
  }
  /** how much of the picture's height the game's cards leave free (from the top) */
  private measure() { const b = document.querySelector(".road-lift")?.getBoundingClientRect(); const to = b && b.height ? Math.min(1, Math.max(0.36, b.top / innerHeight)) : 1; this.card = this.shotT < 0.05 ? to : this.card + (to - this.card) * 0.6; }
}

/** The turnouts, one at each way out: gravel beside the road (none where a pavement goes along), and the sign that says where it goes. (One after the other; about.ts puts them up.) */
export function* turnouts(stage: Stage): Generator<void, THREE.Group> {
  const sight: THREE.Box2[] = [];
  const g = new THREE.Group(), pos: number[] = [], uv: number[] = [], col: number[] = [], ix: number[] = [], beds: [number, number, number, number, number][] = [], boards: THREE.BufferGeometry[] = [], v = new THREE.Vector3(); g.name = "real-turnouts";
  for (const e of ROAD_EDGES) {
    const [a, r] = STOPS[e.id] ?? [3, 4.6], n = { x: Math.sin(e.outward), z: Math.cos(e.outward) }, at = (u: number, w: number) => v.set(e.x + n.x * (a + u) - n.z * w, 0, e.z + n.z * (a + u) + n.x * w), half = e.width / 2;
    if (!PAVED.has(e.id)) {
      const NU = 34, NW = 9, from = pos.length / 3; for (let i = 0; i <= NU; i++) for (let j = 0; j <= NW; j++) { const u = -8.5 + (i / NU) * 17, D = DEEP[e.id] ?? 4.1, w = half - 0.75 + (j / NW) * D; at(u, w); pos.push(v.x, ground(v.x, v.z) + 0.012, v.z); uv.push(v.x, -v.z); const k = Math.min(ss(8.5, 4.5, Math.abs(u)), ss(half - 0.7, half + 0.1, w), ss(half + D - 0.75, half + D - 2.4, w)); col.push(1.5, 1.36, 1.12, k); }
      for (let i = 0; i < NU; i++) for (let j = 0; j < NW; j++) { const q = from + i * (NW + 1) + j; ix.push(q, q + NW + 1, q + 1, q + 1, q + NW + 1, q + NW + 2); } at(0, half + 1.1); beds.push([v.x, v.z, Math.abs(n.x) * 6.4 + Math.abs(n.z) * 1.9, Math.abs(n.z) * 6.4 + Math.abs(n.x) * 1.9, 0]);
    }
    // Two faces of the same guide sign, with the posts between them.
    const [su, sw] = SIGNS[e.id] ?? [9, half + 2.4];
    at(su, sw);
    // Keep the board clear of trunks and low branches in either direction.
    sight.push(new THREE.Box2().setFromCenterAndSize(new THREE.Vector2(v.x, v.z),
      Math.abs(n.x) > 0.5 ? new THREE.Vector2(13, 5) : new THREE.Vector2(5, 13)));
    const turn = new THREE.Matrix4().makeRotationY(e.outward + Math.PI).setPosition(v.x, ground(v.x, v.z), v.z);
    const part = (b: THREE.BoxGeometry, board: boolean) => {
      const uv = b.getAttribute("uv");
      // BoxGeometry's last two faces are +Z (leaving) and -Z (returning).
      for (let i = 0; i < uv.count; i++) {
        if (board && i >= 16) uv.setY(i, (i < 20 ? 0.5625 : 0.0625) + uv.getY(i) * 0.4375);
        else uv.setXY(i, 0.5, 0.03);
      }
      boards.push(b.applyMatrix4(turn));
    };
    part(new THREE.BoxGeometry(3.2, 1.05, 0.1).translate(0, 2.58, 0), true);
    // The broken slate at the cove comes to within 1 m of the sign.
    const span = e.id === "harbor-west" ? 0.7 : 1;
    for (const x of [-span, span]) part(new THREE.BoxGeometry(0.075, 2.45, 0.05).translate(x, 0.85, 0), false);
    yield;
  }
  clearExits(stage, sight); yield;
  const N = new THREE.BufferGeometry(); N.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); N.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); N.setAttribute("color", new THREE.Float32BufferAttribute(col, 4)); N.setIndex(ix); N.computeVertexNormals(); { const q = N.getAttribute("normal"), I = N.index!; for (let i = 0; i < I.count; i += 3) if (q.getY(I.getX(i)) < 0) { const b = I.getX(i + 1); I.setX(i + 1, I.getX(i + 2)); I.setX(i + 2, b); } N.computeVertexNormals(); }
  const bed = new THREE.Mesh(N, gravelOf(stage)); bed.receiveShadow = true; bed.name = "real-turnout"; stage.lawn.dig(beds);
  const c = document.createElement("canvas"), W = stage.tier === "pc" ? 1024 : 512, H = W * 3 / 8;
  c.width = W; c.height = 2 * H;
  const x = c.getContext("2d")!, h = H * 0.875;
  x.fillStyle = "#8b8f90"; x.fillRect(0, 0, W, 2 * H);
  for (const title of [ROAD_EDGES[0].label, "Maple Harbor"]) {
    x.fillStyle = "#0d5a3c"; x.fillRect(0, 0, W, h);
    x.strokeStyle = "#e9efe8"; x.lineWidth = h * 0.035;
    x.beginPath(); x.roundRect(h * 0.06, h * 0.06, W - h * 0.12, h * 0.88, h * 0.1); x.stroke();
    x.fillStyle = "#eef3ec"; x.textBaseline = "middle"; x.textAlign = "center";
    x.font = `800 ${h * 0.43}px Nunito, Arial, sans-serif`;
    x.fillText(title, W * 0.43, h * 0.52, W * 0.73);
    const X = W * 0.87, Y = h * 0.5, s = h * 0.2;
    x.beginPath(); x.moveTo(X, Y - s * 1.5); x.lineTo(X + s, Y - s * 0.35); x.lineTo(X + s * 0.38, Y - s * 0.35);
    x.lineTo(X + s * 0.38, Y + s * 1.4); x.lineTo(X - s * 0.38, Y + s * 1.4);
    x.lineTo(X - s * 0.38, Y - s * 0.35); x.lineTo(X - s, Y - s * 0.35); x.fill();
    for (let i = 0; i < 900; i++) {
      x.fillStyle = i % 3 ? "rgba(70,55,35,.05)" : "rgba(255,250,235,.05)";
      const q = Math.sin(i * 12.9) * 43758.5, p = q - Math.floor(q), z = Math.sin(i * 78.2) * 43758.5;
      x.fillRect(p * W, (z - Math.floor(z)) * H, 1 + p * 3, 3 + p * H * 0.22);
    }
    x.translate(0, H);
  }
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; const signs = new THREE.Mesh(mergeGeometries(boards)!, looseMaterial(stage.look, { map, roughness: 0.45, metalness: 0.1, envMapIntensity: 0.8 }, undefined, "exit-sign")); signs.castShadow = signs.receiveShadow = true; signs.name = "real-exit-signs"; g.add(...cells(bed, 40), signs); return g;
}
