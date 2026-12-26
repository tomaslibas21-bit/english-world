// Every seam on the western asphalt strip must count as asphalt, even where the lane goes almost due north.
// VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/exit_surface.ts
import { THROUGH_LANES as lanes, trafficPose } from "../../src/game/world/trafficRoad";
import { exitY } from "../../src/game/real/drive/exits";
let missed = 0, tested = 0, longest = 0;
for (const [i, start] of [[0, -93], [4, -98]]) {
  const centre = (x: number) => (trafficPose(lanes[i], x).z + trafficPose(lanes[i+1], x).z) / 2;
  for (let x = start; x - 0.8 >= -186; x -= 0.8) {
    const z = centre(x), dz = centre(x - 0.8) - z;
    longest = Math.max(longest, Math.hypot(0.8, dz));
    for (let j = 0; j < 20; j++) {
      const X = x - 0.8*j/20, Z = z + dz*j/20;
      tested++;
      if (exitY(X, Z) === null && ++missed < 4) console.log(X, Z);
    }
  }
}
console.log({ tested, missed, longest });
if (missed) process.exitCode = 1;
