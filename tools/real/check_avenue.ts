// A clear path can still leave the feet of a sign or the wheels of a bicycle in the air beyond the kerb.
// npx tsx tools/real/check_avenue.ts   (Puerto Colibrí, both sides of Av. Juárez and the market)
import { Kit } from "../../src/game/real/kit";
import { onRoad, WALK_Y } from "../../src/game/real/town/ground";
import { buildWest } from "../../src/game/real/town/west";

const k = new Kit();
buildWest(k);
let over = 0;
for (const { mat, pos } of k.pieces) {
  for (let i = 0; i < pos.length; i += 3) {
    const x = pos[i], y = pos[i + 1], z = pos[i + 2];
    if (x < -70 || x > -5 || z < -50 || z > 12 || Math.abs(y - WALK_Y) > 0.02 || !onRoad(x, z)) continue;
    console.log(`${mat} at pavement height over the road at ${x.toFixed(2)}, ${z.toFixed(2)}`);
    over++;
    break;
  }
}
console.log(`${over} pieces beyond the kerb`);
if (over) process.exitCode = 1;
