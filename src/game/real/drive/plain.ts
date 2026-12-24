// Until the garage has every model: the town's plain cars (taxi.ts) as cars one can sit in and drive.
import * as THREE from "three";
import { CONVERTIBLE, type RealCar } from "../cars/types";
import type { V3 } from "../kit";
import type { Tier } from "../materials";
import { BODIES, Cars } from "../taxi";

export function plain(tier: Tier, model: string, kind: string, paint: THREE.ColorRepresentation): RealCar {
  const b = BODIES[kind === "taxi" ? "sedan" : kind], c = new THREE.Color(paint), one = { model: kind, x: 0, z: 0, rot: 0, y: 0, color: [1, 1, 1] as [number, number, number] }, cars = new Cars(tier, [one]), root = new THREE.Group(), body = new THREE.Group(), long = model === "bus" ? 2 : model === "colectivo" ? 1.1 : 1;
  const wear = (q: THREE.ColorRepresentation) => { c.set(q); one.color = kind === "taxi" ? [1, 1, 1] : [c.r, c.g, c.b]; cars.update(null, new THREE.Vector3()); }; wear(paint); cars.group.rotation.y = -Math.PI / 2; cars.group.scale.set(long, long > 1.5 ? 1.45 : 1, long > 1.5 ? 1.25 : 1); body.add(cars.group); root.add(body); root.name = "plain-car"; const roof = b.roof - 1.425, S = CONVERTIBLE;
  const up = (s: typeof S.driver) => ({ ...s, hip: [s.hip[0] * 0.92, s.hip[1] + roof * 0.72 + 0.03, s.hip[2] + 0.12] as V3, floor: s.floor + roof * 0.5 });
  return { model: kind, root, body, wheel: new THREE.Object3D(), cockpit: { ...S, driver: up(S.driver), passenger: up(S.passenger), back: S.back.map(up), wheel: { ...S.wheel, at: [S.wheel.at[0] * 0.92, S.wheel.at[1] + roof * 0.72, S.wheel.at[2] + 0.12] } }, size: [b.A * long, b.B, b.roof], roofed: true, tris: 0, stands: { front: b.wx[0] * long, back: b.wx[1] * long, side: b.B - 0.12, r: b.wr }, go() {}, paint: wear, dispose() { root.removeFromParent(); cars.group.traverse((o) => { const m = o as THREE.InstancedMesh; if (m.isMesh) { m.geometry.dispose(); (m.material as THREE.Material).dispose(); m.dispose?.(); } }); } };
}
