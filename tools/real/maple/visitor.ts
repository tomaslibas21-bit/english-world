// Check the Visitor Center's rentals and signs against the actual porch, sidewalk and road.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/visitor.ts
import { Kit } from "../../../src/game/real/kit";
import { at } from "../../../src/game/real/town/parts";
import { visitor } from "../../../src/editions/en/game/real/maple/north";
import { lot } from "../../../src/editions/en/game/real/town/plan";
import { buildWest } from "../../../src/editions/en/game/real/town/west";
import { ROAD_Y, WALK_Y } from "../../../src/editions/en/game/real/town/ground";

const b = lot("visitor"), house = new Kit(), west = new Kit();
at(house, b, () => visitor(house, b));
buildWest(west);
const deck = house.pieces.find(p => p.mat === "hammered" && p.pos.every((v,i) => i%3 !== 1 || Math.abs(v-.25)<.001));
if (!deck) throw Error("Missing porch floor");
const edge = Math.max(...deck.pos.filter((_,i) => i%3 === 2));
let wheels = 0, over = 0, high = 0, nearest = Infinity;
for (const p of west.pieces) {
  const pos = p.pos, low = Math.min(...pos.filter((_,i) => i%3 === 1));
  if (low > .27 || Math.abs(pos[0]-b.x)>b.w/2 || pos[2]<-16 || pos[2]>-10) continue;
  const tire = p.mat === "rubber";
  if (tire) wheels++;
  if (pos.some((v,i) => i%3 === 2 && v > -13)) over++;
  for (let i=0; i<pos.length; i+=3) {
    const z = pos[i+2], ground = z > -13 ? ROAD_Y : z > edge ? WALK_Y : .25;
    nearest = Math.min(nearest, -13-z);
    if (tire && pos[i+1] <= low+.001) high = Math.max(high, Math.abs(low-ground));
  }
}
console.log(wheels, "tires,", over, "low pieces over road, minimum curb clearance", nearest.toFixed(3), "m, largest tire gap", high.toFixed(3), "m");
if (over || wheels !== 8 || high > .005) process.exitCode = 1;
