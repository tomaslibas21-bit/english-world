new light: centre (Puerto Colibrí)

# Puerto Colibrí on foot · eyes-es-3

I used the 50-minute limit in the order. The shared note gives a longer shift. I took the bounds (x −5…70, z −36…12) to cover the streets and counted the plaza's bandstand, stalls and benches separately. Room assignments cover the interiors. There was no `tomas.md` in this checkout. Baseline `origin/realistic-sample` was `edb71bce7`. I checked the earlier changes to hours, notices, prices and bandstand access in hunt-signs-es and hunt-walk.

## Repairs

**Red scooter between Banco del Puerto and Correos.** B1, B2 and B8 on phone show the wheel disappearing into the rim and leaves coming through the steering column and footboard. The scooter at (22.05, −0.60) points east, slightly towards the wall. In the pieces from `town/centre.ts` it reaches x 22.930, the postal bicycle starts at 25.200. The bed in `plants.ts` starts at 22.350. The red hibiscus grows at (22.94, −0.10) with a 0.79 m brush radius. The front mudguard ends only about 0.31 m from its stem.

I shifted the Correos bed from (23.30, −0.10) to (23.97, −0.18) in `src/game/real/plants.ts`. Both seeds select the same red hibiscus, lantana and aloe. The vehicles and actors stay in place. `npx tsx tools/real/check_post_bed.ts` failed before and now passes with 45 mm clear at the scooter and 129 mm at the bike, including the plants' radii. The rim ends at z 0.485 against a wall at 0.50. No extra geometry. `bash tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no output.

The full B1 computer view also shows the fault. I compared the actual transformed near leaf cards without wind, plus a box outline for the rim and bed, to the parked vehicle triangles. On phone 14 planting triangles touched the scooter and on computer 55 did. After the move those counts are both zero. The bicycle stays clear on both tiers. The matched B2 geometry view shows the whole front wheel, light and both mirrors.

The full B1 and B2 phone pictures now show the headlight, mudguard, wheel and floorboard clear of the leaves. B8, looking out towards the bandstand, shows the entire footboard and both wheels. A dark blotch on the salmon wall of Correos just behind the right-hand mirror is now easier to see. It already shows through the foliage in both original B1 pictures. Check the wall again with new centre light.

**Bread at the east edge of the plaza.** From beside the stall (S5, S9) two baskets and their price tags disappear into a church buttress. The church starts at x 47 with trim out to 46.82. The last roll reaches x 47.874. I took the bread stand whose anchor is exactly on z −36 as a whole, including the back edge of its own cloth. I left the church alone.

In `src/game/real/town/props.ts` the stall stays at (46, −36). I kept its west posts, serving edge (z −35.25), height (0.85 m) and west end (x 44.10), trimming only the east end of the cloth table and canopy. All six trays remain in two rows, 0.64 m apart with 0.62 m rims. Previously those rims also crossed each other. The east rope now drops close to its pole. In `town/centre.ts` I aligned the same three prices to the trays and brought the carton under the cover. The last roll ends at x 46.439. Even the tie weight ends by x 46.714. Both phone and computer S5 and S9 now show a gap before the wall.

**Bin against the bank column.** From the east lane (B2, B10) the bin cuts straight through both the plinth and the round column. The bin in `town/props.ts` sits on the pavement under the steps with its foot at y 0.142, extending to z −0.81. The plinth begins at z −0.43 and the landing top is y 0.39.

In `town/props.ts` I put just this bin on the landing at (19.90, 0.04), with its iron ring seated 8 mm into the surface. Its back reaches z −0.25, leaving 18 cm before the plinth. B10 shows separate silhouettes. The side lane is clear.

**Flowers in the bank steps.** At B6, B7 and B11 the old west bed at (6.30, −0.10) extends from x 5.305 to 7.295 and z −0.765 to 0.565. The rim top is below both treads. The landing covers much of the soil and foliage comes out of the steps and through the plinth. The path along the front must stay free.

In `src/game/real/plants.ts` I made this the one raised street bed. I kept the six-value bed format shared with the other edition. An optional `rise` on this bed lifts the kerb and soil in `green/grass.ts`, defaulting to zero everywhere else. I kept the pink hibiscus, ixora and fern and trimmed their spread to fit behind the column. The new bed is at (6.60, 0.02), 0.24 m up. With its lip it spans x 5.735…7.465, z −0.315…0.355. The flat top runs from x 5.70 to the ramp edge at 7.85 and z −0.386 to the wall at 0.50. `check_post_bed.ts` now tests that fit. The near foliage and rim test against the column goes from 44 touching triangles on phone and 81 on computer to zero on both. B6 and B11 now show the whole planter rim. Instance counts by species agree with the baseline on both tiers. This static test does not simulate gusts of wind.

**Ramp at the bank.** At B6 and B9 the ironwork has air under both ends. The outside rail ends at x 7.82, just off the slope. The bottom of the steel is at y 0.249 and 0.395. The sidewalk is at about 0.15 and the lower step there is 0.27. Each rail has its own pair of uprights in the same space. The first safety strips are nearly buried, since the slope starts 4 mm above the base height used for the stripes.

In `town/centre.ts` I took the two posts down to the actual surfaces (y 0.150 and 0.268) and joined the lower rail to them, saving a second pair of uprights. The strips now follow the surface with 3 mm exposed at the centre of each strip. B9 shows both feet seated, with the same ramp surface and approach.

**ATM at the bank.** At B5 on phone the second line of the screen looked like a gold streak. Two labels in `town/centre.ts` were each painted into 34×20 pixels. I combined the same words on one 31×31.5 cm panel. The existing `town/signs.ts` painter divides the instruction into “Inserte” and “su tarjeta”. The words now leave space before the border.

I used the game's `makeSigns` in Chromium with the town's signs including the airport and inspected the old and new panels at the apparent size in B5. On phone the new panel has 56×57 pixels and the prompt's font grows from 3.72 to 6.56 pixels on the sheet. On computer it has 117×119 pixels and the font grows from 8.19 to 13.69. None of the other 372 signs lost resolution. This removes one loose quad. The comparison covers the painted panel before scene lighting.

## Checks after the fixed repairs

- `npx tsx tools/real/check_centre.ts` failed on the original ramp, bin and bread and passed on the repaired geometry. The figures above come from the vertices of the built pieces. I compared the fixed meshes before and after. The changes are confined to these three clusters. The centre has 342,853 triangles in place of 343,329, saving 448 in the stall and 28 in the rail. No shader changes or new textures.
- I ran `bash tools/real/heavy.sh npx tsx tools/real/walkmap.ts` and included the generated `town/ways.json`. Packing and read-back passed. A second call to `shapes()` matched the generated map signature `1378848:1140077779`. Comparing decoded heights including the 5 cm subcells, obstacles and jump data against the branch base, 297 of 1,343,023 cells differ. All are close to the bread stand (241), rail (11) or bin (45). The file shrank by 12 bytes, or 14 gzipped. Regenerate once after merging other geometry work.
- I sampled the old and new maps every 5 cm using `Ways.floor` and `Ways.room` at a 30 cm step. Minimum clearance and floor continuity agree on all nine paths. The ramp at x 8.5 from z −3 to −0.05 rises from 0.15 to 0.39 m with minimum clearance 0.308 m. The crossing past the scooter from x 17 to 27 at z −1.66 has 0.401 m. The bread approach at x 45.5 to z −34.1 has 0.407 m, the crossing at z −34 has 0.327 m. The bank, office, post and police entrances and the crossing at z −21 all give at least 0.50 m. The palm at (21.5, −2.3) and low headboard at z −34.55 already restrict a straight line closer to them.
- The five changed runtime files together grow by 809 bytes as source, or 284 bytes gzipped together. There are no added assets. The final `bash tools/real/heavy.sh npx tsc --noEmit -p .` passed with no diagnostics.
- Please rebake both centre light sheets. Recheck the salmon wall at B1/B2, the paving under the scooter the reddish cast on the ramp at B6 and the dark patch now visible behind the smaller planter at B7. The old light can land on the wrong faces until then. No light files included.

## Measurements on the unchanged streets

- `npx tsx tools/real/walkmap.ts --check` counted 1,379,324 triangles and found that the map fits. `npx tsx tools/real/check_hang.ts 300` checked 195,518 pieces. Its six flagged groups were outside the patch. Its 10–15 cm tolerance can miss a floating rail.
- The scooter test uses the x extent of the low pieces from `buildCentre` against the larger of the foliage brush and the physical bed including its 45 mm lip on each side (`green/grass.ts`). Signed clearances on the baseline are −0.778 m and +0.888 m. These are conservative horizontal bounds. The two other scooters have room on the planting side. The teal one starts around x 38.05 beyond the east bed's rim at 37.695. The white one at the police station points along z, west of the agave bed's x 64.205 rim.

## Marks on arrival

I compared the 56 main positions and eight close checks on both tiers. For joints and intersections I drew `buildTown().centre` with the tier's light sheet brightness and a depth test, initially 480×270 phone and 800×450 computer. These quick views omit actors, leaf textures, lettering, surface textures and effects. The return pass used 640×360 and 800×450.

Software Chromium took over ten minutes for the first full phone frame. I inspected the full sample on phone for B1–8 and P1–8 (`town_at`, 640×360) and on computer for B1 (`S.shot`, 960×540 with film). I repeated B1, B2 and B8 in the full phone sample with film and ambient life off. B6 and B7 also show the raised bed and rail. That session loaded before the last trim to the fern and hibiscus. I verified the final leaves against the column on the meshes. The highest frame counts I saw were 483,603 phone and 1,035,723 computer. These counts cover just the sample. I did not finish a second full computer frame or the over-the-shoulder run with the learner in view. The complete comparison uses the mesh views, including the close and shoulder camera positions. Each row gives the marks in camera order.

- B · 4, 4, 7, 8, 7, 6, 6, 5. The wheel disappears from both sides. Strong arcade, hard-to-read ATM prompt, unsupported rail and a bush growing out of the steps.
- S · 8, 8, 7, 7.5, 4, 8, 7.5, 8. Separate price cards, good cloth folds. At the bread stand the last two baskets run into a church buttress. S9 confirms it up close.
- P · 8, 8.5, 8, 8, 8, 8, 8, 8. Lamps, letter box, changing shutters and mail bags give the post its character. Tight space between bin and box.
- O · 8, 8, 7.5, 8, 8, 7.5, 7.5, 8. Glass bays repeat but screens change between floors. Good bike racks and service detail in the lanes.
- C · 8, 8, 7.5, 8, 8, 8, 7.5, 7.5. Notices fit between the grilles, cones leave the entrance free. The side walls are plainer.
- Q · 8, 8, 8.5, 8, 8, 8, 8.5, 8. Surprising depth under the roof, basket chains, strings of lamps and a well-equipped lotería tent. The bench masks the middle of the steps from Q2.
- L · 8, 8, 8, 8, 7.5, 7.5, 8, 8. Wheel hoops, slat fasteners and feet read well. Repeated bench pattern and a bare bunting pole.
- Additional close checks · B9 6, B10 4, B11 5, B12 4, S9 3. Rail, bin, west planter, scooter, bread respectively. L9 8, C9 7.5, P9 8. Tree ring, police entrance and post box look sound in the mesh check.

## Marks on the return walk

I repeated all 64 viewpoints with the same simple lighting on both sets of meshes, adding the near leaf cards of the two beds and a box outline for the soil and kerb. This isolates geometry while the old baked light is out of register. On each tier 33 views were identical and 31 had changed pixels. The office stayed identical throughout the comparison. C7, Q2 and L5 show the stall in the distance. P4 shows the space between the planter and the bicycle. These are geometry marks pending the new bake.

- B · 8, 8, 8, 8, 7.5, 8, 8, 8. B9–12 · 8, 8, 8, 8. The wheel, column bases and step edges separate. B5 is still small but the instruction is legible on the repainted panel.
- S · 8, 8, 8, 8, 8, 8, 7.5, 8, 8. The right baskets are visible at last. The textile display has regular spacing.
- P · 8, 8.5, 8, 8, 8, 8, 8, 8, 8. Bicycle and post box both read clearly.
- O · 8, 8, 7.5, 8, 8, 7.5, 7.5, 8. The repeating bays are unchanged.
- C · 8, 8, 7.5, 8, 8, 8, 8, 7.5, 7.5. The lane now ends in a complete stall.
- Q · 8, 8, 8.5, 8, 8, 8, 8.5, 8. Lamps, tent and approaches intact.
- L · 8, 8, 8, 8, 7.5, 7.5, 8, 8, 8. Slats and feet intact, the view past the bench gives the church more space.

## Open

- The ATM keypad is hard to distinguish at B5. I left the physical machine alone.
- The front sign on the bread stall, like the other market signs, hangs 1.72 m above the walking surface. The map accounts for it. It is low for a tall learner, but there is room to see the goods from z −34.1. I preserved that height and the serving line. The central bench masks the bandstand steps head on. The paths around it are open and seats stay where they are.
- Confirmation of contact shadows and any remaining blotches needs the fresh bake. The quick mesh views cannot judge moving hands or flicker over time.

## Sound

The post box, postal bicycle, office racks and the other scooters sit apart from the nearest street fittings. The grille openings, police notices and cones leave the doorway clear. I found no reason to change the first round's prices, opening hours, notices or bandstand access. The plaza seats, cloth and lamp fittings repay a close look. I found no blocking fault on the sampled routes.

## Walk

Eight positions each at 1.65 m plus close checks at the end. Each line is a JSON argument for `tools/real/town_at.mjs`. **B** bank, **P** post, **O** office, **C** police, **Q** bandstand and lotería, **S** stalls, **L** seating and bikes.

```text
{"B1":[[20.2,1.65,-2.5],[22,0.95,-0.5],55],"B2":[[23.8,1.65,-1.7],[22,0.8,-0.4],55],"B3":[[15.7,1.65,-8.2],[13,2.7,0.5],55],"B4":[[13,1.65,-2.6],[13,1.58,0.5],55],"B5":[[10.75,1.65,-1.15],[10.85,1.57,0.35],55],"B6":[[8.4,1.65,-3.45],[8.6,0.6,-0.65],55],"B7":[[4,1.65,-2],[7,1.8,0.5],55],"B8":[[21.57,1.65,3],[21.5,1.2,-1.2],55]}
{"P1":[[38.8,1.65,-3.7],[38.9,1,-0.38],55],"P2":[[26,1.65,-7],[30,2.35,0.5],55],"P3":[[30,1.65,-2.25],[30,1.72,0.5],55],"P4":[[26.6,1.65,-1.85],[26.1,1,-0.1],55],"P5":[[33.8,1.65,-1.12],[33.85,1.95,0.5],55],"P6":[[37.2,1.65,-2.2],[35.9,1,0.04],55],"P7":[[39.55,1.65,1.6],[40,0.8,2],55],"P8":[[22,1.65,-2.9],[26.5,1.6,0.5],55]}
{"O1":[[45,1.65,-1.92],[44.3,1,0.62],55],"O2":[[49,1.65,-10],[52,5,1],65],"O3":[[51.2,1.65,-2],[52,1.72,1],55],"O4":[[47.75,1.65,-1],[48.55,1,0.25],55],"O5":[[56.25,1.65,-1],[55.25,1.1,0.25],55],"O6":[[60,1.65,-3],[58,1.6,1],55],"O7":[[64,1.65,3],[62,2,6],55],"O8":[[40,1.65,5],[42,1.1,9.5],55]}
{"C1":[[62.2,1.65,-15.86],[63.4,0.95,-17.8],55],"C2":[[57,1.65,-9],[58,2.9,-19],55],"C3":[[58.6,1.65,-16.3],[58,1.6,-19],55],"C4":[[62.24,1.65,-17.26],[62.3,2,-19],55],"C5":[[60.46,1.65,-16.85],[60.38,0.75,-18.54],55],"C6":[[53.6,1.65,-14],[54.1,1.35,-18],55],"C7":[[48,1.65,-21],[50,2.1,-28],55],"C8":[[68,1.65,-23],[66,2.5,-29],55]}
{"Q1":[[13,1.65,-19],[30,3,-36],50],"Q2":[[30,1.65,-19.5],[30,2.45,-29],55],"Q3":[[30,1.65,-23.9],[30,2.5,-29.6],55],"Q4":[[25,1.65,-28.3],[30,2.3,-30],55],"Q5":[[35,1.65,-32],[30,2.35,-30],55],"Q6":[[21,1.65,-28],[24,1.08,-30],55],"Q7":[[23,1.65,-32.6],[24,1.3,-30],55],"Q8":[[37,1.65,-22],[31,2.6,-31],55]}
{"S1":[[42,1.65,-14.5],[42,1.62,-17],55],"S2":[[42.25,1.65,-15.79],[42,1.35,-17.38],55],"S3":[[46,1.65,-31.2],[46,1.65,-36],55],"S4":[[45.1,1.65,-34],[45.55,1.2,-35.8],55],"S5":[[48.68,1.65,-34.2],[46.6,1.3,-36],55],"S6":[[14,1.65,-28],[10,1.68,-28],55],"S7":[[12,1.65,-27.5],[10,1.36,-28.4],55],"S8":[[10,1.65,-32.2],[10,1.35,-29.15],55]}
{"L1":[[15,1.65,-14.7],[15.75,1,-16.9],55],"L2":[[15.45,1.65,-18.49],[14.7,0.9,-16.5],55],"L3":[[18.9,1.65,-21.5],[18,0.89,-23.2],55],"L4":[[25.2,1.65,-19.6],[24.5,0.87,-17.4],55],"L5":[[29.3,1.65,-20.56],[30,0.97,-22.6],55],"L6":[[31.4,1.65,-17.1],[30,1,-16],55],"L7":[[39.1,1.65,-19.25],[37,0.9,-17.4],55],"L8":[[42,1.65,-29.4],[40,1.1,-30],55]}
{"B9":[[7.17,1.65,-2.05],[7.82,0.38,-1.7],63],"B10":[[21.07,1.65,-1.7],[19.65,0.78,-0.52],52],"B11":[[5,1.65,-1.7],[6.35,0.67,-0.08],55],"B12":[[23.5,1.65,-2.8],[22.75,0.65,-0.4],50],"L9":[[38,1.65,-18.5],[39.3,0.96,-17],60],"C9":[[56.3,1.65,-17.9],[56.92,0.86,-19],50],"S9":[[48.52,1.65,-35.12],[47.6,1.09,-35.57],60],"P9":[[34.9,1.65,-2.1],[33.97,0.91,-0.6],50]}
```
