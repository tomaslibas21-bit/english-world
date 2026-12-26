# The boards one reads in Puerto Colibrí's streets

Puerto Colibrí only (`VITE_EDITION=es`). Your branch `hunt/es-boards`, your report `tools/real/status/hunt-es-boards.md`.

**Now.** The game has thirteen advertising boards and a notice board with the phrase of the day. In the look nobody sees them: the button "Read" appears before a bare wall.
Places, sizes, directions: `src/editions/es/game/ads/spots.ts` (`AD_SPOTS`: two painted walls, the bus stop, the terminal's light box, the desert road's billboard, the back of the coach, posters at the library, hotel pool, cenote hut and market, the stand on the beach;
in rooms: the café's karaoke booth, the museum's cinema entrance), `src/game/ads/stands.ts`, `world.ts`, `board.ts`; the notice board: `src/game/noticeboard/prop.ts` (`BOARD`), its picture by `posting.ts`.

**Somebody does the same for the other town at this moment**, on the branch `hunt/live-boards`: `src/game/real/town/boards.ts`, and the lines that tell the look what hangs where in `Game.ts` and `cinematic.ts`. Fetch it first (`git fetch origin hunt/live-boards`), take over file and lines, fetch again once an hour is over.
It stays **one file for both towns**: what differs is a list per town (`EDITION.id`). Frames of New England (oak, gable, black iron) are not Puerto Colibrí's: here it is lime-washed wood, painted sheet metal, a small roof of palm thatch over the notice board, sun-bleached colours, and the two painted walls are paint on plaster that lets the wall's grain through.

**Wanted.** Every board stands in the look at its place, in its size, as a thing of this town, in this town's light. The pictures are the game's own: show the canvas the game has on its own board, change nothing about it, follow it when the game changes it. Where the look's own furniture or wall is in the way, move the look's board by up to 0.4 m, not the game's.

**Done** when wherever "Read" appears there is a board, one can read it from there on both shapes of screen, and no board sticks in a wall, a tree or a car (`play_at.mjs`, `["at",[x,z,yaw],8]` with each board's `approach`). First line of the report: `no new light`.
