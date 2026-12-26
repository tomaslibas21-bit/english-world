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
    case "sphere": return new THREE.SphereGeometry(part.radius, 10, 7).scale(1, part.height, 1);
  }
}

export function makeKeepsake(kind: KeepsakeKind, materials = new Map<number, THREE.MeshStandardMaterial>()) {
  const group = new THREE.Group();
  group.name = "keepsake";
  group.scale.setScalar(CENTIMETER);
  for (const part of KIND[kind].shape) {
    let material = materials.get(part.color);
    if (!material) {
      material = new THREE.MeshStandardMaterial({ color: part.color, roughness: 0.82 });
      materials.set(part.color, material);
    }
    const mesh = new THREE.Mesh(geometry(part), material);
    mesh.position.set(part.x, part.y, part.z);
    mesh.rotation.z = part.tilt;
    group.add(mesh);
  }
  return group;
}

export class KeepsakeInHand {
  private current: { kind: KeepsakeKind; group: THREE.Group; shrinkAt: number; since: number } | null = null;
  private materials = new Map<number, THREE.MeshStandardMaterial>();

  get kind() { return this.current?.kind ?? null; }

  show(hand: THREE.Group, kind: KeepsakeKind) {
    this.clear();
    const group = makeKeepsake(kind, this.materials);
    hand.add(group);
    this.current = { kind, group, shrinkAt: performance.now() + HOLD_MS, since: performance.now() };
  }

  /** What is held, for a look that draws it by itself (src/game/real/gifts.ts). */
  view() {
    const c = this.current;
    return c && { kind: c.kind, since: c.since, k: Math.max(0, 1 - Math.max(0, performance.now() - c.shrinkAt) / SHRINK_MS), straw: true, large: false };
  }

  tick() {
    if (!this.current) return;
    const elapsed = performance.now() - this.current.shrinkAt;
    if (elapsed >= SHRINK_MS) this.clear();
    else if (elapsed > 0) this.current.group.scale.setScalar(CENTIMETER * (1 - elapsed / SHRINK_MS));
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
