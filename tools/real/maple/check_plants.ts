// The petals on the office planter must face out, and the leaves behind the Sproutly sign must face the room.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/check_plants.ts
import { fill, RoomSet } from "../../../src/game/real/rooms/set";
import { office } from "../../../src/editions/en/game/real/rooms/linea";
import { border } from "../../../src/editions/en/game/real/maple/r-office";
import { sproutly } from "../../../src/editions/en/game/real/rooms/sproutly";

function check(name: string, facing: boolean[]) {
  const wrong = facing.filter(ok => !ok).length;
  console.log(name, wrong, "of", facing.length, "facing in");
  if (wrong || !facing.length) process.exitCode = 1;
}

const planter = new RoomSet(office, 22, 16);
for (const seed of [2, 4, 6, 8]) border(planter, 0, seed);
const sprays: boolean[] = [];
let centre: number[] = [];
for (const { mat, pos, nor } of planter.k.pieces) {
  // The poles of each flower head give its centre. Its petals follow it in the kit.
  if (mat === "paper") centre = pos.slice(0, 3).map((v, i) => (v + pos[pos.length - 3 + i]) / 2);
  if (mat === "pic" || mat === "linen") sprays.push(centre.reduce((s, v, i) => s + (pos[i] - v) * nor[i], 0) > 0);
}
check("Brightline florets", sprays);

const room = new RoomSet(sproutly, 22, 16);
fill(sproutly, room);
// Eight points per blade. Use the broad row, as the two points at the stem coincide.
const blades = room.k.pieces.filter(({ pos: p }) => p.length === 24 && p[0] > -4.25 && p[0] < -1.25 &&
  p[1] > .35 && p[1] < 4.1 && p[2] > -8 && p[2] < -7.8);
check("Sproutly leaves", blades.map(p => p.nor[8] > 0));
