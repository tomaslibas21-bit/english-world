New light needed — west (Puerto Colibrí, Información Turística, Mercado Municipal, Boutique Hilos, Museo de la Costa Maya).

# Puerto Colibrí · Av. Juárez and the market · eyes-es-4

I used the order’s fifty minutes and its street bounds (x −70 to −5, z −50 to 12), including windows and the market arcade. Rooms have separate teams. The Spanish sample at `origin/realistic-sample` (`edb71bce7`) had no `tomas.md`. Game paths below are under `src/game/real/`.

## Street marks out of ten

| Place | Before | What gave it away | After | What changed in the same views |
| --- | ---: | --- | ---: | --- |
| Información Turística | 4.8 | Four floating bikes, rack and boards out in the road. | 8.4 | Clear entrance, two map posts on the pavement, a bike hire stand beside the garden bench. |
| Mercado Municipal | 5.3 | Wrong fruit under the cards, plants through crates, air between boxes. | 7.8 | Each card above its own fruit, gaps beside the flowerbeds, solid loads. Old shadows still visible. |
| Boutique Hilos | 6.5 | Cloth hung like paper below the hangers. The palm hid the notice. | 7.8 | Shirts and dresses with different outlines and shoulders on the hangers. The lettering clears the palm. |
| Museo de la Costa Maya | 6.8 | One post in a stair, one plaque in the air. | 8.5 | Both posts stand beside the steps. The plaque sits on the stucco. |
| Estética Tijeras | 7.3 | A pot hid part of the walk-in offer. The raised bed covered the end of the tactile strip. | 8.2 | The offer is visible above the pot and the yellow strip is clear. |
| Café La Ceiba | 7.8 | The board and low lettering ran together. | 8.2 | The menu and window lettering can be read separately. |
| La Cocina de Lucía | 8.1 | Clear approach and tables. The paper strips stood proud of the sloping board. | 8.2 | Both printed faces follow the wood. The smallest lines are still soft at a distance. |

I set up eight phone and four computer views per place on the original build and scored the first walk as the rest rendered. I compared approaches, views behind the learner, entrances and details within a metre. These are my marks from the Chromium sample with people and window previews on, mostly at 1.65 m. I used `tools/real/town_at.mjs` and repeated views with the same `S.windows` and `S.shot` cameras at 640 × 360 (phone) and 800 × 450 (computer).

## Repairs and proof

### 1. Información Turística

The pavement stops at z −13. The four rear tyres hung at z −12.15 to −12.09, y 0.152, over road at 0.020 m. The rack, offer and map also crossed the kerb. The original support and pavement checks missed this.

In `town/west.ts` I put the five hoops and four bikes side by side on the existing lawn by the bench, the hire board beside them and both map posts on the 55 cm strip of pavement beyond the porch. I ruled out the porch itself when walkers passed within 5 cm of a bike and 2.2 cm of a pillar on a trial map.

The eight tyre bottoms now measure 0.14015 m over grass at 0.140, between z −17.54 and −16.38. Running the new `npx tsx tools/real/check_avenue.ts` counts zero pieces at pavement height over the road, down from 13. The views from (−46.2, 1.65, −13.6) and (−42.55, 1.65, −16.1) show the row and its approach. Both the fresh and saved maps passed the pavement check.

### 2. Mercado Municipal

**Fruit names.** Learners saw Mango, Piña, Papaya and Limón over oranges, watermelon, tomatoes and avocados. The first round had corrected the sales units. In `town/buildings.ts` and `town/west.ts` the cards and bins now use the same front rows. Each stick goes 2 cm into the top slat. I checked the four signs at z −46.481 against the produce in `town/produce.ts` and the units in `s32-mercado.ts`. Naranja (x −45.233), Jitomate (−57.433) and Aguacate (−58.767) are by the kilo. Mango (−45.900) keeps “la pieza”. Pineapples, papayas and limes remain on the deeper stands.

**Visibility.** Plants grew through both end bins. Centring the displays under the arches changed a 55 cm overlap to a 65 cm gap, measured to the centreline of each flowerbed rim. I parked the bread tricycle by the column beside the sacks, leaving both rows of cards in view.

**Floating loads.** From (−53, 1.65, −47) there was daylight between boxes on the red hand truck. In `town/west.ts` the platform, crossbars and wheels now meet the uprights. The 24 cm boxes were spaced 27 cm apart. The bottom now sits at the deck top, y 0.192, with joints at 0.432 and 0.672 and tomatoes on top at 0.912. I varied the wood tones slightly when the three touching boxes read as a single block. At the back of the market the four 11 cm pallets were spaced 14.5 cm apart. Their heights now meet at 0.260, 0.370 and 0.480.

### 3. Boutique Hilos

At (−29, 1.65, −2) eleven flat garments hung below bare hangers. In `town/west.ts` the cloth stopped at y 1.46 locally. Across its top edge the hanger centre was at 1.471–1.49 and the wood radius only 7 mm. Both sides used the same points.

I kept the two 4 × 5 grids and the eleven colours. The sides separate between the seams with a dip at the neck, folds, a flared skirt on longer garments and short sleeves on the others. All 22 shoulders now meet the hanger ends. I checked each shoulder against the wood mesh, one 7 mm radius from the vertices of the end ring. The cloth still uses 528 triangles.

### 4. Museo de la Costa Maya

At (−26.8, 1.65, −16.2) the right steel post of “Colores de la noche” disappeared into the bottom step. On the opposite side the bronze entrance plaque stood 18 cm off the wall between the pilaster and the window. In `town/west.ts` I moved the exhibition board a metre to the left, leaving the full width of the stairs free, and mounted the plaque and its text together on the stucco. I checked the built vertices. The posts now span x −30.58 to −29.42, clear of the stair beginning at −29.20. The plaque spans z −19.00 to −18.98 and its back touches the wall at −19.00.

### 5. Estética Tijeras, Hilos and Café La Ceiba

At (−10, 1.65, −7.7) and (−20.6, 1.65, −1) plants covered the walk-in sticker and the alterations line. At (−58, 1.65, −7.7) the menu board almost touched the café lettering. I raised the three existing notices within their own panes in `town/decals.ts`. Measured from the bottom of the glass, “Pase sin cita” is now at 0.90–1.10 m, “Ropa · Telas · Arreglos” at 1.10–1.34 and “Café de olla” at 0.78–1.22. Each is below the horizontal frame and above the clutter. The wording, panes, pots and sign sheet are unchanged.

### 6. The crossing at Estética Tijeras

From (−8, 1.65, −2) the planter covered the end of the yellow tactile strip on the ramp. The outer rim of the bed came to z −0.765. The nearest tile corner was at (−5.910, −0.529). In `plants.ts` I shortened just this bed, leaving the same three plants in place. The 9 cm wide rim now ends at z −0.405, giving 12.4 cm of clearance, and its other edge stops at 0.485 before the shop wall at 0.50. The close view from (−6.85, 1.65, −2.16) shows a gap all the way to the corner. The rim is drawn by `green/grass.ts`. The crossing and slope are unchanged.

### 7. The three folding boards

At the café, Lucía’s and the bike hire stand the printed strips stood upright on a sloping panel. The lower edge of each title went 3 mm into the wood. The top stood 27 mm off it. In `town/west.ts` each face now uses the same slope for its lettering as its wooden backing. Only these three boards set `Sign.lean` in `town/parts.ts`. `town/signs.ts` defaults to zero. I measured both ends of all 24 strips against the six panels. They now keep a 3 mm offset all the way up. Each still uses two triangles.

## Checks on the branch

- I refreshed `town/ways.json` with `tools/real/walkmap.ts` after moving the standing objects. The file is 19 bytes smaller. The map check matched all 1,379,324 walking triangles, the same count as before. If other branches also move objects, regenerate once after joining them.
- `node tools/real/check_pavements.mjs` checked 1,026 objects and 64 routes on both tiers with and without parked cars. Zero object overlaps, zero route conflicts, Hilos–Tijeras clear both ways. The original also passed. The new kerb check covers the gap in that test.
- `npx tsx tools/real/walk_town.ts 300 7` passed 44 stair and platform walks, reached 299 random destinations on foot and classified one as jump-only. Nobody got through an obstacle in 382 runs at walls, rails and tables. I also stepped up to each frontage with `Walk`. In a manually posed view at (−47.15, −47.45) the learner overlapped the trike. Normal placement resolves to (−46.85, −47.45) beside it.
- `npx tsc --noEmit -p .` exited 0 with no diagnostics. `git diff --check` passed. `buildWest` still has 19,701 pieces and 128,451 triangles. No new assets, shaders or resolution changes. The seven changed game files grew by 1,210 bytes in total, about 612 bytes when gzipped individually. This is a source comparison.
- The highest computer count was 1,428,007 triangles looking down the avenue from Lucía’s. The highest original phone view from `town_at.mjs` was 281,359. On the return walk one jump between cameras gave 549,635 on the phone tier at (−57.4, 1.23, −1), looking along the edge of the café board. This exceeds 515,000. I am separating out the sun shadow update and checking this view again with the usual settling frames.

## Still visible or outside this job

- Rebuild both west light sheets after joining the work. The old light leaves dark patches near the former ends of the produce stands. Check the bicycle row, the Hilos rail and the museum posts at the same time. I left the supplied light in place for this round.
- On the phone, small script and menu lines still look soft up close, as do the rooms behind the market glass. I kept the shared sign sheet and room previews at their existing sizes. The Hilos cloth still has simple folds within its original triangle allowance.
- The separate ledge test climbed 279 of 300. One miss in these bounds was a 47 cm ledge at (−38.5, −2.3) among Lucía’s seats. It did not prevent walking. I left the seating alone. All five reported sideways jumps and the listed closest camera positions were outside these streets.

## Looked sound

The café and Lucía’s tables leave a clear way to the doors. The Hilos–Tijeras passage works in both directions. I found no obstruction at the tourist office rockers and surfboards, at either museum bench or in the central market arch. The museum’s rear mural and service entrances are intact. No changes to people, seats, tables, doors, counters, lessons, conversations or route definitions.
