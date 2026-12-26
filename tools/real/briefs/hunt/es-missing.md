# What the old look shows and the new one doesn't

Puerto Colibrí only (`VITE_EDITION=es`). Your branch `hunt/es-missing`, your report `tools/real/status/hunt-es-missing.md`.

The look only takes over the drawing; what happens in the town is still the game's (`src/game/Game.ts`). So whatever the game puts into its own scene and the look doesn't know, happens unseen. The owner asks: **is everything still there?** Answer that completely, and bring back what is small.

**How.** Go through every place where the game adds something to its scene or a room (`grep -rnE "\.add\(" src/game src/editions/es/game`, without `real/`), and everything a talk can set off (`Game.ts` `onSessionEvent`, `src/game/convEvents.ts`, `modes.event`). For each: when does it appear, does the look show it (which file), and if not, what does the learner miss?
Then play it, with the look on and off, side by side: calls (`game.phoneDueNow()`), texts, the friend who comes to meet one, somebody one bumps into (`game.react("bump", {force: true})`), pairs one overhears (`game.streetChatterNow()`), the stone iguana Pepe on the ruins, the way into the caves, the map on the wall of the tourist office, the party at Dan's, the library's armchairs, the pigeons that fly up, buses and boats that carry one, the small signs over cars one may drive, every button that appears and what it belongs to.

**Known already, others are at it**: the boards and the notice board (`es-boards`), the loudspeaker truck (`es-truck`), Don Polo's coconut (`es-coconut`), the things of those who speak to one in the street (`strangers.md`).
**Known and yours**: the soft glow and the fireflies at the way into the caves by the cenote (`src/game/cave/index.ts` `caveLure`, `groundsGlow`), which tell one that there is something down there: in the look the entrance is just dark. As light and fireflies of this look, by day, small.
The town's plan on the wall of the tourist office (`Game.ts`, `mapPanel`): has the look's room a plan one can stand before and read?

**Report**: a table of everything, one line each: what, where, seen in the look (yes, no, now), how you know. Then what you brought back. Then what is left, the most missed first, each with the files somebody would need. First line: `no new light`, or the places that need it.
