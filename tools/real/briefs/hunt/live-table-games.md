# Order: billiards, the arcade, the barista, karaoke and the reading chair

Read `live-README.md` first. Branch `hunt/live-table-games`.

**Now**: these five have their scenes in the look (`src/game/real/games/`: `billiards.ts`, `arcade.ts`, `barista.ts`, `karaoke.ts`, `reading.ts`, with their things and figures), brought over from another state of the game. The live game's own versions (`src/game/billiards/`, `arcade/`, `barista/`, `karaoke/`, `library/`) have gone on: other partners (Tina at the table, Mia at the café), other
places of the cabinets (two at x 2.69…4.71, z 2.13…3.13), other screens. Nobody has played them in this combination.

**Wanted**
1. Play each once from the button to the end, on a computer's and a phone's shape, as man and woman. For each write down: does it stay in the look all the time; does the scene show what the game says (whose turn, which ball, which cup, which song, which book); does anything stand between eye and game; are the hands where they should be; can every button be pressed; does it end where one can walk on.
2. The seams: begin while somebody else is close by, stop in the middle, leave by the browser's back button, turn the phone round, change to another room and come back, let the graphics be taken away (`WEBGL_lose_context`) and return.
3. Repair what is wrong, the worst first: a game that can't be finished, a wrong picture, then what is merely plain.
4. The library exists only in builds that know where the books are (`src/content/library.ts`). For your own server start with `VITE_BOOK_REVIEW=1 VITE_BOOK_PROFILE=em-lt VITE_RADIO_FILES=/__files/em-lt` and say in the report whether the reading chair could be tried that way.

**Your files**: everything in `src/game/real/games/` except `cinema*`, `gym*`, `exercises.ts` and `gofish*`; `src/game/real/rooms/karaoke.ts`. In the live game's own files only `view()` functions, and only so that they tell more.

**How to look**: `node tools/real/games.mjs` (the games alone, quickly), `pool_shots.mjs`; in the game `["in","pool-hall",50]`, `["js","window.__ew.game.modes.start('billiards')",12]`; `'arcade'`; `["in","sunny-cup",60]`, `'barista'`, `'karaoke'`; `["in","library",60]` and the button at an armchair.

**Done when**: a table in the report shows all five on both shapes, "good" or what is left, and nothing red is in the log. First line of the report: `no new light`.
