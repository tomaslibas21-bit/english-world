export const GYM_MAT = { x: -6.4, z: 2.4, width: 3.6, depth: 2.6, radius: 1.65 };

const heading = Math.PI / 2;
const player = { x: GYM_MAT.x, z: 3.22, heading };
const trainer = { x: GYM_MAT.x, z: 1.58, heading };
export const GYM_STAGE = {
  player, trainer,
  portraitMarks: { player: { ...player, z: 3.08 }, trainer: { ...trainer, z: 1.72 } },
  look: { x: GYM_MAT.x, y: 0.86, z: GYM_MAT.z },
  portrait: { x: -0.5, y: 1.32, z: GYM_MAT.z, fov: 52 },
  desktop: { x: -1.9, y: 1.55, z: GYM_MAT.z, fov: 44 },
  shiftY: 0,
};
