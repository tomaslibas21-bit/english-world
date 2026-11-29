import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { COCONUT_GREEN, coconutShell } from "./world/coconutShape";
import type { TalkReferent } from "./world/talkNatural";
import type { TownTheme } from "./world/theme";

type Cart = NonNullable<NonNullable<TownTheme["beach"]>["cocos"]>;
export type CoconutOrder = { straw: boolean; large: boolean };

function atCart([x, z, yaw]: Cart, dx: number, y: number, dz = 0.2) {
  return new THREE.Vector3(dx, y, dz).applyAxisAngle(THREE.Object3D.DEFAULT_UP, yaw).add(new THREE.Vector3(x, 0, z));
}

export function cocosReferent(cart: Cart): TalkReferent {
  return {
    lines: ["show"], kind: "look", prop: "coconut",
    point: atCart(cart, 0.48, 1.46),
    frame: [atCart(cart, 0.28, 1.25), atCart(cart, 0.68, 1.99)],
  };
}

const START_Y = 1.38;
const OPEN_AT = 1.68;
const STRAW_AT = 2.37;
const LENGTH = 4.85;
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
  private elapsed = 0;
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

  play(scene: THREE.Scene, order: CoconutOrder) {
    this.elapsed = 0;
    this.wantsStraw = order.straw;
    this.fruit.scale.setScalar(order.large ? 1.18 : 1);
    this.pose(0);
    scene.add(this.root);
  }

  tick(dt: number) {
    if (!this.root.parent) return;
    this.elapsed += dt;
    if (this.elapsed >= LENGTH) this.stop();
    else this.pose(this.elapsed);
  }

  private pose(t: number) {
    const toss = Math.sin(Math.PI * progress(t, 0.16, 1.42));
    const turn = progress(t, 0.2, 1.42);
    this.fruit.position.set(-0.18 * toss, START_Y + 0.56 * toss, -0.05 * toss);
    this.fruit.rotation.set(0.16 * toss, turn * Math.PI * 2, -0.24 * toss);

    const swing = progress(t, 1.32, OPEN_AT);
    const rest = progress(t, 1.85, 2.30);
    this.blade.position.set(0.45 - 0.10 * swing, 1.64 + 0.32 * Math.sin(Math.PI * swing) - 0.38 * rest, -0.24 * rest);
    this.blade.rotation.set(0, -0.12, -1.15 + 1.68 * swing - 0.56 * rest);
    this.blade.visible = t < 2.33;

    const lid = progress(t, OPEN_AT, 2.32);
    this.top.position.set(-0.40 * lid, 0.21 * Math.sin(Math.PI * lid) - 0.29 * lid, -0.07 * lid);
    this.top.rotation.z = 1.25 * lid;
    this.top.visible = t < 2.35;
    this.cut.visible = t >= OPEN_AT;
    this.straw.visible = this.wantsStraw && t >= STRAW_AT;
    this.straw.position.set(0.02, 0.21 + 0.26 * (1 - progress(t, STRAW_AT, 2.89)), 0);
  }

  stop() { this.root.removeFromParent(); }

  dispose() {
    this.stop();
    this.root.traverse(obj => { if (obj instanceof THREE.Mesh) obj.geometry.dispose(); });
    this.materials.forEach(material => material.dispose());
  }
}
