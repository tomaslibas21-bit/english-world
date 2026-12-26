# Maple Harbor in the realistic look

Begun on 25 December 2026, 16:30. The realistic look was made for Puerto Colibri. The English game (Maple Harbor) has the same plan: the same streets, houses, doors and rooms at the same places, so with `?style=cinematic` it already shows
the whole Mexican town, with English conversations in it. This branch (`realistic-maple`, on top of `realistic-sample`) gives it a face of its own. The owner: "bringing over this high quality new version of the game to Maple harbor and correcting things that don't
make it feel like maple harbor, like the colorful stuff and a bunch more", "see what to save to keep from the beautiful Puerto Colibri", "you decide how much to change to make it work with Maple harbor situations and actually look like Maple harbor enough",
"not publishing either this version not Maple harbor yet, just preparing for my review". No pull request, nothing goes to `main`.

**What it is:** a small fishing town on the coast of New England in the first days of autumn (`targets/*.jpg`: what each place should look like, painted over today's picture from the same camera; the owner has seen four of them). `today/*.jpg`: the same places now. `old/*.jpg`: the rooms
in the game's usual look, for what has to be in them (the conversations speak about it).

**Three kinds of places** (the owner's idea): *keep* what isn't Mexican anyway (roads, cars, counters, furniture, gym, bank, clinic, office); *names and small things* (café: sign, menu in dollars, muffins instead of conchas, floor, lamps); *really change* what one sees from the street and what
the English conversations need (fronts and roofs, trees, harbour and beach, signs, taxis, food, and the market hall, which is a supermarket here). A room whose fixed shapes stay the same keeps its finished light.

## How the two towns share their files

- `src/editions/en/game/real/…` is used instead of the file with the same path in `src/game/real/…` when the game is the English one (`tools/edition-overlay.mjs`). `node tools/real/maple/own.mjs town/centre.ts rooms/market.ts …` makes an own copy, its imports rewritten to "@/game/real/…".
  New files go there too. **`src/game/real/` and `public/real/` are not touched on this branch**: Puerto Colibri stays as it is, and its own work goes on in `realistic-sample` (merged in here from time to time).
- `public/real-en/…`: Maple Harbor's own light, pictures and shapes, under the same names as in `public/real/…` (`tools/real/maple/files.mjs` lays them over the shared ones).
- Servers: the look's pages `REAL_EDITION=en REAL_PORT=5482 npx vite --config tools/real/sample.config.ts`, the game `VITE_EDITION=en VITE_WORLD_STYLES=1 npx vite --port 5483` (`/?style=cinematic`). Tools that read the shapes without a browser: `EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/…`.
- Pictures: `town_shots.mjs`, `rooms_shots.mjs`, `town_at.mjs`, `room.mjs` with `REAL_PORT=5482`; the game itself: `mh.mjs` (its head says how), `--old` for the usual look.
- Sharing: `bash tools/real/share.sh "Title" FILES…` (on a branch with "maple" in its name it goes to `realistic-maple`).
