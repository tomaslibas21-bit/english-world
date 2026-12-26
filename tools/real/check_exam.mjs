// The blue clinic strip should take the learner to Carter. Each curtain hook should end inside the track.
// EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_exam.mjs
import { clinic } from "../../src/editions/en/game/real/rooms/clinic.ts";
import { RoomSet, fill } from "../../src/game/real/rooms/set.ts";
import plans from "../../src/game/real/rooms/plans.json" with { type: "json" };

const { w, d } = plans.clinic, room = new RoomSet(clinic, w, d);
fill(clinic, room);
const [x, z] = clinic.stands.carter;
const pieces = room.k.pieces.filter((p) => !p.o.gone);
let nearest = Infinity;
for (const { mat, pos, o } of pieces) {
  if (mat !== "lacquer" || !o.noCast || pos[1] > 0.01) continue;
  for (let i = 0; i < pos.length; i += 3) nearest = Math.min(nearest, Math.hypot(pos[i] - x, pos[i + 2] - z));
}
console.log("Strip edge from talk mark", nearest.toFixed(3), "m");
if (nearest > 0.05) process.exitCode = 1;

// Find the overhead rails and the narrow steel drops below them by their spans.
const steel = pieces.filter((p) => p.mat === "steel" && p.pos[1] > 2.3).map(({ pos }) => {
  const axis = (i) => pos.filter((_, j) => j % 3 === i);
  return { pos, bounds: [0, 1, 2].map((i) => [Math.min(...axis(i)), Math.max(...axis(i))]) };
});
const span = ([a, b]) => b - a;
const rails = steel.filter(({ bounds: [a, b, c] }) => span(b) < 0.04 && Math.max(span(a), span(c)) > 1);
const hooks = steel.filter(({ bounds: [a, b, c] }) => span(b) > 0.38 && span(b) < 0.48 && Math.max(span(a), span(c)) < 0.1);
// The box faces are separate pieces. The top ring of the wire should be within 15 mm of a face.
const missed = hooks.filter(({ pos }) => !rails.some(({ bounds }) =>
  bounds.every(([lo, hi], i) => pos[i] >= lo - 0.015 && pos[i] <= hi + 0.015)));
console.log(hooks.length, "hooks,", missed.length, "missing the track");
if (!hooks.length || missed.length) process.exitCode = 1;
