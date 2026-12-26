// The bed outside Correos has to fit between the red scooter and the postman's bike.
// npx tsx tools/real/check_post_bed.ts  (Puerto Colibrí)
import { Kit } from "../../src/game/real/kit";
import { planting } from "../../src/game/real/plants";
import { buildCentre } from "../../src/game/real/town/centre";

const k = new Kit();
buildCentre(k);
const { beds, leafy } = planting("phone", { on: () => false, out: () => false });
const [x, z, half] = beds.find(([x, z]) => x > 22 && x < 25 && Math.abs(z) < 1)!;
const shrubs = leafy.filter((p) => Math.abs(p.x - x) < half && Math.abs(p.z - z) < 0.62);
// The 9 cm raised rim straddles the bed's outline (green/grass.ts). Allow for overhanging branches too.
const left = Math.min(x - half - 0.045, ...shrubs.map((p) => p.x - p.r));
const right = Math.max(x + half + 0.045, ...shrubs.map((p) => p.x + p.r));
let scooter = -Infinity, bike = Infinity;
for (const { pos } of k.pieces) for (let i = 0; i < pos.length; i += 3) {
  const a = pos[i], b = pos[i + 2];
  if (a < 21 || a > 27 || b < -1 || b > 0.45 || pos[i + 1] > 1.4) continue;
  if (a < x) scooter = Math.max(scooter, a);
  else bike = Math.min(bike, a);
}
if (!Number.isFinite(scooter + bike) || !shrubs.length) throw Error("Check the two vehicles and the bed outside Correos");
console.log("Clearance in metres, scooter and bike", (left - scooter).toFixed(3), (bike - right).toFixed(3));
if (left <= scooter || right >= bike) throw Error("Planting overlaps a parked vehicle at Correos");

// The bank's top step runs from the wall at z 0.5 to the bevel at −0.386. The ramp starts at x 7.85.
const bank = beds.find(([x, z]) => x > 5 && x < 8 && Math.abs(z) < 1)!;
const [bx, bz, a, b] = bank;
if (bank.rise !== 0.24 || bx - a - 0.045 < 5.7 || bx + a + 0.045 > 7.85 || bz - b - 0.045 < -0.386 || bz + b + 0.045 > 0.5)
  throw Error("Bank bed must sit on the landing behind the column");
