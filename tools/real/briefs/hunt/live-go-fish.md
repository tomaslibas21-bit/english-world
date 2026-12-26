# Order: Go Fish at Dan's table

Read `live-README.md` first. Branch `hunt/live-go-fish`.

**Now**: at Dan and Nora's house one can play the card game Go Fish (`src/game/gofish/`, offered at x 1.5, z 0.25 once the dinner talk is done). As soon as it begins the
look steps back and the game's own simple figures and table appear, because the look has no scene for it. Afterwards the look returns.

**Wanted**: the game played in the realistic house: the learner on their chair with their back to us, Dan and Nora across the table, cards in their hands, the fish pond of
face-down cards in the middle, pairs laid out before each. A card asked for wanders from hand to hand, one from the pond is drawn and turned over.

**How it fits together**
- `src/game/real/games/types.ts` and `index.ts` list the small games and their scenes; `billiards.ts` (people round a table, `figure.ts`, `hands.ts`) and `reading.ts`
  (somebody who sits) are the best models; `small.ts` has the soft shade under things.
- The game hands the scene what is going on: add a read-only `view()` to `GoFishMode` in `src/game/gofish/mode.ts` (whose turn, how many cards each holds, which pairs lie,
  the card on its way and how far it is, who speaks), as `BilliardsMode.view()` does, and one entry in `Game.ts` where `game: () => …` lists the others. Rules, words,
  timing, buttons and the hand of cards at the bottom of the screen stay the game's own (`src/ui/GoFish*.tsx`).
- Places come from `src/game/gofish/framing.ts`: table middle (1.5, -1.5), 2.6 x 1.2 m, top 0.79 m; Dan sits at (0.83, -2.43), Nora at (2.17, -2.43), the learner at (1.5, -0.54),
  seats 0.5 m high. The camera is the game's own (`diningShot`): keep it, it leaves room for the cards on the screen.
- The cards' faces: `cardAtlas` in `src/game/gofish/props.ts` draws them on one canvas; use the same canvas on real cards (0.148 x 0.204 m, 0.3 mm thick, slightly bent).

**Your files**: new `src/game/real/games/gofish.ts` and `gofish-things.ts`; the lines named above in `games/types.ts`, `games/index.ts`, `gofish/mode.ts`, `Game.ts`.
The house itself (`maple/r-dans-house*.ts`) belongs to another order: chairs and plates at those three places are its business; until it is in, hide the dinner things that lie
where cards go while the game is on.

**How to look**: in the game with `play_at.mjs`: `["in","dans-house",40]`, then `["js","window.__ew.game.modes.start('gofish')",20]`. (If it says the talk must come first, set the
situation as done in the saved progress; `play_at.mjs` shows how it writes that.) Then play a whole round with the buttons.

**Done when**: a round from the first card to the count at the end is seen in the look on a computer and a phone, nobody's hand goes through a card or the table, leaving in the
middle brings back the house as it was, and `view()` returns null when nothing is played.
