// The learner's car on the desert road. Until the garage (../cars/garage.ts) has a real one, the town's saloon stands in
// for it behind the same handle (../cars/types.ts); `carFor` is the one line that chooses.
import * as THREE from "three";
import { CONVERTIBLE, type RealCar } from "../cars/types";
import { Cars } from "../taxi";
import type { Tier } from "../materials";
import { airy } from "./sky";

export type MakeCar = (model: string, paint: THREE.ColorRepresentation) => RealCar;
export const carFor = async (tier: Tier): Promise<{ make: MakeCar; dispose(): void }> => ({ make: (model, paint) => standIn(tier, model, paint), dispose() {} });

/** The town's car (front = +x, all in one piece) as a RealCar (front = +z). */
function standIn(tier: Tier, model: string, paint: THREE.ColorRepresentation): RealCar {
  const c = new THREE.Color(paint), kind = ["taxi", "hatchback", "suv", "pickup", "van"].includes(model) ? model : "sedan", cars = new Cars(tier, [{ model: kind, x: 0, z: 0, rot: 0, y: 0, color: kind === "taxi" ? [1, 1, 1] : [c.r, c.g, c.b] }]), root = new THREE.Group(), body = new THREE.Group(), seen = new Set<THREE.Material>(); let tris = 0;
  cars.update(null, new THREE.Vector3()); cars.shade(0, 0, true); cars.group.rotation.y = -Math.PI / 2; body.add(cars.group); root.add(body); root.name = "desert-car";
  cars.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; const a = m.material as THREE.Material; if (m.visible && !m.name.includes("shade") && !m.name.includes("far")) tris += (m.geometry.index?.count ?? 0) / 3; if (!seen.has(a)) { seen.add(a); if ((a as THREE.MeshStandardMaterial).isMeshStandardMaterial) airy(a); } });
  return { model: kind, root, body, wheel: new THREE.Object3D(), cockpit: CONVERTIBLE, size: [2.14, 0.85, 1.43], roofed: true, tris, go() {}, paint() {}, dispose() { cars.group.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); } }); } };
}
