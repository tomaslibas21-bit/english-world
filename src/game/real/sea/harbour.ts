// The bay's boats in the game's own order: those one can take out (world/rides.ts), then the town's (world/town.ts, `makeLanchas`). Their turn decides their names (boats.ts), so they can be made
// before the game is there to say where they lie. (tests/es/harbour.test.ts holds this list against the game's.)
import { STYLED } from "../../style";
import { RIDES } from "../../world/rides";
import { THEME } from "../../world/theme";

export function harbour(): { id: string; townBoat?: { tint: string } }[] {
  const L = THEME.lanchas, town = L ? (STYLED ? [true] : [false, true]).flatMap((beached) => (beached ? L.beached : L.afloat).map(([, , , tint], i) => ({ id: `lancha-${beached ? "beached" : "afloat"}-${i + 1}`, townBoat: { tint } }))) : [];
  return [...RIDES.boats.map(({ id }) => ({ id })), ...town];
}
