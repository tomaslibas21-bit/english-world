# The loudspeaker truck

Puerto Colibrí only (`VITE_EDITION=es`). Your branch `hunt/es-truck`, your report `tools/real/status/hunt-es-truck.md`.

**Now.** Every eight to twelve minutes a small truck with a loudspeaker on its roof drives round the four streets of the centre and calls out an advertisement (`src/game/ads/truck.ts`, `world.ts`, `megaphone.ts`), as such trucks do in Mexican towns. In the look one hears and reads it, but nobody sees a truck.

**Wanted.** An old, much repaired pickup of this town: the look's own `pickup` (`src/game/real/cars/garage.ts`, `fleet.ts`) in its own paint (teal below, cream above, a little rust), on the roof a rack with two grey horn loudspeakers, a cable through the window, on the bed's sides painted boards with made-up words of this town (no brands), a driver at the wheel (`cars/crowd.ts`).
It drives exactly where the game's truck drives, its wheels turn with the way it makes, it leans a little in the bends and stands on this town's ground (`drive/stance.ts`), throws shade, and people keep out of its way (`drive/`). It comes when the game's truck appears and goes when that disappears, out of sight or softly, never at a stroke before one's eyes.
While it calls, the horns tremble a little. Its engine is heard as a car's is (`sound/`).

`TownView` in `src/game/real/cinematic.ts` gets one entry that tells the look about it (read only; answered in `Game.ts` beside the others). `window.__ads` (development server) has what you need to call it at once: `world.ts`, `dev`.
The lane it keeps is 2.1 m from the middle: look whether it meets parked cars, the look's trees or other traffic anywhere on its round, and cure that on the look's side.

**Done** when it has made one whole round beside you, seen from the pavement, from behind and from the front, on both shapes of screen. First line of the report: `no new light`.
