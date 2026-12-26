// Check the furniture that could be walked through in these five rooms, and the office screens.
// npx tsx tools/real/check_room_props.ts    (use check_ways.ts as well for the paths between them)
import { ROOMS } from "../../src/game/real/rooms/index";
import plans from "../../src/game/real/rooms/plans.json";
import { RoomSet, fill } from "../../src/game/real/rooms/set";

// Sample inside the footprint, including the back of the clerk's chair and the open drawer.
const points = {
  office: [[1, -6.15], [2.59, -6], [4, -6.1], [2.54, -3.5], [1, -2.65], [2.55, -2.6], [4, -2.65], [2.36, -0.23], [5.85, -2.75], [-2.2, 1.95]],
  "town-hall": [[-0.8, -2.36], [-3.61, 1.45]],
  station: [[4.85, 1.75], [3.05, -2.4], [4.1, -2.02], [6.9, -3.9], [-5.15, -8.6], [-2.4, -8.45]],
  sproutly: [[3.6, -0.45], [1.72, 7.55]],
  police: [[3.4, -4.62], [-1.67, -4.12], [-5.55, -3.95], [-5.55, -4.55], [5.62, -4.5]],
};

function monitors(R: RoomSet) {
  // The screens stand vertically. Test their width against the top of each steel arm.
  const quads = R.k.pieces.filter(q => q.pos.length === 12 && !q.o.gone);
  const screens = quads.filter(({ mat, pos: p }) => mat === "pic-lit" && Math.abs(Math.hypot(p[3] - p[0], p[5] - p[2]) - 0.516) < 1e-5);
  const arms = quads.filter(q => q.mat === "steel" && q.pos.every((v, i) => i % 3 !== 1 || Math.abs(v - 1.01) < 1e-5))
    .map(q => {
      const x = q.pos.filter((_, i) => i % 3 === 0), z = q.pos.filter((_, i) => i % 3 === 2);
      return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)];
    }).filter(([a, b]) => Math.abs(b - a - 0.66) < 1e-5);
  if (!arms.length || screens.length !== 2 * arms.length) throw Error("Check the dimensions of the paired monitors");
  let hits = 0;
  for (const { pos: p } of screens) {
    for (let i = 0; i <= 516; i++) {
      const x = p[0] + (p[3] - p[0]) * i / 516, z = p[2] + (p[5] - p[2]) * i / 516;
      if (arms.some(([a, b, c, d]) => x >= a && x <= b && z >= c && z <= d)) { hits++; break; }
    }
  }
  console.log("Office screens crossed by a support", hits, "of", screens.length);
  if (hits) process.exitCode = 1;
}

async function main() {
  for (const id of Object.keys(points) as (keyof typeof points)[]) {
    const plan = plans[id], spec = await ROOMS[id](), R = new RoomSet(spec, plan.w, plan.d);
    fill(spec, R);
    const missed = points[id].filter(([x, z]) => !R.solids.some(([a, b, c, d]) => x >= a && x <= c && z >= b && z <= d));
    console.log(id, "missing footprints", missed.length, "of", points[id].length, missed);
    if (missed.length) process.exitCode = 1;
    if (id === "office") monitors(R);
  }
}
void main();
