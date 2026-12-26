New light needed — west (Puerto Colibrí, Información Turística, Mercado Municipal, Boutique Hilos, Museo de la Costa Maya).

# Puerto Colibrí · Av. Juárez and the market · eyes-es-4

I followed the order’s fifty-minute limit and street bounds (x −70 to −5, z −50 to 12), including windows and the market arcade. Rooms have separate teams. The Spanish sample at `origin/realistic-sample` (`edb71bce7`) had no `tomas.md`. Game paths below are under `src/game/real/`.

## Street marks out of ten

| Place | Before | What gave it away | After | What changed in the same views |
| --- | ---: | --- | ---: | --- |
| Información Turística | 4.8 | Four floating bikes, rack and boards out in the road. | 8.4 | Clear entrance, two map posts on the pavement, a bike hire stand beside the garden bench. |
| Mercado Municipal | 5.3 | Wrong fruit under the cards, plants through crates, air between boxes. | 7.8 | Each card above its own fruit, gaps beside the flowerbeds, solid loads. Old shadows still visible. |
| Boutique Hilos | 6.5 | Cloth hung like paper below the hangers. The palm hid the notice. | 7.8 | Shirts and dresses with different outlines and shoulders on the hangers. The lettering clears the palm. |
| Museo de la Costa Maya | 6.8 | One post in a stair, one plaque in the air. | 8.5 | Both posts stand beside the steps. The plaque sits on the stucco. |
| Estética Tijeras | 7.3 | A pot hid part of the walk-in offer. The raised bed covered the end of the tactile strip. | 8.2 | The offer is visible above the pot and the yellow strip is clear. |
| Café La Ceiba | 7.8 | The board and low lettering ran together. | 8.2 | The menu and window lettering can be read separately. |
| La Cocina de Lucía | 8.1 | Clear approach and tables. The printed strips stuck out from the board. | 8.2 | Both printed faces follow the wood. The smallest lines are still soft at a distance. |

I set up eight phone and four computer views per place on the original build, scoring the first walk while the rest rendered. I compared approaches, views behind the learner, entrances and details within a metre. I used `tools/real/town_at.mjs` and repeated views with `S.windows` and `S.shot` in Chromium, mostly at 1.65 m, with people and window previews. The phone tier ran at 640 × 360 and the computer at 800 × 450.

## Repairs and proof

### 1. Información Turística

The pavement stops at z −13. Four rear tyres hung at z −12.15 to −12.09, y 0.152, over road at 0.020 m. The rack, hire board and map also crossed the kerb. Neither `check_hang.ts` nor `check_pavements.mjs` caught this.

In `town/west.ts` I put the five hoops and four bikes on the lawn by the bench, the hire board beside them and both map posts on the 55 cm strip of pavement beyond the porch. I ruled out the porch itself when walkers passed within 5 cm of a bike on a trial map.

The eight tyre bottoms now measure 0.14015 m over grass at 0.140. The new check (`npx tsx tools/real/check_avenue.ts`) found zero pieces at pavement height over the road, down from 13. I checked the row and its approach from (−46.2, 1.65, −13.6) and (−42.55, 1.65, −16.1).

### 2. Mercado Municipal

**Fruit names.** Learners saw Mango, Piña, Papaya and Limón over oranges, watermelon, tomatoes and avocados. The first round had corrected the sales units. In `town/buildings.ts` and `town/west.ts` the bins and cards now use the same front rows. I checked the four signs at z −46.481 against `town/produce.ts` and the units in the Spanish lesson `s32-mercado.ts`. Naranja (x −45.233), Jitomate (−57.433) and Aguacate (−58.767) are by the kilo. Mango (−45.900) keeps “la pieza”. Pineapples, papayas and limes remain on the deeper stands.

**Visibility.** Plants grew through both end bins. Centring the displays under the arches changed a 55 cm overlap to a 65 cm gap, measured to the centreline of each flowerbed rim. Parking the bread tricycle by the column beside the sacks left both rows in view.

**Floating loads.** From (−53, 1.65, −47) there was daylight between the hand truck’s 24 cm boxes, stacked 27 cm apart. In `town/west.ts` the platform, crossbars and wheels now meet the uprights. The bottom box sits on the deck at y 0.192, the joints meet at 0.432 and 0.672 and the tomatoes rest at 0.912. Slightly different wood tones distinguish the boxes. The four rear pallets had the same fault, 11 cm of wood every 14.5 cm. Their heights now meet at 0.260, 0.370 and 0.480.

### 3. Boutique Hilos

From (−29, 1.65, −2) eleven garments hung below bare hangers. The cloth stopped at y 1.46 locally. The hanger centre above it was at 1.471–1.49 and the radius only 7 mm. Both sides of the cloth used the same points.

In `town/west.ts` I reshaped the two 4 × 5 grids to separate the sides between seams, with a dip at the neck, folds, a flared skirt or short sleeves. All 22 shoulder points now sit on the hanger ends, one radius from the vertices of the wood mesh. The cloth still uses 528 triangles.

### 4. Museo de la Costa Maya

At (−26.8, 1.65, −16.2) the right post of “Colores de la noche” disappeared into the bottom step. Opposite it the bronze plaque stood 18 cm off the wall. In `town/west.ts` I moved the board a metre left and mounted the plaque and text together. The built posts now span x −30.58 to −29.42, clear of the stair beginning at −29.20. The plaque spans z −19.00 to −18.98 and touches the stucco at −19.00.

### 5. Estética Tijeras, Hilos and Café La Ceiba

At (−10, 1.65, −7.7) and (−20.6, 1.65, −1) plants covered the walk-in offer and alterations line. At (−58, 1.65, −7.7) the menu board almost touched the café lettering. I raised three notices within their panes in `town/decals.ts`. From the bottom of the glass, “Pase sin cita” is now at 0.90–1.10 m, “Ropa · Telas · Arreglos” at 1.10–1.34 and “Café de olla” at 0.78–1.22. Each clears the obstruction and stays below the horizontal frame.

### 6. The crossing at Estética Tijeras

From (−8, 1.65, −2) the planter covered the end of the yellow tactile strip. The rim reached z −0.765. The nearest tile corner was at (−5.910, −0.529). In `plants.ts` I shortened just this bed, keeping all three plants. The rim now ends at z −0.405, leaving 12.4 cm clear. From (−6.85, 1.65, −2.16) both tiers show the gap. The rim is drawn by `green/grass.ts`. The crossing and slope are unchanged.

### 7. The three folding boards

At the café, Lucía’s and the bike hire stand the upright title strips went 3 mm into the sloping wood at the bottom and stood 27 mm off it at the top. In `town/west.ts` only these three boards use the optional `Sign.lean` field in `town/parts.ts`. The lettering now follows the wood in `town/signs.ts`. I checked both ends of all 24 strips on the six panels. Each keeps a 3 mm offset all the way up and still uses two triangles. I rechecked all three boards from the pavement on both tiers.

## Checks on the branch

- I refreshed `town/ways.json` with `tools/real/walkmap.ts`. The file is 19 bytes smaller. The map fits all 1,379,324 walking triangles. Rebuild once after merging if other branches also move standing objects.
- `node tools/real/check_pavements.mjs` checked 1,026 objects and 64 routes on both tiers with and without parked cars. Zero object overlaps, zero route conflicts. Both the original and the final map passed.
- `npx tsx tools/real/walk_town.ts 300 7` passed 44 stair and platform walks, reached 299 random destinations on foot and classified one as jump-only. Nobody got through an obstacle in 382 runs. I also approached each frontage with `Walk`. A manually posed learner at (−47.15, −47.45) overlapped the trike. Normal placement resolves to (−46.85, −47.45). The repeat phone view from behind shows the learner clear of the trike, with both cards visible.
- `npx tsc --noEmit -p .` and `git diff --check` passed. No new assets, shaders or resolution changes. The seven changed game files grew by 1,210 bytes in total, 612 when gzipped individually. This is a source comparison.
- Against `edb71bce7`, the full `buildTown().west` kit has the same 61,009 pieces and the same triangle counts on both tiers (362,142 phone, 382,498 computer, excluding hidden pieces). Both revisions generated 371 town signs before adding airport signs.
- The highest computer count was 1,428,007 triangles looking down the avenue from Lucía’s. The original phone views from `town_at.mjs` peaked at 281,359. Five additional phone measurements after the repairs, with the usual settling frames, ranged from 197,906 to 356,443.

## Still visible or outside this job

- **Phone shadow refresh.** A jump from the tourist office to the edge of the café board (−57.4, 1.23, −1) gave 549,635 triangles, over 515,000. On a fresh visit I measured 565,274 including 141,399 for the sun shadow. After the usual settling frames the same view took 356,443. The next café view took 240,872 on arrival and again after settling. The sample in `sample/dev.ts` uses zero elapsed time for `stage.update`, so a long jump can trigger a full redraw. While walking, `stage.ts` and `sunshade.ts` normally divide this work into batches of about 30,000. I left the shared renderer alone.
- Rebuild both west light sheets after joining the work. The old light leaves dark patches near the former ends of the produce stands. Check the bicycle row, the Hilos rail and the museum posts at the same time. I left the supplied light in place for the scheduled bake.
- On the phone, small script and menu lines still look soft up close, as do the rooms behind the market glass. I kept the shared sign sheet and room previews at their existing sizes. The Hilos folds are still simple.
- The separate jump test cleared 279 of 300 ledges. One miss in these bounds was a 47 cm ledge at (−38.5, −2.3) among Lucía’s seats. It did not block a walk. Seats were outside the repair scope. All five reported sideways jumps and the listed closest camera positions were outside these streets.

## Looked sound

The café and Lucía’s tables leave a clear way to the doors. The Hilos–Tijeras passage works in both directions. I found no obstruction at the tourist office rockers and surfboards, at either museum bench or in the central market arch. The museum’s rear mural and service entrances are intact. No changes to people, seats, tables, doors, counters, lessons, conversations or route definitions.
