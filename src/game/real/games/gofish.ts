// Go Fish in Dan and Nora's house. The game's own camera leaves the lower part of the picture for the learner's hand.
import type * as THREE from "three";
import { DINING_SEATS } from "../../gofish/framing";
import { PLAYERS, type Npc, type Player } from "../../gofish/logic";
import type { GoFishView } from "../../gofish/mode";
import { BALL, CLA, FOOT, HEAD, NECK, S1, S2, S3, SIDE, THIGH, Q4, V3, frame, near, turn, type Paw, type Puppet } from "../cars/puppet";
import { Actor3, Me, walkOf, type Figure, type Grip } from "./figure";
import { CLOTH, FishTable, holding } from "./gofish-things";
import { contact } from "./small";
import type { Scene, Stage } from "./types";

const HOSTS = ["dan", "nora"] as const;
const eyes = (id: Player) => {
  const seat = DINING_SEATS[id];
  return V3(seat.x, id === "nora" ? 1.21 : 1.29, seat.z);
};

/** Sit a little forward, weight on one hip, feet offset under the table. */
function sit(p: Puppet, time: number, yaw: number, down: number) {
  const breath = Math.sin(time * 1.49);
  p.sit(V3(0.022, 0.587, -0.024), turn(-0.15, 0, 0));
  turn(0.14, 0.07, -0.18, p.L[S1]);
  turn(0.10, 0.035, -0.09, p.L[S2]);
  turn(0.05 + 0.012 * breath, 0.13 * yaw, 0.038, p.L[S3]);
  turn(0.07 + 0.17 * down, 0.35 * yaw, 0.08, p.L[NECK]);
  turn(-0.13 + 0.21 * down, 0.52 * yaw, 0.1, p.L[HEAD]);
  for (const s of [0, 1]) p.L[CLA + s * SIDE].identity();
  p.fk();
  for (const s of [0, 1]) {
    const o = s * SIDE, side = s ? -1 : 1, foot = turn(0, side * 0.18, 0);
    const heel = V3().subVectors(p.J[FOOT + o], p.J[BALL + o]).applyQuaternion(foot);
    heel.add(V3(side * 0.147, p.J[BALL + o].y + 0.012, s ? 0.57 : 0.69));
    p.limb(THIGH + o, heel, V3(side * 0.14, 0.42, 1), foot);
    p.L[BALL + o].identity();
  }
}

// The cast have two bones in each finger and the learner has three. Keep the
// fingertips extended against the backs of the cards and the thumb on the face.
const pinches = new WeakMap<Figure, Grip>();
function pinch(fig: Figure, s: 0 | 1) {
  let g = pinches.get(fig);
  if (!g) {
    const base = fig.grip(s, 0.007, { slant: 0.18, deep: 0.89 });
    const cast = base.deg[1].length === 2;
    const thumb = cast ? [9, 3, 23] : [37, 0, 15, -20];
    const deg = base.deg.map(([bend], i) => {
      if (!i) return thumb;
      return cast ? [bend - [0, 0, 20, 23, 2][i], 0] : [bend - [0, 0, 16, 15, 0][i], 12, 4];
    });
    g = { ...base, deg };
    pinches.set(fig, g);
  }
  return g;
}

// The fingertip that lies lowest varies with the hand. Figure.touch locates
// the index and middle pads, but a relaxed thumb can hang below them.
const clearances = new WeakMap<Paw, number>();
function aboveCloth(paw: Paw, grip: Grip, sign: number) {
  let lift = clearances.get(paw);
  if (lift === undefined) {
    const rot = frame(Q4(), V3(-sign, 0, -0.16), V3(0, -1, 0.12)).multiply(grip.hold);
    paw.lay(grip.deg);
    let low = 0;
    for (let i = 0; i < 5; i++) {
      for (const point of paw.chain(i)) low = Math.min(low, point.sub(grip.c).applyQuaternion(rot).y);
    }
    lift = 0.006 - low;
    clearances.set(paw, lift);
  }
  return lift;
}

/** Pinch the lower outside edge. The spare hand rests at the table edge and follows a pass. */
function hands(fig: Figure, id: Player, table: FishTable, v: GoFishView, shadow: THREE.Mesh) {
  const s = holding[id], side = s ? -1 : 1, { p, q } = table.fans[id], seat = DINING_SEATS[id];
  const cards = v.dealt && v.hands[id].some(word => !(v.landing?.owner === id && word === v.landing.word));
  const move = v.move, give = move?.from === id, take = move?.to === id;
  const reach = move && (give || take) ? Math.sin(Math.PI * move.t) : 0;
  const local = (x: number, y: number, z: number) => V3(x, y, z).applyQuaternion(turn(0, seat.rot, 0));
  const rest = (hand: 0 | 1, sign: number, lift: number) => {
    const grip = fig.touch(hand, 0.003), gap = aboveCloth(fig.paw(hand), grip, sign);
    const at = local(sign * (0.214 - lift * 0.045), CLOTH + gap + lift * 0.109, 0.46 + 0.108 * lift);
    at.add(V3(seat.x, 0, seat.z));
    fig.reach[hand] = { at, up: local(-sign, 0, -0.16), palm: local(0, -1, 0.12 + lift * 0.4),
      grip, elbow: local(sign * 0.94, -0.65, -0.4), k: 1 };
    return at;
  };
  if (cards) {
    fig.reach[s] = {
      at: V3(-side * 0.103, -0.068, 0).applyQuaternion(q).add(p),
      up: V3(side * 0.06, 1, 0).applyQuaternion(q),
      palm: V3(side, 0, 0.08).applyQuaternion(q),
      grip: pinch(fig, s),
      elbow: local(side * 0.85, -0.78, -0.3), k: 1,
    };
  } else rest(s, side, 0);
  const at = rest(s ? 0 : 1, -side, reach);
  shadow.position.copy(at).setY(CLOTH + 0.0004);
  shadow.scale.setScalar(1 - 0.45 * reach).multiply(V3(0.205, 1, 0.188));
}

export function goFishScene(stage: Stage): Scene<GoFishView> {
  const { hero, room, cast, r } = stage, table = new FishTable(stage), me = new Me(hero);
  const shades = { dan: contact(0.2, 0.16), nora: contact(0.2, 0.16), learner: contact(0.2, 0.16) };
  table.root.add(...Object.values(shades));
  const away: THREE.Object3D[] = [];
  let time = 0, yaw = 0, down = 0;
  const seat = DINING_SEATS.learner;
  const hosts = new Map<Npc, { actor: Actor3; restore: () => void }>();
  const invite = (id: Npc) => {
    const n = cast.get(id);
    if (!n || hosts.has(id)) return;
    const { place, work, look, listen, side } = n, { root, life } = n;
    const pos = root.position.clone(), rot = root.rotation.y, visible = root.visible;
    const cup = life.thing, hadCup = cup?.visible, shade = life.touch.mesh.visible;
    const actor = new Actor3(n, walkOf(hero), r), spot = DINING_SEATS[id];
    n.place = { pose: "sit", seat: 0.5, desk: { y: CLOTH, z: 0.36 } };
    n.work = null;
    n.side = 0;
    root.visible = true;
    actor.put(spot.x, spot.z, spot.rot);
    hosts.set(id, { actor, restore() {
      n.say(null);
      Object.assign(n, { place, work, look, listen, side });
      root.position.copy(pos);
      root.rotation.y = rot;
      root.visible = visible;
      life.touch.mesh.visible = shade;
      if (cup) cup.visible = !!hadCup;
    } });
  };
  return {
    ready: Promise.resolve(), own: new Set(HOSTS), mine: true,
    enter() {
      time = yaw = down = 0;
      room.group.traverse(o => {
        if (o.visible && (o.name.endsWith("#dinner-props") || o.name.endsWith("#dinner-chairs"))) {
          away.push(o);
          o.visible = false;
        }
      });
      table.root.visible = true;
      for (const id of HOSTS) invite(id);
      hero.things = hero.chat = false;
      hero.root.position.set(seat.x, 0, seat.z);
      hero.root.rotation.y = seat.rot;
      hero.look = null;
      me.body = p => sit(p, time, yaw, down);
      me.on();
    },
    feet: () => PLAYERS.map(id => {
      const { x, z, rot } = DINING_SEATS[id];
      return [x, z, rot, true];
    }),
    update({ dt, now, cam, size, actors }) {
      time += dt;
      table.update(now, time);
      const { speaker, target, turn: current, move } = now;
      const partner = speaker && speaker !== "learner" ? speaker : target ?? current;
      yaw = near(yaw, partner === "dan" ? 0.26 : partner === "nora" ? -0.4 : 0, dt, 5);
      down = near(down, move || now.landing || now.step === "fish" ? 1 : 0.18, dt, 5);
      hands(me, "learner", table, now, shades.learner);
      hero.update(dt, 0, 0, cam, size.y);
      for (const id of HOSTS) {
        invite(id);
        const actor = hosts.get(id)?.actor;
        if (!actor) continue;
        const to = speaker === id ? target : speaker ?? current;
        const look = move ? table.moving : to && to !== id ? eyes(to) : table.fans[id].p;
        hands(actor, id, table, now, shades[id]);
        actor.update(dt, cam, size.y, { rot: DINING_SEATS[id].rot, look, ch: actors.find(a => a.id === id)?.ch,
          listen: !!speaker && speaker !== id, shade: 5 });
        if (actor.npc.life.thing) actor.npc.life.thing.visible = false;
        actor.npc.life.touch.mesh.visible = false;
      }
    },
    leave() {
      if (!table.root.visible) return;
      table.root.visible = false;
      table.clear();
      for (const o of away.splice(0)) o.visible = true;
      for (const h of hosts.values()) h.restore();
      hosts.clear();
      me.body = null;
      me.off();
      hero.things = true;
      hero.look = null;
    },
    dispose() { this.leave(); table.dispose(); },
  };
}
