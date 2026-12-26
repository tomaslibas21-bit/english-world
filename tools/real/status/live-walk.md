no new light

# live-walk

Based on mh/live at 818e6b94. I used the requested 50-minute budget and /workspace/look. All checks concern the cinematic look in Maple Harbor.

## Baseline

- `node --import tsx --import ./tools/edition-hook.mjs tools/real/reach.ts` passed all 43 listed approaches and the exits in all 25 drawn rooms. Town Hall has its own live interior and is counted as a street destination. The library is included even where the shelf is optional.
- `node --import tsx --import ./tools/edition-hook.mjs tools/real/fit_room.ts --list` ran for all 25 rooms. The two largest apparent invisible areas were Union Station (14.50 m²) and the museum (12.88 m²). The scan covers heights 0.20–1.60 m. A low stage, stairs that cannot be climbed or an area behind a rail can account for empty cells. I count separate misplaced or missing obstacles in walkable space as places to repair.
- I interpret the 5 cm limit as the height change and unintended displacement per 1/60 s frame, excluding ordinary forward motion (walking at 4.4 m/s already covers 7.3 cm) and the deliberate fade between room and street coordinates.
- On the map the lighthouse says “Prie namelio laukia švyturio prižiūrėtojas.” (The lighthouse keeper waits by the cottage.) **Nuvesk mane** calls Game.guideToLighthouse. On the mainland objectiveTarget asks Rides.boatApproach for a reachable boarding point, with a “Plaukti” prompt by the boat. While boating or swimming the guide points to the island jetty and leaves steering to the learner. On the island the goal is the keeper’s approach. No land route across the bay is expected.

## Room repairs

I grouped adjacent flagged 5 cm samples and compared them to the builders and to existing RoomSet.solids. These are the largest actionable groups I found, with two companions in the same pass. Numbers are the whole room’s invisible / pass-through areas in m² from fit_room, before → after.

| Room | What changed | Before | After |
|---|---|---|---|
| Office | Filled the missing swivel chair positions on both sides of the desk rows | 0.22 / 2.95 | 0.22 / 0.45 |
| Bank | Covered the back cupboard and swivel chairs, retired the old sign and pot footprints | 0.80 / 2.67 | 0.30 / 0.77 |
| Hotel | Replaced the old diagonal sofa barrier with separate green wingchairs and a hearth, covered the back counter | 1.30 / 4.08 | 0.20 / 1.76 |
| Museum | Removed two empty plinth circles behind the bronze rail | 12.88 / 0.41 | 10.81 / 0.41 |
| Airport | Moved the round planter from (0.6, 7.4) to (1.75, 7.55), freeing the aisle by the entrance | 2.37 / 3.02 | 0.66 / 2.66 |
| Post office | Matched the back parcel cubbies and sorting cabinet, removed the stray circle | 0.38 / 1.44 | 0.13 / 0.20 |
| Market | Blocked the left wall coffee counter with oven and kettle | 0.00 / 1.47 | 0.00 / 0.17 |
| Sproutly | Narrowed the notice board footprint to the frame | 2.92 / 2.98 | 2.11 / 2.98 |
| Threads | Moved the sweater display circle to (-3.55, -4.2) | 2.52 / 1.13 | 2.13 / 0.81 |
| Dan’s house | Moved two fern pots to the actual right-hand positions | 0.98 / 0.45 | 0.62 / 0.13 |
| Station | Covered the marble counter behind the ticket windows | 14.50 / 1.96 | 14.50 / 1.30 |

Re-ran reach and fit_room on all 11 changed rooms. Every conversation approach and exit still passes. The sums of the displayed areas fell from 38.87 / 22.56 to 31.68 / 11.64. I kept barriers for the station bus, enclosed museum stairs, curtained fitting rooms and karaoke stage. The raster can see empty space inside these. Remaining small discrepancies include foliage, props and room-builder solids outside the order. I changed only individual boxes and circles, preserving the original room layout and interaction data.

## Walking probe

Run the command at the head of `tools/real/live-walk.ts`. It drives Game.updatePlayer and Feet.stand at 60 Hz with the town field, ledges, rides, parked cars, static townsfolk and the cinematic walking map. It logs the distance walked, straight line, ratio, seconds, largest frame, remaining distance and least static wall clearance. It records the door or cave request before loading its scene. Passers-by and moving traffic are excluded for repeatability. I counted every door including Town Hall and library, all six outdoor drop-offs including Harbor Surf, the cleft and Old Stone Ring, plus the boat approach. This covers the requested list and extra destinations.

Before changes to the guide, 306/340 mainland routes and all 10 boat approaches arrived. Repeated stops include (-22.08,32.96), (49.50,-19.09), (105.42,8.37) and (-6.93,53.58). The two maps have different resolutions. A line between apparently free cells can cross a small obstacle on the finer map.

All 26 door approaches worked in both directions. The original north end of the gap probe ran into the surf sign at x -108.5 after crossing the seam. I kept its wall and measured the crossing up to the sign. Starting at z -69 put three probes directly inside beach furniture, so the waterline probes now start on the wet side of the furniture.
