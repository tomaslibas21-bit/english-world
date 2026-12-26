// The cloth, learner's chair and cards at Dan's table. The mode owns the texture and all the timing.
import * as THREE from "three";
import { GOFISH_DECKS } from "../../../content/gofish";
import { DINING, DINING_SEATS } from "../../gofish/framing";
import { PLAYERS, type Player, type Word } from "../../gofish/logic";
import type { GoFishView } from "../../gofish/mode";
import { Q4, V3, ss, turn, type Q, type V } from "../cars/puppet";
import { HARBOR } from "../maple/in-parts";
import { looseMaterial } from "../materials";
import { caneChair } from "../rooms/furniture";
import { hex } from "../rooms/set";
import { contact } from "./small";
import { Things } from "./things";
import type { Stage } from "./types";

const W = 0.148, H = 0.204, PAPER = 0.0003, TABLE = 0.76;
export const CLOTH = TABLE + 0.003;
const TOP = CLOTH + 0.0008, UP = -Math.PI / 2, DOWN = Math.PI / 2;
const { x: X, z: Z } = DINING;

/** A sheet with a printed face (+z), a back, a very slight curl and a rounded edge.
 * The 4 by 3 atlas in gofish/props.ts has fish in its first cell. */
function sheet(tile: number) {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  const radius = 0.012, rows = [-1, -0.984, -0.941, -0.882, -0.5, 0, 0.5, 0.882, 0.941, 0.984, 1];
  for (const front of [true, false]) {
    const cell = front ? tile : 0;
    for (let j = 0; j < rows.length; j++) {
      const t = rows[j], dy = Math.max(0, radius - (1 - Math.abs(t)) * H / 2) / radius;
      const half = W / 2 - radius * (1 - Math.sqrt(Math.max(0, 1 - dy * dy)));
      for (const side of [-1, 1]) {
        const x = side * half, y = t * H / 2;
        pos.push(x, y, (front ? 0.5 : -0.5) * PAPER + 0.00055 * t * t);
        uv.push((cell % 4 + 0.5 + (front ? x : -x) / W * 0.97) / 4,
          1 - (Math.floor(cell / 4) + 0.5 - t * 0.488) / 3);
      }
      if (!j) continue;
      const i = pos.length / 3 - 4;
      if (front) idx.push(i, i + 1, i + 2, i + 1, i + 3, i + 2);
      else idx.push(i, i + 2, i + 1, i + 1, i + 2, i + 3);
    }
  }
  const n = rows.length * 2;
  const edge = (a: number, b: number) => idx.push(a, a + n, b, b, a + n, b + n);
  edge(0, 1); edge(n - 1, n - 2);
  for (let i = 0; i < n - 2; i += 2) { edge(i + 2, i); edge(i + 1, i + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

type Pose = { p: V; q: Q };
const at = (p: V, q: Q): Pose => ({ p, q });
const place = (x: number, y: number, z: number, tilt: number, yaw = 0) => at(V3(x, y, z), turn(tilt, yaw, 0));
function across(a: Pose, b: Pose, t: number, lift: number) {
  const u = ss(0, 1, t), p = a.p.clone().lerp(b.p, u);
  p.y += Math.sin(Math.PI * u) * lift;
  return at(p, a.q.clone().slerp(b.q, u));
}

// Slide along the fan first. Turning immediately would sweep the lower
// corner through the thumb. Reverse the slide for a draw into a full hand.
function withdraw(slot: Pose, end: Pose, t: number, lift: number) {
  const away = ss(0, 0.25, t) * (1 - ss(0.25, 0.84, t));
  const card = across(slot, end, (t - 0.2) / 0.8, lift);
  card.p.add(V3(0, away * 0.112, 0).applyQuaternion(slot.q));
  return card;
}

// Dan and Nora hold the fan in the outside hand, with the other free to give and receive.
// The learner leans left. The cards read over the opposite shoulder.
export const holding = { dan: 1, nora: 0, learner: 1 } as const;
function fan(id: Player, t: number, active: boolean): Pose {
  const { x, z, rot } = DINING_SEATS[id], side = holding[id] ? -1 : 1;
  const breath = Math.sin(t * 1.57 + x * 4);
  const mine = id === "learner";
  const local = V3(side * (mine ? 0.286 : 0.116), (mine ? 0.994 : 0.967) + 0.005 * breath, 0.345 + (active ? 0.018 : 0));
  return at(local.applyQuaternion(turn(0, rot, 0)).add(V3(x, 0, z)),
    turn(-0.33 + breath * 0.025, rot + Math.PI + side * 0.12, -side * 0.065));
}
function inHand(f: Pose, i: number, n: number, picked = false) {
  const j = i - (n - 1) / 2, a = j * Math.min(0.165, 0.92 / Math.max(1, n - 1));
  const offset = V3(0.14 * Math.sin(a), (picked ? 0.021 : 0) + 0.14 * (Math.cos(a) - 1), j * 0.0014);
  return at(offset.applyQuaternion(f.q).add(f.p), f.q.clone().multiply(turn(0, 0, -a)));
}
function pond(i: number) {
  return place(X + 0.154 * Math.sin(i * 2.45 + 0.75), TOP + i * 0.0012,
    Z - 0.067 + 0.062 * Math.cos(i * 1.8), DOWN, i * 0.87 - 0.23);
}
const piles = { dan: [0.715, -1.738], nora: [2.28, -1.738], learner: [2.156, -1.144] };
function pair(id: Player, i: number, side: number, settled: number) {
  const [x, z] = piles[id], dir = id === "dan" ? -1 : 1;
  const flat = place(x + dir * (i * 0.028) + side * 0.057, TOP + (i * 2 + side * 0.5 + 0.5) * 0.001,
    z + (id === "learner" ? -1 : 1) * i * 0.013 + 0.012 * side, UP, -dir * 0.06 + side * 0.05);
  const show = place(x - dir * (id === "learner" ? 0 : 0.19) + side * 0.079, 0.948,
    z + (id === "learner" ? -0.083 : 0.102), -0.68, -side * 0.045);
  return settled === 1 ? flat : across(show, flat, settled, 0.012);
}

/** One pool for the whole deck. Each card is in just one place, even when a pair waits for the learner's reply. */
export class FishTable {
  readonly root = new THREE.Group();
  readonly fans: Record<Player, Pose> = { dan: fan("dan", 0, false), nora: fan("nora", 0, false), learner: fan("learner", 0, false) };
  readonly moving = V3();
  private things: Things;
  private paper: THREE.MeshStandardMaterial;
  private sheets = Array.from({ length: 1 + Math.max(...GOFISH_DECKS.map(d => d.words.length)) }, (_, i) => sheet(i));
  private cards: THREE.Mesh[] = [];
  private shadows: THREE.Mesh[] = [];
  private used = 0;
  private shaded = 0;

  constructor({ room, r }: Stage) {
    this.root.name = "real-gofish";
    this.root.visible = false;
    const things = this.things = new Things(r, room, [0.39, 0.34, 0.27], [], 16);
    const { x, z, rot } = DINING_SEATS.learner;
    const chair = things.make("gofish-chair", k => caneChair(k, 0, 0, 0, { wood: HARBOR.oak, pad: HARBOR.navy, seat: 0.47 }));
    chair.position.set(x, 0, z);
    chair.rotation.y = rot;
    // Cover the baked supper shadows with a woven cloth. Leave the rounded oak rim in sight.
    const cloth = things.make("gofish-cloth", k => {
      k.box("linen", X, TABLE, Z, 2.53, 0.003, 1.09, { tint: hex("#3b665f"), bevel: 0.001, skip: "b" });
      for (const s of [-1, 1]) for (const inset of [0.018, 0.026]) {
        const q = { tint: HARBOR.putty, skip: "bnesw", noCast: true };
        k.box("linen", X, CLOTH, Z + s * (0.545 - inset), 2.53 - 2 * inset, 0.0003, 0.003, q);
        k.box("linen", X + s * (1.265 - inset), CLOTH, Z, 0.003, 0.0003, 1.09 - 2 * inset, q);
      }
    });
    this.root.add(chair, cloth);
    // Give the print some of the room’s diffuse fill even in the shade of
    // the pendant. Tint the fill by the same ink as the directly lit paper.
    this.paper = looseMaterial(room.look, {
      roughness: 0.78, envMapIntensity: 1.1, alphaTest: 0.35, emissive: 0xffffff, emissiveIntensity: 0.075,
    }, undefined, "gofish");
    room.scene.add(this.root);
  }

  private draw(pose: Pose, tile: number, shade = false) {
    if (this.used === this.cards.length) {
      const m = new THREE.Mesh(this.sheets[tile], this.paper);
      m.name = "gofish-card";
      m.receiveShadow = true;
      this.cards.push(m);
      this.root.add(m);
    }
    const card = this.cards[this.used++];
    card.geometry = this.sheets[tile];
    card.visible = true;
    card.position.copy(pose.p);
    card.quaternion.copy(pose.q);
    if (shade) {
      if (this.shaded === this.shadows.length) {
        const spot = contact(W * 1.8, H * 1.6, 0.35);
        this.shadows.push(spot);
        this.root.add(spot);
      }
      const spot = this.shadows[this.shaded++];
      spot.visible = true;
      spot.position.copy(pose.p).setY(CLOTH + 0.00025);
      // The contact stays on the cloth whichever side is up.
      spot.quaternion.copy(pose.q).multiply(turn(tile ? -UP : -DOWN, 0, 0));
    }
  }

  update(v: GoFishView, time: number) {
    const { hands, pairs, move, landing } = v, words = GOFISH_DECKS[v.deck].words;
    const tile = (word: Word) => 1 + words.findIndex(w => w.id === word);
    if (this.paper.map !== v.atlas) { this.paper.map = this.paper.emissiveMap = v.atlas; this.paper.needsUpdate = true; }
    this.used = this.shaded = 0;
    for (const id of PLAYERS) this.fans[id] = fan(id, time, v.turn === id);
    if (!v.dealt) {
      for (let i = 0; i < words.length * 2; i++) this.draw(place(X + 0.002 * Math.sin(i), TOP + i * 0.00065, Z, DOWN, -0.08), 0, i === 0);
    } else {
      for (let i = 0; i < v.pond; i++) this.draw(pond(i), 0, true);
      for (const id of PLAYERS) {
        const hand = hands[id], pile = pairs[id], f = this.fans[id];
        const shown = hand.filter(w => !(landing?.owner === id && landing.word === w));
        shown.forEach((word, i) => {
          if (move?.from === id && word === move.word) return;
          const slot = inHand(f, i, shown.length, id === "learner" && v.picked === word);
          const mate = move?.to === id && move.paired && word === move.word;
          this.draw(mate ? withdraw(slot, pair(id, pile.length, -1, 0), move.t, 0.041) : slot, tile(word));
        });
        pile.forEach((word, i) => {
          for (const side of [-1, 1]) this.draw(pair(id, i, side, 1), tile(word), i === 0);
        });
      }
      if (move) {
        const { from, to, word, paired, t } = move;
        const start = from === "pond" ? pond(v.pond) : inHand(this.fans[from], hands[from].indexOf(word), hands[from].length);
        const end = paired ? pair(to, pairs[to].length, 1, 0) : inHand(this.fans[to], hands[to].length, hands[to].length + 1);
        const card = from !== "pond" ? withdraw(start, end, t, 0.073)
          : paired ? across(start, end, t, 0.194)
          : withdraw(end, start, 1 - t, 0.162);
        this.moving.copy(card.p);
        this.draw(card, tile(word));
      }
      if (landing) {
        const { owner, word, t } = landing;
        for (const side of [-1, 1]) this.draw(pair(owner, pairs[owner].length, side, t), tile(word));
      }
    }
    for (let i = this.used; i < this.cards.length; i++) this.cards[i].visible = false;
    for (let i = this.shaded; i < this.shadows.length; i++) this.shadows[i].visible = false;
  }

  clear() { this.paper.map = this.paper.emissiveMap = null; }
  dispose() {
    this.root.removeFromParent();
    this.clear();
    this.paper.dispose();
    for (const g of this.sheets) g.dispose();
    this.things.dispose();
  }
}
