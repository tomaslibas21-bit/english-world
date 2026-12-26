New light needed — town east (Puerto Colibrí).

# Puerto Colibrí on foot · eyes-es-2

I took the 50 minutes in the order over the general 90. Starting point `edb71bce7`. I included the full street fronts of the three named places, even the north rental front at z 0.5 and the fuel price mast at z 2.2. Otherwise I stayed between x 70–130 and z 5–45. The separate rooms belong to rooms-es-1 in `places.txt`. I found no `tomas.md`.

## Repairs and evidence

1. **Rental garage, R4 and R5.** The same R4 camera on computer shows all eight oil cans. For players with house hiding on, the north edge of the rental block in `town/plan.ts` now starts at z 3.2, 10 cm behind the garage wall. The other three edges stay where they were. `npx tsx tools/real/check_garage.ts` failed at (79, 1.065) before. It now sees all 16 can bodies from both positions and still hides a box behind the wall. In both new phone images all eight lower cans are present, with their cream labels and caps. The hook is visible, the tyre stack has level sides and a gap to the bench leg. The first `heavy.sh npx tsc --noEmit -p .` passed.

2. **Fixtures, R4/R5, C8, C6, G4/G7 and S9.** The bench leg ran 21 cm from the tyre centre through rubber at 16–34 cm. The tyres hung with 2 cm gaps. In `town/east.ts` the new stack clears that leg by over 14 cm. The flat tyre sides meet every 18 cm. The cabinet under the bench now reaches both floor and worktop. In `town/inside.ts` the blue coil has its missing hook and the shelves, tool board, tools and strip light meet their supports. The three green loops in the yard now lie on the paving. They used to climb 28 mm per turn without touching.
   - Clinic. A retaining rail between the front posts replaces the shelf through the four bottles. Its inner edge is 23 cm from the axes, the bottles reach 11 cm. C8 now shows the four whole bottles behind one narrow bar. A short steel link now spans the 6 cm between the bicycle stem and the basket, visible in the C6 crop.
   - Station. The freezer plinth now starts at floor level instead of 5 cm up. The red case sits on the wall between the door and window. G7 shows both air hose ends meeting the housing.
   - These are the fixed changes for the east light pass. No seats, tables, doors, people or paths moved. Local triangles on both tiers are down 196 at rental and up 10 at clinic. No change at the station.

3. **Chela’s pumps, G2/G3/G11.** In `town/east.ts`, `town/parts.ts` and `town/signs.ts` the six panels now read $ 0.00 and 0.000 L with a keypad beside them. G2 on phone shows both readings clear against the pale green backing. These show the reset state in s71b. They are static. In the previous-sale variant Chela resets it in the same reply (s71b:361–373). One panel per grade and price on each side of the mast frees all six rectangles. The three prices still come from `FUEL`. Both sides read Magna 23.89, Premium 25.99 and Diésel 26.79 on phone from (109,1.6) and (100.8,1.1) towards (104.2,4.8,2.2), 8/10 each. Measured the faces 2 mm in front of the keys, still 22 faces at the pumps.

4. **Shop front, G1/G4/G5/G6.** On the approach players lost parts of three offers to metal strips. In `town/east.ts` the offers now sit in individual panes, clear of the freezer. GAS LP sits on the bars of its own cage, 4 mm forward. HIELO covers one door only. $35 comes from the till inside (`rooms/tienda.ts`, “2 × Hielo|70”). `npx tsx tools/real/check_faro.ts` checks the four pane clearances, pump numbers and zeros, and the prices on both sides. Passed. G4 now shows four legible notices, G6 shows the red plate on the cage and G5 shows a clear seam between the doors.
   - Follow-up. G4 also caught blue edges behind Café. The separate ice sticker on the glass in `town/decals.ts` was at the same x 115.8 and went up to 2.25 m behind Café. Lowered the sticker 70 cm. Measured on the actual pane, the top is now 1.55 m and the paper starts at 1.70 m. This last 15 cm gap was checked by numbers. The return pictures use the previous sticker position.

5. **Hours and offers, C3/C11, R2/R3/R11.** The clinic notice stranded the h for Friday's closing time on Saturday’s line. The narrow yellow board broke “por día” in two. In `town/east.ts` each unit stays with its number and the day rate stays together. The clinic card is 8 cm wider. `town/decals.ts` puts “Kilómetros libres” one pane over and 55 cm higher, above the fern. R3 shows $650 with “por día” intact. The R1 crop shows the full offer clear of the fern. R2 looks directly at the door, with the moved sticker now outside that frame. C3 reads “lun.–vie. 8–20 h” and “sáb. 9–14 h” on separate lines. No amounts or opening times changed.

6. **Bench, C4/S4.** In `plants.ts` the orange ixora stood at x 93.72 with the bench arm at 93.85. Moved just that plant 42 cm west toward the centre of its bed. Same seed, size, bed and bench. C4 shows the full left arm and the slats clear.

## First walk · before touching the scene

- On phone at R4 and R5 the caps hang by themselves. In `town/plan.ts` the solid core used to hide things inside rental starts at z 2.1. The open bay goes to 3.1. The oil cans at z 2.83 are inside that core. The 6 m squares in `squares.ts` split the row at x 78.
- In `town/east.ts` the shelf at 90 cm crosses the axes of four cylinders rising from 13 to 149 cm. A front rail would leave the bottles whole.

- El Faro has four square ads across two three-pane windows. In `town/east.ts` the local x spans are 1.8–2.6, 4–4.8, 9.55–10.45 and 11.6–12.4. The inner bars in `street.ts` stand ahead of those papers at 2.482, 3.918, 10.282 and 11.718. Three papers run through a bar. The gas bottle notice sits 20 mm out from the wall plane inside a window opening, 840 mm behind the cage front. Both G1 and G6 show the overlap.
- The six pump faces have two plain rectangles each. No litres or pesos painted there. Checked the first pass in `hunt-signs-es.md` against `town/plan.ts` and `east.ts`. Preserve the prices 23.89, 25.99 and 26.79, both numbers on each island, the $650 daily rate, 7–21 rental hours and the weekday and Saturday clinic hours. `theme.ts` puts Doña Chela at (111.35, 6.1), with the learner at (111.6, 8.3).

## Marks out of ten

I used `town_at.mjs --phone --size=800x450` and the same sample’s `S.windows` and `S.shot` directly for the computer and return walk. Eye at y 1.65, vertical field 56° except G11 at 52°. The first pair is camera x,z, the next three numbers are the target. P means phone (800 × 450), D means computer (1120 × 630). These are Chromium software renders. The three fronts and the approach each have 9–11 first views. The computer uses film and the woman learner. For the shoulder views, her x,z,yaw are G11 (111.53,7.15,−3), C11 (97.85,30.4,3.14), R11 (84.25,−2,0), S11 (85,24.5,−2.8). The first scene remained loaded while the last computer shots rendered. The return used one shot per stop and the game's `thrift=1`. The sample's first computer pass leaves it off. Lighting at changed fixtures is provisional until the east bake.

| Stop | From → towards | First | Second | What gives it away |
|---|---|---:|---:|---|
| R4 P | 79.4,-2 → 79.4,1.35,1.5 | 4 | 8 | Five of eight lower oil cans disappear leaving a neat line of black caps over bare air. |
| R5 P | 80.5,-0.4 → 79,1,2.4 | 4 | 8 | Same from the kerb. Tyres cross the bench leg and hang apart. The blue coil has no hook. |
| G2 P | 108.6,7.3 → 110,1.35,7 | 5 | 8.5 | Right by pump 2 the two blank strips have nothing to check when Chela says “Mire, la bomba está en ceros” (s71b, zero_show). |
| C8 P | 105.8,23.8 → 103.5,1.25,23.6 | 5 | 7.5 | The middle shelf runs through all four oxygen bottles. |
| G3 D | 111.2,6.6 → 110,1.4,7 | 5 | | A second view of pump 2. Both readouts blank. The gas sign hangs above the cage. |
| G11 D | 111.6,8.3 → 110.85,1.52,6.1 | 5 | | Behind the learner, 52°. Chela is straight ahead but the meter at left is blank. |
| G6 P | 106.8,10.3 → 106.7,1.3,12 | 5.5 | 8 | GAS LP hangs above the cage across Recargas. A bar goes through the yellow paper too. |
| G4 P | 112,7 → 112,1.95,12 | 6 | 7.5 | A white bar cuts the last letter of Aceite and the price. The red case beside it hangs in front of the glass. |
| R3 P | 82.6,-0.9 → 82.45,1.55,0.5 | 6 | 8 | First floating caps. The price board breaks por día between lines. |
| R11 D | 84.8,-4.5 → 84,1.8,0.5 | 6 | | Behind the learner, the fern quite hides the offer and the rental sign says por above día. |
| G1 P | 102,6 → 112,2.4,8 | 6.5 | 8 | Empty display even on pump 1. Café, Aceite and Recargas cut off. |
| G5 P | 116.8,10.3 → 117.4,1.3,12 | 6.5 | 8 | One HIELO sticker seals the freezer across its two doors. |
| G7 P | 118,10.4 → 119.4,1,10.4 | 6.5 | 7.5 | The air hose ends in mid-air left of the blue machine. Its end is 4 cm to the side and 6 cm in front of the casing. |
| C3 P | 96.3,29.3 → 96,1.5,28 | 6.5 | 8 | The h from the weekday hours starts the Saturday line. |
| C4 P | 94,30 → 94.7,1.1,28 | 6.5 | 8 | Orange flowers come up through the left arm of the bench. |
| C6 P | 90,24 → 92.5,1.65,23.7 | 6.5 | 7.5 | Good sign against the wall. Daylight between the basket and the handlebars. |
| R2 P | 84,-2.5 → 84,1.65,0.5 | 6.5 | 7.5 | Kilómetros libres disappears into a fern. |
| R4 D | 79.4,-2 → 79.4,1.35,1.5 | 6.5 | | On computer all eight cans are present. The leg runs through the first tyre and the hose has no support. |
| C11 D | 97.45,32.8 → 98,1.65,28 | 6.5 | | Behind the learner the break in the hours stands out. Good sightline to the glass door. |
| S9 P | 123,11 → 114,1.7,6 | 6.5 | | Side view exposes the floating ice cabinet above its shadow and another blank meter. |
| S10 P | 101,13 → 101,1.8,6 | 7 | | Mast visible past the trailer, blank screen in full sun. |
| C1 P | 92,34 → 98,2.7,28 | 7.5 | 8 | Good shade broken by palms. Planting tight to the bench. |
| C2 P | 98,31.8 → 98,1.6,28 | 7.5 | 8 | Clear ramp and entrance. The dots show where the glass is. |
| C7 P | 91.2,25 → 92.5,1.2,25.8 | 7.5 | 7.5 | Pale patch on the downpipe. Good fern shapes close up. |
| R1 P | 90,-6 → 84,2.5,0.5 | 7.5 | 8 | Good contrast to fascia lettering and lamps. Garage looks empty low down. |
| R6 P | 87,-1 → 88,1.4,0.5 | 7.5 | | Strong reflections at an angle but the white rental lettering still reads. |
| C10 D | 105,32 → 101,2.5,28 | 7.5 | | Good depth to the flowers, but you can see the shelf through the side of the nearest bottle. |
| S2 P | 74,16 → 92,1.5,15 | 7.5 | | Bare paving but good tyre contact and clear access to the side door. |
| S3 P | 88,12.9 → 89,1.6,27 | 7.5 | | Sharp triangular reflection across the dark pickup tailgate. Painted bays clear. |
| S4 P | 86,30 → 97,1.8,30 | 7.5 | | Walking up the path the tree briefly hides the door. Cross still visible. |
| S6 P | 109,37 → 105,1.65,28 | 7.5 | | Power pole momentarily masks the name. The cross shows around it. |
| S11 D | 86,27 → 83,1.55,20 | 7.5 | | Deliberately across the yard wall. Flowers hide the learner below the shoulders in this sample position. |
| G8 P | 113,10.8 → 110,3.8,6 | 8 | | Good joints, six matching lamps in the canopy and correct pump numbers. More blank screens. |
| C5 P | 101.5,30.5 → 100.5,1.4,28 | 8 | 8 | Red flowers clear the handrail and the ramp reads well. |
| R7 P | 95,7 → 92,2.2,6.5 | 8 | | Mural and string of lamps make an excellent landmark. Soft outlines up close. |
| R8 P | 74,8 → 76,1.6,6 | 8 | | Grilles sit well on the wall and the sill throws a good shadow. |
| S1 P | 71,6 → 76,1.6,15 | 8 | | Rental corner, grille and air conditioner firmly attached. Clear underfoot. |
| S5 P | 92,40 → 103,1.8,40 | 8 | | Plenty of room between the parked van and the road centre. Good broken shade. |
| S7 P | 119,28 → 106,1.6,27 | 8 | | Well worn edge to the grass. Good gap between the houses. |
| S8 P | 123,19 → 114,1.7,24 | 8 | | Back of the garage shop. Grille in front of glass and dirt below sill. |

## Baseline checks

- `check_hang.ts 100` found six groups among 195,518 fixed pieces, all outside this patch. It tests to about 10–15 cm, so it misses the hose end.
- Local Kit triangles before distance cuts (phone / computer), without the separate boards. Pumps 6,102 / 6,102. Shop 10,098 / 14,888. Clinic 15,384 / 16,500. Rental 13,054 / 16,298. There are 22 painted faces at the pumps, seven on the shop and three each on clinic and rental.

## Checks and handoff

- All three runs of `bash tools/real/heavy.sh npx tsc --noEmit -p .` passed without diagnostics, including the final sticker height change. `git diff --check` clean. On seven game files, minified separately with esbuild and gzipped together, about 35.8 → 36.2 KB (under 0.5 KB extra). No new assets or shaders.
- The sign sheet stayed at 95.74 and 199.45 pixels per metre. Same 374 faces, 1,304 triangles. The reset display gets 107 × 69 pixels on phone, 224 × 144 on computer.
- As in `astra-streets-s5.md`, the owner should rebuild the town walk map with the other changes and bake east. Shapes changed from `1379324:-551351346` to `1379138:387472300`. I stopped the extra scratch rebuild after the floor pass to free the machine for the final type check. Walkable cells were not compared. No shared map or light files committed.

## What is still open

- The original phone walk with the camera settled peaked at 296,097 triangles. At first draw after a jump, `S.shot` counts the extra pass to redraw the sun’s shadow too (`sample/dev.ts`, `stage.ts`, over 7 m with dt = 0). The phone return reached 604,921 at G3, 519,913 at R4 and 519,497 at G2. On adjacent shots with the shadow already in place the counts were 149,776 at G6 and 163,200 at G5. First computer walk, without the game's cuts, reached 1,992,051 at G11. This is over the requested limits in those captures. I have not changed shared shadow or distance settings. The local meshes and signs together lost 186 triangles. I cannot certify the peak for the whole game.
- At S3 the dark pickup has a sharp V of reflected colour on the tailgate. Cannot establish a hole from that. The model is shared across towns. At S11 I put the camera behind the wall on purpose. The blossoms obscure the learner from there. This is not proof of an obstruction on the walking camera.
- Of 40 first views I reviewed 19 matched returns on phone plus three extra phone views. Empty second marks mean I did not finish those repeats before the stop. The desktop return did not finish its first image. G3 also checked on the phone after repair, 8/10. The zeros are clear on that face as well.

## Sound on this walk

I found a clear approach to all three doors. The clinic ramp, handrails, privacy dots and Jale labels work well. I saw no blocked footway, floating wheels, lamps without fittings or conflicting street prices. I left the mural, shutters, grilles, car positions and seating alone.
