New light needed — west (Puerto Colibrí, Información Turística, Mercado Municipal, Boutique Hilos, Museo de la Costa Maya).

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

On the fresh map, `node tools/real/check_pavements.mjs --fresh` returned zero objects and zero paths in conflict for the lawn placement. The checks include the four bicycles, five hoops and the offer board. At (−46.2, 1.65, −13.6) and (−42.55, 1.65, −16.1), all four bikes stand on the grass in front of the side garden. The learner can see the offer and the whole row from beside the porch.

### 2. Mercado Municipal

**What is for sale.** A learner could see a sign for papayas in red tomatoes. `town/buildings.ts` now shares the actual two front rows with `town/west.ts`, where the four cards follow the type and centre of each bin. The sticks enter the top slat by 2 cm. I checked the emitted Spanish signs at z −46.481 against the first three entries of each row in `town/produce.ts` and the units in `s32-mercado.ts`. Naranja (−45.233), Jitomate (−57.433) and Aguacate (−58.767) are by the kilo. Mango (−45.900) keeps the first round's “la pieza”. The other produce is still on the deeper stands.

The two displays overlapped the end flowerbeds by 55 cm. Centring them under the side arches gives 65 cm of clearance at each end. I parked the bread tricycle by the pier beside the sacks, where it leaves the front fruit and cards in view. No counter, doorway, person or route moved.

**Floating loads.** In the approach from (−53, 1.65, −47), daylight showed between the boxes on the red hand truck. In `town/west.ts` the platform now meets the uprights, the crossbars follow their slope and the wheels meet them. The 24 cm boxes were spaced 27 cm apart. The bottom now sits at the deck top, y 0.192, with successive joints at 0.432 and 0.672 and the tomatoes just above the top at 0.912. The same mistake stacked the four rear pallets every 14.5 cm for 11 cm of wood. Their measured heights now meet at 0.260, 0.370 and 0.480. No new faces.

### 3. Boutique Hilos

The view from (−29, 1.65, −2) showed eleven paper-thin garments with bare hangers just above them. In `town/west.ts` the cloth stopped at y 1.46 locally. Across its top edge the hanger centre was at 1.471–1.49 and the wire radius only 7 mm. Both sides of the cloth used exactly the same points.

I kept the same two 4 × 5 grids and the eleven colours. Both shoulders now meet the hanger ends. The sides separate between the seams with a dip at the neck, folds, a flared skirt on the longer garments and short sleeves on the others. I checked the 22 contact points against the wood mesh. Each is one 7 mm radius from a hanger vertex, at the end of its centreline. All the cloth together still uses 528 triangles.

### 4. Museo de la Costa Maya

At (−26.8, 1.65, −16.2) the right steel post of “Colores de la noche” disappears into the bottom step. At the opposite side the bronze entrance plaque floated 18 cm off the wall between the pilaster and the window. In `town/west.ts` I moved the exhibition board a metre to the left, leaving the full width of the stairs free, and mounted the plaque and its text together on the stucco. I checked the built vertices. The posts now span x −30.58 to −29.42, clear of the stair beginning at −29.20. The plaque spans z −19.00 to −18.98 and its back touches the wall at −19.00.

### 5. Estética Tijeras, Hilos and Café La Ceiba

At (−10, 1.65, −7.7) and (−20.6, 1.65, −1) plants covered the walk-in sticker and the alterations line. At (−58, 1.65, −7.7) the menu board almost touched the café lettering. I raised the three existing notices within their own panes in `town/decals.ts`. Measured from the bottom of the glass, “Pase sin cita” is now at 0.90–1.10 m, “Ropa · Telas · Arreglos” at 1.10–1.34 and “Café de olla” at 0.78–1.22. Each is below the horizontal frame and above the clutter. The wording, panes, planters and sign sheet are unchanged.

### Spanish walking map

After moving the street furniture I rebuilt `src/game/real/town/ways.json` with `tools/real/walkmap.ts`. It is 19 bytes smaller. The map check says it fits all 1,379,324 walking triangles, the same count as the original. `node tools/real/check_pavements.mjs` on this map tested 1,026 objects and 64 routes on both tiers with and without parked cars. Zero object overlaps, zero route conflicts, Hilos–Tijeras clear both ways. The 44 stair and platform walks also passed. As usual the owner will need a combined map if other branches change standing objects too.

### 6. The crossing at Estética Tijeras

From (−8, 1.65, −2) the planter covered the end of the yellow tactile strip on the ramp. The outer rim of the bed came to z −0.765. The nearest tile corner was at (−5.910, −0.529). In `plants.ts` I shortened just this bed, leaving the same three plants in place. The 9 cm wide rim now ends at z −0.405, giving 12.4 cm of clearance, and its other edge stops at 0.485 before the shop wall at 0.50. It is a loose frame drawn by `green/grass.ts`. The crossing and slope are unchanged.

On the return trip the boxes on the hand truck appeared to merge into one tall piece of wood. I gave the three boxes slightly different wood tones in `town/west.ts` so their joins show without any gap.

### 7. The three folding boards

At the café, Lucía's and the bike hire stand the printed strips stood upright on a sloping panel. The lower edge of each title went 3 mm into the wood. The top stood 27 mm off it. In `town/west.ts` each face now uses the same slope for its lettering as its wooden backing. I added one optional field to the shared `Sign` type in `town/parts.ts`. Only the Spanish renderer in `town/signs.ts` uses it and only these three boards set it. I measured both ends of all 24 strips against the six panels. They now keep a 3 mm offset all the way up. The correction uses the original four corners and two triangles per strip.
