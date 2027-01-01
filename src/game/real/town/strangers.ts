// Whoever comes up to one in the street with a word: a musician, a jogger, somebody who has lost a glove (src/game/street/). The game makes a figure of its own for each, for half a minute; in this look one of
// the townspeople (folk.ts) stands at exactly that figure's place: they come, look at the learner, talk, and walk off, with what they carry in their hands.
// Their dogs join the herd (life/pets.ts). Loose things in the street follow the game's movements in this town's light (belongings.ts).
import * as THREE from "three";
import { townWays } from "./solid";
import type { View } from "../view";
import type { Stranger, StreetScenery } from "../../street/world";
import type { StreetProp } from "../../street/types";
import { Belongings } from "./belongings";
import type { Leash } from "../life/part";
import type { Folk, One } from "../folk";
import { ss } from "../cars/puppet";
import type { Busy, StreetGesture } from "../folk/doing";
import { looseMaterial, type Tier } from "../materials";

/** Who can stand in for whom: those who also stroll about and sit on the benches. (There are no children among the townspeople: a boy is a slight young man.) */
const WHO: Record<"m" | "f", Record<string, readonly string[]>> = {
  m: { kid: ["teo"], teen: ["teo"], young: ["gael", "teo", "kiko"], adult: ["luis", "rene", "mark"], old: ["chema", "nacho", "frank"] },
  f: { kid: ["itzel"], teen: ["itzel"], young: ["itzel", "ana", "lucy"], adult: ["ines", "pili", "sophie"], old: ["tona", "maggie"] },
}, SIZE: Record<string, number> = { kid: 0.84, teen: 0.93, old: 0.97 }, HAIR = ["#2b1d16", "#4a2f20", "#6b452b", "#8a5a34", "#b58c50"];
/** (the game gives white hair to the young too) */
const natural = (c: string, h: number) => { const n = parseInt(c.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255], hi = Math.max(...a); return hi > 120 && hi - Math.min(...a) < 0.12 * hi ? HAIR[h % HAIR.length] : c; };
/** What the game puts into their hand, as the townspeople hold it (folk/doing.ts). Anybody else has their hands free. */
const parcel: Busy = { do: "parcel" }, bag = (tint: string): Busy => ({ do: "bag", tint }), sheet = (tint: string): Busy => ({ do: "menu", tint }), HOLDS: Partial<Record<StreetProp, Busy>> = {
  package: parcel, box: parcel, cake_box: { do: "parcel", tint: "#edc0b1" }, pie: { do: "parcel", thing: "pie" }, flowers: { do: "flowers" }, coffee_cup: { do: "drink" }, water_bottle: { do: "handle", thing: "flask" }, fishing_rod: { do: "handle", thing: "rod" }, microphone: { do: "handle", thing: "mic" }, phone: { do: "phone" }, camera: { do: "look", thing: "camera" },
  postcard: { do: "look", thing: "letter" }, map: sheet("#2f6d86"), guidebook: sheet("#a8433a"), tablet: sheet("#2b3036"), clipboard: { do: "order" }, mailbag: bag("#6b4a30"), bread_bag: bag("#c9b48c"), market_bags: { do: "basket" },
};
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), hash = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
interface Stand { o: One; of: THREE.Object3D | null }
/** Who it is, with what they carry. (The figure the game gives them may have been somebody else's before.) */
const name = (s: Stranger) => `${s.key} ${s.cast.prop ?? ""}`;
/** `group`: the town's scene; `shade`: what of it moves and casts shade; `floor`: how much higher this town's ground is than the game's. */
export interface Street { tier: Tier; eye?: THREE.Camera; group: THREE.Group; shade: THREE.Object3D; floor(x: number, z: number): number }

export class Strangers {
  /** everybody who has come so far; the same one, with the same thing, comes back as the same person */
  private all = new Map<string, Stand | null>(); private mat: THREE.Material | null = null; /** the shade of each thing on the ground, and whose it is */ private dark = new Map<THREE.Mesh, { d: THREE.Mesh; g: THREE.Object3D }>();
  readonly dogs: Leash[] = [];
  private goods: Belongings;
  constructor(private folk: Folk, private T: Street) { this.goods = new Belongings(T); }
  /** Once a picture, before the townspeople are drawn. `me`: where the learner is. */
  update(here: readonly Stranger[], me: { x: number; z: number }) {
    this.dogs.length = 0;
    for (const s of here) {
      const key = name(s); let q = this.all.get(key); if (q === undefined) this.all.set(key, (q = this.make(s))); if (q && q.of !== s.person.root) { q.of = s.person.root; q.o.x = 1e4; }
      if (q) { const p = s.person.talkPose, near = Math.hypot(q.o.x - me.x, q.o.z - me.z) < 9 && q.o.v < 0.3; q.o.heed = near && !s.leaving ? { voice: p && !p.releasing ? 1 : 0 } : null; }
      if (q?.o.busy && s.seconds !== undefined) q.o.busy.street = gestures(s, q.o, s.seconds);
      const dog = s.companion;
      if (dog && q) {
        const at = s.waitingDog ?? dog.root.position, p = s.person.root.position;
        this.dogs.push({
          visitor: true, o: dog.lead.visible ? q.o : null, at,
          heading: s.waitingDog ? Math.atan2(p.x - at.x, p.z - at.z) : dog.heading,
          sit: s.waitingDog ? 1 : dog["sitting"], sniff: dog["sniff"] > 0, size: dog.root.scale.x,
          coat: s.cast.propKind === "white" ? 2 : s.cast.propKind === "black" ? 1 : s.cast.propKind === "gold" ? 3 : 0,
        });
      } else if (!q || !this.goods.show(s, q.o, me)) this.lay(s.things);
    }
    this.goods.clearAbsent(here);
    for (const q of this.all.values()) if (q?.of && !here.some((s) => s.person.root === q.of && this.all.get(name(s)) === q)) { q.of = null; q.o.heed = null; if (q.o.busy) q.o.busy.street = undefined; }
    for (const [m, { d, g }] of this.dark) { if (g.parent !== this.T.group) { d.removeFromParent(); this.dark.delete(m); continue; } let there = true, o: THREE.Object3D | null = m; while (o && o !== g) { there &&= o.visible; o = o.parent; } d.visible = there && !!o; /* (picked up: it is in their hand) */ if (d.visible) { m.updateWorldMatrix(true, false); d.matrix.copy(m.matrixWorld); d.matrixWorldNeedsUpdate = true; } }
  }
  /** What the game has laid about them: in this town's light, on this town's ground. (The game takes it away itself. Its shaders are made beside the page as soon as it is there: `watch`, shaders/warm.ts.) */
  private lay(g: THREE.Object3D) {
    if (!g.children.length) return; const at = g.children[0].position; g.position.y = this.T.floor(at.x, at.z); if (g.parent === this.T.group) return;
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !(m.material as THREE.MeshStandardMaterial).vertexColors) return; m.material = this.mat ??= looseMaterial({ tier: this.T.tier }, { vertexColors: true, roughness: 0.72, envMapIntensity: 0.7 }, undefined, "street"); m.castShadow = false; m.receiveShadow = true; if (this.dark.has(m)) return; const d = new THREE.Mesh(m.geometry); d.matrixAutoUpdate = false; this.dark.set(m, { d, g }); this.T.shade.add(d); });
    this.T.group.add(g);
  }
  private make(s: Stranger): Stand | null {
    const { cast, look } = s, h = hash(s.key), L = WHO[cast.gender === "f" ? "f" : "m"][cast.age] ?? WHO.m.adult, who = L[h % L.length], p = s.person.root.position, plays = cast.prop === "guitar" || cast.prop === "small_guitar";
    const o = this.folk.add({ light: true, who, x: p.x, z: p.z, rot: s.person.root.rotation.y, move: cast.gender === "f" ? "walkB" : "walkA", t: (h % 90) / 10, size: (SIZE[cast.age] ?? 1) * (0.97 + (h % 7) / 100), ...(plays ? { play: "guitar" as const } : { busy: { ...(HOLDS[cast.prop!] ?? { do: "free" }) } }), wear: { skin: look.skin, hair: cast.age === "old" ? look.hair.color : natural(look.hair.color, h), top: look.top, bottom: look.bottom }, print: [[0, 1, 0, 3, 0][h % 5], 0, "#fff1da"], way: [[p.x, p.z], [p.x + 1, p.z]], led: (one, dt) => this.follow(q, one, dt) }), q: Stand = { o: o!, of: null };
    return o ? q : null;
  }
  /** (as the game's passers-by are led: drive/walkers.ts) */
  private follow(q: Stand, o: One, dt: number) {
    const r = q.of; if (!r) { o.x = 1e4; o.v = 0; return; } const dx = r.position.x - o.x, dz = r.position.z - o.z;
    if (Math.hypot(dx, dz) > 2) { o.x = r.position.x; o.z = r.position.z; o.rot = r.rotation.y; o.v = 0; return; }
    const k = 1 - Math.exp(-dt * 11), v = (Math.hypot(dx, dz) * k) / Math.max(dt, 1e-4); o.x += dx * k; o.z += dz * k; o.v += (Math.min(3.2, v) - o.v) * (1 - Math.exp(-dt * 9)); if (o.v < 0.03) o.v = 0;
    const turn = wrap(r.rotation.y - o.rot) * (1 - Math.exp(-dt * 7)), most = 9 * dt; o.rot += Math.min(most, Math.max(-most, turn));
  }
  dispose() { this.goods.dispose(); for (const { d } of this.dark.values()) d.removeFromParent(); this.dark.clear(); this.mat?.dispose(); }
}

/** A trunk can hide a face even when the path on the pavement is clear.
 * Use the same height and clearance map for the approach and the way out. */
export function streetScenery(view: () => View | null): StreetScenery {
  const ways = townWays(), target = new THREE.Vector3();
  return {
    open(x, z, radius) {
      const y = ways.floor(x, z);
      return y !== null && ways.room(x, z, y, 0.24) >= Math.min(radius, 0.31);
    },
    clear(from, to) {
      const v = view();
      if (!v) return true;
      target.copy(to);
      target.y = Math.max(to.y, (ways.floor(to.x, to.z) ?? 0) + 0.22);
      return v.free(from, target) === 1 && !v.between(from, target);
    },
  };
}

function gestures(s: Stranger, o: One, t: number): StreetGesture | undefined {
  if (s.leaving) return;
  const id = s.cast.prop, helped = s.helpedFor ?? -Infinity;
  const drop = id === "glove" || id === "keys" || id === "wallet";
  const gift = id === "postcard" || id === "coffee_cup" || id === "pie";
  const target = s.waitingDog ?? s.item?.position, h = s.person.root.rotation.y, p = s.person.root.position;
  const side = target && (target.x - p.x) * Math.cos(h) - (target.z - p.z) * Math.sin(h) < 0 ? -1 : 1;
  const pulse = (t: number, a: number, b: number, c: number, d: number) => ss(a,b,t) * ss(d,c,t);
  const standing = ss(0.6, 0.1, o.v), beat = t % 5.4;
  const thank = helped >= 0 ? helped : gift ? t - 1.65 : -1;
  const nod = 0.19 * pulse(thank, 0.08, 0.33, 0.38, 0.68) + 0.113 * pulse(beat, 1.23, 1.5, 1.57, 1.86);
  const points = s.waitingDog || id === "bike" || id === "easel" || id === "cart" || id === "fish_bucket" || id === "fruit" || id === "hat" || id === "scarf" || id === "newspaper";
  const birds = id === "bread_bag" ? s.things.children[0]?.children[0] : null;
  return {
    birds: birds instanceof THREE.InstancedMesh ? birds : undefined,
    nod, side,
    bend: drop ? pulse(helped, 0, 0.49, 0.59, 1.13) : id === "skateboard" ? 0.52 * pulse(t, 0.11, 0.36, 0.61, 0.94) : 0,
    seat: id === "bread_bag" ? 1 : 0,
    fallen: id === "skateboard" ? pulse(t, 0.55, 0.98, 2.14, 3.15)
      : id === "bike" && s.cast.propKind === "small" ? ss(0.94, 0.08, helped) : 0,
    point: points && helped < 0 ? standing * pulse(beat, 0.73, 1.26, 2.18, 2.68) : 0,
    ask: drop || gift || id === "dog" ? 0 : standing * pulse(beat, 0.84, 1.35, 2, 2.6),
    give: gift ? standing * ss(1.7, 2.25, t) * ss(0.65, 0.36, helped) : 0,
    gone: !!(gift && s.item && !s.item.visible),
  };
}
