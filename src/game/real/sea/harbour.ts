// The bay's boats in the game's own order: those one can take out (world/rides.ts), then the town's at anchor (world/town.ts, `BOATS`). Their turn decides their names (boats.ts), so they can be made
// before the game is there to say where they lie. (tests/real-live.test.ts holds this list against the game's.)
import { RIDES } from "../../world/rides";
import { BOATS } from "../../world/town";

export function harbour(): { id: string; townBoat?: { tint: string } }[] {
  return [...RIDES.boats.map(({ id }) => ({ id })), ...BOATS.map(([, , , tint], i) => ({ id: `anchored-${i + 1}`, townBoat: { tint } }))];
}
