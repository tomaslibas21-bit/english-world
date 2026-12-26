New light needed in Maple Harbor west (Visitor Center porch and museum approach).

# Main Street on foot · Maple Harbor · eyes-en-4

I used realistic-sample at edb71bce7 (the fetched tip). The fifty-minute order sets the time for this pass. I took the coordinate box and the separate room assignments to mean the street, porches, windows, entrances and approaches. All source paths below are under `src/editions/en/game/real/` unless stated.

## Repairs

1. **Visitor Center rentals, 4/10 before.** In the phone view from (−58, −11) the tires hang over the roadway and the feet of the hoops have nothing under them. Moved all four bikes and five hoops onto the west end of the porch, the price board beside them and the map to the east wall in `town/west.ts`. Both ends leave the original door line and rocking chairs in place. Eight small soft patches use the existing patina pass under the wheel contacts. In `tools/real/maple/visitor.ts`, before → after, 38 → 0 low pieces over the road, curb clearance −1.243 → +0.834 m, largest gap at any of the eight tires 132 → 2 mm. Run with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/visitor.ts`. The collision map is to be rebuilt once for the fixed street changes together.

2. **Museum approach, 5/10 before.** Two stray stools stand on the walking line in the phone view from (−29, −13.7). Removed just the last two kerb props in `town/west.ts`. Checked both coordinates against the people list and the owner's museum target. The two museum benches, porch furniture, tables and every occupied seat remain in place. A fresh buildWest pass found zero low prop pieces within 35 cm of either old center.

3. **Manholes, 5/10 before.** At (−21.75, −7.2), the cover by Threads has a pale square patch around it. The road's sand mask washes out most of the iron and word even at a metre. In the English `town/streets.ts` I cut a round 84 cm seat on the existing quad, darkened the joint, gave the raised metal more contrast and left the street sand off the casting. This fixes the same kind of cover wherever it occurs in Maple Harbor. Grates and rectangular service lids keep their shapes. The color shader shrank from 7,837 to 7,569 characters without whitespace. `EDITION=en node tools/real/check_glsl.mjs` checked 3,512,502 samples without errors.

4. **Museum shadows.** From (−26, −11.6) two dark disks flank the bottom step with nothing on them. The shared `walls.json` still has eight round footprints and the old fruit cart. `town/streets.ts` now gets the six barrel centers and radii from the English planting plan and skips that cart. The largest displacement from a barrel went from 2.394 m to zero. Two circles across the 6.4 m step line became zero. The change removes quads and leaves the shared data alone.

5. **Museum lawn, 5.5/10 before.** The grass between the two buildings looked like a mat with a light straight margin in the view from (−42, −14.2). In `town/streets.ts` the same verge strips now have a darker soil tint and bend into the grass by 35–71 cm, keeping the paved side where it was. In `maple/planting.ts` five plants from the long side and rear rows now turn around the two street corners. The beds still have 15 plants with identical species counts. All five centers are 37–88 cm inside the grass, away from the through walk and doors. No extra meshes or shader code.

## First measurements

* **Visitor Center.** A learner approaching from Sunny Cup sees a row of floating rentals. In `town/plan.ts` the south face is at −16. The curb in `town/ground.ts` is at −13, 13 cm above the road. In `town/west.ts` the hoops run from −13.01 to −12.29, the rear hubs sit near −12.12 and the tires reach about −11.75. The rental sign (−12.95) and the two map posts (−12.75) share the mistake. The ordinary `EDITION=en node tools/real/check_pavements.mjs` reports zero collisions and zero path hits over 1,242 objects and 64 routes. It checks clearance between things, not whether they have ground beneath them.
* **Museum.** There are two kerb stools, at (−37.2, −14.6) and (−31.4, −14.5). The original chest is absent from Maple Harbor. The nearest waiting person at (−34, −15.75) stands. No seat in `src/game/real/town/people.ts` is assigned to either stool. I count the abandoned props separately from the fixed seating and the Visitor Center's side table.
* **Threads.** `town/plan.ts` parks no mail truck here. The mail vehicle passes in traffic. The English `cars/pictures.ts` already says “MAPLE HARBOR” on the side. The two delivery files borrow the same cab-over lorry as the public works and fire vehicles (`tools/real/cars.py`).

## Camera walk

The same cameras run through `tools/real/town_at.mjs` on the English sample server (REAL_EDITION=en), eye 1.65 m, vertical field 60°. Both tiers use the people and shop windows. No pictures are committed.
