// The game still owns its props, tests their bounds and decides when to pick them
// up. Keep our meshes separate so none of that depends on which look is showing.
import * as THREE from "three";
import { EDITION } from "../../../edition";
import type { Stranger } from "../../street/world";
import { floorY } from "../../water";
import type { One } from "../folk";
import { looseMaterial } from "../materials";
import type { Street } from "./strangers";
import { chair } from "./puestos";
import { handShape, inHand } from "./handiwork";
import { isWare, wareShape } from "./wares";
import { findShape, glimmer, isFind } from "./finds";

interface Piece { mesh: THREE.Mesh; shade: THREE.Mesh }
interface Display { source: THREE.Object3D; pieces: Piece[]; star?: THREE.Sprite; offset?: THREE.Vector3 }

export class Belongings {
  private displays = new Map<Stranger, Display>();
  private shapes = new Map<string, THREE.BufferGeometry>();
  private light?: THREE.SpriteMaterial;
  private mat: THREE.Material;
  private plain = new THREE.MeshBasicMaterial();
  constructor(private T: Street) {
    this.mat = looseMaterial({ tier: T.tier }, { vertexColors: true, roughness: 0.72,
      side: THREE.DoubleSide, envMapIntensity: 0.7 }, undefined, "belongings");
  }

  private shape(id: string, kind?: string) {
    const key = id + " " + (kind ?? "");
    let shape = this.shapes.get(key);
    if (!shape) {
      if (id === "sail" && EDITION.id === "en") shape = wareShape("kite", kind);
      else shape = id === "seat" ? chair() : inHand(id) ? handShape(id, kind) : isWare(id) ? wareShape(id, kind) : findShape(id, kind);
      this.shapes.set(key, shape);
    }
    return shape;
  }

  // Keep the solved grip and all of its movement. Replace just the object in it.
  hands(s: Stranger, o: One) {
    const id = s.cast.prop;
    if (!id) return;
    const gift = id === "coffee_cup" || id === "postcard" || id === "pie" || id === "bracelet" || id === "fruit_cup";
    if (!gift && !inHand(id)) return;
    const h = o.live()?.things[0];
    if (!h) return;
    // TownActor adds its gift to the right hand and hides it on acceptance.
    if (gift && "rightHand" in s.person && s.person.rightHand instanceof THREE.Object3D) {
      h.m.visible = s.person.rightHand.children.at(-1)?.visible ?? true;
    }
    if (!inHand(id)) return;
    if (h.m.material !== this.mat) {
      h.m.geometry = this.shape(id, id === "fruit_cup" ? s.cast.id : undefined);
      h.m.material = this.mat;
      h.m.name = "street-" + id;
      h.m.onBeforeRender = THREE.Mesh.prototype.onBeforeRender;
    }
    if (id === "chair_fan") h.spin = 0.18 + 0.75 * Math.sin(o.t * 6.4);
  }

  private piece(d: Display, id: string, kind?: string) {
    const shape = this.shape(id,kind);
    const mesh = new THREE.Mesh(shape, this.mat), shade = new THREE.Mesh(shape, this.plain);
    mesh.name = "street-" + id;
    mesh.receiveShadow = true;
    shade.matrixAutoUpdate = false;
    this.T.group.add(mesh);
    this.T.shade.add(shade);
    d.pieces.push({ mesh, shade });
  }

  show(s: Stranger, o: One, me: { x: number; z: number }) {
    const { prop: id, propKind: kind } = s.cast;
    // Keep hold of the original even when TownActor moves it to the hand.
    let d = this.displays.get(s);
    const item = d?.source ?? s.things.children[0];
    if (!id || !item || (id !== "chair_fan" && id !== "kite" && !isFind(id) && !isWare(id))) return false;
    const drop = id === "glove" || id === "wallet" || id === "keys" || id === "sunglasses";
    if (!d) {
      // A drop consists of an item and its glint. With only one child left
      // we might be arriving after pickup. Never turn the glint into a glove.
      if (drop && s.things.children.length < 2) return false;
      this.displays.set(s, d = { source: item, pieces: [] });
      if (id === "kite") { this.piece(d, "sail", kind); this.piece(d, "thread"); }
      else if (id === "bike") {
        // The boy in Puerto Colibrí has a jammed pedal. In Maple Harbor he fell.
        const small = EDITION.id === "en" ? "fallen" : "small";
        this.piece(d, id, kind === "small" ? small : s.cast.gender === "f" ? "flat" : "chain");
      } else this.piece(d, id === "fruit" ? "torn" : id === "chair_fan" ? "seat" : id, kind);
      if (id === "fruit") for (let i = 1; i < s.things.children.length; i++) this.piece(d, id, kind);
      if (drop) {
        d.star = new THREE.Sprite(this.light ??= glimmer());
        this.T.group.add(d.star);
      }
    }
    const { mesh } = d.pieces[0], p = mesh.position;
    mesh.visible = item.visible;
    p.copy(item.position);
    const floor = this.T.floor(p.x, p.z) + 0.004;
    if (drop) {
      if (item.parent === s.things) {
        p.y = floor + Math.max(0, p.y - floorY(p.x, p.z) - 0.055);
        if (!mesh.userData.placed) { mesh.rotation.y = Math.atan2(me.x - p.x, me.z - p.z) + 0.36; mesh.userData.placed = true; }
      } else {
        const hand = o.bones[17];
        hand.localToWorld(p.set(-0.075, 0, 0));
        hand.getWorldQuaternion(mesh.quaternion);
      }
      const flash = s.things.children.at(-1);
      const star = d.star!;
      star.visible = !!flash?.visible && item.parent === s.things;
      if (star.visible) {
        star.position.copy(p); star.position.y += 0.135;
        star.scale.setScalar(0.16 + 0.18 * flash!.scale.x);
      }
    } else if (id === "kite") {
      // The game flies it 7.6 m up, out of the walking picture. Let it rise on
      // a short line. Keep the game's dips and turns.
      const boy = s.person.root.position, cord = d.pieces[1].mesh, spool = o.live()?.things[0]?.m; // (live: the boy may not have been drawn yet when his kite is)
      // In portrait he can stand near either edge. Let it rise above his
      // shoulder towards the learner, with the end of the tail still clear of his head.
      const narrow = this.T.tier === "phone", yaw = o.s.rot, forward = narrow ? 2.32 : -1.6;
      const side = (narrow ? -0.18 : -1.14) + (p.x - boy.x - 1.5) * (narrow ? 0.12 : 0.36);
      p.set(boy.x + Math.cos(yaw)*side + Math.sin(yaw)*forward,
        this.T.floor(boy.x,boy.z) + (narrow ? 2.98 : 2.44) + (p.y - boy.y - 7.6)*0.43,
        boy.z - Math.sin(yaw)*side + Math.cos(yaw)*forward);
      mesh.rotation.set(item.rotation.x - 0.12, yaw + item.rotation.y, item.rotation.z);
      spool?.localToWorld(cord.position.set(0,0.086,0));
      // The visitor is posed after us. On the first tick the reel is still at the origin.
      cord.visible = !!spool && item.visible && o.x < 1e3;
      cord.scale.z = cord.position.distanceTo(p);
      cord.lookAt(p); // Keep the bow down, whichever way he faces.
    } else if (id === "chair_fan") {
      p.set(o.s.x, this.T.floor(o.s.x, o.s.z), o.s.z);
      mesh.rotation.y = o.s.rot;
    } else if (id === "cart" && (kind === "elotes" || kind === "esquites" || kind === "marquesitas")) {
      // The cart can stand on either side. Keep its long edge square to the
      // vendor and allow the same space for their swinging hand either way.
      if (!d.offset) {
        d.offset = p.clone().sub(s.person.root.position).setY(0).setLength(0.12);
        mesh.rotation.y = -item.rotation.y;
      }
      p.add(d.offset);
      p.y = this.T.floor(p.x,p.z) + 0.004;
    } else if (isWare(id)) {
      p.y = floor;
      // The game turns some boards away. Show their fronts, and the bike in profile.
      if (id === "easel") mesh.rotation.y = item.rotation.y;
      else if (!mesh.userData.placed) {
        mesh.rotation.y = Math.atan2(me.x - p.x, me.z - p.z) + (id === "bike" ? 0.49 : 0.21);
        mesh.userData.placed = true;
      }
    } else if (id === "fruit") {
      // The first fruit stops 38 cm to the right of the shopper.
      p.x -= 0.45; p.z -= 0.06; mesh.rotation.y = Math.PI;
      p.y = this.T.floor(p.x, p.z) + 0.004;
      for (let i = 1; i < d.pieces.length; i++) {
        const source = s.things.children[i], m = d.pieces[i].mesh;
        const { x, y, z } = source.position;
        const bounce = Math.max(0, y - floorY(x, z) - 0.081);
        const radius = kind === "limes" ? 0.031 : kind === "mangos" ? 0.045 : 0.048;
        m.position.set(x, this.T.floor(x, z) + radius + bounce, z);
        m.rotation.set(0, i * 2.4, source.rotation.z - (i + 3));
      }
    } else {
      p.y = floor + Math.max(0, p.y - floorY(p.x, p.z) - 0.05);
      mesh.quaternion.copy(item.quaternion);
    }
    for (const { mesh, shade } of d.pieces) {
      shade.visible = mesh.visible;
      mesh.updateMatrix();
      shade.matrix.copy(mesh.matrix);
      shade.matrixWorldNeedsUpdate = true;
    }
    return true;
  }

  clearAbsent(here: readonly Stranger[]) {
    for (const [s, d] of this.displays) if (!here.includes(s)) {
      d.star?.removeFromParent();
      for (const { mesh, shade } of d.pieces) { mesh.removeFromParent(); shade.removeFromParent(); }
      this.displays.delete(s);
    }
  }

  dispose() {
    this.clearAbsent([]);
    for (const shape of this.shapes.values()) shape.dispose();
    this.shapes.clear();
    this.light?.map?.dispose(); this.light?.dispose();
    this.mat.dispose(); this.plain.dispose();
  }
}
