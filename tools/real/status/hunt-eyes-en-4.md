New light needed in Maple Harbor west (Visitor Center porch and museum approach).

# Main Street on foot · Maple Harbor · eyes-en-4

I used realistic-sample at edb71bce7 (the fetched tip). The fifty-minute order sets the time for this pass. I took the coordinate box and the separate room assignments to mean the street, porches, windows, entrances and approaches. All source paths below are under `src/editions/en/game/real/` unless stated.

## Repairs

1. **Visitor Center rentals, 4/10 before.** In the phone view from (−58, −11) the tires hang over the roadway and the feet of the hoops have nothing under them. Moved all four bikes and five hoops onto the west end of the porch, the price board beside them and the map to the east wall in `town/west.ts`. Both ends leave the original door line and rocking chairs in place. Eight small soft patches use the existing patina pass under the wheel contacts. In `tools/real/maple/visitor.ts`, before → after, 38 → 0 low pieces over the road, curb clearance −1.243 → +0.834 m, largest gap at any of the eight tires 132 → 2 mm. Run with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/visitor.ts`. The rebuilt map and door checks are below.

2. **Museum approach, 5/10 before.** Two stray stools stand on the walking line in the phone view from (−29, −13.7). Removed just the last two kerb props in `town/west.ts`. Checked both coordinates against the people list and the owner's museum target. The two museum benches, porch furniture, tables and every occupied seat remain in place. A fresh buildWest pass found zero low prop pieces within 35 cm of either old center.

3. **Manholes, 5/10 before.** At (−21.75, −7.2), the cover by Threads has a pale square patch around it. The road's sand mask washes out most of the iron and word even at a metre. In the English `town/streets.ts` I cut a round 84 cm seat on the existing quad, darkened the joint, gave the raised metal more contrast and left the street sand off the casting. This fixes the same kind of cover wherever it occurs in Maple Harbor. Grates and rectangular service lids keep their shapes. The color shader shrank from 7,837 to 7,569 characters without whitespace. `EDITION=en node tools/real/check_glsl.mjs` checked 3,512,502 samples without errors.

4. **Museum shadows.** From (−26, −11.6) two dark disks flank the bottom step with nothing on them. The shared `walls.json` still has eight round footprints and the old fruit cart. `town/streets.ts` now gets the six barrel centers and radii from the English planting plan and skips that cart. The largest displacement from a barrel went from 2.394 m to zero. Two circles across the 6.4 m step line became zero. The change removes quads and leaves the shared data alone.

5. **Museum lawn, 5.5/10 before.** The grass between the two buildings looked like a mat with a light straight margin in the view from (−42, −14.2). In `town/streets.ts` the same verge strips now have a darker soil tint and bend into the grass by 35–71 cm, keeping the paved side where it was. In `maple/planting.ts` five plants from the long side and rear rows now turn around the two street corners. The beds still have 15 plants with identical species counts. All five centers are 37–88 cm inside the grass, away from the through walk and doors. No extra meshes or shader code.

6. **Mail by Threads, 5.5 → 8/10 for the silhouette.** I treated the truck as Maple Harbor's passing postal service. No delivery vehicle stands in the parking plan, and a still of the shop alone misses it. A profile rendered from the decoded phone file showed the same tall, separate box, exposed tank and frame as the service lorry. The English sign alone did little to distinguish it. In `maple/mail.ts` I brought the roof to cab height and the front corners up to the pillars, used the existing frame rails as painted side skirts and ran one navy stripe along the body and cab. `cars/garage.ts` applies this once to delivery only. `cars/pictures.ts` gives it a letter in flight, a red rule and larger MAIL with MAPLE HARBOR. The near and middle shapes have the side writing, the far shapes keep the outline and stripe. No new file downloads, shaders or triangles.

   `node --import tsx tools/real/maple/mail.ts` checks both shipped sets, all four distances, and that the shared truck has not moved. Cargo height 2.343 → 2.046–2.047 m, front edge 0.372–0.373 → 0.554–0.555 m. All existing body triangle counts match. A separate comparison including doors, wheels and glass gave 15,321 phone and 48,058 PC at the closest distance before and after. The seat, door, wheel and collision data stayed the same. I inspected front and rear three-quarter and side projections from those meshes. They show the silhouette and placement of the side panel, without the game's paint shader.

## First measurements

* **Visitor Center.** A learner approaching from Sunny Cup sees a row of floating rentals. In `town/plan.ts` the south face is at −16. The curb in `town/ground.ts` is at −13, 13 cm above the road. In `town/west.ts` the hoops run from −13.01 to −12.29, the rear hubs sit near −12.12 and the tires reach about −11.75. The rental sign (−12.95) and the two map posts (−12.75) share the mistake. The ordinary `EDITION=en node tools/real/check_pavements.mjs` reports zero collisions and zero path hits over 1,242 objects and 64 routes. It checks clearance between things, not whether they have ground beneath them.
* **Museum.** There are two kerb stools, at (−37.2, −14.6) and (−31.4, −14.5). The original chest is absent from Maple Harbor. The nearest waiting person at (−34, −15.75) stands. No seat in `src/game/real/town/people.ts` is assigned to either stool. I count the abandoned props separately from the fixed seating and the Visitor Center's side table.
* **Threads.** `town/plan.ts` parks no mail truck here. The mail vehicle passes in traffic. The English `cars/pictures.ts` already says “MAPLE HARBOR” on the side. The two delivery files borrow the same cab-over lorry as the public works and fire vehicles (`tools/real/cars.py`).

## Walking and rendering cost

I regenerated only `town/ways.json` in the English overlay with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts`. Its round trip passed. Comparing both decoded maps, the 710 changed cells all lie within x −63.12 to −30.71, z −15.92 to −11.31. The old stool centers now return 0.15 m paving instead of 0.60 m. Three former dead spots on the road under the rental equipment and map now return 0.02 m. A sample inside the moved rack is blocked. File size fell by 362 bytes.

`node --import tsx tools/real/maple/doors.ts` passed all ten entrances plus the side exit. The two civic buildings have 0.98 m of clear width on the approach, the four shops 0.93 m. The way off the porch between the chair and tubs is 0.84 m wide with a 10 cm step. A separate 5 cm sweep on the Harbor Market axis from z −50 to −42.75 at x −52 found no gap in the floor or clearance below 26 cm to either side.

I compared the old and new `buildWest` with the same Kit. Its fixed geometry falls from 28,002 to 27,818 triangles (27,312 to 27,128 with PC-only pieces off). Tire contact adds 16 triangles in the separate patina draw, with fewer shadow quads at the museum. The walking tool counts 102 more triangles because its filter for small pieces tests their height above ground. The raised bikes bring some existing pieces into the test band.

## Camera walk

The same cameras run through `tools/real/town_at.mjs` on the English sample server (REAL_EDITION=en), eye 1.65 m, vertical field 60°. Both tiers use the people and shop windows. No pictures are committed.
