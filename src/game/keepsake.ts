import * as THREE from "three";
import { KIND, type KeepsakeKind, type KeepsakePart } from "../content/keepsakes";

const HOLD_MS = 20_000;
const SHRINK_MS = 400;
const CENTIMETER = 0.01;

function geometry(part: KeepsakePart) {
  switch (part.type) {
    case "box": return new THREE.BoxGeometry(part.width, part.height, part.depth);
    case "cylinder": return new THREE.CylinderGeometry(part.top, part.bottom, part.height, 10);
    case "loop": return new THREE.TorusGeometry(part.radius, part.tube, 5, 10);
    case "sphere": return new THREE.SphereGeometry(part.radius, 16, 10).scale(part.width, part.height, part.depth);
    case "spiral": {
      const points = Array.from({ length: 36 }, (_, i) => {
        const t = i / 35;
        const angle = t * Math.PI * 3.6;
        const r = 0.2 + (part.radius - 0.2) * t;
        return new THREE.Vector3(r * Math.cos(angle), r * Math.sin(angle), 0.3 - 1.15 * t * t);
      });
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 40, 0.23, 6);
    }
  }
}

export function makeKeepsake(kind: KeepsakeKind, materials = new Map<number, THREE.MeshStandardMaterial>()) {
  const group = new THREE.Group();
  group.name = "keepsake";
  group.scale.setScalar(CENTIMETER);
  for (const [index, part] of KIND[kind].shape.entries()) {
    let material = materials.get(part.color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.82 });
      materials.set(part.color, material);
    }
    const rim = kind === "cold_coconut" && index === 1;
    const shell = kind === "cold_coconut" && index === 0;
    const shape = rim ? new THREE.TorusGeometry(5.1, 0.7, 5, 12).rotateX(Math.PI / 2)
      : shell ? new THREE.SphereGeometry(9, 12, 8, 0, Math.PI * 2, 0.6, Math.PI - 0.6).scale(1, 0.72, 1)
      : geometry(part);
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(part.x, part.y, part.z);
    mesh.rotation.z = part.tilt;
    if (rim) mesh.position.y = 5.35;
    group.add(mesh);
    if (rim) {
      // A shallow coconut-meat bowl and opaque water close the view through the opening.
      const liningColor = 0xf1dfbd, waterColor = 0x9da56b;
      if (!materials.has(liningColor)) materials.set(liningColor, new THREE.MeshStandardMaterial({ color: liningColor, side: THREE.DoubleSide, roughness: 0.88 }));
      if (!materials.has(waterColor)) materials.set(waterColor, new THREE.MeshStandardMaterial({ color: waterColor, roughness: 0.35 }));
      const lining = new THREE.Mesh(new THREE.CylinderGeometry(5.1, 3.8, 2.8, 12, 1, true), materials.get(liningColor));
      lining.position.set(0, 3.95, 5); lining.name = "coconut-interior";
      const water = new THREE.Mesh(new THREE.CircleGeometry(3.8, 12).rotateX(-Math.PI / 2), materials.get(waterColor));
      water.position.set(0, 2.6, 5); water.name = "coconut-water";
      group.add(lining, water);
    }
  }
  return group;
}

export class KeepsakeInHand {
  private current: { kind: KeepsakeKind; group: THREE.Group; scale: number; shrinkAt: number; since: number; straw: boolean; large: boolean } | null = null;
  private materials = new Map<number, THREE.MeshStandardMaterial>();
  private readonly handRotation = new THREE.Quaternion();
  private readonly levelRotation = new THREE.Quaternion();
  private readonly forward = new THREE.Vector3();

  get kind() { return this.current?.kind ?? null; }
  focus(out: THREE.Vector3) {
    if (!this.current) return null;
    this.current.group.updateWorldMatrix(true, false);
    return this.current.group.localToWorld(this.current.kind === "cold_coconut" ? out.set(0, 5.35, 5) : out.set(0, 7, 0));
  }

  show(hand: THREE.Group, kind: KeepsakeKind, coconut?: { straw: boolean; large: boolean }) {
    this.clear();
    const group = makeKeepsake(kind, this.materials);
    if (coconut && kind === "cold_coconut") {
      group.scale.multiplyScalar(1.35);
      if (!coconut.straw) group.children.at(-1)!.visible = false;
      if (coconut.large) group.scale.multiplyScalar(1.18);
    }
    hand.add(group);
    this.current = { kind, group, scale: group.scale.x, shrinkAt: performance.now() + (kind === "cold_coconut" ? 150_000 : HOLD_MS),
      since: performance.now(), straw: coconut?.straw ?? true, large: !!coconut?.large };
    this.levelCoconut();
  }

  /** What is held, for a look that draws it by itself (src/game/real/gifts.ts). */
  view() {
    const c = this.current;
    return c && { kind: c.kind, since: c.since, k: Math.max(0, 1 - Math.max(0, performance.now() - c.shrinkAt) / SHRINK_MS), straw: c.straw, large: c.large };
  }

  tick() {
    if (!this.current) return;
    this.levelCoconut();
    const elapsed = performance.now() - this.current.shrinkAt;
    if (elapsed >= SHRINK_MS) this.clear();
    else if (elapsed > 0) this.current.group.scale.setScalar(this.current.scale * (1 - elapsed / SHRINK_MS));
  }

  private levelCoconut() {
    if (this.current?.kind !== "cold_coconut" || !this.current.group.parent) return;
    const group = this.current.group, hand = group.parent!;
    hand.updateWorldMatrix(true, false);
    hand.getWorldQuaternion(this.handRotation);
    this.forward.set(0, 0, 1).applyQuaternion(this.handRotation);
    this.levelRotation.setFromAxisAngle(THREE.Object3D.DEFAULT_UP, Math.atan2(this.forward.x, this.forward.z));
    this.handRotation.invert();
    group.quaternion.copy(this.handRotation).multiply(this.levelRotation);
    // Centre the base over more of the existing palm; retain the rim's level presentation.
    group.position.set(0, 0.055, 0).add(this.forward.set(0, 0, -0.018).applyQuaternion(this.levelRotation)).applyQuaternion(this.handRotation);
  }

  clear() {
    if (!this.current) return;
    const { group } = this.current;
    group.removeFromParent();
    for (const child of group.children) (child as THREE.Mesh).geometry.dispose();
    this.current = null;
  }

  dispose() {
    this.clear();
    for (const material of this.materials.values()) material.dispose();
    this.materials.clear();
  }
}
