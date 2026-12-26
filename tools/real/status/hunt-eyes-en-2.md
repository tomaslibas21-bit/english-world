no new light

# Maple Harbor · eyes-en-2

I took the 50 minutes in the order over the 90 in round-2. Base edb71bce7, the same as origin/realistic-sample at checkout. Streets and exteriors only (rooms-en-1 has the rooms). I included the fronts of the named lots, even where one has to stand just north of z 5 to see Returns and the mast. I used the English overlay, REAL_EDITION=en on the sample server, and checked the first hunt notes. The fuel price changes in hunt-signs-es are in pesos and apply only to the other town.

## First checks

- The Gas & Go cashier tells learners $3.49 regular, $4.19 premium and $3.89 diesel per gallon (src/content/situations/s71b-gas.ts, lines 30, 291–304). The indoor board in maple/r-gas-station.ts:203 agrees. The mast on both sides in maple/s3-gas.ts has premium and diesel ten cents too high. The same file gives every display only payment instructions. The first regular button and green diesel handles on 7 and 8 match the lesson.
- The ambulance at (102.5, 34.59) has a specific model in town/plan.ts. Its sole side inscription in cars/pictures.ts is AMBULANCE. The model shares its underlying body with the van.
- The rental bay in maple/s3-rental.ts is only 2.6 m deep, with a rolling door lowered to about head height. There are small tools and a hose in the code, but no indication of how one returns a car. The rental lesson allows both a full tank and prepayment.

## Measurements before artwork

- Sampled the English Ways map in 5 cm steps using the approach function in tools/real/maple/doors.ts. From z 33 to 28.51 at x 98 the clinic ramp has 1.02 m clear on axis. From −8 to −0.01 at x 84 the rental entrance has 0.99 m, largest step 0.13 m. From 3 to 11.49 at x 112 Gas & Go has 1.02 m. No step on the latter approach. These are map measurements only, excluding parked vehicle collisions. The half-metre gap between the clinic and rental buildings is not a through street. The way around via the sidewalk is open.
- In the English buildTown().east, pack(2048) gives 19,878 pieces at scale 1.38613358592. SHA-256 over JSON.stringify([pos,nor,st,idx,w,h,x,y,pw,ph]) per piece in sequence begins 496de40f9dbfa195. 386 signs in SIGNS before filtering. The numerical mast test fails first on Premium.
- Read both ambulance files via cars/pack.ts. The side print wraps a 1.40 × 0.175 m patch between 1.20 and 1.375 m up on either side (cars.py:360). Both use the same normalized atlas position. This is separate from the baked town.

## Repairs

### Gas & Go · wrong prices and blank meters

Before, the phone view from (107.55,1.65,7) looking at (106.2,1.46,7), 50°, showed payment instructions instead of any fuel reading. **5.3/10** — the most useful numbers were missing (200,878 triangles). I prioritized what a learner hears over the different numbers on the art target.

In the English overlay, maple/s3-gas.ts, maple/s3-fuel.ts and town/signs.ts now draw the price and grade together on each mast row. Both faces use the lesson figures. Plus has no quoted price in s71b, so I kept the original $3.89. All eight pump screens now show dollars, gallons, price per gallon and both payment options. The props show static readings. I chose sample previous sales on 1, 3 and 7 (3 matches the $40 shop receipt) and zeros on the others. The former two rectangles per grade became one, saving 16 triangles across the mast. No fixed change.

The numerical check failed on premium before. Run EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/forecourt.ts for both faces, numbers and rates. It passes. I also intercepted the drawing calls for all 16 rows and displays. The rounded gallons times the unit prices agree to the cent, including $38.60 for 11.060 gal, $40.00 for 11.461 gal and $50.00 for 12.853 gal.

### Returns · a workshop with no sign of a return

- **4.7/10 straight on**, (79.4,1.65,−2.5) to (79.4,1.45,1.9), 55° (phone 109,866 triangles). Three cream walls, a barrel, three tires in a stack and little hint of a job to do. **5.1/10 oblique**, (81.85,1.65,−0.87) to (79.6,1.35,2.1), 58° (103,397). The small wrenches are visible, but their dark ends merge with the stained wood and the blank wall dominates.
- In the English maple/s3-rental.ts, maple/s3-inspection.ts and town/signs.ts I used the town's brick on the sides, blue-green boards at the back, a dark tool panel, brighter steel and an orange air hose. The wipe board shows a dent to check, mileage and fuel checked off and keys outstanding. The side notices point out to the actual key slot and keep the threshold clear. I treated this as a check-in workshop. A full-size car inside the 2.6 m recess would project through the shutter.
- The board sits on the back at (78.003,1.415,3.089), its bottom 4.7 cm above the barrel. The notices face inward at x 81.69 and 77.11. The straight-on ray to the first board's top edge reached 1.755 m at the roller, above the 1.75 m lip. I reduced the 1.42 × .71 m board to 1.30 × .65 m and lowered the foot 21 mm. The top is now at 1.74 m and the same ray reaches only 1.705 m at the roller. Inspected both sizes of the canvas drawing.
- Recomputed the full pack after these changes. Same scale, same 19,878 pieces, same SHA-256 for the geometry and light rectangles as before. No new shadow or walk map. Three extra sign faces leave the total at 381 (five fewer quads, ten fewer triangles). Replayed the town sign packer with the actual sign list. The first side notice sizes reduced PC density by 4%. Changing the two heights from 31.2 and 43 cm to 33 and 41 cm preserves the pre-hunt scale of 112.717 px/m phone, 234.827 PC. Pump screens remain 125 × 48 / 261 × 99. Inspection chart 147 × 73 / 305 × 153.

### Clinic · anonymous ambulance

- **6/10 side**, (102.3,1.65,38.5) to (102.5,1.3,34.59), 50° (phone 138,020 triangles). The branch already has a stripe, lamps and AMBULANCE. At the curb the whole upper half still reads like the cargo van. **6.5/10 rear quarter**, (107.1,1.65,36.3) to (102.4,1.24,34.59), 52° (212,493). Even the short inscription nearly disappears there. The telephone pole at the curb can hide part of the clinic name from that angle.
- In the English cars/garage.ts I fitted the existing print mesh above the rail to the sloping flank. In cars/pictures.ts I split its atlas slot for two different sides. The blue Star of Life, staff and serpent and a fictional unit 12 go on the sliding door, MAPLE HARBOR over AMBULANCE behind the seam. No change to lights, body, stripe, plates or collision. Parked and driven versions share the same car file.
- Checked the actual carFile plus letter result. All 12 combinations (two sides, phone and PC, three detail levels) have 21 indexed print vertices on each side spanning y 1.156–1.640 m and z −1.896 to 0.136 m. Verified increasing U in each viewer's left-to-right direction and distinct halves (0–.25 and .25–.5). Inspected both sides' canvas at 1× and 2×. No additional vertices, faces, textures or shader lines.

## Verification and limits

- Also looked at pumps 6 and 8 together from (114.66,1.65,7.68) to (116,1.48,7.52), 60°. **5.5/10** before (216,597 phone triangles). The green handle and Diesel key are right, but the two readouts are identical payment notices. The meter artwork at phone and PC scale now keeps both options below the fuel figures.
- Checked ambulance paint clearance by interpolating the body and lettering triangles every centimetre. No paint behind the body at 109,848 sample points (nearest gap 3.26 mm). This covers both sides and three levels on each tier. The narrow sliding-door seam under the gap between the unit and town lettering is recessed.
- The full project type check passed using `npx tsc --noEmit -p . --incremental --tsBuildInfoFile` with its cache outside the checkout. No diagnostics, including before filtering audio. The code in the seven changed runtime files grew by 6,164 bytes raw, 2,234 bytes gzipped together, measured on source files. No new assets, shaders, fixed positions or changes outside the English look and hunt tools.
- `EDITION=en bash tools/real/heavy.sh node tools/real/check_pavements.mjs` passed. 1,242 objects, 64 route variants across both tiers with and without parked cars, zero flagged overlaps or route conflicts.
- I used the 1.65 m street camera with the project's sample renderer, before with folk on the phone and without background actors for the PC and follow-up checks. These are sample views, not an interactive playthrough. There is no outdoor counter conversation here. I did not edit the separately assigned interiors.
- The CPU renderer took over 12 minutes to deliver the first phone frame. The first PC run hit the 400 s startup timeout. I retried with more time. The baseline sessions had the original scene loaded before editing, but I worked from the first close views, sign data and measured meshes as the remaining frames rendered. I could not complete the full 8–12 view sweep of each place or establish flicker-free movement over the whole rectangle. The follow-up phone scene started before the two side-sign height adjustments and the final board sizing. Those final dimensions are verified numerically.

## Street pictures checked at full size

PC originals at 1024 × 576, same cameras as the first phone positions (800 × 450). The phone rerun used the same eye, aim and field of view, one shot on arrival instead of town_at's four preliminary frames. Triangles below are the tool's whole render tally. Do not compare the two runs as a geometry delta.

| View | Mark out of 10 | What I saw | Triangles |
| --- | ---: | --- | ---: |
| Clinic side, PC before | 6.2 | Sharp reflections and wheel detail, but a very small word floating in a large white side. | 1,127,664 |
| Returns, PC before | 5 | The extra detail resolves the tools but the right half still has no sign of what happens here. | 618,534 |
| Pump 1, phone after | 8 | Same close view. The crop reads $38.60, 11.060 gal and $3.49/gal with the two payment options still readable. | 612,704 |
| Clinic side, phone after | 8.4 | Matching crop clearly reads 12 on the door beside the Star of Life, town and AMBULANCE on the rear panel. The door seam separates them. | 668,042 |
| Returns, phone after | 7.8 | The key drop arrow and caution panel occupy the sides. The return board and tool silhouettes read even in shadow. Still sparse on the floor, intentionally clear for the opening. This frame used the earlier board size described above. | 383,056 |
| Pump 1, PC before | 5.5 | Clear payment instructions but no price, amount or volume. | 885,019 |
| Pumps 6 and 8, phone after | 7.8 | Idle meters now show $3.49/gal and $3.89/gal. The nozzle hose stays clear of the figures. | 504,027 |

**Open measurement** — the phone shots at pump 1 and the clinic after large camera jumps exceeded 515,000. The sample's renderer.info counter includes the sun shadow draw on an un-warmed frame. In stage.ts sunAt marks it dirty again on a jump over 7 m with dt=0, as between these cameras. The warmed baseline above used town_at.mjs. The changed signs draw ten fewer triangles in total and the reprint uses the same car triangles. I did not change shared shadow rendering or reduce detail to hide this. Recheck with the normal warmup on a faster machine.
