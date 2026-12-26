# Order: the surf lesson at Harbor Surf

Read `live-README.md` first. Branch `hunt/live-surf`.

**Now**: the surf school's hut stands on the beach west of the pier (`maple/s2-surf.ts`; the live game's: `src/game/world/harborSurf.ts`, `surf.ts`), Maren Pike teaches there. The lesson has a scene in the look (`src/game/real/surf/`), made for the other town's older version of the game; the live game's lesson has since been rewritten in large
parts (`src/game/surf/play.ts`, `Surf.ts`, `outfit.ts`, `controls.ts`). Nobody has played it through in the look since.

**Wanted**: the whole lesson in the look, from "Pradėti" at the hut to walking away: the words on the beach, the paddle out, sitting in the line-up, the wave, standing up, falling, Maren's calls, the way back, once as beginner and once at the highest level.
1. Play it on a computer's and a phone's shape and write down every place where picture and game disagree: where the board is, when one stands, which side the wave breaks, what lies under the buttons, where Maren is, what the learner wears (`outfit.ts`: a wetsuit in the live game), what happens when one stops in the middle.
2. Repair it, the worst first: whatever makes one press at the wrong moment, then what looks broken, then what is merely plain.
3. The hut's surroundings during the lesson: the boards leaning there are the live game's (`SURF_SPOT.boards`), the one the learner takes is gone from its place while they surf, the orange mark one starts from is where the button appears.

**Your files**: everything in `src/game/real/surf/`, `src/game/real/maple/s2-surf.ts`. The entry `surf: () => …` in `Game.ts` only if the look needs to be told more.

**How to look**: `node tools/real/surf-game.mjs` (its first lines say how); in the game `--place=town,-100,-70,3.14`, `["js","window.__ew.game.modes.start('surf')",15]`, then the arrow keys and pictures every second.

**Done when**: two whole lessons without an error in the log, the wave under the feet and the feet on the board in every picture, the time between a call and what one must do unchanged from the live game. First line of the report: `no new light`.
