# Puerto Colibrí for Lithuanians

The same game has a layer for learners whose own language is Lithuanian: `docs/es/LEARNER-LT.md` (read it first). `VITE_EDITION=es VITE_LEARNER=lt VITE_WORLD_STYLES=1 npx vite --port 5311 --strictPort`, then `http://localhost:5311/?style=cinematic`. The new look and this layer have never been seen together.
First `git fetch origin texts-puerto-colibri && git merge --no-edit FETCH_HEAD`: corrected texts that come in today; yours go on top of them.
Your report `tools/real/status/hunt-lt-read.md`. You are Astra as a native reader of Lithuanian who has taught adults over 40 for thirty years.

1. **Play it as one of them**, in the new look, on both shapes of screen: title page, first flight, airport, a talk, the task list, map, settings, phrases, the end card, a call, somebody in the street, each small game's first page and its rules, the desert road, the sea, the caves. Write down every word that is still English, every line that is cut off or runs over its box (Lithuanian words are longer), every button that wraps badly.
2. **Words that are only the look's own** (`src/game/real/`, its panels and labels): do they come through `L()`? Signs in the town stay Spanish, of course.
3. **What Maple Harbor says better.** Maple Harbor (`src/content/`, `src/ui/`, for the same Lithuanian learners) has been polished for longer. Compare the two where they say the same thing: the first hints, how one speaks and listens, what the asterisk, the plus and the ear are for, praise, mistakes, settings. Where Maple Harbor's Lithuanian is clearer or warmer, take it over (`src/editions/es-lt/ui/strings.ts` holds what differs).
4. **What Maple Harbor has and this one hasn't**: a list only, with one line on what it would take. Build nothing of it.

**Not yours**: the talks' word-by-word lines and translations (`src/editions/es-lt/tables/`): others are at them right now.
House style: polite *Jūs, Jums, Jūsų* with a capital; numbers as digits, thousands without a space; „…“ and –; short sentences.

`EDITION=es LEARNER=lt npx tsx tools/es-learner/check.ts` and `npx vitest run --project es-lt` must be as before or better. First line of the report: `no new light`.
