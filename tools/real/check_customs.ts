// Can a learner see the whole customs board on entering Puerto Colibrí airport?
// npx tsx tools/real/check_customs.ts
import { PerspectiveCamera, Vector3 } from "three";
import { airport } from "../../src/game/real/rooms/airport";
import { fill, RoomSet } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const { w, d } = plans.airport, R = new RoomSet(airport, w, d);
fill(airport, R);
// Front of the bilingual lane board above the centre queue.
const boards = R.k.pieces.filter(({ mat, pos, nor }) => mat === "pic" && nor[2] > 0.99 &&
  pos[1] > 2.5 && pos[0] < -2 && pos[3] > -2 && Math.abs(pos[2]) < 5);
if (boards.length !== 1) throw Error(`Expected one customs board, found ${boards.length}`);
const panel = boards[0], pt = new Vector3();
// Settled Follow camera at spawn for the shorter learner, room.mjs --hero=woman.
for (const [width, height, x, y, z, pitch, fov] of [
  [390, 844, 0.4, 2.35, 14.78, 0.285, 62],
  [960, 540, 0.52, 1.82, 14.16, 0.178, 50],
]) {
  const cam = new PerspectiveCamera(fov, width / height, 0.06, 80);
  cam.position.set(x, y, z);
  cam.rotation.x = -pitch;
  cam.updateMatrixWorld();
  let margin = Infinity;
  for (let i = 0; i < panel.pos.length; i += 3) {
    pt.fromArray(panel.pos, i).project(cam);
    margin = Math.min(margin, (1 - Math.abs(pt.x)) * width / 2, (1 - Math.abs(pt.y)) * height / 2);
  }
  console.log(`${width} × ${height}  customs margin ${margin.toFixed(1)} px`);
  if (margin < 4) process.exitCode = 1;
}
