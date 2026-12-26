// The game still owns its props, tests their bounds and decides when to pick them
// up. Keep our meshes separate so none of that depends on which look is showing.
import * as THREE from "three";
import type { Stranger } from "../../street/world";
import { floorY } from "../../water";
import type { One } from "../folk";
import { looseMaterial } from "../materials";
import type { Street } from "./strangers";
import { isWare, wareShape } from "./wares";
import { findShape, glimmer, isFind } from "./finds";

interface Piece { mesh: THREE.Mesh; shade: THREE.Mesh }
interface Display { side?: number; line?: THREE.Line; pieces: Piece[]; star?: THREE.Sprite }

export class Belongings {
  private displays = new Map<Stranger, Display>();
  private shapes = new Map<string, THREE.BufferGeometry>();
  private light?: THREE.SpriteMaterial;
  private string = new THREE.LineBasicMaterial({ color: "#64442d" });
  private hand = new THREE.Vector3();
  private mat: THREE.Material;
  private plain = new THREE.MeshBasicMaterial();
  constructor(private T: Street) {
    this.mat = looseMaterial({ tier: T.tier }, { vertexColors: true, roughness: 0.72,
      side: THREE.DoubleSide, envMapIntensity: 0.7 }, undefined, "belongings");
  }

  private piece(d: Display, id: string, kind?: string) {
    const key = id + " " + (kind ?? "");
    let shape = this.shapes.get(key);
    if (!shape) {
      shape = isWare(id) ? wareShape(id, kind) : findShape(id, kind);
      this.shapes.set(key, shape);
    }
    const mesh = new THREE.Mesh(shape, this.mat), shade = new THREE.Mesh(shape, this.plain);
    mesh.name = "street-" + id;
    mesh.receiveShadow = true;
    shade.matrixAutoUpdate = false;
    this.T.group.add(mesh);
    this.T.shade.add(shade);
    d.pieces.push({ mesh, shade });
  }

  show(s: Stranger, o: One, me: { x: number; z: number }) {
    const { prop: id, propKind: kind } = s.cast, item = s.item;
    if (!id || !item || (!isFind(id) && !isWare(id))) return false;
    const drop = id === "glove" || id === "wallet" || id === "keys";
    let d = this.displays.get(s);
    if (!d) {
      this.displays.set(s, d = { pieces: [] });
      const fault = id === "bike" ? (s.cast.gender === "f" ? "flat" : "chain") : undefined;
      this.piece(d, id === "fruit" ? "torn" : id, kind ?? fault);
      if (id === "fruit") for (let i = 1; i < s.things.children.length; i++) this.piece(d, id, kind);
      if (id === "kite") {
        // Choose once on arrival so a camera turn never flips the kite.
        const x = this.T.eye ? this.hand.copy(s.person.root.position).project(this.T.eye).x : 0;
        d.side = x < 0 ? 1 : -1;
        const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(39), 3));
        d.line = new THREE.Line(g, this.string);
        d.line.frustumCulled = false;
        this.T.group.add(d.line);
      }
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
        p.y = floor + Math.max(0, p.y - floorY(p.x, p.z) - (id === "wallet" ? 0.01625 : 0.055));
        mesh.rotation.y = Math.atan2(me.x - p.x, me.z - p.z) + 0.36;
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
      // Before the learner helps it repeatedly loses the breeze. Afterward
      // let it climb to the height the game gives it.
      const t = s.seconds ?? 0, helped = Math.min(1, Math.max(0, (s.helpedFor ?? -1) / 2));
      const at = s.person.root.position, yaw = Math.atan2(me.x - at.x, me.z - at.z);
      const lift = 2.03 + 0.56 * Math.sin(2.4 * t - 1.73), side = d.side! * 0.81;
      p.set(at.x + Math.cos(yaw) * side, this.T.floor(at.x, at.z) + lift, at.z - Math.sin(yaw) * side);
      p.lerp(item.position, helped);
      mesh.rotation.set(item.rotation.x, yaw, item.rotation.z, "YXZ");
      const pts = d.line!.geometry.attributes.position;
      o.bones[17].localToWorld(this.hand.set(-0.085, 0, 0));
      for (let i = 0; i <= 12; i++) {
        const u = i/12, sag = (0.075 + 0.016 * Math.sin(t*4 + u*6)) * Math.sin(Math.PI*u);
        pts.setXYZ(i, this.hand.x + u*(p.x-this.hand.x), this.hand.y + u*(p.y-this.hand.y) - sag, this.hand.z + u*(p.z-this.hand.z));
      }
      pts.needsUpdate = true;
    } else if (id === "bread_bag") {
      const { position: at, rotation: facing } = s.person.root;
      mesh.visible = !s.leaving;
      p.set(at.x - 0.29 * Math.sin(facing.y), this.T.floor(at.x, at.z), at.z - 0.29 * Math.cos(facing.y));
      mesh.rotation.y = facing.y;
    } else if (isWare(id)) {
      p.y = floor;
      // The game turns some boards away. Show their fronts, and the bike in profile.
      if (id === "easel") mesh.rotation.y = item.rotation.y;
      else if (!mesh.userData.placed) {
        const yaw = Math.atan2(me.x - p.x, me.z - p.z);
        const edge = this.T.eye ? this.hand.copy(p).project(this.T.eye).x : 0;
        const wide = id === "bike" || id === "cart";
        // Turn a broad shape end-on a little at the edge of a narrow picture.
        mesh.rotation.y = yaw + (wide && Math.abs(edge) > 0.73 ? Math.sign(edge) * (id === "bike" ? 1.13 : 0.87) : id === "bike" ? 0.49 : 0.21);
        mesh.userData.placed = true;
      }
    } else if (id === "fruit") {
      p.y = floor;
      p.x += 0.24; // the torn bag beside the shopper's feet
      for (let i = 1; i < d.pieces.length; i++) {
        const source = s.things.children[i], m = d.pieces[i].mesh;
        const { x, y, z } = source.position;
        m.position.set(x, this.T.floor(x, z) + 0.049 + Math.max(0, y - floorY(x, z) - 0.081), z);
        m.rotation.set(0, i * 2.4, source.rotation.z);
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
      d.line?.removeFromParent(); d.line?.geometry.dispose();
      for (const { mesh, shade } of d.pieces) { mesh.removeFromParent(); shade.removeFromParent(); }
      this.displays.delete(s);
    }
  }

  dispose() {
    this.clearAbsent([]);
    for (const shape of this.shapes.values()) shape.dispose();
    this.shapes.clear();
    this.light?.map?.dispose(); this.light?.dispose();
    this.string.dispose(); this.mat.dispose(); this.plain.dispose();
  }
}
