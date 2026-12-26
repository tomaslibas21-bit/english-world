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

## Street and shore fixes

- The cinematic guide now reserves 46 cm at corners, checks adjacent links including diagonals against the 20 cm map and tests shortcuts every 10 cm **before** the metre grid forgets its intermediate corners. It keeps Slate Cove’s and the island’s navigation rules. Final smoothing also checks the first and last half metre for obstacles. This changes neither scenery nor the ordinary game.
- At (100, -78.99) the map of the island rocks overlapped the old wading range. One way stopped at z -77.45. The reverse forced a 56 cm lateral relocation. I moved the handoff to the game’s own SHORE.limit (-77.4), leaving the pier under the cinematic map. Both directions now pass. The first 154 crossings, including the museum forecourt, passed the height and excess length checks. A stricter sideways check follows below.
- First full rerun after these changes reached **340/340 land goals and 10/10 boarding approaches**, including every Town Hall, surf school and cave guide. With cave art ready, the cleft can open before the waypoint, as far as 1.06 m from it. The tool now requires that exact entrance event. All other targets ended within 30 cm. The lowest sampled static clearance while on the cinematic map was 37 cm on mainland routes and 31.6 cm on boat approaches, above the 30 cm body radius. This measures the player’s centre against the walking map, not animation of limbs or the fidelity of each object’s drawing.
- Mainland distance total was 44.57 km vs 36.89 km direct. The median individual ratio was 1.16, the 95th percentile 1.59, the largest 2.65 from (-70,38) to Threads (161.05 vs 60.76 m). The guide pays extra for roads and other door fronts. Short walks can be slightly shorter than the straight line because the game accepts a final waypoint within 35 cm. Median time was 18.7 s, longest 42 s. Boat approaches were 1.11 km vs 0.96 km in total.

## Details by start

Totals below cover 34 land destinations from each start. The last column compares the actual walk to the straight line for the largest detour. The lighthouse boarding leg is separate. The script prints each individual result.

| Start (x, z) | Arrivals | Walked (m) | Direct (m) | Largest ratio |
|---|---:|---:|---:|---|
| (0,-8) | 34 | 3097 | 2525 | station ×2.02 |
| (-89,-55) | 34 | 4927 | 4085 | threads ×1.56 |
| (-70,38) | 34 | 4238 | 3493 | threads ×2.65 |
| (70,76) | 34 | 5053 | 4036 | library ×1.59 |
| (130,-8) | 34 | 5121 | 4564 | town-hall ×1.49 |
| (0,76) | 34 | 4398 | 3498 | trattoria ×1.90 |
| (70,-55) | 34 | 4451 | 3830 | library ×1.48 |
| (22,-20) | 34 | 3311 | 2707 | station ×1.67 |
| (-30,-61) | 34 | 4359 | 3391 | market ×2.21 |
| (-116,-59) | 34 | 5616 | 4758 | threads ×1.52 |

I also ran a scratch copy of reach.ts adding `n.path(x, z, P.exit.x, P.exit.z, true)` from each listed approach, using the same room solids and 20 cm grid. All 43 return paths ended at the exit, with 0.00 m remaining to two decimal places. This is pathfinding inside the rooms. The outside tests separately exercise walking into each door, walking back to the exit spawn and continuing a metre beyond it.

## Wider seam checks

The extended test walks a line every metre from x -105 to 125 across the wading boundary. It reports 12 occupied lines using Rides.resolvePlayer, including the lobster boat at (-43.6,-80.5) and the anchored boat at (30,-80). Spawning inside a hull gives a large first-frame ejection. These positions are excluded from open water. The pier deck has its own probe. At x 109 the walking brake could still see a rock and stop 11 cm before the handoff. The front of the learner now hands over at SHORE.limit, leaving the body radius in front of the centre.

The horizontal test now measures distance from the entire permitted velocity segment. That catches a sideways correction even if it is shorter than a normal forward step. On the promenade at z -63 the sidestep around the sign and the extra space for arms added up to 7.94 cm. Feet now limits the sideways part to 3 m/s, keeping the resolved direction and checking the intermediate position has support and clearance. All **546** checks passed at 60 Hz. Maximum vertical change was **2.99 cm** at the museum, maximum horizontal correction **5.00 cm** beside the sign. The jetty, both cave doors with entry enabled, all 26 building thresholds and the Slate Cove gap were included.

## Phone runs and limits of the evidence

I started the built cinematic game with seeds 37, 83 and 129 for 20 minutes each with --phone --only=stroll,place,room. These runs used the initial build before the walking fixes. The default five-second start raced the profile field here. I used scratch copies of robot.mjs that waited for that field. For 129 I also used the saved museum start from play_at and waited for lookWaits to clear. The random choices, steering and stuck criteria were unchanged.

37 and 83 announced play after 781 and 854 seconds respectively. All three printed the THREE.Clock deprecation warning. Run 37 also logged a start button timeout but did enter play. Its 819 s screenshot still shows the gazebo loading screen. I inspected stuck-819.json. All four attempts stayed at (-26,-15.3), keys empty, velocity zero, no nearby collider and lookWaits true. Game ignores input during this wait. This is a real wait for the learner and provides no evidence of a wall. A separate 60 Hz simulation using the actual arrival points and movement code tried S, A, D and W for 0.7 seconds each at 26 street spawns. Minimum displacement was 1.10 m. At that museum point the four distances were 1.44, 1.76, 1.87 and 2.15 m. The runs have not supplied three clean completed logs. The phone criterion remains open.

Both typechecks, including npx tsc --noEmit -p . on the final code, passed silently. The real- Vitest suite passed 43/44. The wall read-ahead comparison in tests/real-town-in-parts.test.ts exceeded its 60 s limit under concurrent software rendering. No assertion mismatch was reported.

## Handoff

The timed-out comparison passed when rerun alone with its original timeout. The final production build with VITE_WORLD_STYLES=1 passed in 8m 56s using a separate output directory to keep the robot server intact. The final 60 Hz run confirmed all 350 arrivals and all 546 seam checks.

I reviewed the airport pictures at full phone and desktop size. The round planter is to the right of the entrance aisle, with clear floor to its left where the old collision circle extended. The town renders timed out on both sizes. I reviewed phone and desktop collision plots of three failed routes instead. The new tracks pass between the posts west of the pool hall, go around the pumps at the gas station and clear the building corner on the police approach. The three phone robot runs remain unverified at handoff.
