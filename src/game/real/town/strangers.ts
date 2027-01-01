// Whoever comes up to one in the street with a word: a musician, a jogger, somebody who has lost a glove (src/game/street/). The game makes a figure of its own for each, for half a minute; in this look one of
// the townspeople (folk.ts) stands at exactly that figure's place: they come, look at the learner, talk, and walk off, with what they carry in their hands. Dogs join the herd (life/pets.ts). Loose things
// follow the game's movements in this town's light (belongings.ts). And the game is told where one really looks from and what stands in this town, so that nobody waits behind a trunk or in a car.
// (The same file in both towns' projects: Puerto Colibrí and Maple Harbor.)
import * as THREE from "three";
import { floorY } from "../../water";
import type { Stranger, StreetSight } from "../../street/world";
import type { StreetCast, StreetProp } from "../../street/types";
import { Belongings } from "./belongings";
import { SEAT } from "./puestos";
import type { Leash } from "../life/part";
import type { Folk, One } from "../folk";
import type { Busy } from "../folk/doing";
import { looseMaterial, type Tier } from "../materials";
import type { Ground } from "../play";
import { between } from "../rooms/block";
import type { View } from "../view";

/** Who can stand in for whom, by age: those who also stroll about and sit on the benches. (There are no children among the townspeople: a boy is a slight young man.) */
const WHO: Record<"m" | "f", Record<string, readonly string[]>> = {
  m: { kid: ["teo"], teen: ["teo"], young: ["gael", "teo", "kiko"], adult: ["luis", "rene", "mark"], old: ["chema", "nacho", "frank"] },
  f: { kid: ["itzel"], teen: ["itzel"], young: ["itzel", "ana", "lucy"], adult: ["ines", "pili", "sophie"], old: ["tona", "maggie"] },
}, /** Those who come again and again and give their names: by what is said of them, and nobody twice in one place (the kiosk's trio plays on the plaza, where the singer and the shoeshiner wait). */ KNOWN: Record<string, string> = {
  "Don Chucho": "frank", "Don Beto": "beto", "Doña Yoli": "pili", Lupita: "itzel", "Don Teo": "nacho", Mateo: "teo", "Don Chema": "chema", "Doña Chayo": "maggie", "Don Polo": "st_polo", "Don Rafa": "rene",
  Eli: "gael", Sal: "st_polo", Jess: "lucy", Martha: "maggie", Leo: "teo", Dana: "sophie", Ray: "luis", Gus: "chema", Ruth: "tona", Tyler: "teo",
}, SIZE: Record<string, number> = { kid: 0.84, teen: 0.93, old: 0.97 }, HAIR = ["#2b1d16", "#4a2f20", "#6b452b", "#8a5a34", "#b58c50"];
/** (the game gives white hair to the young too) */
const natural = (c: string, h: number) => { const n = parseInt(c.slice(1), 16), a = [n >> 16, (n >> 8) & 255, n & 255], hi = Math.max(...a); return hi > 120 && hi - Math.min(...a) < 0.12 * hi ? HAIR[h % HAIR.length] : c; };
/** What the game puts into their hand, as the townspeople hold it (folk/doing.ts). Anybody else has their hands free. */
const parcel: Busy = { do: "parcel" }, bag = (tint: string): Busy => ({ do: "bag", tint }), sheet = (tint: string): Busy => ({ do: "menu", tint }), HOLDS: Partial<Record<StreetProp, Busy>> = {
  package: parcel, box: parcel, cake_box: parcel, pie: parcel, water_jug: parcel, flowers: { do: "flowers" }, watering_can: { do: "basket", left: true }, coffee_cup: { do: "look", thing: "cup" }, water_bottle: { do: "drink", thing: "glass" }, fruit_cup: { do: "look", thing: "jar" }, coconuts: { do: "drink", thing: "coconut" },
  phone: { do: "phone" }, camera: { do: "look", thing: "camera" }, postcard: { do: "look", thing: "letter" }, map: { do: "paper" }, guidebook: sheet("#a8433a"), tablet: sheet("#2b3036"), clipboard: { do: "order" }, mailbag: bag("#6b4a30"), bread_bag: bag("#c9b48c"),
  market_bags: { do: "bag", tint: "#8a5a34", also: "bag", alsoTint: "#31786e" }, net: { do: "paper" },
  kite: { do: "flowers" }, chair_fan: { do: "flowers" }, microphone: { do: "flowers" }, bracelet: { do: "look", thing: "letter" },
}, holds = (c: StreetCast): Busy => ({ ...(c.propKind === "newspaper" ? { do: "paper" as const } : HOLDS[c.prop!] ?? { do: "free" as const }) });
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), hash = (t: string) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
interface Stand { o: One; of: THREE.Object3D | null }
/** Who it is, with what they carry. (The figure the game gives them may have been somebody else's before.) */
const name = (s: Stranger) => `${s.key} ${s.cast.propKind === "newspaper" ? "paper" : s.cast.prop ?? ""}`;
/** `group`: the town's scene; `shade`: what of it moves and casts shade; `floor`: how much higher this town's ground is than the game's; `eye`: the camera, while this look draws the picture;
 *  `ground`, `view`, `cars`: what stands in this town (`cars`: how much of the way between two points they leave free). */
export interface Street { tier: Tier; group: THREE.Group; shade: THREE.Object3D; floor(x: number, z: number): number; eye(): THREE.Camera | null; ground: Pick<Ground, "floor" | "room" | "resolve">; view(): Pick<View, "between" | "way"> | null; cars(a: THREE.Vector3, b: THREE.Vector3): number }
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();

export class Strangers implements StreetSight {
  /** everybody who has come so far; the same one, with the same thing, comes back as the same person */
  private all = new Map<string, Stand | null>(); private mat: THREE.Material | null = null; /** the shade of each thing on the ground, and whose it is */ private dark = new Map<THREE.Mesh, { d: THREE.Mesh; g: THREE.Object3D }>();
  readonly dogs: Leash[] = [];
  private goods: Belongings;
  constructor(private folk: Folk, private T: Street) { this.goods = new Belongings(T); }
  // ---- what the game asks before it lets somebody come (street/world.ts; its points lie on its own, lower ground)
  eye() { return this.T.eye(); }
  clear(from: THREE.Vector3, to: THREE.Vector3) {
    if (!this.sees(this.here(from, A), this.here(to, B))) return false;
    const eye = this.T.eye();
    if (this.T.tier === "phone" && eye && from === eye.position) {
      // TownStreet.prepare tests a dog or stand at knee height (40 or 45 cm).
      // A bike extends 89 cm either way. Leave that much at the edge for the
      // wheels, the canopy or the dog moving about its sniffing spot.
      const h = to.y - floorY(to.x, to.z);
      if (h > 0.3 && h < 0.55) {
        const v = C.copy(B).applyMatrix4(eye.matrixWorldInverse), depth = -v.z, m = eye.projectionMatrix;
        return depth > 0 && Math.abs(v.applyMatrix4(m).x) + 0.92 * m.elements[0] / depth <= 1;
      }
    }
    return true;
  }
  private here(p: THREE.Vector3, out: THREE.Vector3) { out.copy(p); if (p !== this.T.eye()?.position) out.y += this.T.floor(p.x, p.z); return out; }
  private sees(a: THREE.Vector3, b: THREE.Vector3) { const V = this.T.view(); return (!V || (!V.between(a, b) && V.way([a.x, a.y, a.z], [b.x, b.y, b.z]) >= 1)) && this.T.cars(a, b) > 0.99; }
  room(p: THREE.Vector3, r: number) { const G = this.T.ground, y = G.floor?.(p.x, p.z); return y === undefined || (y !== null && (G.room?.(p.x, p.z, y, 0.22) ?? 1) >= Math.min(r, 0.45)); }
  whole(at: THREE.Vector3, tall: number) {
    const e = this.T.eye()?.position; if (!e) return 1; const y = at.y + this.T.floor(at.x, at.z), dx = at.x - e.x, dz = at.z - e.z, l = Math.hypot(dx, dz) || 1;
    C.set(at.x, y, at.z); this.T.ground.resolve(C, 0.3); if (Math.hypot(C.x - at.x, C.z - at.z) > 0.12) return 0; C.set(at.x, y, at.z); const spot = (s: number, k: number) => this.sees(e, B.set(at.x - (dz / l) * s, y + tall * k, at.z + (dx / l) * s));
    // (head, shoulders, hips and one foot have to be seen; a bin or a bench before the legs only makes another place the better one)
    for (const [s, k] of [[0, 0.95], [0.27, 0.8], [-0.27, 0.8], [0.16, 0.45], [-0.16, 0.45], [0, 0.12]]) if (!spot(s, k)) return 0;
    // The visitor's feet might clear the sitter but be behind the rest of the bench.
    // Prefer a clearer view if there is one, without ruling out the only place.
    let bySeat = false;
    for (const o of this.folk.people) {
      if (Math.hypot(o.x - at.x, o.z - at.z) < 0.7 || between(e, C, o.x, o.z, 1.7)) return 0;
      if (o.s.seat === undefined) continue;
      const x = o.x - e.x, z = o.z - e.z, d = (x * dx + z * dz) / l;
      if (d > 0.3 && d < l - 0.1 && Math.abs(z * dx - x * dz) < 0.77 * l) bySeat = true;
    }
    if (bySeat) return 0.1;
    let n = 0; for (const [s, k] of [[0.34, 0.45], [-0.34, 0.45], [0.3, 0.22], [-0.3, 0.22], [0.2, 0.06], [-0.2, 0.06]]) if (spot(s, k)) n++; return 0.4 + n / 10;
  }
  // ----
  /** Once a picture, before the townspeople are drawn. `me`: where the learner is. */
  update(here: readonly Stranger[], me: { x: number; z: number }) {
    this.dogs.length = 0;
    for (const s of here) {
      const key = name(s); let q = this.all.get(key); if (q === undefined) this.all.set(key, (q = this.make(s))); if (q && q.of !== s.person.root) {
        q.of = s.person.root; q.o.x = 1e4;
        if (s.cast.prop === "chair_fan" || s.cast.prop === "kite") { q.o.s.x = q.of.position.x; q.o.s.z = q.of.position.z; q.o.s.rot = q.of.rotation.y; }
      }
      if (q && s.cast.prop === "chair_fan") {
        // Stand up as soon as the game starts walking her away. Leave the chair behind.
        const p = s.person.root.position, sat = Math.hypot(p.x - q.o.s.x, p.z - q.o.s.z) < 0.01;
        if (sat !== (q.o.s.seat !== undefined)) {
          for (const h of q.o.life?.things ?? []) h.m.removeFromParent();
          q.o.life = null; q.o.s.seat = sat ? SEAT : undefined; q.o.pose_(sat ? "sit" : "up");
        }
      }
      if (q) { this.goods.hands(s, q.o); const p = s.person.talkPose, near = Math.hypot(q.o.x - me.x, q.o.z - me.z) < 9 && q.o.v < 0.3; q.o.heed = near ? { voice: p && !p.releasing ? 1 : 0 } : null; }
      if (s.cast.prop === "dog" && q) {
        // TownActor puts the dog first, then its lead. Keep the game's path, even
        // while it sniffs about on its own and when it runs back to the owner.
        const [dog, lead] = s.things.children, kind = s.cast.propKind;
        this.dogs.push({ visitor: true, o: lead.visible ? q.o : null, at: dog.position, heading: dog.rotation.y,
          sit: lead.visible ? 1 : 0, sniff: !lead.visible && kind !== "black", size: dog.scale.x,
          coat: kind === "white" ? 2 : kind === "black" ? 1 : kind === "gold" ? 3 : 0 });
      } else if (!q || !this.goods.show(s, q.o, me)) this.lay(s.things);
    }
    this.goods.clearAbsent(here);
    for (const q of this.all.values()) if (q?.of && !here.some((s) => s.person.root === q.of && this.all.get(name(s)) === q)) { q.of = null; q.o.heed = null; }
    for (const [m, { d, g }] of this.dark) { if (g.parent !== this.T.group) { d.removeFromParent(); this.dark.delete(m); continue; } let there = true, o: THREE.Object3D | null = m; while (o && o !== g) { there &&= o.visible; o = o.parent; } d.visible = there && !!o; /* (picked up: it is in their hand) */ if (d.visible) { m.updateWorldMatrix(true, false); d.matrix.copy(m.matrixWorld); d.matrixWorldNeedsUpdate = true; } }
  }
  /** What the game has laid about them: in this town's light, on this town's ground. (The game takes it away itself. Its shaders are made beside the page as soon as it is there: `watch`, shaders/warm.ts.) */
  private lay(g: THREE.Object3D) {
    if (!g.children.length) return; const at = g.children[0].position; g.position.y = this.T.floor(at.x, at.z); if (g.parent === this.T.group) return;
    g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || (m as THREE.InstancedMesh).isInstancedMesh || !(m.material as THREE.MeshStandardMaterial).vertexColors) return; m.material = this.mat ??= looseMaterial({ tier: this.T.tier }, { vertexColors: true, roughness: 0.72, envMapIntensity: 0.7 }, undefined, "street"); m.castShadow = false; m.receiveShadow = true; if (this.dark.has(m)) return; const d = new THREE.Mesh(m.geometry); d.matrixAutoUpdate = false; this.dark.set(m, { d, g }); this.T.shade.add(d); });
    this.T.group.add(g);
  }
  private make(s: Stranger): Stand | null {
    // The other older men have a straw hat sewn into their model. His just blew away.
    const { cast, look } = s, h = hash(s.key), L = WHO[cast.gender === "f" ? "f" : "m"][cast.age] ?? WHO.m.adult, who = cast.prop === "hat" ? "frank" : KNOWN[cast.name ?? ""] ?? L[h % L.length], p = s.person.root.position, plays = cast.prop === "guitar" || cast.prop === "small_guitar";
    const o = this.folk.add({ who, x: p.x, z: p.z, rot: s.person.root.rotation.y, move: cast.gender === "f" ? "walkB" : "walkA", t: (h % 90) / 10, size: (SIZE[cast.age] ?? 1) * (0.97 + (h % 7) / 100), ...(plays ? { play: "guitar" as const } : { busy: holds(cast) }), wear: { skin: look.skin, hair: cast.age === "old" ? look.hair.color : natural(look.hair.color, h), top: look.top, bottom: look.bottom }, print: [[0, 1, 0, 3, 0][h % 5], 0, "#fff1da"], way: [[p.x, p.z], [p.x + 1, p.z]], led: (one, dt) => this.follow(q, one, dt) }), q: Stand = { o: o!, of: null };
    return o ? q : null;
  }
  /** (as the game's passers-by are led: drive/walkers.ts) */
  private follow(q: Stand, o: One, dt: number) {
    const r = q.of; if (!r) { o.x = 1e4; o.v = 0; return; } if (o.s.seat !== undefined) { o.x = o.s.x; o.z = o.s.z; o.rot = o.s.rot; o.v = 0; return; }
    const dx = r.position.x - o.x, dz = r.position.z - o.z;
    if (Math.hypot(dx, dz) > 2) { o.x = r.position.x; o.z = r.position.z; o.rot = r.rotation.y; o.v = 0; return; }
    const k = 1 - Math.exp(-dt * 11), v = (Math.hypot(dx, dz) * k) / Math.max(dt, 1e-4); o.x += dx * k; o.z += dz * k; o.v += (Math.min(3.2, v) - o.v) * (1 - Math.exp(-dt * 9)); if (o.v < 0.03) o.v = 0;
    const turn = wrap(r.rotation.y - o.rot) * (1 - Math.exp(-dt * 7)), most = 9 * dt; o.rot += Math.min(most, Math.max(-most, turn));
  }
  dispose() { this.T.eye = () => null; this.goods.dispose(); for (const { d } of this.dark.values()) d.removeFromParent(); this.dark.clear(); this.mat?.dispose(); }
}
