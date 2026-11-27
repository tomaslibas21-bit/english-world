import type { GYM_STAGE as BASE } from "../../../../game/world/gym";
import { GYM_MAT, GYM_SOUTH_MARKS, GYM_SOUTH_PORTRAIT } from "../../../../game/world/gymMat";

export { GYM_MAT };
export const GYM_STAGE: typeof BASE = {
  player: { ...GYM_SOUTH_MARKS.player, heading: 0 },
  trainer: { ...GYM_SOUTH_MARKS.trainer, heading: 0 },
  portraitMarks: {
    player: { ...GYM_SOUTH_PORTRAIT.player, heading: 0 },
    trainer: { ...GYM_SOUTH_PORTRAIT.trainer, heading: 0 },
  },
  look: { x: -6.72, y: 0.84, z: 2.64 },
  // The east sightline crosses the boxing ring. Shoot from the south aisle.
  portrait: { x: -6.54, y: 1.4, z: 6.7, fov: 51 },
  desktop: { x: -6.72, y: 1.55, z: 6.40, fov: 44 },
  shiftY: 0,
  turn: { toes: 0.78, squats: 1.02, lunges: -0.95, pushups: 0.43 },
};
