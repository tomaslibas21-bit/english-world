New light needed — pool-hall, dans-house.

# Maple Harbor · rooms-en-6 · round two

I took the 50-minute limit in the assignment over the general round length. Started at `edb71bce7` fetched from `origin/realistic-sample`. The English sample server needs `REAL_EDITION=en` as well as `VITE_EDITION=en`. I followed the karaoke registration in `games/index.ts` to the stage in Sunny Cup. The Corner Pocket has a bar and jukebox, both checked too. I read the earlier `hunt-es-r6.md` and `hunt-signs-es.md` results before changing the corresponding English work.

## Repairs, worst first

| Place | Before → after | What broke the picture |
| --- | --- | --- |
| Corner Pocket, live arcade | 4.0 → 8.3 | Two Spanish titles, controls, records and game list on English cabinets by the door. |
| Corner Pocket, pool and bar | 6.0 → 8.1 | Aiming at a board over the cold drinks, another oversize board beside the cues, no pool of light beneath the shades. |
| Dan’s house | 6.3 → 8.1 | A lone basket at the visitor’s feet, then a broken metal band visible up close on the phone. |

### Arcade cabinets

From (2.52, 1.65, 4.32), the driving screen read CARRETERA DEL DESIERTO and RÉCORD, the next one BILLAR. At the wheel both illuminated headers repeated the Spanish. The coin front in this revision already read Arcade. Maquinitas was behind an edition check. A static room photo alone misses the problem because the game replaces the placeholders.

- Changed the English branches of `src/game/real/games/arcade-things.ts`. Both moving screens and headers now match Desert Road and Pool in `arcade/cabinets.ts`. The English cards, buttons, coin plates, records and list include Picture bingo and Pool ball toss. The HUD converts the same driving quantities to ft and mph. No changes to Spanish strings, scores, physics, meshes or lighting. Matched the static Pool header in the English room too. Relevant to signs-en for the same shared file.
- With the English server, run `REAL_PORT=5212 CHROME=/usr/bin/chromium node tools/real/signs-es.mjs arcade`. The canvas audit changed CARRETERA, BILLAR, JUGAR, RÉCORD, 10 m and 37 km/h to DESERT ROAD, POOL, PLAY!, RECORD, 34 ft and 23 mph at the test second. Checked both machines from the front and side and at the wheel. Revisited road, side, pool, play, headers, deck, list, detail and drive on the phone. No clipped titles or entries.
- Reproduce at the wheel with `node tools/real/games.mjs /tmp/rooms-en-6 arcade --phone '{"name":"play","w":640,"h":360,"do":[["at","road"],["stand"]],"t":2}'`.

### Pool table and darts

All fixed changes together in `src/editions/en/game/real/rooms/billiards.ts`.

- From the door (0, 1.65, 4.12) the lit diffusers sat against the back bar. Looking down from (0.31, 1.65, 1.85), only the sharp window shape crossed the felt. The middle light missed its own reflection by 83 cm. Used the earlier round’s three-shade positions, warm output, cloth falloff, chalk and wear for Maple Harbor. The felt definition shrinks from 1,475 to 1,406 bytes.
- Run `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/pool-lamps.ts`. All three centers agree with the reflections at y = 2.445, z = −0.12 to within 1 mm. Used the game’s high eyes from `games/marks.ts`, (0.24, 3.42, 2.52) landscape and (0.24, 4.45, 2.05) portrait. At the nearest rim z = 0.088 the line to the far rail (y = 0.8855, z = −1.105) is at 1.720 or 2.233 m. The lining starts at 2.357 m, giving at least 12 cm clearance in either view.
- Revisited all ten phone views and the six computer positions. Daylight still crosses one side, with a separate oval over the middle. At 640 × 360, 48 × 26 pixels at (293,174) on the cloth went from 77.6 to 91.5 mean grey out of 255. Two 16 × 26 patches at (234,174) and (385,174) stayed near 81 and 74. The same camera at 800 × 450 showed 76.1 → 91.4 in the middle, 81.7 → 83.1 and 72.7 → 73.0 at the sides. These compare old baked to new raw at exposure 1.18, so use the change relative to the edges.
- The two bulls were at 2.26 m above the cooler and 2.05 m by the cues. Replaced the surplus board with the existing brass clock under the middle picture light. Set the single bull to 1.73 m on a 45.5 cm board instead of 69 cm, kept the darts full length and moved the missed punctures with it. From (2.29, 1.65, −2.36) the clock sits between two photographs. From (3.12, 1.65, −0.67) the board clears the dado and the triangle. No throw through drinks service.
- On the second visit the tips of the horizontal lamp rail crossed the last letters of Pocket and the first letters of Call from the threshold. Trimmed the overhang from ±0.72 to ±0.44 m, with caps centered at ±0.45 m. The outer shades remain at ±0.43 m. The three-lamp check still passes. Repeated the door and reverse views on the phone and the sign text clears the rail.

### Dan’s kitchen

- Looking from (0, 1.65, 5) and (−0.75, 1.65, 1.32), the apples were at (−0.28, 0, 0.12), in walking space between the visitors and the dining table. The sea chest already holds drinks and pie. In `src/editions/en/game/real/rooms/casa.ts` moved the whole basket and all seven apples to the counter behind the folded cloth at (5.30, 0.92, −5.70). Left the table, chairs and walking routes in place.
- The 18 pieces span x 5.120–5.480 and z −5.879 to −5.521. They rest on the butcher block at 0.92 m and clear the pan handle, the sink at x 5.50, the sill at −5.895 and the cloth ending at −5.516. Walked back in past Dan and Nora and checked the same kitchen view from (4.97, 1.65, −3.65). Clear boards underfoot, fruit visible at the window, dish label clear.
- The close phone view from (5.08, 1.52, −4.88) showed the lower hoop breaking into dark dashes. `thinner()` kept 11 sides against 22 on the wood. Seated the hoop slightly higher on the taper. Both hoops now retain 22 sides on both tiers. Kept the linen top beneath the apples and removed its hidden sides. Checked the continuous metal edges again at both 640 × 360 and 800 × 450, including at the sink.

## Left for others or for the bake

- **New light.** Recheck the light on the cloth, clock, board and basket, and the old shadow on Dan’s floor after the two replacement bakes. No light maps changed here.
- **Apartment exit.** The computer and phone view looking back from (3.4, 1.65, 3.1) shows an open threshold apparently level with the sidewalk. The hall sign and stairs place 2B on the second floor. Kept the shared street view, route and doorway intact, and kept the floor number consistent with the lease and directory.
- **People.** In apartments Mr. Patel’s white collar crosses his neck just under his chin from (−0.92, 3.66) in phone conversation. In the gym a shoe goes 4.8 mm into the floor at one sampled pose. Left clothes and poses alone. The gym mirror shows the room but omits moving people on the phone.
- **Shared games.** The cold software-rendered arcade sample logged `game billiards Error: game took too long` before and after the lettering fix. The first draw alone took 43 seconds or longer against a 30-second background timeout in `rooms/inside.ts`. Arcade continued working. This does not establish a failure on a player’s device. Flagged for table-games. The two cabinet-specific game title translations do not change the separate records UI outside the realistic rooms.

## Sound on inspection

- **Gym · 8.0 → 8.0.** Checked the talk, runners, trainers, weights, ring, mirror, desk, bags and posts. The membership board is partly behind the monitor from one oblique angle. Compared the seated pair in `check_folk.ts gym --who=2,3 --phone` with the ring front in `sport.ts`. Measured posed vertices against both lower centrelines (ten segments, 3 cm sag, 21 mm radius) over 18 moments. Minimum sampled clearance 44.7 and 47.7 mm. No need to transplant the previous Spanish rope change. The close computer view shows both bags intact. Repeated the 260,000-ray room check excluding origins inside the plan’s round obstacles as well as the boxes. The two leather warnings (104 and 94 hits at x = 0.832 and 1.768) disappear.
- **Apartments · 7.8 → 7.8.** Well lit move-in scene with lease, drop cloth, kitchen and packing. The open hall is spare beyond the mailboxes, bike and vacuum. The 304 apparently unsupported pieces include the lower door handle and trim. The checker starts at y = −0.20, while `maple/r-apartments-hall.ts` goes down thirteen 18 cm steps to −2.34. Ran a temporary copy with a grid floor at −2.54 here, increasing the height by 2.34 m. Zero unsupported pieces.
- **Karaoke at Sunny Cup · 7.8 → 7.8.** Approached from (1.7, 1.65, 1.28) then walked behind the learner at (3.8, 2). The alternative table at (5.8, 2.6) is explicitly skipped in the café build. The 8 cm platform matches the singer’s mark. Checked both speaker tripods, stage lip, microphone, lead to the left speaker, stand and view across the road. The songbook close-up at (4.09, 1.65, 3.54) has an English heading over ruled strokes. It is a prop beside the song picker. No fixed track titles added because the catalog comes from the course.
- Bar, cues, jukebox, booth, kitchen, homework, sofa, fire, rocker feet and table settings checked as well. No changes to people, furniture layout, doors, lessons or routes.

## Checks

| Room | Computer triangles | Phone triangles |
| --- | ---: | ---: |
| pool-hall | 127,325 → 127,139 | 85,327 → 85,073 |
| dans-house | 149,864 → 149,830 | 85,110 → 85,098 |
| gym | 137,447 | 86,667 |
| apartments | 113,186 | 87,736 |
| sunny-cup | 403,383 | 203,275 |

Used the English overlay for counts, e.g. `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/weigh_room.ts pool-hall 8`, then `check_room.ts` with the same arguments. No unsupported pieces in either changed room. No changes to the common checkers. Phone room shots at 640 × 360 include the walk behind the learner, close talk views and eye-level and detail cameras. The computer pass uses separate 800 × 450 views of the furnishings. Live arcade close-ups also used 960 × 540. The busiest phone approach at Sunny Cup with guests showed 395,872 triangles. Reviewed fixed changes with `--raw` and `ev:1.18`. Screenshots stay off the branch.

Final `bash tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no diagnostics. `git diff --check` clean.
