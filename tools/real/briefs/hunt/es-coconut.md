# Don Polo opens a coconut

Puerto Colibrí only (`VITE_EDITION=es`). Your branch `hunt/es-coconut`, your report `tools/real/status/hunt-es-coconut.md`.

**Now.** At the coconut stand by the beach one buys a coconut from Don Polo (`src/editions/es/content/situations/x16-cocos.ts`). The game then shows how he opens it: he shows his machete, tosses the coconut and catches it, "uno, dos… ¡y tres!" with three cuts, the lid comes off, the straw goes in (`src/game/cocosShow.ts`: five phases, timed by the voice).
In the look none of that is seen: he stands there and only the words go by.

**Wanted.** The same show in the look, as one would film it: his own hands do it (the townspeople's hands and how they hold things: `folk/doing.ts`, `folk/things.ts`, `hands.ts`, `games/hands.ts`, where people already pour, cut and carry; his figure is the townsperson `st_polo`, `town/extras.ts`).
A real green coconut (0.17 m, matt, a pale scar at the stem), a worn machete, a block to cut on, wet white flesh under the lid, a few drops and chips that fly, the lid that falls aside, the straw. The phases, their order and their timing are the game's (`phase`, `elapsed`, `speechDuration`: read them, never keep a clock of your own).
The camera stands where one sees his face, his hands and the coconut at once, on a phone too, and never leaves out what the words speak of. No blade ever points at the learner, nobody gets hurt, it is a craftsman's calm routine.
Afterwards the learner has the coconut in the hand (`gifts.ts`: that works already).

`TownView` in `src/game/real/cinematic.ts` gets one entry for the show (read only; answered in `Game.ts` beside the others).

**Done** when the whole purchase has been played on both shapes of screen, with and without straw, small and large, and a row of pictures 0.2 s apart shows hands that hold what they hold. Take them with `steps.mjs`. First line of the report: `no new light`.
