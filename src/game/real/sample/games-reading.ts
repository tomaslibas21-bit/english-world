// The library's reading seat for the page of the small games: S.act("sit", "1") changes the armchair.
import * as THREE from "three";
import type { Inside } from "../rooms/inside";
import type { Driver } from "./games";

export function readingDriver(_rooms: Inside, _hero: { height: number }): Driver {
  const cam = new THREE.PerspectiveCamera(45, 1, 0.1, 90); let chair = 0;
  return { actors: [], act(name, a) { if (name === "sit") chair = +a; }, step() {}, play: () => ({ id: "reading", now: { chair } }), camera(w, h) { cam.position.set(0, 1.5, 3); cam.lookAt(3, 1, -1); cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); return cam; } };
}
