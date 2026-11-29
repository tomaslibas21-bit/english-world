import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COCONUT_GREEN, coconutShell } from "./world/coconutShape";
import type { TalkReferent } from "./world/talkNatural";
import type { TownTheme } from "./world/theme";

type Cart = NonNullable<NonNullable<TownTheme["beach"]>["cocos"]>;
export type CocosPhase = "machete" | "show" | "chops" | "straw_show" | "named";
export type CoconutOrder = { straw: boolean; large: boolean };

function atCart([x, z, yaw]: Cart, dx: number, y: number, dz = 0.2) {
  return new THREE.Vector3(dx, y, dz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(new THREE.Vector3(x, 0, z));
}

export function cocosReferent(cart: Cart): TalkReferent {
  return {
    lines: ["machete", "show", "chops", "straw_show", "named"], kind: "look", prop: "coconut",
    point: atCart(cart, 0.65, 1.55),
    frame: [atCart(cart, 0.15, 1.10, 0.85), atCart(cart, 1.58, 2.40, 0)],
  };
}

const START_Y = 1.38;
const TOP = Math.PI / 4;

function progress(t: number, from: number, to: number) {
  return THREE.MathUtils.smoothstep(t, from, to);
}

/** Disposable tabletop props. The group enters the scene only during the captioned show. */
export class CocosShow {
  readonly root = new THREE.Group();
  private readonly fruit = new THREE.Group();
  private readonly blade = new THREE.Group();
  private readonly shell: THREE.Mesh;
  private readonly cut: THREE.Mesh;
  private readonly top: THREE.Mesh;
  private readonly straw: THREE.Mesh;
  private readonly materials: THREE.Material[];
  phase: CocosPhase = "machete";
  elapsed = 0;
  private speechSeconds = 2.4;
  private wantsStraw = false;

  constructor(cart: Cart) {
    const green = new THREE.MeshStandardMaterial({ color: COCONUT_GREEN, roughness: 0.85 });
    const flesh = new THREE.MeshStandardMaterial({ color: "#fff2c9", roughness: 0.85 });
    const pink = new THREE.MeshStandardMaterial({ color: "#e4007c", roughness: 0.8 });
    const metal = new THREE.MeshStandardMaterial({ color: "#bfcbd4", metalness: 0.25, roughness: 0.45 });
    const wood = new THREE.MeshStandardMaterial({ color: "#593a2a", roughness: 0.9 });
    this.materials = [green, flesh, pink, metal, wood];
    this.shell = new THREE.Mesh(coconutShell(TOP, Math.PI - TOP), green);
    this.top = new THREE.Mesh(coconutShell(0, TOP), green);
    this.cut = new THREE.Mesh(new THREE.CircleGeometry(Math.sin(TOP) * 0.15, 6).rotateX(-Math.PI / 2)
      .translate(0, Math.cos(TOP) * 0.162, 0), flesh);
    this.straw = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.23, 5), pink);
    this.straw.rotation.z = -0.20;
    this.fruit.add(this.shell, this.cut, this.top, this.straw);

    const bladeParts = [
      new THREE.BoxGeometry(0.42, 0.09, 0.025).translate(-0.28, 0.025, 0),
      new THREE.BoxGeometry(0.12, 0.07, 0.024).translate(-0.50, 0.04, 0),
    ];
    const bladeMesh = new THREE.Mesh(mergeGeometries(bladeParts)!, metal);
    bladeParts.forEach(part => part.dispose());
    this.blade.add(bladeMesh, new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.052, 0.05), wood));
    this.root.name = "cocos-show";
    this.root.position.copy(atCart(cart, 0.52, 0));
    this.root.rotation.y = cart[2];
    this.root.add(this.fruit, this.blade);
  }

  cue(scene: THREE.Scene, phase: CocosPhase, order: CoconutOrder) {
    this.phase = phase;
    this.elapsed = 0;
    this.wantsStraw = order.straw;
    this.fruit.scale.setScalar(order.large ? 1.18 : 1);
    this.pose(0);
    scene.add(this.root);
  }

  speechDuration(seconds: number) {
    this.speechSeconds = Math.max(0.9, seconds);
  }

  /** The native playback clock keeps the three strikes on the spoken count, including slow playback. */
  tick(dt: number, playbackSeconds?: number, loading = false) {
    if (!this.root.parent || loading) return;
    this.elapsed = playbackSeconds === undefined ? this.elapsed + dt : Math.max(this.elapsed, playbackSeconds);
    this.pose(this.elapsed);
  }

  private pose(t: number) {
    this.fruit.position.set(0, START_Y, 0);
    this.fruit.rotation.set(0, 0, 0);
    this.blade.position.set(0.45, 1.66, 0);
    this.blade.rotation.set(0, -0.12, -1.15);
    this.blade.visible = this.phase === "machete" || this.phase === "chops";
    this.top.position.set(0, 0, 0);
    this.top.rotation.z = 0;
    const open = this.phase === "straw_show" || this.phase === "named";
    this.cut.visible = open;
    this.top.visible = !open;
    this.straw.visible = this.wantsStraw && open;
    this.straw.position.set(0.02, 0.21, 0);

    if (this.phase === "machete") {
      const flourish = progress(t, 0.15, 1.55);
      this.blade.position.y += 0.17 * Math.sin(Math.PI * flourish);
      this.blade.rotation.z += Math.PI * 2 * flourish;
    }
    if (this.phase === "show") {
      const turn = progress(t, 0.15, 1.65);
      const toss = Math.sin(Math.PI * turn);
      this.fruit.position.set(-0.18 * toss, START_Y + 0.56 * toss, -0.05 * toss);
      this.fruit.rotation.set(0.16 * toss, turn * Math.PI * 2, -0.24 * toss);
    }
    if (this.phase === "chops") {
      // The pause after "dos" leaves the third strike near the end of the recorded count.
      const hits = [0.13, 0.40, 0.86].map(fraction => fraction * this.speechSeconds);
      const strike = Math.max(...hits.map(at => Math.max(0, 1 - Math.abs(t - at) / 0.13)));
      this.blade.rotation.z += 1.68 * strike;
      this.blade.position.y -= 0.15 * strike;
      this.fruit.rotation.z = -0.035 * strike;
      const lid = progress(t, hits[2], hits[2] + 0.7);
      this.cut.visible = t >= hits[2];
      this.top.position.set(-0.40 * lid, 0.25 * Math.sin(Math.PI * lid) - 0.29 * lid, -0.07 * lid);
      this.top.rotation.z = Math.PI * 1.6 * lid;
      this.top.visible = lid < 1;
      this.blade.visible = t < hits[2] + 0.25;
    }
    if (this.phase === "straw_show") {
      this.straw.position.y += 0.28 * (1 - progress(t, 0.15, 0.7));
    }
    if (this.phase === "named") {
      const handover = progress(t, 0.3, 1.6);
      this.fruit.position.z += 0.65 * handover;
      this.fruit.position.y -= 0.18 * handover;
      this.fruit.rotation.x = -0.10 * handover;
    }
  }

  stop() { this.root.removeFromParent(); }

  dispose() {
    this.stop();
    this.root.traverse(obj => { if (obj instanceof THREE.Mesh) obj.geometry.dispose(); });
    this.materials.forEach(material => material.dispose());
  }
}
