// The notices at El Faro should fit between the strips of metal on its shop windows.
// From the repository root run npx tsx tools/real/check_faro.ts
import assert from "node:assert/strict";
import { Kit } from "../../src/game/real/kit";
import { gas, pumps, PUMPS } from "../../src/game/real/town/east";
import { PANES, SIGNS } from "../../src/game/real/town/lists";
import { FUEL, lot } from "../../src/game/real/town/plan";

const k = new Kit();
gas(k, lot("gas"));
const errors: string[] = [];
for (const text of ["Café", "Tortas", "Aceite", "Recargas"]) {
  const s = SIGNS.find((s) => s.text === text)!;
  const [x, y, z] = s.p;
  const pane = PANES.find((p) => p.shop && Math.abs(x - p.p[0]) < p.w / 2)!;
  // Each rectangle needs its four corners inside the same pane and in front of the glass.
  const dx = (x - pane.p[0] + pane.w / 2) % (pane.w / pane.mx);
  const gap = Math.min(dx, pane.w / pane.mx - dx) - s.w / 2;
  if (gap < 0.08 || y - s.h / 2 < pane.p[1] + 0.08 || y + s.h / 2 > pane.p[1] + pane.h - 0.08 || z < pane.p[2] || z > pane.p[2] + 0.02) errors.push(text);
}
pumps(k);
for (const [i, x] of PUMPS.entries()) for (const side of [-1, 1]) {
  const face = SIGNS.filter((s) => Math.abs(s.p[0] - x - side * 0.27) < 0.02 && s.p[2] === 7);
  if (!face.some((s) => s.text === String(i + 1))) errors.push("number " + x);
  if (!face.some((s) => s.text === "$ 0.00" && s.sub === "0.000 L")) errors.push("zero " + x);
}
for (const [grade, price] of FUEL) for (const side of [-1, 1]) {
  if (!SIGNS.some((s) => s.text === grade && s.sub === price && Math.sign(s.rot) === side)) errors.push(grade);
}
assert.deepEqual(errors, []);
