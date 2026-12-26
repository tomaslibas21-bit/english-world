New light needed — west (Puerto Colibrí, Información Turística).

# Puerto Colibrí · Av. Juárez and the market · eyes-es-4

I used the street assignment in `briefs/hunt/places.txt`, including the market arcade and the shop windows, with the rooms left to their own teams. Spanish sample from `origin/realistic-sample` at `edb71bce7`. The order's fifty minutes takes precedence over the round's ninety. No `tomas.md` in that revision.

## First walk, before changing the game

- **Información Turística.** From the road the rear wheels of four rental bikes have no ground. The pavement stops at z −13. The bottoms of the four tyres are at z −12.15 to −12.09, y 0.152, over road at 0.020 m. The rack, rental board and map also extend past the kerb. I counted 13 pieces with points at pavement height over the road. The coarse support check missed all of these. No change to the game yet.
- **Mercado Municipal.** The outside cards for Mango, Piña, Papaya and Limón stand at the first and third bins in each front row. The builder fills those with oranges, watermelon, tomatoes and avocados. The first round corrected the sales units. Those units still apply to the fruit they name.

The unmodified pavement test found zero object or route conflicts among 1,026 objects and 64 routes. The Hilos–Tijeras passage worked in both directions. I am checking additional close views on both tiers with `tools/real/town_at.mjs`, at eye height (mostly 1.65 m).

### First marks out of ten

| Place | Before | What gives it away |
| --- | ---: | --- |
| Información Turística | 4.8 | Four floating bikes, rack and boards out in the road. |
| Mercado Municipal | 5.3 | Wrong fruit under the cards, planting through end bins and air between boxes on the hand truck. |
| Boutique Hilos | 6.5 | A row of flat, narrow sheets hangs below the hangers. The palm hides the notice. |
| Museo de la Costa Maya | 6.8 | One foot of the exhibition board goes into the stairs. The metal plaque stands away from the wall. |
| Salon | 7.3 | The planter obscures the walk-in notice low on the glass. |
| Café La Ceiba | 7.8 | Strong canopy and street furniture. The pavement board competes with the café window lettering. |
| Lucía | 8.1 | A clear approach with distinct displays and readable lettering. A little softness on the smallest words. |

The initial marks use the approach, door and close views. I am checking the remaining angles and the computer renders while working down this list.

## Repairs and proof

### 1. Información Turística

In `src/game/real/town/west.ts` I put the five hoops and the four bikes side by side on the existing lawn at the office's east end, next to the bench. I kept the offer board by the bikes and set both map posts on the 55 cm strip of pavement beyond the porch. The door, seats, people and routes are unchanged. A trial on the porch put pedestrians within 5 cm of a bike and 2.2 cm of a pillar on the rebuilt map. I discarded that placement.

The eight tyre bottoms measure 0.14015 m over grass at 0.140 m, between z −17.54 and −16.38. The original bottom points were 13 cm above the road. `npx tsx tools/real/check_avenue.ts` now counts zero pieces at pavement height over the road, down from 13. `check_pavements.mjs` still reports zero conflicts on the existing routes. The west street furnishings in `buildWest` still have 19,701 pieces and 128,451 triangles. I will refresh the shared Spanish walking map once all the standing objects are in place.
