// The barista's shift in Café La Ceiba: the learner behind the counter at a wooden tray, pouring and serving with their own
// hands, the guests before it, Mariana at the side. The game (barista/mode.ts) says who comes, what is chosen and when it is
// handed over; here it is only shown. What stands on the counter: barista-things.ts.
import * as THREE from "three";
import { BARISTA_CONVERSATION, BARISTA_MENU, BARISTA_ORDERS, priceText } from "../../../content/barista";
import type { BaristaView } from "../../barista/mode";
import { baristaMenu } from "../../barista/menu";
import { getSituation } from "../../../content/situations/catalog";
import { makeNpc } from "../cast";
import { clamp, near, ss, V3, type V } from "../cars/puppet";
import { breath, warm } from "../rooms/room";
import { CUPS, Drink, SIZE, baristaThings, round, trayGrip, trayPush, type Kind } from "./barista-things";
import { Actor3, Me, walkOf } from "./figure";
import { HandAt, pose, type Handle, type Pose } from "./hands";
import { BAR } from "./marks";
import { Things } from "./things";
import { contact, Steam } from "./small";
import { under as below } from "../touch";
import type { Frame, Lens, Scene, Stage } from "./types";

const MIA = BARISTA_CONVERSATION.npc, id4 = new THREE.Quaternion(), va = V3(), vb = V3(), Z = V3(0, 0, 1);
const { top: TOP, tray: TRAY, cup: CUP_IN, plate: PLATE_IN, me: ME, push: PUSH, seat: SEAT } = BAR;

/** One order on its tray. */
class Order {
  readonly root = new THREE.Group(); readonly tray: THREE.Object3D; private vessel = new THREE.Group(); readonly drink: Drink; kind: Kind = "cup"; size = 1; private body: THREE.Object3D | null = null; private lid: THREE.Object3D | null = null; readonly ice: THREE.Object3D[] = []; readonly food = new Map<string, THREE.Object3D>(); private saucer: THREE.Object3D; private spoon: THREE.Object3D; private plate: THREE.Object3D; readonly bag: THREE.Object3D; cupOn = false; readonly steam: Steam; hot = 0; private shade: THREE.Object3D;
  constructor(private T: ReturnType<typeof baristaThings>, tier: Stage["tier"], time: { value: number }) {
    this.tray = T.tray.clone(); this.saucer = T.saucer.clone(); this.spoon = T.spoon.clone(); this.plate = T.plate.clone(); this.bag = T.bag.clone(); this.saucer.position.copy(CUP_IN); this.spoon.position.copy(CUP_IN); this.plate.position.copy(PLATE_IN); this.bag.position.copy(PLATE_IN); this.plate.visible = this.bag.visible = false; this.root.add(this.tray, this.saucer, this.spoon, this.plate, this.bag, this.vessel); this.drink = new Drink(tier); this.vessel.position.copy(CUP_IN); this.vessel.visible = false; this.vessel.add(this.drink.group); this.steam = new Steam(time, 0.045, 0.16); this.vessel.add(this.steam.group); this.shade = below(0.45, 0.285, 0.055, false); this.shade.position.y = 0.0015; this.root.add(this.shade); const under = (o: THREE.Object3D, w: number, y: number, reach: number) => { const c = below(w, w, reach); c.position.y = y; o.add(c); }; under(this.saucer, 0.145, 0.0011, 0.045); under(this.plate, 0.145, 0.0011, 0.045); under(this.vessel, 0.055, 0.0012, 0.026); under(this.bag, 0.12, 0.0011, 0.05);
  }
  get cup(): THREE.Object3D { return this.vessel; }
  /** The cup's own shape changes. */
  set(kind: Kind, size: number) { if (this.body && this.kind === kind) { this.size = size; this.vessel.scale.setScalar(size); return; } if (this.body) this.vessel.remove(this.body); this.kind = kind; this.size = size; this.body = this.T.cup[kind].clone(); this.vessel.add(this.body); this.vessel.scale.setScalar(size); this.drink.set(kind, this.drink.level); this.rest(); this.cap(false); this.place(); }
  /** What belongs under the cup. */
  rest() { const here = this.kind === "cup" || this.kind === "clay" || this.kind === "glass"; this.saucer.visible = here; this.spoon.visible = here; }
  get stand() { return (this.saucer.visible ? 0.0065 : 0) + CUP_IN.y; }
  place() { this.vessel.position.set(CUP_IN.x, this.stand, CUP_IN.z); this.vessel.quaternion.identity(); }
  show(on: boolean) { this.cupOn = on; this.vessel.visible = on; }
  cap(on: boolean) { if (this.lid) { this.vessel.remove(this.lid); this.lid = null; } if (on && (this.kind === "paper" || this.kind === "clear")) { this.lid = (this.kind === "paper" ? this.T.lid : this.T.dome).clone(); this.lid.position.y = CUPS[this.kind].h; this.vessel.add(this.lid); } }
  get capped() { return !!this.lid; }
  cubes(n: number) { while (this.ice.length > n) this.vessel.remove(this.ice.pop()!); while (this.ice.length < n) { const c = this.T.cube.clone(), i = this.ice.length; c.rotation.set(i * 1.3, i * 2.1, i * 0.7); c.userData = { a: i * 2.4, r: i ? 0.012 : 0.003, y: i }; this.ice.push(c); this.vessel.add(c); } this.float(); }
  float() { const C = CUPS[this.kind], y = Math.max(0.02 + 0.0, C.wall + (C.full - C.wall) * this.drink.level); for (const c of this.ice) { const { a, r, y: i } = c.userData as { a: number; r: number; y: number }; c.position.set(Math.cos(a) * r, y + 0.004 - (i % 3) * 0.004, Math.sin(a) * r); } }
  eat(id: string, on: boolean) { const o = this.food.get(id); if (!on) { if (o) { this.root.remove(o); this.food.delete(id); } } else if (!o) { const f = this.T.food[id].clone(), c = contact(0.15, 0.15, 0.7); c.position.y = 0.0006; f.add(c); this.food.set(id, f); this.root.add(f); } this.plate.visible = this.food.size > 0 && !this.bag.visible; let i = 0; const n = this.food.size; for (const f of this.food.values()) { const a = i * 2.2; f.position.copy(PLATE_IN).add(va.set(n > 1 ? Math.cos(a) * 0.036 : 0, 0.0075 + (n > 1 ? i * 0.012 : 0), n > 1 ? Math.sin(a) * 0.036 : 0)); f.scale.setScalar(n > 1 ? 0.92 : 1); i++; } }
  /** The pastries go into the bag. */
  pack() { if (!this.food.size) return; for (const f of this.food.values()) f.visible = false; this.plate.visible = false; this.bag.visible = true; }
  /** The whole order lifted off the counter. */
  get lifted() { return !this.shade.visible; } set lifted(v: boolean) { this.shade.visible = !v; }
  tick(dt: number, cam: THREE.Camera) { const warmOne = this.cupOn && this.drink.level > 0.5 && (this.kind === "cup" || this.kind === "clay" || this.kind === "paper") && !this.lid; this.hot = near(this.hot, warmOne ? 1 : 0, dt, 1.5); this.steam.group.position.y = CUPS[this.kind].full; this.steam.update(cam, this.hot * 0.8); }
  dispose() { this.drink.dispose(); this.steam.dispose(); this.root.removeFromParent(); }
}

interface Guest { id: string; a: Actor3 | null; /** the ways of the game's figure they have been told of */ told: Set<THREE.Vector3>; here: boolean; gone: boolean; order: Order | null; L: HandAt | null; R: HandAt | null; lift: number; to: boolean; warm?: number; asks?: Order }

export function baristaScene(S: Stage): Scene<BaristaView> {
  const { r, tier, room, hero, cast } = S, pc = tier === "pc", root = new THREE.Group(); root.name = "real-barista"; root.visible = false;
  const cafe = getSituation(BARISTA_CONVERSATION.situation), menu = cafe ? baristaMenu(cafe) : null, words = Object.fromEntries(BARISTA_MENU.milk.map((id) => [id, (menu?.milk.find((c) => c.id === id)?.en ?? id).replace(/^(leche )?(de )?/i, "")]));
  const T = new Things(r, room, [0.36, 0.33, 0.285], ["gloss", "clay", "linen", "painted", "oak", "steel", "brass", "lacquer", "pic", "plain"]), B = baristaThings(T, { milk: words }), me = new Me(hero), L = new HandAt(me, 0), R = new HandAt(me, 1), own = new Set([MIA]);
  const put = (o: THREE.Object3D, x: number, z: number, rot = 0, y = TOP) => { o.position.set(x, y, z); o.rotation.set(0, rot, 0); root.add(o); return o; }, dark = (x: number, z: number, w: number, d: number, round = true, reach = 0.05) => { const c = below(w, d, reach, round); c.position.set(x, TOP + 0.0012, z); root.add(c); };
  for (const t of Object.values(B.tools)) { put(t.o, ...t.at); dark(t.at[0], t.at[1], 0.115, 0.115); } put(B.bucket, -2.46, -3.62); dark(-2.46, -3.62, 0.13, 0.13); put(B.board, -0.86, -3.0); dark(-0.86, -3.0, 0.52, 0.24, false, 0.045); put(B.slab, -1.62, -3.215, 0, 1.08); put(B.stacks, 0, 0); for (const [x, z] of [[-0.42, -3.42], [-0.30, -3.40], [-0.36, -3.56], [-0.50, -3.56]]) dark(x, z, 0.075, 0.075); put(B.till, -2.14, -3.02, 0.35); { const c = below(0.15, 0.075, 0.035, false); c.position.set(-2.14, TOP + 0.0012, -3.02); c.rotation.y = 0.35; root.add(c); } B.scoop.visible = B.tongs.visible = false; root.add(B.scoop, B.tongs); const SCOOP = V3(-2.46, TOP + 0.128, -3.62), TONGS = V3(-1.98, TOP + 0.024, -3.20); B.scoop.position.copy(SCOOP); B.scoop.visible = true; B.scoop.rotation.set(0.35, 0.5, 0); B.tongs.position.copy(TONGS); B.tongs.visible = true; B.tongs.rotation.set(0, 0.3, 0);
  const homes = new Map<THREE.Object3D, { p: V; q: THREE.Quaternion }>(); for (const o of [...Object.values(B.tools).map((t) => t.o), B.scoop, B.tongs]) homes.set(o, { p: o.position.clone(), q: o.quaternion.clone() });
  // ---- the stream: from a spout into the cup
  const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.0026, 1, 10, 1, true).translate(0, -0.5, 0), (B.show, new THREE.MeshStandardMaterial({ roughness: 0.15 }))); stream.name = "pour"; stream.visible = false; root.add(stream);
  // ---- the machine at the end of the counter runs: coffee into two cups, steam
  const puffs = [-4.37, -4.03].map((x, i) => { const c = B.cup.cup.clone(); c.scale.setScalar(0.82); put(c, x, -3.45, i * 2, 1.08 + 0.127); const s = new Steam(S.time, 0.07, 0.26); s.group.position.set(x, 1.08 + 0.18, -3.45); root.add(s.group); return s; }), runs = [-4.383, -4.357, -4.043, -4.017].map((x) => { const m = new THREE.Mesh(stream.geometry, new THREE.MeshStandardMaterial({ color: "#2a120a", roughness: 0.2 })); m.scale.set(0.42, 0.055, 0.42); m.position.set(x, 1.08 + 0.188, -3.455); root.add(m); return m; });
  // ---- whoever comes: made one after the other, the first before the first picture
  const guests = new Map<string, Guest>(), walk = walkOf(hero), made = new Map<string, Actor3>(); let gone = false, first!: () => void; const ready = new Promise<void>((ok) => { first = ok; });
  // (never more of them at once than are seen: whoever is served now and the next one; those who have gone are let go)
  let chain: Promise<void> = warm(r, pc, root, room.scene, new THREE.PerspectiveCamera()).catch(() => undefined); const asked = new Set<string>(), want = (k: number) => { const o = BARISTA_ORDERS[k]; if (!o || asked.has(o.npc)) return; asked.add(o.npc); chain = chain.then(async () => { if (gone || !asked.has(o.npc)) return; const n = await makeNpc(r, tier, o.npc, room.field ?? undefined); if (gone) { n.dispose(); return; } n.root.visible = false; n.work = null; room.scene.add(n.root); await breath(); await warm(r, pc, n.root, room.scene, new THREE.PerspectiveCamera()); made.set(o.npc, new Actor3(n, walk, r)); }).catch((e) => console.warn("the café's guests", e)); };
  const letGo = (id: string) => { const a = made.get(id); if (a) { made.delete(id); a.dispose(); } asked.delete(id); }; want(0); void chain.then(first); want(1);
  room.scene.add(root);
  // ---- the learner's work
  let order: Order | null = null, index = -1, was: BaristaView["step"] | "" = "", shown = { size: "", drink: "", milk: "", ice: false, food: new Set<string>(), dine: "" }, slide = 0, pushing = false, release = 1, sway = 0, eyesOn: V | null = null; const old: Order[] = [];
  const cupHand: Handle = round(0, 0.05, 0.05), handleOf = (o: Order, s: 0 | 1): Handle => { const C = CUPS[o.kind]; return round(s, C.hold[0], C.hold[1]); };
  const trayPose = (h: HandAt, far = false, o = order): Pose => far ? h.poseOn(o!.tray, trayGrip(h.s), 0, V3(h.s ? 0.6 : -0.6, -0.9, 0.35)) : h.poseOn(o!.tray, trayPush(h.s), 0, V3(h.s ? -0.7 : 0.7, -0.8, -0.4)), bench = (h: HandAt): Pose => ({ at: V3(ME.x + (h.s ? -0.20 : 0.17), TOP + 0.014, -3.615), up: V3(h.s ? 0.93 : -0.93, 0, 0.36).normalize(), palm: V3(0, -1, 0), grip: me.flat(h.s), elbow: V3(h.s ? -0.8 : 0.8, -0.5, -0.5) });
  const rest = (h: HandAt) => () => (order && release < 0.5 && pushing ? trayPose(h) : bench(h)); L.idle = rest(L); R.idle = rest(R);
  // (one thing after the other: the next begins when the cup is free again, while the hand still puts its jug back)
  let jobs: (() => void)[] = [], doing = false; const job = (f: () => void) => { jobs.push(f); }, next = () => { doing = false; }, begin = () => { if (!doing && jobs.length) { doing = true; jobs.shift()!(); } }, flush = () => { L.finish(); R.finish(); while (jobs.length) { jobs.shift()!(); L.finish(); R.finish(); } doing = false; }, busy = () => doing || jobs.length > 0;
  const hurry = () => { L.speed = R.speed = 1 + Math.min(1.4, jobs.length * 0.4); };
  /** a tool taken, tipped over the cup and put back; `u` runs from 0 to 1 while it pours */
  const pour = (key: string, during: (u: number) => void, sec = 0.62) => {
    const t = B.tools[key], home = homes.get(t.o)!, q = new THREE.Quaternion(), over = (tip: number) => { q.setFromAxisAngle(Z, -tip); const c = order!.cup, C = CUPS[order!.kind], top = c.getWorldPosition(V3()); top.y += C.h * order!.size + 0.055 + 0.02 * (1 - tip); top.x -= 0.012; return R.poseFor(t.o, t.h, top.sub(t.spout.clone().applyQuaternion(q)), q, V3(-0.8, -0.45, -0.35)); }, full = 0.98;
    R.do({ d: 0.34, to: () => R.poseOn(t.o, t.h, 0.0, V3(-0.7, -0.7, -0.3)), lift: 0.05, done: () => { R.held = t; } }, { d: 0.40, to: () => over(0.35), lift: 0.09 }, { d: 0.16, to: () => over(full) },
      { d: sec, to: () => over(full + 0.12), during: (u) => { during(u); const a = t.spout.clone().applyMatrix4(t.o.matrixWorld), y = order!.cup.getWorldPosition(vb).y + order!.drink.group.children[0].position.y * order!.size; stream.visible = u < 0.94 && u > 0.02; stream.position.copy(a); stream.scale.set(1, Math.max(0.01, a.y - y), 1); (stream.material as THREE.MeshStandardMaterial).color.copy(key === "milk" ? MILKY : order!.drink.color); }, done: () => { stream.visible = false; next(); } },
      { d: 0.16, to: () => over(0.2) }, { d: 0.40, to: () => R.poseFor(t.o, t.h, home.p, home.q, V3(-0.7, -0.7, -0.3)), lift: 0.07, done: () => { R.held = null; t.o.position.copy(home.p); t.o.quaternion.copy(home.q); } });
  }, MILKY = new THREE.Color("#fbf1df");
  /** the left hand brings a cup (away with the one that is there, if any) */
  const bring = (kind: Kind, size: number, then?: () => void) => {
    const far = (y = 0.10) => { const C = CUPS[kind], h = round(0, C.hold[0], C.hold[1]); return L.poseFor(order!.cup, h, V3(-1.10, TOP + y, -3.74), id4, V3(0.7, -0.7, -0.4)); }, on = () => { const o = order!; return L.poseFor(o.cup, handleOf(o, 0), o.root.localToWorld(V3(CUP_IN.x, o.stand, CUP_IN.z)), id4, V3(0.8, -0.6, -0.4)); }, h = () => ({ o: carry, h: handleOf(order!, 0) });
    const carry = new THREE.Group(); /* (the cup belongs to its tray: in the hand it is moved in the tray's own room) */ let taken = false; const follow = () => { if (!taken) return; const o = order!; carry.updateMatrixWorld(true); o.cup.position.copy(o.root.worldToLocal(carry.position.clone())); o.cup.quaternion.copy(carry.quaternion); };
    if (order!.cupOn) L.do({ d: 0.26, to: on, lift: 0.03, done: () => { taken = true; carry.scale.setScalar(order!.size); L.held = h(); } }, { d: 0.26, to: () => far(), during: follow, lift: 0.05, done: () => order!.show(false) });
    L.do({ d: order!.cupOn ? 0.05 : 0.30, to: () => far(-0.02), start: () => { L.held = null; }, done: () => { const o = order!; o.set(kind, size); o.show(true); taken = true; carry.scale.setScalar(size); L.held = h(); then?.(); } }, { d: 0.40, to: on, lift: 0.07, during: follow, done: () => { taken = false; L.held = null; order!.place(); next(); } });
  };
  const vesselFor = (b: BaristaView["built"]): Kind => (b.dine === "togo" ? (b.extras.includes("iced") ? "clear" : "paper") : b.extras.includes("iced") ? "glass" : b.drink === "cafe_de_olla" || b.drink === "chocolate" ? "clay" : b.drink === "horchata" ? "glass" : "cup"), jugFor = (d: string) => (d === "cafe_de_olla" ? "olla" : d === "horchata" ? "horchata" : d === "chocolate" ? "chocolate" : "coffee");
  const milkOf = (m: string | undefined) => (m && m !== "none" ? m : "");
  /** What has been chosen since the last picture becomes something to do. */
  const plan = (b: BaristaView["built"]) => {
    const o = order!, S0 = shown, kind = vesselFor(b), size = b.size ?? "medium", any = !!(b.size || b.drink || b.milk || b.extras.length || b.dine), cold = b.extras.includes("iced"), wantLid = b.dine === "togo", milk = milkOf(b.milk), drink = b.drink ?? "";
    if (any && (S0.size !== size || o0.kind !== kind)) { S0.size = size; o0.kind = kind; const d = S0.drink, m = S0.milk, ice = S0.ice && cold; job(() => bring(kind, SIZE[size], () => { o.cubes(ice ? 3 : 0); o.drink.set(kind, d ? 1 : 0); if (d) o.drink.look(d, m, cold); o.float(); })); }
    if (drink && S0.drink !== drink) { if (S0.drink) job(() => bring(kind, SIZE[size], () => { o.drink.set(kind, 0); o.float(); })); S0.drink = drink; S0.milk = ""; const full = b.milk === "none" || drink === "horchata" || drink === "chocolate" ? 1 : 0.8; let on = false; job(() => { o.cap(false); pour(jugFor(drink), (u) => { if (!on) { on = true; o.drink.set(o.kind, 0); o.drink.look(drink, undefined, cold); } o.drink.set(o.kind, Math.max(0.01, u) * full); o.float(); }); }); }
    if (S0.milk !== milk) { S0.milk = milk; const d = S0.drink; if (milk) { let on = false, from = 0; job(() => { o.cap(false); for (const [k, g] of Object.entries(B.labels)) g.visible = k === milk; pour("milk", (u) => { if (!on) { on = true; from = o.drink.level; o.drink.look(d || "horchata", milk, cold); } o.drink.set(o.kind, from + (Math.max(from, d ? 1 : 0.5) - from) * u); o.drink.turn(u); o.float(); }, 0.72); }); } else if (d) job(() => bring(kind, SIZE[size], () => { o.drink.set(kind, 1); o.drink.look(d, undefined, cold); o.float(); })); }
    if (b.milk === "none" && o.drink.level > 0.5 && o.drink.level < 1 && !busy()) o.drink.set(o.kind, Math.min(1, o.drink.level + 0.012));
    if (S0.ice !== cold) { S0.ice = cold; job(() => { if (!cold) { o.cubes(0); next(); return; } o.cap(false); const t = B.scoop, H: Handle = { p: V3(0, 0.006, -0.072), up: V3(0, 0, 1), palm: V3(0.25, -1, 0).normalize(), r: 0.0068, thumb: "along", slant: 0.25 }, home = homes.get(t)!, over = (tip: number) => { const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.05, 0.9, -tip, "YXZ")), c = o.cup.getWorldPosition(V3()); c.y += CUPS[o.kind].h * o.size + 0.05; return R.poseFor(t, H, c.add(V3(-0.03, 0.01, -0.05)), q, V3(-0.8, -0.4, -0.4)); }; R.do({ d: 0.3, to: () => R.poseOn(t, H), lift: 0.05, done: () => { R.held = { o: t, h: H }; } }, { d: 0.36, to: () => over(0), lift: 0.08 }, { d: 0.22, to: () => over(1.5), done: () => { o.cubes(3); next(); } }, { d: 0.34, to: () => R.poseFor(t, H, home.p, home.q), lift: 0.06, done: () => { R.held = null; t.position.copy(home.p); t.quaternion.copy(home.q); } }); }); }
    const want = new Set(b.extras.filter((e) => e !== "iced")); for (const x of [...S0.food]) if (!want.has(x)) { S0.food.delete(x); job(() => { o.eat(x, false); next(); }); }
    for (const x of want) if (!S0.food.has(x)) { S0.food.add(x); job(() => { const t = B.tongs, H: Handle = { p: V3(0, 0, -0.045), up: V3(0, 0, 1), palm: V3(1, -0.25, 0).normalize(), r: 0.011, thumb: "along", slant: 0.3 }, home = homes.get(t)!, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.50, 0.12, 0, "YXZ")), tip = V3(0, 0, 0.112).applyQuaternion(q), spot = (y: number) => R.poseFor(t, H, o.root.localToWorld(PLATE_IN.clone().add(V3(0, 0.034 + y, 0))).sub(tip), q, V3(-0.7, -0.6, -0.4)), from = V3(-1.98, TOP + 0.10, -3.18), piece = B.food[x].clone(), ride = () => { piece.position.copy(tip).add(t.position); piece.position.y -= 0.022; };
      R.do({ d: 0.28, to: () => R.poseOn(t, H), lift: 0.04, done: () => { R.held = { o: t, h: H }; } }, { d: 0.22, to: () => R.poseFor(t, H, from, q), lift: 0.03, done: () => { root.add(piece); ride(); } }, { d: 0.38, to: () => spot(0), lift: 0.07, during: ride, done: () => { root.remove(piece); o.eat(x, true); next(); } }, { d: 0.14, to: () => spot(0.06) }, { d: 0.30, to: () => R.poseFor(t, H, home.p, home.q), done: () => { R.held = null; t.position.copy(home.p); t.quaternion.copy(home.q); } }); }); }
    if (!wantLid && o.capped && !busy()) o.cap(false);
    if (wantLid && !o.capped && !busy() && o.drink.level > 0.5 && (o.kind === "paper" || o.kind === "clear")) job(() => { const C = CUPS[o.kind], down = (y: number): Pose => { const c = o.cup.getWorldPosition(V3()); return { at: c.add(V3(0, C.h * o.size + (o.kind === "paper" ? 0.014 : 0.042) + y, 0)), up: V3(0.9, 0, 0.45).normalize(), palm: V3(0, -1, 0), grip: me.flat(1), elbow: V3(-0.8, -0.3, -0.5) }; }; R.do({ d: 0.34, to: () => down(0.03), lift: 0.05, done: () => o.cap(true) }, { d: 0.12, to: () => down(0), done: next }, { d: 0.10, to: () => down(0.02) }); });
    begin();
  };
  const o0 = { kind: "" as string };
  const fresh = (v: BaristaView) => { if (order && !order.lifted) order.dispose(); order = new Order(B, tier, S.time); root.add(order.root); jobs = []; doing = false; L.finish(); R.finish(); L.held = R.held = null; for (const [o, h] of homes) { o.position.copy(h.p); o.quaternion.copy(h.q); } stream.visible = false; shown = { size: "", drink: "", milk: "", ice: false, food: new Set(), dine: "" }; o0.kind = ""; slide = 0; release = 1; coming = 0; index = v.index; };
  let coming = 0;
  /** Those the game has at the counter, as people. */
  const people = (f: Frame<BaristaView>) => {
    const v = f.now, eye = eyesOn ?? hero.head; for (const p of v.people) {
      let g = guests.get(p.id); if (!g) { g = { id: p.id, a: null, told: new Set(), here: false, gone: false, order: null, L: null, R: null, lift: 0, to: false }; guests.set(p.id, g); }
      if (!g.a) { if (p.id === MIA) { const n = cast.get(MIA); if (n) g.a = new Actor3(n, walk, r); } else g.a = made.get(p.id) ?? null; if (!g.a) continue; g.L = new HandAt(g.a, 0); g.R = new HandAt(g.a, 1); g.L.pace = g.R.pace = [0.52, 0.10]; g.warm = g.a.npc.life.warm; }
      if (!g.here) { g.here = true; g.gone = false; const q = p.ch.root.position; g.a.put(q.x, q.z, p.ch.root.rotation.y); g.a.root.visible = true; g.told = new Set(); }
      for (const w of p.way) if (!g.told.has(w)) { g.told.add(w); g.a.go(w.x, w.z); } if (p.leaving) g.gone = true;
    }
    for (const g of guests.values()) {
      const p = v.people.find((q) => q.id === g.id), a = g.a; if (!g.here || !a) continue; if (!p && (!g.gone || !a.walking)) { if (g.id !== MIA) a.root.visible = false; g.here = false; if (g.id !== MIA) { g.a = null; letGo(g.id); } if (g.order) { g.order.dispose(); g.order = null; } g.L?.forget(); g.R?.forget(); continue; }
      const mine = v.customer === g.id && !g.gone, at0 = Math.hypot(a.root.position.x - SEAT.x, a.root.position.z - SEAT.z) < 0.25, first = v.step === "intro"; a.npc.work = null; a.npc.place = mine && at0 && !a.walking && !g.order ? { pose: "counter", desk: { y: TOP, z: 0.235 } } : { pose: "stand" };
      // ---- they take what they ordered: the tray by its far handles, or cup and bag
      if (mine && order && !g.order) { const o = order, to = shown.dine === "togo", ask = v.slide > 0.06 || v.taken; g.to = to; if (ask) { const c = (s: 0 | 1) => () => (s === 1 || !to ? (to ? g.R!.poseOn(o.cup, handleOf(o, 1), 0, V3(0.7, -0.7, 0.4)) : trayPose(s ? g.R! : g.L!, true, o)) : o.bag.visible ? g.L!.poseOn(o.bag, BAG(0), 0, V3(-0.7, -0.7, 0.4)) : g.L!.idle!()); if (g.asks !== o) { g.asks = o; g.R!.idle = c(1); g.L!.idle = !to || o.bag.visible ? c(0) : null; } } else { g.asks = undefined; g.L!.idle = g.R!.idle = null; } if (v.taken && ((g.R!.there && (g.L!.there || (to && !o.bag.visible))) || g.lift > 0)) { g.lift += f.dt; if (g.lift > 0.24) { g.order = o; g.lift = 0; order = null; release = 1; o.lifted = true; o.root.updateMatrixWorld(true); hold(g, o); } } }
      else if (!g.order && !mine) { g.asks = undefined; g.L!.idle = g.R!.idle = null; g.lift = 0; }
      const near0 = Math.hypot(a.root.position.x - ME.x, a.root.position.z - ME.z) < 2.6, look = g.id === MIA && !first && v.step !== "closing" && v.step !== "score" ? (Math.sin(S.time.value * 0.31) > 0.2 ? eye : va.set(SEAT.x, 1.35, SEAT.z).clone()) : first && g.id === MIA ? f.cam.position : near0 || first ? eye : null;
      /* (whoever takes something looks at it, and smiles less meanwhile) */ const takes = mine && (v.slide > 0.06 || v.taken) && !(g.order && g.lift >= 1), at = takes ? (g.order ?? order)?.cup.getWorldPosition(V3()) ?? null : null; a.npc.life.warm = near(a.npc.life.warm, (g.warm ?? 0.6) * (takes ? 0.62 : 1), f.dt, 4); a.lean = near(a.lean, g.L!.k > 0 || g.R!.k > 0 ? (g.order ? 0.02 : 0.24) : 0, f.dt, 4); g.L!.update(f.dt); g.R!.update(f.dt); a.update(f.dt, f.cam, f.size.y, { rot: g.gone ? a.root.rotation.y : p?.rot ?? 0, look: at ?? look, ch: p?.ch as Parameters<Actor3["update"]>[3]["ch"], listen: mine && at0, shade: mine ? 3 : 8 }); if (g.order) bear(g, f.dt);
    }
  };
  const BAG = (s: 0 | 1): Handle => ({ p: V3(0, 0.150, 0), up: V3(s ? 1 : -1, 0, 0), palm: V3(0, -0.5, 1).normalize(), r: 0.006 });
  /** What a guest carries goes with them. */
  const hold = (g: Guest, o: Order) => { g.lift = 0; const from = o.root.matrixWorld.clone(); o.root.userData.from = from; if (g.to) { room.scene.attach(o.cup); o.cup.userData.from = o.cup.matrixWorld.clone(); room.scene.attach(o.bag); o.bag.userData.from = o.bag.matrixWorld.clone(); spare = o.root; } const a = g.a!; g.L!.idle = null; g.R!.idle = null; if (g.to) { g.R!.idle = () => g.R!.poseOn(o.cup, handleOf(o, 1), 0, V3(-0.6, -0.8, 0).transformDirection(a.root.matrixWorld)); if (o.bag.visible) g.L!.idle = () => g.L!.poseOn(o.bag, BAG(0), 0, V3(0.6, -0.8, 0).transformDirection(a.root.matrixWorld)); } else for (const h of [g.L!, g.R!]) h.idle = () => h.poseOn(o.tray, trayGrip(h.s), 0, V3(h.s ? -0.55 : 0.55, -0.9, -0.3).transformDirection(a.root.matrixWorld)); }, mA = new THREE.Matrix4(), mB = new THREE.Matrix4(), pA = V3(), pB = V3(), sA = V3(), qA = new THREE.Quaternion(), qB = new THREE.Quaternion(); let spare: THREE.Object3D | null = null;
  const bear = (g: Guest, dt: number) => { const o = g.order!, a = g.a!, tall = a.npc.life ? a.root.matrixWorld.elements[5] : 1; void tall; g.lift = Math.min(1, g.lift + dt / 0.75); const u = ss(0, 1, g.lift), go = (x: THREE.Object3D, to: V, rot: number) => { mA.copy(x.userData.from as THREE.Matrix4).decompose(pA, qA, sA); mB.makeRotationY(rot).setPosition(to); mB.multiplyMatrices(a.root.matrixWorld, mB).decompose(pB, qB, sA); x.position.lerpVectors(pA, pB, u); x.position.y += 0.03 * Math.sin(Math.PI * u); x.quaternion.slerpQuaternions(qA, qB, u); x.updateMatrixWorld(true); }; const H = a.p.J[3].y; if (g.to) { go(o.cup, V3(-0.15, H + 0.09, 0.31), 0.2); go(o.bag, V3(0.20, H - 0.13, 0.27), Math.PI); } else go(o.root, V3(0, H + 0.10, 0.37), Math.PI); };
  const scene: Scene<BaristaView> = {
    ready, own,
    enter() { root.visible = true; room.group.traverse((o) => { if (o.name.includes("#case")) o.visible = false; }); me.on(); hero.things = false; if (hero.who === "woman") hero.wind = V3(0, 0, -2.6); /* (her hair stays behind her shoulders while she bends over the counter) */ index = -1; was = ""; },
    leave() { root.visible = false; room.group.traverse((o) => { if (o.name.includes("#case")) o.visible = true; }); me.off(); hero.things = true; hero.wind = null; hero.look = null; hero.chat = false; L.forget(); R.forget(); for (const g of guests.values()) { g.L?.forget(); g.R?.forget(); g.order?.dispose(); if (g.order) { g.order.cup.removeFromParent(); g.order.bag.removeFromParent(); } if (g.id !== MIA && g.a) g.a.root.visible = false; } guests.clear(); order?.dispose(); order = null; for (const o of old.splice(0)) o.dispose(); },
    update(f): Lens {
      const v = f.now, dt = f.dt; if (v.step === "intro" && was !== "intro") { for (const g of guests.values()) { g.here = false; g.order?.dispose(); g.order = null; g.L?.forget(); g.R?.forget(); if (g.a && g.id !== MIA) g.a.root.visible = false; } index = -1; want(0); want(1); } was = v.step;
      if (v.index !== index && !(v.step === "closing" || v.step === "score")) fresh(v); else if (!order && v.step !== "closing" && v.step !== "score" && index !== v.index) fresh(v);
      // ---- the learner behind the counter
      want(v.index); if (v.step !== "intro") want(v.index + 1); hero.root.position.copy(ME); hero.root.rotation.y = BAR.turn; hero.ground = () => 0; const c = guests.get(v.customer), face = c?.a?.root.visible ? c.a.npc.head.getWorldPosition(vb).clone().add(V3(0, 0.07, 0)) : null, working = busy() || L.busy || R.busy; hero.chat = true; hero.look = v.step === "intro" ? (guests.get(MIA)?.a?.npc.head.getWorldPosition(V3()) ?? face) : working && order ? order.cup.getWorldPosition(V3()) : face; eyesOn = hero.head.clone().setY(hero.head.y + 0.05);
      if (order) { hurry(); coming = Math.min(1, coming + dt / 0.5); slide = v.slide; const s = ss(0, 1, slide), rise = 1 - ss(0, 1, coming); order.root.position.copy(TRAY).add(va.set((SEAT.x - TRAY.x) * s, 0, PUSH * s - 0.34 * rise)); order.root.position.y -= 0.0 + 0.30 * rise; order.root.updateMatrixWorld(true); if (v.step === "handover" && (busy() || L.busy || R.busy)) { flush(); if (v.built.dine === "togo") order.cap(true); } if (v.step === "handover" && v.built.dine === "togo") order.pack(); if (v.step !== "intro" && v.step !== "arrive") plan(v.built); pushing = v.slide > 0.001 || v.step === "handover"; const given = v.taken && [...guests.values()].some((g) => g.lift > 0.15); /* (they let go once the guest has it in both hands) */ release = given || v.step === "intro" ? 1 : 0; }
      else if (spare) { spare.position.z = Math.max(TRAY.z - 0.6, spare.position.z - dt * 0.5); if (spare.position.z < TRAY.z - 0.2) spare.position.y -= dt * 0.8; if (spare.position.y < TOP - 0.4) { spare.removeFromParent(); spare = null; } }
      // (they lean to where their hands have to be)
      const far = Math.max(me.short[0], me.short[1]); sway = near(sway, clamp(0.10 + 0.30 * slide + (working ? 0.05 : 0), 0, 0.5), dt, 6); me.lean = near(me.lean, Math.min(0.55, sway + far * 2.2), dt, 7); me.twist = near(me.twist, clamp((me.short[0] - me.short[1]) * -2.2, -0.35, 0.35) + (R.held ? -0.10 : 0), dt, 6);
      L.update(dt); R.update(dt); hero.update(dt, 0, 0, f.cam, f.size.y); people(f); order?.drink.set(order.kind, order.drink.level); order?.tick(dt, f.cam); for (const g of guests.values()) g.order?.tick(dt, f.cam);
      const T0 = S.time.value % 17; puffs.forEach((p, i) => p.update(f.cam, 0.35 + 0.65 * ss(0, 2, T0 - i * 4) * ss(11, 7, T0 - i * 4))); runs.forEach((m, i) => { const on = T0 - (i > 1 ? 4 : 0); m.visible = on > 0.5 && on < 8.5; });
      const cents = v.price; if (cents !== price) { price = cents; B.show.set(cents === null ? "$0" : priceText(cents)); }
      const wide = v.step === "intro", at0 = face && !wide ? f.cam.position.distanceTo(face) : 0; return { focus: at0, aperture: at0 ? 0.003 : 0 };
    },
    feet: () => [...guests.values()].filter((g) => g.a?.root.visible && g.here).map((g) => [g.a!.root.position.x, g.a!.root.position.z, g.a!.root.rotation.y, false]),
    keep: (x, z) => x < -3.6 || z > 0.2,
    dispose() { gone = true; this.leave(); for (const a of made.values()) a.dispose(); root.removeFromParent(); for (const p of puffs) p.dispose(); for (const m of runs) (m.material as THREE.Material).dispose(); T.dispose(); B.show.dispose(); stream.geometry.dispose(); (stream.material as THREE.Material).dispose(); },
  };
  let price: number | null = null; void pose; void cupHand; void old;
  return scene;
}
