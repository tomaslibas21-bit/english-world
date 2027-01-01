// The town's small life: whatever moves besides people and cars. It comes in once the town stands (nobody waits for it), a part at a time, so that
// no single moment gets long. animals.ts: dogs, cats, birds, iguanas, crabs, butterflies; airs.ts: wind in cloth, steam, smoke, fans, lights, a kite;
// wheels.ts: a scooter, a bicycle, the bread man's tricycle, a rowing boat.
import * as THREE from "three";
import { breath, warm } from "../shaders/warm";
import { unseen } from "../shaders/stroke";
import type { LifeKit, Now, Part } from "./part";

export interface Life { update(dt: number, cam: THREE.PerspectiveCamera | null, me: THREE.Vector3): void; readonly parts: Part[]; /** settles when all of it is there */ ready: Promise<void>; dispose(): void }
const PARTS: [string, () => Promise<(K: LifeKit) => Promise<Part> | Part>][] = [
  ["animals", () => import("./animals").then((m) => m.makeAnimals)],
  ["airs", () => import("./airs").then((m) => m.makeAirs)],
  ["wheels", () => import("./wheels").then((m) => m.makeWheels)],
];
export function makeLife(K: LifeKit): Life {
  const group = new THREE.Group(), shade = new THREE.Group(), parts: Part[] = [], was = new THREE.Vector3(1e6, 0, 0), now: Now = { dt: 0, t: 0, eye: new THREE.Vector3(), cam: null, me: new THREE.Vector3(), speed: 0 }; let gone = false; group.name = "real-life"; K.stage.group.add(group); K.stage.moving.add(shade);
  const come = async () => { for (const [name, get] of PARTS) { try { const p = await (await get())(K); if (gone) { p.dispose(); return; } await warm(K.renderer, K.tier === "pc", p.group, K.stage.group.parent as THREE.Scene, now.cam ?? new THREE.PerspectiveCamera()).catch(() => 0); if (!gone) await unseen(K.renderer, K.tier === "pc", p.group, K.stage.group.parent as THREE.Scene, new THREE.PerspectiveCamera(), true, () => gone).catch(() => 0); if (gone) { p.dispose(); return; } parts.push(p); group.add(p.group); if (p.shade) shade.add(p.shade); } catch (e) { console.warn("small life: " + name, e); } await breath(); } };
  return { parts, ready: come(),
    update(dt, cam, me) { const d = Math.hypot(me.x - was.x, me.z - was.z); if (dt > 0) { const v = d > 4 ? 0 : d / dt; now.speed += (v - now.speed) * Math.min(1, dt * 10); } was.copy(me); now.dt = dt; now.t += dt; now.me.copy(me); now.cam = cam; if (cam) now.eye.copy(cam.position); else now.eye.copy(me); for (const p of parts) p.update(now); },
    dispose() { gone = true; group.removeFromParent(); shade.removeFromParent(); for (const p of parts) p.dispose(); } };
}
