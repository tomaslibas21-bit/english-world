no new light

# Second check of Puerto Colibrí signs and ten rooms

I used the fetched `origin/realistic-sample` at `edb71bce7`, the 50 minutes in the assignment, and the wording learners are explicitly taught for named signs. I treated a day’s schedule and starting prices as in the first report. No `tomas.md` in the hunt directory.

## Repairs

- **Airport customs.** Learners told to follow the red lane in s65b see a different name from the one they are taught. The signs pass joined the words in `rooms/airport.ts` at the merge (`ffeb9b28e`). The room pass had kept them apart. The lesson at 984, 1027, 1034 and especially 1309 explicitly teaches the two-word name. Restored **Auto declaración**. Counting the four expected English and Spanish names in the lane drawing gives 1/1/0/1 before and 1/1/1/1 after. Added the same check on actual canvas text to `tools/real/signs-es.mjs`. Maple Harbor has its own airport file. No change to either lesson, the lowered board, the arrows or the Houston arrival.

- **The library chair, both towns.** The book jumped straight back to pages 60–61 at the end of a turn and page 63 never appeared. In `games/reading.ts` switch the open mesh's picture coordinates as the leaf lifts and lands, then use the other hand to turn back. Reset at the chair. No new mesh or texture. I ran the real book builder with Kit geometry, four picture rectangles and 200 cycles per edition and tier. Before, the stationary pages stayed 60–61 throughout. Now it shows 60–61, then 60–63 under the moving 61–62, then 62–63, then the reverse. All coordinates stayed inside the four pictures. In 120 simulated seconds at 15, 30, 60 and 120 fps, each turn schedules one hand motion. Previously at 60 fps it scheduled 12 motions for six turns, and at 120 fps 32 for eight. The separate lesson reader is untouched.

- **Maple Harbor's open book.** The shared chair also drew Spanish paragraphs and “Capítulo cinco” for English learners. In `games/reading.ts` gave the four pages the same short story in English and “Chapter Five”. Checked each 213 × 318 picture, its half-size version, both editions and both font sets in Chromium. The lowest body text ends at 218 or earlier, the rightmost ink at 188 or earlier, and all four folios are in order. The Spanish story and heading stay the same.

- **Pool table lighting for players in both towns.** After moving the lamp at La Buchaca the shared ball and shadow code used the new positions even in Maple Harbor. The centre light there missed its bulb by 829 mm, the others by 832 mm. The cloth still peaked 700 mm from the new centre in Puerto Colibrí. The reflection test assumed y = 2.57, z = −0.82 in both rooms. In `games/billiards-things.ts` use the three actual positions for the edition and the centre uniform for the cloth and reflected light. `EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_pool_lights.ts` and the same for en now give 0 mm for all three on both tiers. In Chromium, compiled the cloth and balls on both tiers and checked all six programs linked. `check_glsl.mjs` matched 3,517,626 samples with zero errors. Both shader lines got shorter. No fixture moved.

- **Terminal timetable check.** The new heading “· Departures” disabled the old test for “Departures”. Chromium now recorded 93 fragments, including “1 / 0 / : / 4 / 0” and single letters for Playa del Carmen. In `tools/real/signs-es.mjs` identify the board by SALIDAS and check each time, destination and platform against s67a:41–60 plus the 17:15 service. Replayed the drawing at 1260 × 588 with the ES theme through both parsers. The new one gives 28 runs, all five services match.

## Join checks

Compared `git log --stat` and the nonblank additions from `bf348ac59..955145d84` (rooms) and `b36f432e5..91346e5ab` (signs and test) against the joined files. Of 432 and 363 added lines, respectively, 7 and 5 changed again, all in clinic, market and station. No increased occurrence counts for those lines. The customs conflict was a difference in the two reports' intent, invisible to that count. The later `034579911` moves the centre pane’s speaking hole 58 cm left of Raúl, including its rim and rivets.

The clinic's magazine still skips both the per-plant captions and the mural title. On the full poster both remain. At the market the pineapple tag changed units, while the crate gained its new fruit arrangement. The higher row of price cards now takes the odd indices. At the ticket window the new notes kept their wording but moved away from Raúl. The new bilingual heading and 17:15 line both survived on the board.

## Repeated checks

- The 26 rooms all passed `check_ways.ts`, including the approach from the door at Diego’s house.
- At the lit station with guests, phone tier, 608 × 342, the door draws 274,271 triangles. At (−6, 1.68, −4.85) there is no brass or wood over Raúl’s face. From (3.8, 1.7, −2.5) the beam clears both labels. A nearby guest covers the first digits of the lower times from this one point. The entrance view has all five times. From (9, 1.7, 3.55) both stop notices show the same layout, the near one reads every 15 min to 22:00, $12 cash. The hands at (−0.8, 1.76, −5.95) read 15:42.
- The joined inventory gives 843 grouped rows. Compared by place and drawing without line numbers, the original 2,051 entries differ only in four replacements (two pool-hall prints, station heading and clinic imperative) and six additions (clinic intake and height chart, four municipal records). The first fallback-font run picked up the airport repair. Its only difference was the restored space. TypeScript exited 0 after that repair.
