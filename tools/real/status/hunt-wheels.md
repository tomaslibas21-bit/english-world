no new light

# Wheels, second round

## Crossing the western bend

Stand on the bus route in Puerto Colibrí at (-100, -0.5661). Start the bus
24 m back in x at its cruising speed. At 20 Hz the learner's centre enters
the bus body. The traffic test used the game's Ambient.updateCar and the
cinematic car sizes. The old blockedAhead measures x distance and compares z
against the car's current z. Here the bus is almost parallel to the z axis.
It can pass the standing learner before either of those tests detects them.

In Maple Harbor the same thing happens with a sedan at (115, -18.0114).
The optional measurement in ambient.ts now asks real/drive/traffic.ts on
the bends. It looks forward along the car, checks both the swept path and
the nose, and uses the distance to the person for braking. It is installed
and removed with Drive in real/drive/index.ts. The old measurement still
serves straight streets and other styles.

In tools/real/traffic_hour.ts I stood on the lane at seven x coordinates
for each vehicle, starting it 24 m away in x and giving it seven seconds.
The other cars were hidden for these trials. After changing the paths
around the trees I also checked the original bus crossing and two more
points on the steep part. Across 182 trials including both traffic counts,
the least distance from the learner's centre to a moving body rose from
zero to 0.97 m in Puerto Colibrí and 1.09 m in Maple Harbor. Use
`CROSSINGS=1 VITE_EDITION=es node tools/real/wheels_check.mjs traffic_hour`,
then en, or omit CROSSINGS for an hour in each setting as well.

## Driving into a waiting cyclist

Put a bicycle at (26, -51.2) on the trike circuit, pointing east. Drive
a taxi east from ten metres back at full throttle. The car's centre
passes through the rider. The same happens with the trike and scooter,
whereas the taxi stops for a walker. life/wheels.ts looks out for cars
but the game's driver has no way to see these riders.

In real/drive/index.ts the game now gets the current riders from
stage.traffic.light. withBikes in landing.ts adds the rider and ends of
each machine to the existing stopping and manoeuvring checks in Rides.ts.
The list reverts when Drive closes. In drive_stop.ts I ran Rides.driveCar
with town colliders and no passing traffic, at 20 and 60 Hz in both towns.
With a standing rider the bumper stopped 1.36 to 1.40 m short of the bike,
then backed away over 2.4 m in one second. The standing pedestrian check
was unchanged. Run with `VITE_EDITION=es node tools/real/wheels_check.mjs drive_stop`
or en. These are stationary cases. Cyclists can still move in a frame
after the car has moved.

## Oncoming traffic

The western bend also brings the bus through oncoming cars. Over an hour at
20 Hz the deepest overlap of the oriented rectangles in town was 49 cm with
four cars, 83 cm with eight. Sweeping pairs without regard to the clock finds
the bus at (-99.9, -1.59) and the oncoming car at (-100.8, -6.40). The eastern
bend gives up to 62 cm as well. A rectangle includes the rounded corners, so
these are body clearance estimates, not measured dents.

The 9.4 m bus now takes the two turns further to the right, easing out
on approach and back after the turn. Its heading follows the adjusted path.
Drive installs it in Ambient and restores the original on disposal. The
first frame also needs the new pose. Otherwise one bus already on the bend
at startup stepped 66 degrees sideways. The largest error between a step
and its final heading was 6.35 degrees, 6.75 after avoiding the trees below. Landing checks and braking
use the same path (real/drive/traffic.ts, landing.ts, index.ts, ambient.ts).

After this change the least moving gap at 20 Hz in Puerto Colibrí was
45 cm with four cars and 15 cm with eight. Parked cars had 36 cm or more.
In addition to the hourly runs I swept pairs past each other at 10 cm
intervals without regard to arrival time. The worst gaps in that check
became +12 cm west and +26 cm east. See tools/real/bend_boxes.ts.

## Trees in the western lane

In Puerto Colibrí a tree at (-103.2, 5.4) stands in the path of westbound
cars. Both the pickup and taxi pass through the trunk centre. A hatchback
on the other side grazes a second trunk at (-101.6, 16.4). I checked the
actual trunk positions and radii in green/trunks.ts after finding a hole
in the walking map there. In drive/traffic.ts I eased the two paths around
the trees and left the fixed scenery alone. bend_boxes.ts samples every cm
in x here because the road is so steep in plan. Minimum clearance is now
27 cm, with 62 cm or more between the oncoming bodies on that bend.
The final hourly runs had 45 and 39 cm minimum gap between moving cars.

In drive_net.ts, steering along those lanes at 8 m/s with a convertible,
the nine chassis probes hit the walking map 7 times at 20 Hz and 20 times
at 60 Hz. With the new path they hit it zero times at either rate.
This also tests the springs and the chase camera. The car follows scripted
poses and the lens is checked by two short rays. This particular test
measures clearance along the routes. Free steering can leave these paths.

## Getting out into traffic

In Puerto Colibrí, board the pink convertible at (80.5, -11.8) and get out again.
Rides.carExit picks (80.8, -10), half a metre from the centre of the westbound
lane at -9.5. A passing car can occupy the very same spot. carExit tests parked
cars and their owners, but never asks Ambient about passing cars. The learner is
still riding during the 1.5 s climb out, so Ambient.updateCar ignores the learner
until landing. The pavement side is the second choice.

In both towns the busier street at this spot has the same layout. A westbound
car 10 m away at 7 m/s, a pedestrian on the first choice, and a bicycle on it
each give (80.8, -13.6) instead with the check. It uses the hop time, the lane
at the landing point, acceleration and braking room, the town's people and bikes,
and the same fine floor and 30 cm wall clearance the walker uses. Rides.ts has
one optional check installed by real/drive/index.ts and removed on disposal.
The extra test lives in real/drive/landing.ts. cinematic.ts supplies Feet.

There were also exits into scenery. For example at (-46, -50) facing west in
Puerto Colibrí, the old first choice (-45.7, -48.2) fails the walking test.
I sampled each car on a staggered 10 m grid with eight headings. I kept only
poses accepted by Rides.fits and checked the steps where Feet takes over.
These are placement tests, including open ground, sand and slopes. Some of
the positions the game allows may themselves cut into the cinematic scenery.

## No place at a door

After excluding the bad steps, 645 placements had no standard way out.
In Rides.ts I kept the original order and added a last try by each
corner, on both sides and off each end. Only a town with the extra
landing checks uses the additional choices. That gave 195 more exits,
each checked for walls, people, traffic and room to stand like the others.

| Town | Home exits clear | Other placements | Bad landings before | After | No step with 8 choices | No step with 16 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Puerto Colibrí | 22 | 49,174 | 1,897 | 0 | 264 | 178 |
| Maple Harbor | 23 | 53,688 | 2,551 | 0 | 381 | 272 |

When all the choices fail, leave() asks the learner to move the car.
At each such pose the game's clearSpot or streetSpot found a way to free it.
The test includes the taxi at its stand in both towns, though only Spanish
offers the driving lesson. Repeat with
`VITE_EDITION=es node tools/real/wheels_check.mjs car_exits`, then en.
The collision host has the town's static colliders and car boxes, without
moving neighbours except in the three directed cases above.

## Wheels falling off the middle of the strip

At (-103, 15.5042) by the pharmacy, exitY returned null in the middle
of the visible asphalt. A wheel there uses the ground underneath instead.
The knots of the road lie 80 cm apart in x but as far as 10.80 m apart
in space. The old check compared distance to a knot with half the width.
real/drive/exits.ts now measures to the nearest point of the segments.
No mesh changed. tools/real/exit_surface.ts samples 20 points per segment.
Three misses became zero out of 4,500 in Puerto Colibrí. Zero in Maple
Harbor too. At 20 Hz the highest individual wheel lift on the Spanish
net fell from 10.1 to 5.2 cm with this change. A separate 13.2 cm peak
remains on the outside of the bend at 60 Hz.

## Still open

* The western road still has trees on the asphalt. Traffic now goes
  between them. Moving them would affect the fixed town and walking map
  outside the driving files. In the hour runs, 24 and 26 body corner
  samples in Puerto Colibrí fell outside the asphalt test, zero in Maple
  Harbor. One example is the westbound taxi at (-105.56, -1.99). A body
  corner can overhang the kerb. I did not establish how far a tyre crosses
  the ragged edge. Steering off the test paths into a post or tree may
  still cause a collision.
* At 844 by 390 with English glosses, the pharmacy turn (`tx_r1_c5`) shows
  the direction but needs scrolling to see the pharmacy and street name.
  All 35 passenger captions overflowed vertically there. The scroll control
  and replay are available. At 390 by 844 and 1280 by 720 all fit. This
  is the shared caption layout, including the other styles. I left it to
  the HUD work. Tested the actual overlay in isolation. Chromium reached
  play in 204 seconds but timed out after another 600 waiting for cinematic.
  I could not judge the actors against the captions in the full game.
* The spring trial at 10 m/s across a kerb records a brief 9.6 g peak in
  the second difference at the front axle. At 4 m/s it is 5.1 g. The
  largest body displacement relative to the axle was 10.6 cm. It settled.
  This measures the motion of the model. The test does not measure
  steering control.
* The grid covers car placements and the working checks at the door.
  I have not exhausted water recovery, unloading on a moving wave,
  every collision angle, or simultaneous moving people and cyclists.
  The extra riders yield to cars themselves. The hourly runs advance
  Ambient cars with parked boxes, without a moving crowd or an active
  player. The pedestrian and bike tests are separate.

## What checked out

* **Boarding and leaving.** In a separate 20 Hz run I placed the learner
  at the clear step at each home, called board, advanced Rides.update to
  the seat, called leave and advanced until off the ride. All 22 cars in
  Puerto Colibrí and 23 in Maple Harbor, including the stand taxis,
  returned the learner to a clear spot with a finite height. The run
  used the town colliders and car owners, with passing traffic, water
  reservations and pathfinding inactive.
* **Traffic.** Every car completed 33 to 45 laps in Puerto Colibrí and
  34 to 43 in Maple Harbor. One hour of game time at 20 Hz per town
  and quality, four cars on low and eight on high. No long stops. Maple
  Harbor had at least 47 cm between moving cars and 32 cm to parked cars.
* **Streets.** I took the net as three through streets, three north-south
  streets and the street at z = 76. Fourteen directions at each speed of
  the clock, with a portrait phone camera at 20 Hz and a wide camera at
  60 Hz. No lens hits in 30,675 poses in Puerto Colibrí or 30,132 in
  Maple Harbor. Maximum roll 5.21 degrees, pitch 2.69 degrees. In
  `springs.ts` at 4 and 10 m/s the bump, turn and stop also settled.
* **Taxi.** The three Spanish routes have six decisions each. Using
  the actual polylines from the stand, the market is shortest at 346.62 m,
  the bank is 373.39 m and the hotel longest at 378.75 m. At the permitted
  speeds and the game's fallback voice estimates the time after a cue
  before the 5 m buffer was at least 2.02 s. That includes the hotel
  stop, with only 9.5 m left when the last instruction becomes available.
  checkDecision requires a turn to be followed for 7 m and the car to
  be aligned with the outgoing street before crediting it. I did not see
  a fresh instruction halfway through a nominal turn. A late steering
  correction can still overlap a cue.
* **Leaving the taxi.** In taxi_time.ts I gave TaxiMode a host that
  counts calls. I interrupted the opening, drive, wrong turn, overshoot,
  closing and result phases, with and without a fade. All 12 cleared
  the HUD and restored the passenger. Ten dismounted and the two results
  reset the parked car. A second exit did nothing. In taxi_words.mjs the
  41 lines and reply choices left the exit and action buttons on screen
  at all three sizes. Maple Harbor has no driving-lesson routes.
* **Road words.** At 20 and 60 Hz, the shared GatePacer allowed at least
  three seconds after the cue, at both starting and final cruise speeds,
  for estimates from 0.8 to 7 s. No deliberate hurry or recording playback
  in this test. Gate timing follows the clock,
  so it does not exclude gentle bends.
* **Seats.** Both packed learners in all 16 large car packs including
  service vehicles. Nine seconds each at 30 Hz, steering both ways and
  braking. Arm reach shortfall rounded to zero mm. Least knee clearance
  with a 7 cm radius was 6 mm for the man (pickup and hatchback), 46 mm
  for the woman. Least crown clearance against the outer roof was
  139 and 158 mm respectively. These are joint and size checks. They do
  not prove individual fingertips, hair or clothes never cross the mesh.
  Reproduce with `node --import tsx tools/real/seat_fit.ts`.

## Scope

Base edb71bce7 from origin's realistic-sample. I took the requested fifty minutes
over the longer round sheet. The game uses Ambient and drive/fleet.ts for the
passing cars. The four lanes in real/town/traffic.ts are for the sample page.
I count the taxi mode separately from getting a lift and from the conversation
that sends you to another place. I used the edition overlay for each town.

No added geometry, shaders or assets. The added production source lines total
under 9 KB before compression. The checks and report are outside the game.
The final full project type check passed with exit code 0, including
the last changes to the rider and exit checks. I stopped the broad
Vitest run after eight minutes to allow time for the type check.
It had printed road measurements but no suite result. I have no
completed result for the separate water recovery suite.
