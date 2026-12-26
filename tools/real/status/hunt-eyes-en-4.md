New light needed in Maple Harbor west (Visitor Center porch, museum approach and Threads window).

# Main Street on foot · Maple Harbor · eyes-en-4

I used realistic-sample at edb71bce7 (the fetched tip). The fifty-minute order sets the time for this pass. I took the coordinate box and the separate room assignments to mean the street, porches, windows, entrances and approaches. All source paths below are under `src/editions/en/game/real/` unless stated.

## Repairs

1. **Visitor Center rentals, 4/10 before.** In the phone view from (−58, −11) the tires hang over the roadway and the feet of the hoops have nothing under them. Moved all four bikes and five hoops onto the west end of the porch, the price board beside them and the map to the east wall in `town/west.ts`. Both ends leave the original door line and rocking chairs in place. Eight small soft patches use the existing patina pass under the wheel contacts. In `tools/real/maple/visitor.ts`, before → after, 38 → 0 low pieces over the road, curb clearance −1.243 → +0.834 m, largest gap at any of the eight tires 132 → 2 mm. Run with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/visitor.ts`. The rebuilt map and door checks are below.

2. **Museum approach, 5/10 before.** Two stray stools stand on the walking line in the phone view from (−29, −13.7). Removed just the last two kerb props in `town/west.ts`. Checked both coordinates against the people list and the owner's museum target. The two museum benches, porch furniture, tables and every occupied seat remain in place. A fresh buildWest pass found zero low prop pieces within 35 cm of either old center.

3. **Manholes, 5/10 before.** At (−21.75, −7.2), the cover by Threads has a pale square patch around it. The road's sand mask washes out most of the iron and word even at a metre. In the English `town/streets.ts` I cut a round 84 cm seat on the existing quad, darkened the joint, gave the raised metal more contrast and left the street sand off the casting. This fixes the same kind of cover wherever it occurs in Maple Harbor. Grates and rectangular service lids keep their shapes. The color shader shrank from 7,837 to 7,569 characters without whitespace. `EDITION=en node tools/real/check_glsl.mjs` checked 3,512,502 samples without errors.

4. **Museum shadows.** From (−26, −11.6) two dark disks flank the bottom step with nothing on them. The shared `walls.json` still has eight round footprints and the old fruit cart. `town/streets.ts` now gets the six barrel centers and radii from the English planting plan and skips that cart. The largest displacement from a barrel went from 2.394 m to zero. Two circles across the 6.4 m step line became zero. The change removes quads and leaves the shared data alone.

5. **Museum lawn, 5.5/10 before.** The grass between the two buildings looked like a mat with a light straight margin in the view from (−42, −14.2). In `town/streets.ts` the same verge strips now have a darker soil tint and bend into the grass by 35–71 cm, keeping the paved side where it was. In `maple/planting.ts` five plants from the long side and rear rows now turn around the two street corners. The beds still have 15 plants with identical species counts. All five centers are 37–88 cm inside the grass, away from the through walk and doors. No extra meshes or shader code.

6. **Mail by Threads, 5.5 → 8/10 for the silhouette.** I treated the truck as Maple Harbor's passing postal service. No delivery vehicle stands in the parking plan, and a still of the shop alone misses it. A profile rendered from the decoded phone file showed the same tall, separate box, exposed tank and frame as the service lorry. The English sign alone did little to distinguish it. In `maple/mail.ts` I brought the roof to cab height and the front corners up to the pillars, used the existing frame rails as painted side skirts and ran one navy stripe along the body and cab. `cars/garage.ts` applies this once to delivery only. `cars/pictures.ts` gives it a letter in flight, a red rule and larger MAIL with MAPLE HARBOR. The near and middle shapes have the side writing, the far shapes keep the outline and stripe. No new file downloads, shaders or triangles.

   `node --import tsx tools/real/maple/mail.ts` checks both shipped sets, all four distances, and that the shared truck has not moved. Cargo height 2.343 → 2.046–2.047 m, front edge 0.372–0.373 → 0.554–0.555 m. All existing body triangle counts match. A separate comparison including doors, wheels and glass gave 15,321 phone and 48,058 PC at the closest distance before and after. The seat, door, wheel and collision data stayed the same. I inspected front and rear three-quarter and side projections from those meshes. They show the silhouette and placement of the side panel, without the game's paint shader. Then I used the phone car viewer (`tools/real/cars.mjs`, `models=delivery&place=-24,-6`). The three painted views show the stripe meeting across the cab and box, the letter and the town name on the side. Each used 26,421 triangles and 18 calls.

7. **Threads display, 7 → 8/10.** Close to the left window the cream stripes on the rust pullover broke halfway across the chest. The same cut appeared in burgundy and blue. In `maple/display.ts` I lifted the three strips 4.5 mm to clear the folds. In a 1 mm grid over the three strips I interpolated the two actual triangle depths at each shared point. Of 39,421 samples, 3,244 → 0 were inside the chest. Worst offset −3.74 → +0.76 mm. The same four angles with PC-only pieces on and off now show three continuous stripes on each sweater. This is behind glass, with no change to the window, route, hangers or triangle count.

## First measurements

* **Visitor Center.** A learner approaching from Sunny Cup sees a row of floating rentals. In `town/plan.ts` the south face is at −16. The curb in `town/ground.ts` is at −13, 13 cm above the road. In `town/west.ts` the hoops run from −13.01 to −12.29, the rear hubs sit near −12.12 and the tires reach about −11.75. The rental sign (−12.95) and the two map posts (−12.75) share the mistake. The ordinary `EDITION=en node tools/real/check_pavements.mjs` reports zero collisions and zero path hits over 1,242 objects and 64 routes. It checks clearance between things, not whether they have ground beneath them.
* **Museum.** There are two kerb stools, at (−37.2, −14.6) and (−31.4, −14.5). The original chest is absent from Maple Harbor. The nearest waiting person at (−34, −15.75) stands. No seat in `src/game/real/town/people.ts` is assigned to either stool. I count the abandoned props separately from the fixed seating and the Visitor Center's side table.
* **Threads.** `town/plan.ts` parks no mail truck here. The mail vehicle passes in traffic. The English `cars/pictures.ts` already says “MAPLE HARBOR” on the side. The two delivery files borrow the same cab-over lorry as the public works and fire vehicles (`tools/real/cars.py`).

## Walking and rendering cost

I regenerated only `town/ways.json` in the English overlay with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts`. Its round trip passed. Comparing both decoded maps, the 710 changed cells all lie within x −63.12 to −30.71, z −15.92 to −11.31. The old stool centers now return 0.15 m paving instead of 0.60 m. Three former dead spots on the road under the rental equipment and map now return 0.02 m. A sample inside the moved rack is blocked. File size fell by 362 bytes.

`node --import tsx tools/real/maple/doors.ts` passed all ten entrances plus the side exit. The two civic buildings have 0.98 m of clear width on the approach, the four shops 0.93 m. The way off the porch between the chair and tubs is 0.84 m wide with a 10 cm step. A separate 5 cm sweep on the Harbor Market axis from z −50 to −42.75 at x −52 found no gap in the floor or clearance below 26 cm to either side.

I compared the old and new `buildWest` with the same Kit. Its fixed geometry falls from 28,002 to 27,818 triangles (27,312 to 27,128 with PC-only pieces off). Tire contact adds 16 triangles in the separate patina draw, with fewer shadow quads at the museum. The walking tool counts 102 more triangles because its filter for small pieces tests their height above ground. The raised bikes bring some existing pieces into the test band.

## Camera walk

I used the English sample server on port 5211, pedestrian eye 1.65 m and 60° vertical field, stepping down to 1.30 m once at the rear wheels. The original street walk used `tools/real/town_at.mjs` on phone. The PC job overran that tool's 400 second startup wait. I kept the cameras and changed the wait, using a single draw and shorter settling time. To repeat the main comparisons, run `REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/maple/main-street.mjs OUT --phone hoops stool grass cover museum visitor`. Remove `--phone` for PC. The script also has the individual shop stops.

I started both original walks before editing. The first PC frame took 1,238 seconds. I worked from the phone views, dimensions and source while the other pictures arrived. The original engine runs yielded 13 phone and four PC views, including the four street problems from the same spots on both. The updated phone walk covers the same four plus the two building fronts. In `museum` the two circles by the steps have disappeared. The largest of the sampled frames was 328,777 triangles on phone and 462,885 on PC. I used the player's eye line without a learner model. Short settling changes which pedestrians have arrived, so I did not compare the two tools' draw counts as a measure of the fixes.

I also inspected 54 close projections of the actual Kit geometry, plus eight rechecks at Threads. I drew them locally with a depth buffer, with PC-only pieces included and excluded, at 720×405 and 576×324. These isolate the fronts and props without reflective glass, baked light or people. They test support, overlaps and sight lines. They do not substitute for a full lit pass on both devices. No images are committed.

| Place | Before → after, out of 10 | Street and close views |
| --- | --- | --- |
| Visitor Center | 4 → 8 | `hoops` now shows open road, curb, and four bikes on the slab. `kerb`, `rocker`, `rack` and `mapClose` show the end post, chair clearance, paired wheels and the map clear of the doorway. |
| Museum of Art | 5 → 8 | `stool`, `stool2`, `bench`, `door` and `museum` show the two old obstructions and then a clear stretch of brick beside the bench. The doors, lamps, stairs and paired banners give a clear destination. |
| Museum lawn | 5.5 → 7.5 | In `grass` the chalky border is gone. Fern, autumn foliage and hydrangea now overlap the edge in perspective. A straight stretch of brick is still visible along the side path. |
| Main Street ironwork | 5 → 8 | In `cover` I can now read PHONE and see a round rim with brick showing at all four corners. |
| Threads | 7 → 8 | `threads`, `dress`, `wool`, `knit`, `hang`. The pullovers now have continuous stripes. Folded stacks stay below the hems. |
| Harbor Market | 8 → 8 | `market`, `aisle`, `produce`, `grocer`, `crate`. The deep entrance has two lit pendants. The red hand truck and the produce bins each leave a clear line to the recessed doors. |
| Sunny Cup Café | 8 → 8 | `cup`, `coffee`, `pie`, `cups`, `bike`. The handles clear the next cups and pies sit on their stands. Both tires of the separate café bike land at 0.152 m, its nearest tire edge 45 cm back from the curb. |
| Lucia's Trattoria | 8 → 8 | `lucia`, `pizza`, `pasta`, `gingham`, `scooter`. A pleated café curtain hangs under the brass rod, lamps clear the folds, and the menu board leaves a direct route through the tables. |
| Snip & Style | 8 → 8 | `salon`, `cut`, `style`, `snip`, `bottle`. The paired towel stacks and bottle groups frame the two service cards without covering the words. |


## Remaining checks

The first porch layout cleared the doors and all other objects. A wider test then found three close passes on walking routes, at the sign, the porch side table and the western bike. I am checking a second placement against the full map.

The lawn still has a visible line where the path meets the brick. I kept its walkable edge and softened the planting inside it. The original lighting still belongs to the old geometry. Check `grass`, `stool`, `hoops` and `wool` again after the new light. The PC startup time left room for four original street frames and no full lit PC replay. The camera walk and close geometry checks fell short of eight fully lit views per place and tier. No changes to the learner, cast, conversations, parking plan or the other edition.
