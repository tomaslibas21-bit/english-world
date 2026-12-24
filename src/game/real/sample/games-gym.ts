// The workout for the page of the small games: S.act("do", "squats"), S.act("do", "squats", "lunges") (the learner's, Mónica's), S.act("phase", "listen").
import * as THREE from "three";
import type { GyMoveId } from "../../../content/gym";
import { GYM_ENTRY } from "../../../content/gym-entry";
import type { GymScene } from "../../gym/drawn";
import { GYM_STAGE } from "../../world/gym";
import type { Inside } from "../rooms/inside";
import type { Driver } from "./games";

export function gymDriver(_rooms: Inside, _hero: { height: number }): Driver {
  const cam = new THREE.PerspectiveCamera(44, 1, 0.1, 90), ch = { root: new THREE.Object3D(), talking: 0, mouthOpen: 0 }; let phase: GymScene["phase"] = "ready", beat = 0, player: GyMoveId | null = null, trainer: GyMoveId = "jacks", tall = false, t = 0;
  return {
    actors: [{ id: GYM_ENTRY.npc, ch }],
    act(name, a, b) { if (name === "do") { player = a as GyMoveId; trainer = (b ?? a) as GyMoveId; beat++; phase = a === trainer ? "right" : "retry"; } else if (name === "phase") phase = a as GymScene["phase"]; else if (name === "says") ch.talking = a ? 1 : 0; },
    step(dt) { t += dt; ch.mouthOpen = ch.talking ? 0.35 + 0.35 * Math.sin(t * 13) * Math.sin(t * 5) : 0; },
    play: () => { const m = tall ? GYM_STAGE.portraitMarks : GYM_STAGE; return { id: "gym", now: { phase, beat, player, trainer, at: { player: { ...m.player }, trainer: { ...m.trainer } } } }; },
    camera(w, h) { tall = w < h; const c = tall ? GYM_STAGE.portrait : GYM_STAGE.desktop, l = GYM_STAGE.look; cam.position.set(c.x, c.y, c.z); cam.lookAt(l.x, l.y, l.z); cam.fov = c.fov; cam.aspect = w / h; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); return cam; },
  };
}
