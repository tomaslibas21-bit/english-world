# Order: the notice board and the advertising boards

Read `live-README.md` first. Branch `hunt/live-boards`.

**Now**: the live game has boards in the streets one can read, and in the look they are invisible: near them a button "Skaityti" (Read) appears out of nowhere.
- **The phrase of the day**: a notice board on the square at x 36.25, z -17.25, turned so that one reads it from the west, 1.83 m wide (`src/game/noticeboard/prop.ts`: `BOARD`, the picture is painted on a canvas by `posting.ts`). At that very place the look has a steaming corn cart and a news-stand: the board needs another free place
  within some 8 m, and the look then has to tell the game where it stands (as `src/game/real/finder.ts` does it for the photo walk: `PLACES`), so that the button appears before it.
- **Advertising boards** (`src/game/ads/spots.ts`: `AD_SPOTS`, places, sizes and directions; `world.ts` and `board.ts` hang the pictures): in the glass of the bus shelter, a large billboard on posts at (111.1, -15.5), posters beside the doors of the library,
  the Town Hall, the airport and the station (light boxes), in the café's window, a stand at the surf school, inside rooms: the café's karaoke corner, the museum, the hotel's lobby, the station's bus.

**Wanted**: every one of them stands in the look, at its place and in its size, as an object of this town: the notice board an oak frame on two posts with a small shingled roof, a sheet pinned in it; the billboard on timber posts with a cornice and two lamps;
posters in black iron frames behind glass; light boxes that really glow. The **pictures are the game's own**: take the canvas or texture the game has put on its own board and show it, change nothing about it, and follow it when the game changes it.

**How it fits together**: the game tells the look what hangs where: one more entry in `TownView` (`src/game/real/cinematic.ts`), e.g. `boards(): { id, position, facing, size, texture, visible }[]`, answered in `Game.ts` where the other entries are; reading only.
Build the frames once, as a loose `Kit` in the street's light (rule 2), the sheets as separate meshes with the look's material for prints (`more.ts`, `mural`/`pic`), so that they darken in shade like everything else. In rooms hang them in `rooms/inside.ts` the same way.

**Your files**: new `src/game/real/town/boards.ts`; the lines named above in `cinematic.ts`, `rooms/inside.ts`, `Game.ts`. Outside the notice board: if a board stands in the look's furniture or wall, move the look's board by up to 0.4 m, not the game's.

**How to look**: `play_at.mjs` with `["at",[33.5,-17.2,1.57],8]`, `["at",[117,-2.4,-2.4],8]`, `["at",[29.2,45.8,0],8]`, `["at",[-67.4,2.5,1.57],8]`; press the button, read, close.

**Done when**: wherever "Skaityti" appears there is a board, one can read it from where the button appears on both shapes of screen, and with no advertising loaded the frames show the town's own notices instead of white sheets. First line of the report: `no new light`.
