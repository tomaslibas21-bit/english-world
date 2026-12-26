# Order: with the look switched off nothing has changed

Read `live-README.md` first. Branch `hunt/live-old-look`.

**Now**: the live game (`origin/main`) and `mh/live` with the look switched off must be the same game: people play and pay for it. The look needed some 215 changed lines in the game's own files (`git diff origin/main origin/mh/live -- src ':!src/game/real'`). Each was made so that nothing changes without the look; nobody but its author has checked that.

**Wanted**
1. **Read** every one of these changes with a doubting eye: what happens to it when `VITE_WORLD_STYLES` isn't set, when it is set but the style is the usual one, on a phone, while a small game runs, in the caves, in a talk. Write down for each file one line: harmless because …, or what could go wrong.
2. **Build** both without the switch and compare (`tools/real/check_dist.mjs DIR en`: a build without it carries none of the look's files): which files differ, by how many bytes, and why. Nothing of the look may be fetched, no new file on the first page.
3. **Play** both side by side: `tools/real/old_look.mjs en PORT PORT` (ten cameras, the same keys), `old_rooms.mjs` for the 26 rooms, the caves, the surf lesson, a drive out of town, Go Fish, the passport. The pictures must be the same to the last pixel where nothing moves by chance.
4. **Tests**: `npx vitest run` on both; the same must pass. Tests that fail on `mh/live` alone are a finding.
5. Repair what differs, always in favour of `main`.

**Your files**: whatever the look changed outside `src/game/real/`, but only to make it more like `main`.

**Done when**: the report has the list of point 1 for every changed file, the two builds' difference in bytes with reasons, and the comparison of at least 40 pictures. First line of the report: `no new light`.
