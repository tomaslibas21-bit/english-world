// The bread display must stop before the church. The bin and both ends of the bank rail need a footing.
// npx tsx tools/real/check_centre.ts  (Puerto Colibrí)
import { Kit } from "../../src/game/real/kit";
import { buildCentre } from "../../src/game/real/town/centre";
import { ZONES, type Kits } from "../../src/game/real/town/ground";
import { buildProps } from "../../src/game/real/town/props";

const kits = Object.fromEntries(ZONES.map((z) => [z, new Kit()])) as Kits;
buildProps(kits);
const k = kits.centre;
buildCentre(k);
let foot = Infinity, head = Infinity, bin = Infinity, back = -Infinity, trays = -Infinity;
for (const { mat, pos } of k.pieces) for (let i = 0; i < pos.length; i += 3) {
  const x = pos[i], y = pos[i + 1], z = pos[i + 2];
  if (mat === "steel" && Math.abs(x - 7.82) < 0.03) {
    if (Math.abs(z + 2.45) < 0.05) foot = Math.min(foot, y);
    if (Math.abs(z + 0.43) < 0.05) head = Math.min(head, y);
  }
  if (mat === "steel" && x > 19.3 && x < 20.25 && z > -0.85 && z < 0.4 && y < 1.35) {
    bin = Math.min(bin, y);
    back = Math.max(back, -z);
  }
  if (mat === "clay" && x > 44 && x < 48 && z > -36.6 && z < -35 && y < 1.4) trays = Math.max(trays, x);
}
console.log("Rail ends y, bin y and depth, last roll x", foot, head, bin, back, trays);
// The pavement is at 0.154 m. Two 12 cm steps start at z −1.3 and −0.4. The bin has a recessed foot.
if (!(foot > 0.14 && foot <= 0.155 && head > 0.26 && head <= 0.273)) process.exitCode = 1;
if (!(bin > 0.37 && bin <= 0.393 && back > 0 && back < 0.38)) process.exitCode = 1;
// The wall begins at x 47 and the white trim projects 18 cm towards the bread stand.
if (!(trays > 46 && trays < 46.82)) process.exitCode = 1;
