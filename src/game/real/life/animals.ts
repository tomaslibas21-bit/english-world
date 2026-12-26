// All the animals of the town (pets.ts, flocks.ts, sands.ts): what each does goes on everywhere, but only those one can see, or whose shade one sees, are bent into
// their pose and handed to the graphics card.
import * as THREE from "three";
import { breath } from "../turns";
import type { LifeKit, Part } from "./part";
import { cats, dogs } from "./pets";
import { grackles, gulls, pelicans, pigeons } from "./flocks";
import { crabs, iguanas, moths } from "./sands";
import { Yard, type Habit } from "./yard";
import { Shade, loadZoo, type Beast } from "./zoo";

export async function makeAnimals(K: LifeKit): Promise<Part> {
  const zoo = await loadZoo(`${K.at}life${K.tier === "pc" ? "" : "-s"}.${K.ext ?? "bin"}`), group = new THREE.Group(), Y = new Yard(K), own: Habit[] = []; group.name = "animals";
  for (const make of [() => dogs(K, Y, zoo, group), () => cats(K, Y, zoo), () => pigeons(K, Y, zoo), () => grackles(K, Y, zoo), () => gulls(K, Y, zoo), () => pelicans(K, zoo), () => iguanas(K, zoo), () => crabs(K, Y, zoo, group), () => moths(K, zoo)]) { const h = make(); own.push(h); group.add(h.herd.group); await breath(); }
  const shade = new Shade(K.tier === "pc" ? 9000 : 5000, K.tier === "pc" ? 13000 : 7000); group.add(shade.under); const near: Beast[] = [], see = new THREE.Frustum(), m = new THREE.Matrix4(), floors = new Map<Beast, Habit>(), floor = (b: Beast) => { let h = floors.get(b); if (!h) floors.set(b, (h = own.find((q) => q.herd.all.includes(b))!)); return h.floor(b); }, /* (a dog can join later: pets.ts) */ R = K.tier === "pc" ? 20 : 14;
  const part: Part & { own: Habit[] } = { group, shade: shade.mesh, own,
    update(n) {
      if (n.cam) see.setFromProjectionMatrix(m.multiplyMatrices(n.cam.projectionMatrix, n.cam.matrixWorldInverse)); near.length = 0;
      for (const h of own) { if (n.dt) h.live(n); h.herd.sort(n.cam, n.cam ? see : null); for (const b of h.herd.all) { if (b.lod < 0) continue; h.pose(b, n); if (Math.abs(b.x - n.me.x) < R && Math.abs(b.z - n.me.z) < R) near.push(b); } h.herd.draw(); }
      near.sort((a, b) => a.far - b.far); shade.draw(near, floor); },
    dispose() { group.removeFromParent(); shade.dispose(); for (const h of own) { h.herd.dispose(); h.voice?.dispose(); } } }; if (import.meta.env.DEV) Object.assign(window, { __animals: own }); /* (for tools/real) */ return part;
}
