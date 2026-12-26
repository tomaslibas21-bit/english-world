// Match both faces of the mast and all eight fuel displays to the cashier in s71b.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/forecourt.ts
import assert from "node:assert/strict";
import { Kit } from "../../../src/game/real/kit";
import { SIGNS } from "../../../src/game/real/town/parts";
import { pumps } from "../../../src/editions/en/game/real/town/east";

pumps(new Kit());
for (const side of [-1,1]) {
  const signs = SIGNS.filter(s => Math.sign(Math.sin(s.rot)) === side);
  const mast = signs.filter(s => s.p[1] > 3);
  for (const [grade,price] of [["Regular","3.49"],["Premium","4.19"],["Diesel","3.89"]]) {
    const row = mast.find(s => s.text === grade);
    assert.ok(row?.sub === price, grade+" on mast");
  }
  for (let n = side > 0 ? 1 : 2; n <= 8; n += 2) {
    const plate = signs.find(s => s.text === String(n));
    assert.ok(plate, "pump "+n);
    const screen = signs.find(s => s.sub?.endsWith("/gal") &&
      Math.hypot(s.p[0]-plate.p[0],s.p[2]-plate.p[2]) < .02);
    assert.match(screen?.text ?? "", /^\$\d+\.\d\d$/);
    assert.equal(screen?.sub, n >= 7 ? "$3.89/gal" : "$3.49/gal", "pump "+n);
  }
}
