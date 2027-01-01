// The ball game in the hotel's pool: Vale, Diego and Santi in the water with their beach ball, whether one plays along or
// only walks past; the learner among them, wading, sculling, reaching up for the ball, swimming at the deep end. The game
// itself (src/game/pool/mode.ts) goes on as it is and says where the ball and everybody is; here it is only shown: hands
// meet the ball, water runs in rings from whoever moves in it, drops fly, faces laugh.
import * as THREE from "three";
import { POOL_VIEW } from "../../pool/mode";
import { POOLS, type RectPool } from "../../water";
import { THEME } from "../../world/theme";
import { HOTEL_POOL, POOL_CENTER, POOL_CIRCLE, POOL_KIDS, hotelPoolBed, hotelPoolBounds, type PoolKid } from "../../world/pool";
import { NECK, Q4, SIDE, UP as ARM, V3, clamp, near, ss } from "../cars/puppet";
import { LOOSE, OPEN, REST } from "../cars/seat";
import type { Npc } from "../cast";
import { GRIPS, mixGrip } from "../hands";
import type { Hero } from "../hero";
import { SUN_COLOR } from "../light";
import { rest } from "../line";
import { looseMaterial, type Tier } from "../materials";
import type { Field, Speech } from "../person";
import { makeSeafarer, type Seafarer } from "../sea/crew";
import type { Shore } from "../sea/shore";
import { Wet } from "../sea/wet";
import { RINGS, SURF, UP } from "../town/basin";
import { put } from "../shaders/stroke";
import { Drops } from "./drops";

/** What the game knows of somebody in the pool (Character.ts). */
export interface PoolBody { root: THREE.Object3D; poolPose?: { paddle: number; reach: number; surprise: number; laugh: number }; talking?: number; mouthOpen?: number; vowel?: (() => number | null) | null }
export interface PoolHost { renderer: THREE.WebGLRenderer; tier: Tier; group: THREE.Group; hero: Hero; field?: Field; time: { value: number }; shore: () => Shore | null; /** the game's own ball and rings on the water */ things: () => { ball: THREE.Object3D | null; rings: THREE.Mesh | null } }
interface Kid { id: PoolKid; n: Npc; wet: Wet; top: number; live: Speech; says: boolean; reach: number; pose: { paddle: number; reach: number; surprise: number; laugh: number }; more: Record<string, number>; ring: THREE.Mesh | null; near: number; t: number; sat: number; stir: number }

const BALL = 0.25, view = new THREE.Frustum(), pm = new THREE.Matrix4(), sphere = new THREE.Sphere(new THREE.Vector3(), 1), a = V3(), b = V3(), c = V3(), d = V3(), q = Q4();
/** How high above somebody's head the ball is met, and how far before it. */
const OVER = 0.25, AHEAD = 0.17;

/** A beach ball: six coloured gores and white ones between them, two white caps, welded seams. */
function beachBall(tier: Tier) {
  const g = new THREE.SphereGeometry(BALL, tier === "pc" ? 64 : 32, tier === "pc" ? 40 : 20), m = looseMaterial({ tier }, { color: "#ffffff", roughness: 0.24, envMapIntensity: 0.9 }, (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <color_fragment>", `#include <color_fragment>
      { vec3 o = normalize(vO); float s=length(o.xz), u=(s>0.?atan(o.z,o.x):0.)/6.28318*8.+8., g=floor(u), f=abs(fract(u)-.5), k=mod(g,8.); vec3 w = vec3(.90, .87, .80), c = k < .5 ? vec3(.86, .13, .09) : k < 1.5 ? w : k < 2.5 ? vec3(.03, .47, .55) : k < 3.5 ? w : k < 4.5 ? vec3(.94, .50, .045) : k < 5.5 ? w : k < 6.5 ? vec3(.07, .24, .60) : w; float cap=acos(min(1.,abs(o.y))), seam = smoothstep(-.03,-.012,-((.5-f)*s*.78)) * step(.34, cap); c = mix(w, c, smoothstep(.335, .345, cap)); seam = max(seam, smoothstep(-.016,-.006,-abs(cap-.34))); c *= 1. - .30 * seam; float valve = smoothstep(-.055, -.045, -cap) * step(0., o.y); c = mix(c, vec3(.55, .56, .55), valve * .7); diffuseColor.rgb *= c; }`).replace("#include <lights_fragment_end>", "#include <lights_fragment_end>\n#if NUM_DIR_LIGHTS > 0\n// (thin skin: a little sun shines through)\nreflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * .10 * saturate(.6 - dot(geometryNormal, directionalLights[0].direction));\n#endif"); }, "beachball"), o = new THREE.Mesh(g, m); o.name = "real-pool-toy"; o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; return o;
}
/** Santi's swim ring: red and white, with its cord. */
function swimRing(tier: Tier) {
  const g = new THREE.TorusGeometry(0.262, 0.088, tier === "pc" ? 22 : 12, tier === "pc" ? 72 : 36).rotateX(Math.PI / 2), m = looseMaterial({ tier }, { color: "#ffffff", roughness: 0.26, envMapIntensity: 0.9 }, (sh) => { sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvO = position;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vO;").replace("#include <color_fragment>", `#include <color_fragment>
      { float r = length(vO.xz), u = atan(vO.z, vO.x) / 6.28318 * 8. + 8., f = fract(u), k = step(.5, f), th = atan(vO.y, r - .262); vec3 c = mix(vec3(.90, .88, .82), vec3(.82, .11, .08), k); float e = min(abs(f - .5), min(f, 1. - f)) * r * .785; c *= 1. - .25 * smoothstep(-.006,-.002,-e); c *= 1. - .22 * smoothstep(-.05,-.02,-abs(abs(th)-3.14159)) - .2 * smoothstep(-.03,-.01,-abs(th)); /* (a wave of small dots along the top) */ vec2 q = vec2(fract(u * 4.) - .5, (th - 1.57) * .62); float dot_ = smoothstep(-.16,-.12,-length(q*vec2(1.,2.4))); c = mix(c, mix(vec3(.05, .42, .50), vec3(.95, .72, .12), k), dot_ * step(.4, th) * step(th, 2.74)); diffuseColor.rgb *= c; if (vO.y < -.005) diffuseColor.rgb *= vec3(.72, .92, .95); }`); }, "swimring"), o = new THREE.Mesh(g, m); o.name = "real-swim-ring"; o.receiveShadow = true; return o;
}
/** Where the ball comes down, as a ring of light on the water: it closes until one may hit, then it glows warm. The game's own numbers. */
function mark(rings: THREE.Mesh) {
  const U = (rings.material as THREE.ShaderMaterial).uniforms, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: U, vertexShader: "varying vec2 vO; void main(){ vO = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
    fragmentShader: `varying vec2 vO; uniform float spread, strength, aim, ready, credit; void main(){ if (aim < .5) discard; float r = length(vO) + .010 * sin(vO.x * 17.) * cos(vO.y * 13.), R = mix(.25, .8, spread), w = .020 + .010 * ready, ring = 1. - smoothstep(w, w + .022, abs(r - R)), glow = exp(-abs(r - R) * 13.) * .42, mid = 1. - smoothstep(.034, .060, r), inner = (1. - smoothstep(R - .03, R, r)) * (.08 + .16 * ready), card = 1. - smoothstep(.06, .11, min(abs(vO.x), abs(vO.y))), marks = ready * card * (1. - smoothstep(.014, .040, abs(r - .47))), more = credit * (1. - smoothstep(.01, .05, abs(r - R - .12))), dark = (1. - smoothstep(w + .02, w + .060, abs(r - R))) * .38;
      float s = max(max(ring, mid), max(marks, more)), k = max(max(s, dark), max(glow, inner)); vec3 cool = vec3(.62, 1.25, 1.18), warm = vec3(1.75, .98, .22), col = mix(cool, warm, ready); col = mix(col, vec3(1.1, 1.6, 1.5), more); col = mix(vec3(.0, .05, .07), col, clamp(s + glow + inner * 2., 0., 1.)); gl_FragColor = vec4(col, k * strength);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }), o = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6).rotateX(-Math.PI / 2), m); o.name = "real-pool-mark"; o.renderOrder = 3; o.frustumCulled = false; return o;
}

export class PoolScene {
  private kids = new Map<PoolKid, Kid>(); private group = new THREE.Group(); private ball: THREE.Mesh; private mark: THREE.Mesh | null = null; private drops: Drops; private gone = false; private n = 0; private vy = 0; private lastY = 0; private dropped = false; private who: Seafarer; private inIt = false; private swam = false; private sculls = 0; private steps = 0; private pos = V3(1e6, 0, 0); private pose = { paddle: 0, reach: 0, surprise: 0, laugh: 0 }; private go = 0; private stirs = 0; private k = 0;
  /** where the ball is shown (null: there is none), for whoever looks at it */ readonly toy = V3(); on = false;
  get ready() { return this.kids.size === POOL_KIDS.length; }
  private basin?: RectPool;
  constructor(private T: PoolHost) {
    this.group.name = "real-pool-scene"; this.ball = beachBall(T.tier); this.ball.visible = false; this.drops = new Drops(T.tier, T.time, SURF - 0.01); this.group.add(this.ball, this.drops.mesh); T.group.add(this.group); this.who = makeSeafarer(T.hero);
    // Maple Harbor draws the basin too, but its town has no ball lesson to put water in it.
    if (!THEME.hotelPool) {
      this.basin = { bounds: hotelPoolBounds(), y: HOTEL_POOL.water, bed: hotelPoolBed };
      POOLS.push(this.basin);
      return;
    }
    void this.make().catch((e) => console.warn("pool", e)); POOL_VIEW.frame = this.eye;
    // The call bubble must avoid the ball at their hands, in the coordinates of the game's camera.
    POOL_VIEW.ball = (out) => { if (this.ready && this.inIt && this.on) out.copy(this.toy).y -= UP; };
  }
  /** The game's camera: a quarter nearer than the game has it and more from behind the learner, so that left and right on the picture are left and right in the pool, faces are large enough to read and the water is seen at an angle at which it mirrors. */
  private eye = (stage: { pos: THREE.Vector3; look: THREE.Vector3 }, tall: boolean) => { const az = tall ? 0.20 : 0.35, up = tall ? 0.62 : 0.55, d = tall ? 7.3 : 4.75, y = 0.72 + (tall ? -0.05 : 0); stage.look.set(POOL_CENTER.x, y, POOL_CENTER.z + (tall ? 0.25 : 0)); stage.pos.set(stage.look.x + Math.sin(az) * Math.cos(up) * d, y + Math.sin(up) * d, stage.look.z + Math.cos(az) * Math.cos(up) * d); };
  private async make() {
    const { makeNpc } = await import("../cast"); const left = [...POOL_KIDS]; for (let id = left.shift(); id; id = left.shift()) { if (this.gone) return; let n: Npc; try { n = await makeNpc(this.T.renderer, id === "vale" ? this.T.tier : "phone", id, this.T.field); } catch (e) { console.warn("pool", id, e); left.push(id); /* (the scene waits for all of them: once more after a while) */ await rest(15000); continue; } if (this.gone) { n.dispose(); return; }
      const f = new Float32Array(1), k: Kid = { id, n, wet: new Wet(n.root, [], new THREE.Vector3(...SUN_COLOR), [0.05, 0.36, 0.38]), top: n.root.getObjectByName("cast-face") ? { vale: 1.34, diego: 1.45, santi: 1.17 }[id] : 1.3, live: { rate: 0, n: 1, open: f, wide: new Float32Array(1), round: new Float32Array(1), teeth: new Float32Array(1), loud: new Float32Array(1) }, says: false, reach: 0, pose: { paddle: 0, reach: 0, surprise: 0, laugh: 0 }, more: {}, ring: null, near: 0, t: Math.random() * 9, sat: 0, stir: 0 };
      n.work = null; n.life.more = k.more; if (id === "santi") { k.ring = swimRing(this.T.tier); this.group.add(k.ring); k.sat = 0.34; n.place = { pose: "sit", desk: null, seat: k.sat }; } else n.place = { pose: "stand", desk: null }; n.life.over = (dt) => this.hold(k, dt); this.group.add(n.root); n.shadow(this.T.renderer); /* (their own shade has to be on the card before they are first drawn) */ n.root.visible = false; await put(this.T.renderer, this.T.tier === "pc", n.root, null, () => this.gone).catch(() => 0); if (this.gone) return; this.kids.set(id, k); }
  }
  /** the height somebody's feet are at */
  private foot(k: Kid) { const { x, z } = POOL_CIRCLE[k.id]; return k.id === "santi" ? SURF - 0.035 - k.sat - 0.088 : hotelPoolBed(x, z) + UP; }
  private head(k: Kid) { return k.id === "santi" ? SURF + 0.60 : this.foot(k) + k.top; }
  /** The ball is met over the heads of these people and a little before them: the game has it a hand lower. */
  private lift(p: THREE.Vector3, x: number, z: number, top: number, was: number) { const l = Math.hypot(p.x - x, p.z - z), k = ss(1.15, 0.12, l) * ss(SURF + 0.25, SURF + 0.6, p.y); if (k <= 0) return; const h = Math.hypot(POOL_CENTER.x - x, POOL_CENTER.z - z) || 1; p.y += (top + OVER - was) * k; p.x += ((POOL_CENTER.x - x) / h) * AHEAD * k; p.z += ((POOL_CENTER.z - z) / h) * AHEAD * k; }
  private meet(k: Kid, out: THREE.Vector3) { const { x, z } = POOL_CIRCLE[k.id], h = Math.hypot(POOL_CENTER.x - x, POOL_CENTER.z - z) || 1; return out.set(x + ((POOL_CENTER.x - x) / h) * AHEAD, this.head(k) + OVER, z + ((POOL_CENTER.z - z) / h) * AHEAD); }

  /** One moment of a child, after the recording has moved them: arms, legs, back. */
  private hold(k: Kid, dt: number) {
    const L = k.n.life, P = k.pose, root = k.n.root, wl = SURF - root.position.y, s = k.top / 1.34, t = (k.t += dt), sit = k.sat > 0, B = L.frame, r = ss(0.02, 0.55, P.reach), laugh = P.laugh, oh = P.surprise;
    // the back: a little forward while waiting, back for the ball, shaking with laughter
    const lean = 0.10 * (1 - r) - 0.17 * r - 0.10 * laugh + 0.03 * P.paddle * (1 - r), shake = laugh * 0.05 * Math.sin(t * 21), side = 0.05 * P.paddle + 0.03 * Math.sin(t * 0.9); q.setFromAxisAngle(a.set(1, 0, 0), lean * 0.5 + shake); B[1].quaternion.premultiply(q); B[2].quaternion.premultiply(q); q.setFromAxisAngle(a.set(0, 0, 1), side * 0.5); B[1].quaternion.premultiply(q); B[3].quaternion.premultiply(q);
    if (sit) { const hip = B[0].position; for (const i of [0, 1] as const) { const g = i ? -1 : 1, w = t * 2.2 + i * Math.PI; L.leg(i, a.set(g * (0.10 + 0.02 * Math.sin(w * 0.7)) * s, hip.y + (-0.24 + 0.05 * Math.sin(w)) * s, (0.44 + 0.05 * Math.cos(w)) * s), b.set(g * 0.2, 1, 0.35), q.setFromAxisAngle(c.set(1, 0, 0), -0.25 + 0.25 * Math.sin(w + 1))); } }
    // the ball in their own room: where they meet it
    this.meet(k, c); if (this.on && this.toy.distanceTo(c) < 0.45) c.copy(this.toy); root.worldToLocal(c); c.y += 0.05 * r;
    for (const i of [0, 1] as const) {
      const g = i ? -1 : 1, w = t * 2.25 + i * 0.6 + P.paddle * 0.5, o = Math.sin(w), e = Math.cos(w);
      // hands on the water: they scull to and fro, flat; Santi's lie on his ring now and then
      const x = g * (0.235 + 0.075 * o) * s * (sit ? 1.45 : 1), y = wl + (sit ? 0.035 : -0.012) + 0.022 * e, z = (0.27 - 0.045 * o + (sit ? -0.10 : 0)) * s; a.set(x, y, z); d.set(-g * 0.30 + g * 0.35 * o, -0.10, 1).normalize(); b.set(g * 0.12 * e, -1, -0.12).normalize();
      // up to the ball: palms under it, thumbs in
      if (r > 0) { const n = V3(g * 0.60, -0.70, -0.36).normalize(), at = c.clone().addScaledVector(n, BALL + 0.022 * s), f = V3(-g * 0.12, 0.95, 0.10); n.negate(); f.addScaledVector(n, -f.dot(n)).normalize(); at.addScaledVector(f, -0.068 * s); a.lerp(at, r); d.lerp(f, r).normalize(); b.lerp(n, r); }
      if (oh > 0) { /* (hands to the head: oh no) */ a.lerp(V3(g * 0.135 * s, (sit ? B[0].position.y + 0.53 * s : 1.19 * s), 0.035 * s), oh); d.lerp(V3(-g * 0.25, 1, -0.15), oh).normalize(); b.lerp(V3(-g, -0.1, 0.05), oh); }
      if (laugh > 0 && i === 1) { a.lerp(V3(-0.035 * s, sit ? B[0].position.y + 0.36 * s : 1.02 * s, 0.17 * s), laugh * 0.9); d.lerp(V3(0.75, 0.62, 0.1), laugh * 0.9).normalize(); b.lerp(V3(0.1, 0.05, -1), laugh * 0.9); }
      b.addScaledVector(d, -b.dot(d)).normalize(); L.hand(i, a, d, b, 1, mixGrip(mixGrip(GRIPS.rest, GRIPS.open, 0.45), GRIPS.open, r), V3(g * 0.95, -0.35 - 0.3 * r, -0.25 + 0.2 * r));
    }
    const M = k.more; M.open = 0.30 * laugh + 0.42 * oh + 0.10 * r; M.grin = 0.55 * laugh + 0.10 * r - 0.8 * oh; M.smile = -0.7 * oh; M.brows = 0.8 * oh + 0.25 * r; M.squint = 0.55 * laugh; M.blink = 0.28 * laugh - 0.10 * oh; M.round = 0.45 * oh;
  }

  /** The learner in the pool, instead of the usual walk; true: they swim, and are posed already. `play`: how the game has them hold themselves, while they play along. */
  learner(dt: number, p: THREE.Vector3, heading: number, speed: number, turn: number, swim: { swim: number; dive: number }, play: PoolBody["poolPose"] | null, cam: THREE.PerspectiveCamera, h: number, fresh: boolean): boolean {
    const hero = this.T.hero, deep = Math.max(0.02, SURF - p.y), bed = hotelPoolBed(p.x, p.z) + UP; this.inIt = true; this.go = near(this.go, ss(0.2, 1.4, speed), dt, 6); this.T.shore()?.bathe(dt, SURF, swim.swim > 0.02 ? 1.4 : deep, 0.95);
    if (!fresh && Math.hypot(p.x - this.pos.x, p.z - this.pos.z) > 0.42) { this.pos.copy(p); RINGS.add(p.x, p.z, 0.55 + 0.5 * this.go); if (this.go > 0.3 && swim.swim < 0.3) this.drops.burst(a.set(p.x + Math.sin(heading) * 0.2, SURF, p.z + Math.cos(heading) * 0.2), 14 * this.go, 1.3, 0.7, 0.009, 0.16); }
    if (swim.swim > 0.001) { const s = swim.swim; hero.root.position.set(p.x, bed + (SURF - bed) * s, p.z); hero.root.rotation.set(0, heading, 0); hero.root.updateMatrixWorld(true); const dive = clamp(swim.dive, 0, 1), room = Math.max(0, SURF - bed - 0.9); this.who.swim(dt, s, { v: speed, turn, water: SURF, dive, sink: 0, deep: Math.min(1.9, room) * dive, bed: SURF - bed }, cam, h); this.swam = true; if (dive < 0.4) for (const i of [0, 1] as const) { const y = this.who.hands[i]; if (Math.abs(y.y - SURF) < 0.1 && this.T.time.value - this.stirs > 0.22) { this.stirs = this.T.time.value; RINGS.add(y.x, y.z, 0.4 + 0.4 * this.go); } } if (this.who.stroke >= 0) { a.copy(this.who.stroke === 2 ? this.who.chest : this.who.hands[this.who.stroke as 0 | 1]).setY(SURF); this.drops.burst(a, 26, 1.5, 0.9, 0.009, 0.14); } return true; }
    if (this.swam) { this.who.leave(); this.swam = false; } const P = this.pose, z = play ?? NONE; P.paddle = near(P.paddle, z.paddle, dt, 14); P.reach = near(P.reach, z.reach, dt, 26); P.surprise = near(P.surprise, z.surprise, dt, 12); P.laugh = near(P.laugh, z.laugh, dt, 12);
    this.k = ss(0.45, 0.85, deep); hero.over = (dt2, m) => this.wade(dt2, m as unknown as { L: THREE.Quaternion[]; hip: THREE.Vector3; phase: number }, deep); return false;
  }
  /** arms over the water, up to the ball, to the head when it falls in */
  private wade(dt: number, m: { L: THREE.Quaternion[]; hip: THREE.Vector3; phase: number }, deep: number) {
    const hero = this.T.hero, p = this.who.puppet, P = this.pose, K = hero.height / 1.75, k = this.k, go = this.go, t = (this.sculls += dt * (1 + go)), r = ss(0.02, 0.55, P.reach), oh = P.surprise; for (let i = 0; i < p.n; i++) p.L[i].copy(m.L[i]); p.hip.copy(m.hip).add(p.J[0]); q.setFromAxisAngle(a.set(1, 0, 0), (0.06 * k * (1 - r) - 0.12 * r) * 0.5); p.L[1].premultiply(q); p.L[2].premultiply(q); p.fk();
    hero.root.updateMatrixWorld(true); c.copy(this.on ? this.toy : hero.head); hero.root.worldToLocal(c); /* (as far as arms go: over the head, not behind it) */ d.set(0, hero.height + OVER, AHEAD); if (c.distanceTo(d) > 0.5) c.sub(d).setLength(0.5).add(d);
    for (const s of [0, 1]) {
      const g = s ? -1 : 1, i = s * SIDE, w = t * 2.3 + s * (0.6 + go * 2.5), o = Math.sin(w), e = Math.cos(w); a.set(g * (0.30 + 0.09 * o + 0.05 * go) * K, deep + 0.015 + 0.03 * e + 0.05 * go, (0.27 - 0.06 * o + 0.07 * go * e) * K); d.set(-g * 0.25 + g * 0.35 * o, -0.08, 1).normalize(); b.set(g * 0.15 * e, -1, -0.15); let f = k;
      if (r > 0) { const n = V3(g * 0.55, -0.74, -0.38).normalize(), at = c.clone().addScaledVector(n, BALL + 0.022), u = V3(-g * 0.12, 0.95, 0.10); n.negate(); u.addScaledVector(n, -u.dot(n)).normalize(); at.addScaledVector(u, -0.080 * K); a.lerp(at, r); d.lerp(u, r).normalize(); b.lerp(n, r); f = Math.max(f, r); }
      if (oh > 0) { a.lerp(V3(g * 0.15 * K, 1.58 * K, 0.045 * K), oh); d.lerp(V3(-g * 0.25, 1, -0.15), oh).normalize(); b.lerp(V3(-g, -0.1, 0.05), oh); f = Math.max(f, oh); }
      b.addScaledVector(d, -b.dot(d)).normalize(); const H = p.hands[s], was = [0, 1, 2, 3].map((j) => p.L[ARM - 1 + i + j].clone()); if (!H) continue; H.turn(d, b, q); p.limb(ARM + i, a, V3(g * 0.95, -0.45 - 0.2 * r, -0.35 + 0.3 * r), q); if (f < 1) for (let j = 0; j < 4; j++) p.L[ARM - 1 + i + j].slerp(was[j], 1 - f); H.lay(REST, r > 0.3 ? OPEN : LOOSE, 0.5 + 0.4 * r);
    }
    p.fk(NECK, p.n - 1); this.who.send();
  }
  /** The learner has left the pool. */
  leave() { if (!this.inIt) return; this.inIt = false; if (this.swam) { this.who.leave(); this.swam = false; } this.T.hero.over = null; this.pose.reach = this.pose.surprise = 0; this.T.shore()?.bathe(0, SURF, 0); this.pos.set(1e6, 0, 0); }

  /** Everything else, once the camera has its place. `me`: the learner's eyes, `chat`: whether they talk with Vale. */
  update(dt: number, cam: THREE.PerspectiveCamera, h: number, me: THREE.Vector3, people: { id: string; ch: PoolBody }[], chat: string | null) {
    const T = this.T, far = Math.hypot(cam.position.x - POOL_CENTER.x, cam.position.z - POOL_CENTER.z), show = far < (T.tier === "pc" ? 48 : 34), G = T.things(), tt = T.time.value; this.n++; this.group.visible = show; if (!show) { this.on = false; for (const v of RINGS.body.value) v.z = 0; RINGS.ball.value.w = 0; return; }
    // ---- the ball
    const o = G.ball; this.on = !!o?.visible; this.ball.visible = this.on; if (o && this.on) { const p = this.toy.copy(o.position); p.y += UP; for (const k of this.kids.values()) { const { x, z } = POOL_CIRCLE[k.id]; this.lift(p, x, z, this.head(k), HANDS[k.id] + UP); } if (this.inIt) { const { x, z } = T.hero.root.position; this.lift(p, x, z, T.hero.root.position.y + T.hero.height, T.hero.root.position.y + GAME_TALL + 0.16); } this.ball.position.copy(p); this.ball.quaternion.copy(o.quaternion); const v = dt > 0 ? (p.y - this.lastY) / dt : 0; if (this.vy < -0.3 && v > 0.6 && p.y > SURF + 0.4) { this.drops.burst(a.copy(p).setY(p.y - BALL * 0.8), 22, 0.7, 1.5, 0.008, 0.10); RINGS.add(p.x, p.z, 0.5); } this.vy = v; this.lastY = p.y; RINGS.ball.value.set(p.x, p.y, p.z, BALL); } else RINGS.ball.value.w = 0;
    // ---- the ring where it comes down, the splash where it fell in
    const R = G.rings; if (R) { if (!this.mark) { this.mark = mark(R); this.group.add(this.mark); } const aim = (R.material as THREE.ShaderMaterial).uniforms.aim.value > 0.5; this.mark.visible = R.visible && aim; this.mark.position.set(R.position.x, SURF + 0.012, R.position.z); const fell = R.visible && !aim; if (fell && !this.dropped) { a.set(R.position.x, SURF, R.position.z); this.drops.burst(a, 130, 3.0, 1.25, 0.014, 0.2); this.drops.burst(a, 60, 1.6, 2.1, 0.010, 0.24); for (const s of [1.7, 1.2]) RINGS.add(a.x, a.z, s); this.again = tt + 0.28; } this.dropped = fell; if (this.again && tt > this.again) { this.again = 0; RINGS.add(R.position.x, R.position.z, 1.0); } }
    // ---- the children
    view.setFromProjectionMatrix(pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); let i = 0;
    for (const k of this.kids.values()) {
      const n = k.n, w = people.find((v) => v.id === k.id)?.ch, body = RINGS.body.value[i], P = k.pose, at = POOL_CIRCLE[k.id], root = n.root; i++; const mine = chat === k.id, g = w?.poolPose, e = (x: "paddle" | "reach" | "surprise" | "laugh", s: number) => { P[x] = near(P[x], g?.[x] ?? (x === "paddle" ? Math.sin(tt * 2.25 + i) : 0), dt, s); }; e("paddle", 14); e("reach", 22); e("surprise", 12); e("laugh", 12);
      const y = this.foot(k), bob = k.sat ? 0.014 * Math.sin(tt * 1.7 + 1) + 0.03 * ss(0.05, 0.5, P.reach) : 0.03 * ss(0.1, 0.55, P.reach); root.position.set(at.x, y + bob, at.z); if (w) root.rotation.y = w.root.rotation.y; else root.rotation.y = Math.atan2(POOL_CENTER.x - at.x, POOL_CENTER.z - at.z);
      if (k.ring) { k.ring.position.set(at.x - Math.sin(root.rotation.y) * 0.035, SURF + 0.028 + bob, at.z - Math.cos(root.rotation.y) * 0.035); k.ring.rotation.set(0.05 * Math.sin(tt * 1.7) - 0.05, root.rotation.y + 0.2 * Math.sin(tt * 0.3), 0.05 * Math.sin(tt * 1.3 + 2)); k.ring.updateMatrixWorld(); }
      { /* (where the water's line runs round them: their hips, not their feet) */ const h = k.ring ? k.ring.position : root.localToWorld(a.copy(n.life.frame[0].position)); body.set(h.x, h.z, k.ring ? 0.35 : 0.135, 0.10 + 0.12 * Math.abs(P.paddle) + 0.25 * P.reach); } RINGS.tall.value.setComponent(i - 1, this.head(k)); if (tt - k.stir > 1.1 + 0.3 * i) { k.stir = tt; const s = Math.sin(root.rotation.y), co = Math.cos(root.rotation.y), l = i % 2 ? 0.25 : -0.25; RINGS.add(at.x + s * 0.3 + co * l, at.z + co * 0.3 - s * l, 0.28); }
      k.wet.dry(dt); k.wet.stand(k.sat ? SURF - 0.35 : y, SURF, k.sat ? 0.35 : SURF - y, 0.95); sphere.center.set(at.x, SURF + 0.2, at.z); root.visible = view.intersectsSphere(sphere); if (k.ring) k.ring.visible = root.visible; if (!root.visible) continue;
      const says = (w?.talking ?? 0) > 0, l = w?.mouthOpen ?? 0, u = w?.vowel?.() ?? 0.4, S = k.live; S.open[0] = l * 0.95; S.loud[0] = l; S.round[0] = l * u * 0.8; S.wide[0] = l * (1 - u) * 0.7; S.teeth[0] = l * (1 - u) * 0.35; if (says !== k.says) { k.says = says; n.say(says ? S : null, () => 0); }
      n.listen = mine && !says; n.look = mine ? me : this.on ? this.toy : me; n.update(dt, cam, h); if ((this.n + i * 3) % (T.tier === "pc" ? (far < 14 ? 2 : 8) : far < 14 ? 6 : 24) === 0) n.shadow(T.renderer);
    }
    const B = RINGS.body.value[3]; if (this.inIt) { const p = T.hero.root.position; if (this.swam) a.copy(p); else T.hero.root.localToWorld(a.copy(this.who.puppet.hip)); B.set(a.x, a.z, this.swam ? 0.28 : 0.165, 0.14 + 0.25 * this.go); RINGS.tall.value.w = this.swam ? SURF : p.y + T.hero.height; } else B.set(0, 0, 0, 0);
    this.drops.update(cam, h);
  }
  private again = 0;
  dispose() {
    if (this.basin) { const i = POOLS.indexOf(this.basin); if (i >= 0) POOLS.splice(i, 1); }
    this.gone = true; if (POOL_VIEW.frame === this.eye) { delete POOL_VIEW.frame; delete POOL_VIEW.ball; } this.leave(); for (const k of this.kids.values()) { k.wet.dispose(); k.n.dispose(); k.ring?.geometry.dispose(); (k.ring?.material as THREE.Material | undefined)?.dispose(); } this.kids.clear(); this.drops.dispose(); for (const o of [this.ball, this.mark]) { o?.geometry.dispose(); (o?.material as THREE.Material | undefined)?.dispose(); } this.group.removeFromParent(); }
}
/** the game's height of the ball at each one's hands (mode.ts) and of the learner */
const HANDS: Record<PoolKid, number> = { vale: 0.58, diego: 0.70, santi: 0.64 }, GAME_TALL = 1.75, NONE = { paddle: 0, reach: 0, surprise: 0, laugh: 0 };
