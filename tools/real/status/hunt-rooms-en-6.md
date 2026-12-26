no new light

# Maple Harbor · rooms-en-6 · round two

Based on `origin/realistic-sample` fetched as `edb71bce7`. I used the 50 minutes in the order. The sample config uses `REAL_EDITION=en` as well as the game's `VITE_EDITION=en`. I treated the karaoke assignment as the stage, speakers, microphones and songbook at Sunny Cup. The room registry in `games/index.ts` puts karaoke there. The Corner Pocket has a jukebox and a bar, both included in the pool hall pass.

## First look

- **Pool hall, live arcade · 4/10.** From (2.52, 1.65, 4.32) the phone shows CARRETERA DEL DESIERTO and RÉCORD on the driving screen, BILLAR next door. At the wheel both illuminated headers repeat the Spanish. The front already reads Arcade here. Maquinitas is behind an edition check on this revision. The room sample alone misses the problem because the game replaces both placeholders. Reproduce with `tools/real/games.mjs`, game `arcade`, actions `[["at","road"],["stand"]]` and t=2.
- The other leads involve fixed pieces. In the English `rooms/billiards.ts` there are two boards (2.26 m above the cooler and 2.05 m by the cues). The shades at z = −0.82 m disagree with the highlights on the balls at −0.12 m. In `rooms/casa.ts` the apple basket is at (−0.28, 0.12) in the approach from the door. The earlier Puerto Colibrí changes in `hunt-es-r6.md` do not apply to the English room copies.

## Repairs and checks

- **Arcade lettering** (also relevant to signs-en). Changed the edition branches in `games/arcade-things.ts` for both moving displays, both headers, buttons, price plates, cards, record labels and list. The titles now match Desert Road and Pool. Speed and distance convert the same game quantities to mph and ft. No changes to geometry, light, score rules or Spanish. With the English sample server run `REAL_PORT=5212 CHROME=/usr/bin/chromium node tools/real/signs-es.mjs arcade`. Before, CARRETERA, BILLAR, JUGAR, RÉCORD. After, DESERT ROAD, POOL, PLAY!, RECORD, 34 ft and 23 mph at the test second. Type check passed. The two translated game list entries apply to the cabinet only, the wider records interface is outside these rooms.
