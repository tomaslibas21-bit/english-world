// The phone's printed pad must line up with the raised keys at the ATM and the stamp machine.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/machine_keys.ts
import { bank } from "../../src/game/real/rooms/bank";
import { post } from "../../src/game/real/rooms/post";
import { RoomSet, fill } from "../../src/game/real/rooms/set";
import plans from "../../src/game/real/rooms/plans.json";

const middle = (a: number[]) => (Math.min(...a) + Math.max(...a)) / 2;
for (const [id, spec] of [["bank", bank], ["post-office", post]] as const) {
  const plan = plans[id], R = new RoomSet(spec, plan.w, plan.d);
  fill(spec, R);
  const printed = R.k.pieces.filter(p => p.mat === "pic" && !p.o.gone);
  const plate = printed.find(p => !p.o.pc && Math.abs(p.w-.21) < .001 && Math.abs(p.h-.16) < .001 && Math.abs(p.pos[1]-.933) < .001);
  if (!plate?.o.pic) throw Error(id + " missing printed pad on phones");
  const [x,y,a,b] = plate.o.pic;
  const keys = printed.filter(p => p.o.pc && p.o.pic === plate.o.pic);
  if (keys.length !== 16) throw Error(id + " missing raised keys");
  const errors = keys.map((p,i) => {
    const u = middle(p.uv.filter((_,j) => j%2 === 0)), v = middle(p.uv.filter((_,j) => j%2 === 1));
    // Positions in mm from the top left. The wider function keys take the last column.
    return Math.hypot((u-x)/(a-x)*210 - [35,71,107,155][i%4], (b-v)/(b-y)*160 - (32 + (i>>2)*32));
  });
  const error = Math.max(...errors);
  console.log(id, keys.length, "keys, greatest error", error.toFixed(3), "mm");
  if (!(error <= .01)) process.exitCode = 1;
}
