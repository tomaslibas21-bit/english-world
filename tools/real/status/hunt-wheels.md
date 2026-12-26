no new light

# Wheels, second round

## Crossing the western bend

Stand on the bus route in Puerto Colibrí at (-100, -0.5661). Start the bus
24 m back in x at its cruising speed. At 20 Hz the learner's centre enters
the bus body. The traffic test used the game's Ambient.updateCar and the
cinematic car sizes. The old blockedAhead measures x distance and compares z
against the car's current z. Here the bus is almost parallel to the z axis.
It can pass the standing learner before either of those tests detects them.

The same bend also brings the bus through oncoming cars. Over an hour at
20 Hz the deepest overlap of the oriented rectangles in town was 49 cm with
four cars, 83 cm with eight. Sweeping pairs without regard to the clock finds
the bus at (-99.9, -1.59) and the oncoming car at (-100.8, -6.40). The eastern
bend gives up to 62 cm as well. A rectangle includes the rounded corners, so
these are body clearance estimates, not measured dents.

## Getting out into traffic

In Puerto Colibrí, board the pink convertible at (80.5, -11.8) and get out again.
Rides.carExit picks (80.8, -10), half a metre from the centre of the westbound
lane at -9.5. A passing car can occupy the very same spot. carExit tests parked
cars and their owners, but never asks Ambient about passing cars. The learner is
still riding during the 1.5 s climb out, so Ambient.updateCar ignores the learner
until landing. The pavement side is the second choice.

## Scope

Base edb71bce7 from origin's realistic-sample. I took the requested fifty minutes
over the longer round sheet. The game uses Ambient and drive/fleet.ts for the
passing cars. The four lanes in real/town/traffic.ts are for the sample page.
I count the taxi mode separately from getting a lift and from the conversation
that sends you to another place. I used the edition overlay for each town.
