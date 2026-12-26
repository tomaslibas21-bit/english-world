// The town's dogs and cats. A dog on its lead beside somebody who takes a walk, one asleep on its side, one rolled up in the shade that looks up when
// somebody comes, one that has the beach to itself: it trots about, sniffs, and now and then comes to see who you are. Cats lie on walls, sit, wash,
// and keep an eye on you; one on the ground makes off when somebody runs at it.
import * as THREE from "three";
import type { One } from "../folk";
import { looseMaterial } from "../materials";
import type { LifeKit, Now } from "./part";
import { CAT, CATS, DOG, DOGS, herd } from "./kinds";
import { drift, near, pose, ss, still, turnTo, type Pose } from "./legs";
import { Voice, Walker, Yard, chance, type Habit } from "./yard";
import type { Beast, Kind } from "./zoo";

/** What each number of a pose is on its way to, and how fast it gets there. */
type Aim = Partial<Record<"sit" | "down" | "side" | "curl" | "sniff" | "tail" | "wag" | "pant" | "lick" | "stretch", number>>;
class Pet {
  p: Pose = still(); aim: Aim = {}; walk: Walker; mood = ""; left = 0; /** has had enough of you for so long (s) */ tired = 0; tx = 0; tz = 0; look = 0; dice: () => number; constructor(readonly b: Beast, Y: Yard, seed: number, wide: number) { this.walk = new Walker(b, Y, wide); this.dice = chance(seed); this.p.t = this.dice() * 60; }
  now(mood: string, sec: number, aim: Aim) { this.mood = mood; this.left = sec * (0.7 + this.dice() * 0.6); this.aim = aim; }
  /** eases into what it is about to do; its head turns to you (or to x, z), or wanders */
  ease(n: Now, watch: number) {
    const p = this.p, b = this.b, k = n.dt; p.t += k; for (const q of ["sit", "down", "side", "curl"] as const) p[q] = near(p[q], this.aim[q] ?? 0, k, 2.6); for (const q of ["sniff", "tail", "wag", "pant", "lick", "stretch"] as const) p[q] = near(p[q], this.aim[q] ?? (q === "tail" ? 0.5 : 0), k, 4); p.v = this.walk.v; p.way = this.walk.way; p.bend = this.walk.bend;
    const dx = n.me.x - b.x, dz = n.me.z - b.z, d = Math.hypot(dx, dz), a = turnTo(b.h, Math.atan2(dx, dz)), see = watch * ss(5.5, 3, d) * ss(2.4, 1.7, Math.abs(a)); this.look = near(this.look, see, k, 3); const T = p.t; p.yaw = near(p.yaw, Math.max(-1.25, Math.min(1.25, a)) * this.look + (1 - this.look) * 0.55 * drift(T * 0.32, 1), k, 5); const up = Math.atan2(1.45 - b.y - 0.4 * b.size, Math.max(0.6, d)); p.nod = near(p.nod, up * 0.7 * this.look + (1 - this.look) * 0.10 * drift(T * 0.4, 3), k, 5); return d; }
}

export function dogs(K: LifeKit, Y: Yard, zoo: Record<string, Kind>, group: THREE.Group): Habit {
  const pc = K.tier === "pc", H = herd(zoo, "dog", K.tier, K.field, pc ? 9 : 8), all: Pet[] = [], put = (x: number, z: number, h: number, coat: number, size: number, seed: number) => { const r = chance(seed), [X, Z] = Y.free(x, z, 0.3, r), b = H.add({ x: X, z: Z, y: Y.floor(X, Z), h, size, tint: [...DOGS[coat], seed], soft: [0.75, 1.0, 0.46] }), q = new Pet(b, Y, seed, 0.2); all.push(q); return q; };
  // ---- at rest: asleep in the kiosk's shade, on its belly at the taxi stand (rolled up, its head went into the ground); they lift their heads when one comes up to them
  const naps = [{ q: put(36.6, -34.7, 0.7, 3, 0.95, 5), as: "side" as const, x: 0, z: 0 }, { q: put(119.2, -0.4, -2.95, 1, 1.02, 7), as: "down" as const, x: 0, z: 0 }]; if (pc) naps.push({ q: put(-51.2, 45.6, 2.6, 2, 0.86, 9), as: "side", x: 0, z: 0 }); for (const { q, as } of naps) { q.now("nap", 30, { [as]: 1, tail: 0.2 }); q.p[as] = 1; q.b.soft = [1.15, 1.1, 0.62]; /* (a body on the ground: more shade under it than under four legs) */ }
  // ---- the one of the beach
  const free = put(20, -63.6, 1.2, 0, 1, 3), LAND: [number, number, number, number] = [-14, 48, -70.2, -61.4]; free.now("go", 6, {}); [free.tx, free.tz] = [26, -63];
  // ---- the one on the lead: with somebody who walks along the promenade
  const led = put(0, -61.8, 1.57, 2, 0.82, 11); led.b.seen = false; led.now("go", 9, {}); let who: One | null = null, lost = 0; const lead = new Lead(K); group.add(lead.mesh); const voice = new Voice(9);
  // Two passers-by and room for a visitor and one walking off. Reuse the same leads
  // and bones when they go. A lost dog has no hand at the other end of its lead.
  const theirs = Array.from({ length: 4 }, (_, i) => {
    const hold = new Lead(K); hold.mesh.visible = false; group.add(hold.mesh);
    return { hold, visitor: false, seed: 31 + i * 6, q: null as Pet | null, at: null as { x: number; z: number } | null };
  });
  const follow = (n: Now) => {
    const L = K.leads?.() ?? [], dt = Math.max(1e-3, n.dt);
    for (const [i, slot] of theirs.entries()) {
      const l = L[i], { hold, seed } = slot;
      hold.mesh.visible = false; // draw only when the dog itself passes the frustum test
      if (!l) {
        if (slot.q) slot.q.b.seen = false;
        slot.at = null; hold.hold(null); continue;
      }
      slot.visitor = !!l.visitor;
      const q = slot.q ??= put(l.at.x, l.at.z, l.heading, l.coat % DOGS.length, l.size, seed);
      const b = q.b, w = q.walk;
      if (slot.at !== l.at) {
        slot.at = l.at; b.seen = true; b.tint = [...DOGS[l.coat % DOGS.length], seed]; b.size = l.size;
        b.x = l.at.x; b.z = l.at.z; b.y = Y.floor(b.x, b.z); b.h = l.heading;
        w.v = w.bend = w.way = q.look = 0; q.p = still(); q.p.sit = l.sit;
      }
      const dx = l.at.x - b.x, dz = l.at.z - b.z;
      if (Math.hypot(dx, dz) > 2) { b.x = l.at.x; b.z = l.at.z; w.v = 0; }
      else {
        const k = 1 - Math.exp(-dt * 12), go = Math.hypot(dx, dz) * k;
        b.x += dx * k; b.z += dz * k; w.way += go; w.v = near(w.v, go / dt, dt, 8);
      }
      const h = turnTo(b.h, l.heading) * Math.min(1, dt * 8);
      b.h += h; w.bend = near(w.bend, Math.max(-2.8, Math.min(2.8, h / dt)), dt, 6);
      b.y = near(b.y, Y.floor(b.x, b.z, b.y), dt, 14);
      q.aim = l.sit > 0.5 && w.v < 0.15 ? { sit: 1, tail: 0.4, wag: 0.3, pant: 1 } : l.sniff ? { sniff: 1, tail: 0.6 } : { tail: 0.72, wag: 0.12 };
      q.ease(n, 0.4); hold.hold(l.o);
    }
  };
  return { herd: H, voice, floor: (b) => Y.floor(b.x, b.z, b.y),
    live(n) {
      const dt = n.dt; for (const { q, as } of naps) { const d = q.ease(n, q.mood === "nap" ? 0 : 1); q.walk.halt(dt); q.left -= dt; if (q.mood === "nap" && ((d < 2.1 && n.speed > 0.3) || q.left < 0)) { const you = d < 4; q.now("up", you ? 5 : 3, { down: 1, tail: 0.25, wag: you ? 0.5 : 0 }); } else if (q.mood === "up" && q.left < 0) { if (d < 2.6) q.left = 2; else q.now("nap", 40, { [as]: 1, tail: 0.2 }); } }
      roam(free, n); follow(n); if (!who || !K.folk()) { lost -= dt; if (lost < 0) { lost = 1; const F = K.folk(); who = F?.people.find((o) => o.s.way && !K.leads?.().some((l) => l.o === o) && o.s.way.some(([, z]) => z < -59.5) && o.v > 0.4) ?? null; if (who) { led.b.x = who.x + 0.6; led.b.z = who.z; led.b.seen = true; } } }
      if (who) {
        // (half a metre beside and a little ahead; far behind it runs, close by it falls into a walk)
        const h = who.rot, s = 0.62, a = 0.42, x = who.x + Math.sin(h) * a - Math.cos(h) * s * -1, z = who.z + Math.cos(h) * a + Math.sin(h) * s * -1, d = Math.hypot(x - led.b.x, z - led.b.z); led.ease(n, 0.4); led.left -= dt; if (d > 6) { led.b.x = x; led.b.z = z; } const sniffs = led.mood === "sniff"; if (sniffs && (led.left < 0 || d > 1.15)) led.now("go", 9, { tail: 0.72, wag: 0.12 }); else if (!sniffs && led.left < 0 && who.v > 0.3) led.now("sniff", 1.1, { sniff: 1, tail: 0.6 });
        if (who.v < 0.15 && d < 0.8) { led.walk.halt(dt); led.aim = { sit: 1, tail: 0.4, wag: 0.3, pant: 1 }; } else { if (led.aim.sit) led.aim = { tail: 0.72, wag: 0.12 }; if (sniffs) led.walk.halt(dt); else led.walk.to(x + Math.sin(h) * 0.6, z + Math.cos(h) * 0.6, Math.min(3, who.v * 0.6 + d * 1.6), dt, 0.45); } lead.hold(who); } else lead.mesh.visible = false;
    },
    pose(b, n) { const q = all.find((o) => o.b === b)!; pose(b, q.p, DOG); if (q === led) lead.draw(b, n); else {
      const slot = theirs.find(t => t.q === q);
      // The wild dogs grow extra layers of fur near the lens. A visitor
      // shares a 20,000 triangle budget with its owner.
      if (pc && slot?.visitor && b.lod === 0) b.lod = 1;
      slot?.hold.draw(b, n);
    } } };
  function roam(q: Pet, n: Now) {
    const dt = n.dt, b = q.b, d = q.ease(n, q.mood === "greet" || q.mood === "wait" ? 1 : 0.35); q.left -= dt; const next = () => { const r = q.dice(); if (r < 0.18) q.now("rest", 7, { sit: 1, pant: 1, tail: 0.35, wag: 0.15 }); else if (r < 0.26) q.now("lie", 16, { down: 1, pant: 0.8, tail: 0.3 }); else if (r < 0.42) q.now("sniff", 2.4, { sniff: 1, tail: 0.65 }); else { q.now("go", 12, { tail: 0.7, wag: 0.08 }); for (let i = 0; i < 12; i++) { q.tx = LAND[0] + q.dice() * (LAND[1] - LAND[0]); q.tz = q.dice() < 0.55 ? LAND[3] - q.dice() * 3.5 : LAND[2] + q.dice() * 2.6; q.tx = b.x + Math.max(-13, Math.min(13, q.tx - b.x)); if (Y.room(q.tx, q.tz, Y.floor(q.tx, q.tz)) > 0.4) break; } } };
    // (it has seen you: up to you, a look, a wag; after a while it has enough and stays away for a bit)
    if (d < 5 && d > 0.5 && q.mood !== "greet" && q.mood !== "wait" && q.tired <= 0 && n.speed < 3.5 && Math.abs(b.z - n.me.z) < 5) { q.now("greet", 6, { tail: 0.85, wag: 0.9 }); if (q.dice() < 0.5) voice.say("dog", b.x, b.z, -19, n.t); } q.tired -= dt;
    if (q.mood === "greet") { const a = Math.atan2(b.x - n.me.x, b.z - n.me.z), X = n.me.x + Math.sin(a) * 1.25, Z = n.me.z + Math.cos(a) * 1.25; if (q.walk.to(X, Z, 2.0, dt, 0.2) || d < 1.4) q.now("wait", 7, q.dice() < 0.6 ? { sit: 1, tail: 0.4, wag: 1, pant: 1 } : { tail: 0.85, wag: 1, pant: 0.7 }); else if (q.left < 0) { q.tired = 15; next(); } return; }
    if (q.mood === "wait") { q.walk.halt(dt); const a = turnTo(b.h, Math.atan2(n.me.x - b.x, n.me.z - b.z)); if (Math.abs(a) > 0.5 && !q.aim.sit) b.h += Math.sign(a) * dt * 1.6; if (d > 2.6 && q.left > 0) q.now("greet", 5, { tail: 0.85, wag: 0.8 }); else if (q.left < 0) { q.tired = 26; next(); } return; }
    if (q.mood === "go") { if (q.walk.to(q.tx, q.tz, 1.5, dt, 0.4) || q.left < 0 || q.walk.stuck > 1.2) { q.walk.stuck = 0; next(); } } else { q.walk.halt(dt); if (q.left < 0) next(); }
  }
}

/** The lead: from the walker's hand to the dog's collar, hanging a little. */
class Lead {
  readonly mesh: THREE.Mesh; private pos: THREE.BufferAttribute; private hand = new THREE.Vector3(); private who: One | null = null; private v = new THREE.Vector3(); private side = new THREE.Vector3(); collar: THREE.Mesh;
  constructor(K: LifeKit) { const n = 13, g = new THREE.BufferGeometry(), I: number[] = []; this.pos = new THREE.BufferAttribute(new Float32Array(n * 9), 3); this.pos.setUsage(THREE.DynamicDrawUsage); g.setAttribute("position", this.pos); for (let i = 0; i < n - 1; i++) for (let k = 0; k < 3; k++) { const a = i * 3 + k, b = i * 3 + ((k + 1) % 3); I.push(a, b, a + 3, b, b + 3, a + 3); } g.setIndex(I); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 9).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); this.mesh = new THREE.Mesh(g, looseMaterial({ tier: K.tier }, { color: "#a3342b", roughness: 0.7, side: THREE.DoubleSide, envMapIntensity: 0.8 }, undefined, "lead")); this.mesh.frustumCulled = false; this.mesh.name = "lead"; this.collar = new THREE.Mesh(new THREE.TorusGeometry(0.066, 0.0085, 6, 20).scale(0.9, 1.05, 1.6), this.mesh.material); this.collar.name = "collar"; this.mesh.add(this.collar); this.collar.matrixAutoUpdate = false; }
  hold(o: One | null) { this.who = o; }
  draw(b: Beast, n: Now) {
    const o = this.who; if (!o) return; this.mesh.visible = true; const J = b.K.J, i = b.bone("neck"), k = 0.42, h = b.bone("head"), P = this.v.lerpVectors(b.P[i], b.P[h], k), c = Math.cos(b.h) * b.size, s = Math.sin(b.h) * b.size; void J; const m = this.collar.matrix; m.makeRotationFromQuaternion(b.G[i]).multiply(T.makeRotationX(-0.92)).setPosition(P); T.set(c, 0, s, b.x, 0, b.size, 0, b.y, -s, 0, c, b.z, 0, 0, 0, 1); m.premultiply(T); this.collar.matrixWorldNeedsUpdate = true;
    const E = U.setFromMatrixPosition(m); E.y += 0.035; const left = o.bones[9], right = o.bones[17]; left.getWorldPosition(this.hand); right.getWorldPosition(X); if (X.distanceToSquared(E) < this.hand.distanceToSquared(E)) this.hand.copy(X); this.hand.y -= 0.07; const L = this.hand.distanceTo(E), sag = Math.max(0.03, 1.25 - L) * 0.42, A = this.pos.array as Float32Array, N = 13; this.side.set(E.z - this.hand.z, 0, this.hand.x - E.x).normalize(); const r = 0.0048; for (let j = 0; j < N; j++) { const t = j / (N - 1), x = this.hand.x + (E.x - this.hand.x) * t, y = this.hand.y + (E.y - this.hand.y) * t - Math.sin(t * Math.PI) * sag + Math.sin(n.t * 6 + t * 7) * 0.006, z = this.hand.z + (E.z - this.hand.z) * t; for (let q = 0; q < 3; q++) { const a = q * 2.0944; A[(j * 3 + q) * 3] = x + this.side.x * Math.cos(a) * r; A[(j * 3 + q) * 3 + 1] = y + Math.sin(a) * r; A[(j * 3 + q) * 3 + 2] = z + this.side.z * Math.cos(a) * r; } } this.pos.needsUpdate = true; }
}
const T = new THREE.Matrix4(), U = new THREE.Vector3(), X = new THREE.Vector3();

export function cats(K: LifeKit, Y: Yard, zoo: Record<string, Kind>): Habit {
  const pc = K.tier === "pc", H = herd(zoo, "cat", K.tier, K.field, 5), all: (Pet & { on: "wall" | "ground"; y: number; a: number; b2: number })[] = [], put = (on: "wall" | "ground", x: number, z: number, y: number, h: number, coat: number, seed: number, a = 0, b2 = 0) => { const b = H.add({ x, z, y, h, size: 0.97 + (seed % 5) * 0.025, tint: [...CATS[coat], seed], soft: [0.85, 0.52, 0.24] }); if (on === "ground") { [b.x, b.z] = Y.free(x, z, 0.16, chance(seed)); b.y = Y.floor(b.x, b.z); } all.push(Object.assign(new Pet(b, Y, seed, 0.12), { on, y: b.y, a, b2 })); };
  const WALL = 0.532; put("wall", -4.6, -66.3, WALL, 0.25, 0, 21); put("wall", 27, -66.3, WALL, 1.57, 1, 22, 18, 33.5); put("ground", -49.4, -0.4, 0.15, 0.4, 2, 23); if (pc) { put("ground", -56.6, -47.2, 0.15, 2.8, 1, 24); put("ground", 41.6, -20.9, 0.15, -1.2, 3, 25); }
  const idle = (q: Pet) => { const r = q.dice(); if (r < 0.32) q.now("loaf", 18, { down: 1, tail: 0.3, wag: 0.5 }); else if (r < 0.5) q.now("sit", 12, { sit: 1, wag: 0.6 }); else if (r < 0.66) q.now("wash", 6, { sit: 1, lick: 1, wag: 0.2 }); else if (r < 0.86) q.now("sleep", 26, { curl: 1 }); else q.now("stand", 3, { tail: 0.85, wag: 0.6, stretch: 1 }); }; for (const q of all) { idle(q); q.p[q.aim.curl ? "curl" : q.aim.down ? "down" : "sit"] = 1; q.left *= q.dice(); } const voice = new Voice(24);
  return { herd: H, voice, floor: (b) => (b.y > 0.4 ? b.y : Y.floor(b.x, b.z, b.y)),
    live(n) {
      for (const q of all) {
        const b = q.b, dt = n.dt, d = q.ease(n, q.mood === "sleep" ? 0 : 1); q.left -= dt;
        // (somebody comes close: awake, eyes on them; somebody who runs up: off, along the wall or away)
        if (d < 2.4 && n.speed < 2 && n.speed > 0.2) voice.say("cat", b.x, b.z, -24, n.t); if (d < 2.4 && (q.mood === "sleep" || q.mood === "wash")) q.now("sit", 8, { [q.on === "wall" ? "down" : "sit"]: 1, wag: 0.9, tail: 0.3 }); if (d < (n.speed > 3 ? 2.6 : 0.85) && q.mood !== "flee" && q.mood !== "go") { if (q.on === "ground") { const a = Math.atan2(b.x - n.me.x, b.z - n.me.z); q.now("flee", 3, { tail: 0.55 }); let best = -1; for (let i = -3; i <= 3; i++) { const g = a + i * 0.35, X = b.x + Math.sin(g) * 4.5, Z = b.z + Math.cos(g) * 4.5, f = Math.min(Y.room(X, Z, b.y), 1.5) - Math.abs(i) * 0.12; if (f > best) { best = f; q.tx = X; q.tz = Z; } } } else if (q.b2 > q.a) { q.now("go", 5, { tail: 0.6 }); q.tx = b.x < n.me.x ? Math.max(q.a, b.x - 5) : Math.min(q.b2, b.x + 5); q.tz = b.z; } }
        if (q.mood === "flee" || q.mood === "go") { const v = q.mood === "flee" ? 3.2 : d < 2 ? 1.9 : 0.62; if (q.on === "wall") { const w = q.walk, s = Math.sign(q.tx - b.x) || 1, far = Math.abs(q.tx - b.x); w.v = near(w.v, far < 0.1 ? 0 : v * Math.min(1, far * 2 + 0.15), dt, 5); const h = turnTo(b.h, (s * Math.PI) / 2); b.h += h * Math.min(1, dt * 5); if (Math.abs(h) < 0.7) { b.x += s * w.v * dt; w.way += w.v * dt; } b.z = near(b.z, -66.3, dt, 4); if (far < 0.1 || q.left < 0) { w.v = 0; idle(q); } } else if (q.walk.to(q.tx, q.tz, v, dt, 0.3) || q.left < 0 || q.walk.stuck > 0.8) { q.walk.stuck = 0; q.now("sit", 9, { sit: 1, wag: 0.8 }); } continue; }
        q.walk.halt(dt); if (q.left < 0) { if (q.b2 > q.a && q.dice() < 0.55) { q.now("go", 14, { tail: 0.72, wag: 0.4 }); q.tx = q.a + q.dice() * (q.b2 - q.a); } else idle(q); } }
    },
    pose(b) { pose(b, all.find((o) => o.b === b)!.p, CAT); } };
}
