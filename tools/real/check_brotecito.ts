// Check the bend to Brotecito for dirt hanging above the asphalt.
// npx tsx tools/real/check_brotecito.ts (no browser)
import { Kit } from "../../src/game/real/kit";
import { at } from "../../src/game/real/town/parts";
import { lot } from "../../src/game/real/town/plan";
import { sproutly } from "../../src/game/real/town/east";
import { onRoad, ROAD_Y } from "../../src/game/real/town/ground";
import { YEARS } from "../../src/game/real/town/lists";

const k = new Kit(), b = lot("sproutly");
at(k, b, () => sproutly(k, b));
let high = 0;
for (let i = 0; i < YEARS.p.length; i += 12) {
  const p = YEARS.p.slice(i, i + 12);
  if (p[1] > 0.35 || p[1] <= ROAD_Y + 0.01 || p[1] !== p[7]) continue;
  if (p[1] > 0.16 || [0, 3, 6, 9].some((j) => onRoad(p[j], p[j + 2]))) high++;
}
console.log(high, "misplaced soil patches");
if (high) process.exitCode = 1;
