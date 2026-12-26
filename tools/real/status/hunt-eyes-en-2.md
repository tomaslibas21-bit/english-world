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
