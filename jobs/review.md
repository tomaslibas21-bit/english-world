# Astra review · b42 town road exits

**Round 1. The 9/10 target is unverified on both devices.** All six traffic endpoints and the additional south road have a sign, walking trigger, driving trigger and return position in each town. The largest measurable problem is the west bend on Avenida Juárez. Two ordinary cars cannot pass there within their painted lanes.

## Scores out of 10

These are provisional source-review scores for a 390 × 844 phone and a 1280 × 800 computer. The screenshots directory was empty. Fresh local bind checks returned `EPERM` on 8410, 8411 and 8412. The builder's browser logs also record a Chromium launch denial. No gameplay frames or motion were available to inspect. Equal device scores reflect issues in shared world geometry and rendering. Puerto Colibrí's English and Lithuanian learner editions use the same roads and signs.

| Criterion | Maple Harbor phone | Maple Harbor computer | Puerto Colibrí phone | Puerto Colibrí computer | Basis |
| --- | ---: | ---: | ---: | ---: | --- |
| I can leave town at any road where cars leave | 8 | 8 | 7 | 7 | All seven exits carry the selected edge through entry and return. The tests cover the triggers. The west-bend browser starts bypass the hardest steering, particularly on Avenida Juárez. |
| Cars drive away naturally | 7 | 7 | 6 | 6 | Cars follow the grade at full size and recycle in the distance. The distance fade can also hide traffic on a town street. Some opposing lanes pinch together through bends. |
| One continuous road | 7 | 7 | 7 | 7 | The strip begins level and at the specified width and base colour. The town surface shading stops at the join, and the bend widths vary with heading. |

### One continuous road at each exit

| Maple Harbor exit | Phone | Computer | Puerto Colibrí exit | Phone | Computer |
| --- | ---: | ---: | --- | ---: | ---: |
| Main Street west | 8 | 8 | Avenida Juárez west | 5 | 5 |
| Main Street east | 7 | 7 | Avenida Juárez east | 7 | 7 |
| Harbor Road west | 6 | 6 | Avenida del Puerto west | 7 | 7 |
| Harbor Road east | 7 | 7 | Avenida del Puerto east | 7 | 7 |
| Oak Avenue west | 8 | 8 | Calle Hidalgo west | 8 | 8 |
| Oak Avenue east | 8 | 8 | Calle Hidalgo east | 8 | 8 |
| Center Street south | 8 | 8 | Calle Ceiba south | 8 | 8 |

The straight approaches preserve width up to the strip. The lower scores on bends reflect the amount of cross-road narrowing. The material issue applies to the straight exits too.

## Fixes, most important first

1. **Preserve the road and lane widths through bends.** In both towns' `src/game/world/roadExit.ts` (`bendPoint`) and `src/game/world/trafficRoad.ts` (`lanePoint`), offset the kerbs, paint and traffic lanes perpendicular to the local direction of travel. Lengthen bends where vehicle bodies still cut corners. On Avenida Juárez west the centreline moves 33 m sideways over 16 m of westward travel. At the midpoint, the nominal 10 m road spans about 3.08 m across the tangent, and the opposing lane centres are 0.92 m apart. A sedan is 2.01 m wide. The same calculation gives 1.70 m between lane centres on the east Main Street and Avenida Juárez bends and 1.97 m on Harbor Road west in Maple Harbor. Add a two-car passing check with oriented vehicle footprints in `tests/traffic.test.ts`. Its current moving-car gap assertion compares cars in the same lane.
2. **Keep in-town traffic visible on long sightlines.** In both towns' `src/game/world/trafficRoad.ts`, the shader starts discarding car pixels 105 m from the camera and removes all of them at 130 m, regardless of the car's position on its route. From a camera near the middle of Oak Avenue or Calle Hidalgo facing east, that cutoff falls roughly 50 m before the exit even begins. Tie the fade to progress beyond the exit and the terrain or fog hiding the car. Check an arrival and a departure from the middle of the street and again from beside the sign.
3. **Carry the town surface across the asphalt join.** In `src/game/world/town.ts` and `roadExit.ts` in both worktrees, continue the town's world-space grain and cloud shading onto the start of the strip and blend them out with the asphalt colour. Preserve the existing mesh batch. The current strip matches the base RGB, while the town shader modulates the displayed colour. The road-exit unit tests sample only the first strip vertices. Compare rendered patches and the last town dash against the first strip dash on both sides of each join.
4. **Test the route a player actually takes and capture it.** In both copies of `tests/browser/road.mjs`, start before the bend, follow the signs, use touch controls on the phone, accept the walking lift, enter the game and return to the same exit. Today the west-bend car starts just 1.2 m on the town side of the exit, already pointing out. The walking case starts 0.7 m from the trigger and ends when the taxi approaches or offers a lift. In `road-handoff.mjs`, compare the last town frame and first road frame at secondary exits as well. Their town preview uses simplified shoulders and omits roadside props that the playable track builds. Save an approach and crest pair for each exit in `shots/` and a short arrival/departure sequence for each traffic route before awarding visual acceptance.
5. **Finish final regression verification.** Record final-tip totals in `jobs/full-mh.log`, `jobs/full-pc.log` and `RESULT.md`. The final focused runs reported 157 passes in Maple Harbor and 162 passes with 7 skips in Puerto Colibrí. Maple Harbor's full run preceded the last fixes and recorded five failures. Puerto Colibrí's full run stopped without totals. Run each full suite alone with `--maxWorkers=2` and the brief's memory guard.

## Learner words

**Pass for meaning, naturalness and gloss handling.** “Desert Road” is a natural English destination sign. “Carretera del Desierto” is a natural Spanish road name for the same destination. Both names already appeared on the original exits. The builder reused them at the other exits. Main Street, Harbor Road, Oak Avenue and Center Street are existing routing keys. Puerto Colibrí draws the Spanish destination from the edge label in both learner editions.

I compared the tips directly with `int1/mh` and `int1/pc`, then isolated the builder's commits from their common ancestors using `0f15d2189..12a6a131b` and `789636e5d..73a7b1c0a`. The current integration tips also contain subsequent ad and other work, including the Puerto Colibrí coconut dialogue. The b42 commits changed no dialogue units, hints, natural translations, Lithuanian forms of address or gloss exceptions. The interlinear rule pairs each source unit with its gloss in source order and handles the natural translation separately. These destination signs are plain world labels, so there is no new gloss pair to correct.
