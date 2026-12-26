no new light

# Wheels, second round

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
