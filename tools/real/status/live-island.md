no new light

Working from mh/live at 818e6b94, using /workspace/look and the 50-minute order.
I read the file boundary as scenery only. Changes that need game controls, camera
code, people or the baked rock and tower will be recorded here.

The jetty has silvered driftwood, checks and spike heads, tide weed and clustered
shells on the piles and two woven fenders flanking the landing. The additions
use their own Kit and borrow light through Kit.loose from the existing planks
and piles. The island alone still has 7,117 fixed pieces. A local build of the
kit checked support membership, finite geometry and light coordinates in range.

Walk and picture checks in progress. One dependency to check in play is sitting.
Game.ts currently offers and handles the bench action only at VISITOR_BENCH.

Five existing sashes now have clear glass, gathered linen curtains, a shelf
and logbooks in recessed bays, with brass lamps in front and on the two ends.
The door transom keeps its procedural glass. The station sign uses the town's
painted sign sheet. Lobster floats hang by the door, a barrel catches the
west downspout and a net dries between hooks at the back. A second geometry
check found all five panes and verified the same fixed count and valid loose
light samples, including the three wall faces.

The rim has low tufts between the existing beachGrass clumps and eight drifts
of sea lavender. There is no life/gull.ts on this branch. Three resting gulls
use the highest local vertices of three actual rocks. The flyovers remain with
life/flocks.ts. This version added 25,644 desktop and 20,772 phone triangles
before culling, fine detail and distance cuts. Geometry checks included rocks
and confirmed three separate supports and the sign at (112.16, 3.573, -85.885).

Feet.here excludes the island, so the town walking grid is not a test of this
route. In a separate local check I sampled 1,500 points at most 6 cm apart
from (85.75, -83.1) along the path to (108.4, -83.55), counterclockwise on the map
via the north side and back south of the tower, around to the sea side of the
bench, then back to the jetty. Using floorY, groundY and the four live island
colliders from world/town.ts at radius 0.38, none were blocked and all
sampled floor heights matched. Separate exact join probe at (95, -83.15)
has groundY 0.72 versus islandGroundY 0.78. town/ground.ts uses strict
inequalities for the jetty, world/island.ts inclusive. Outside this order.

A ray check of the actual triangles found a clump 12 cm from the keeper's
legs. Hiding that one non-shadowing clump (retaining all light slots) gave
at least 62 cm of clearance at sampled leg heights. The keeper stands over
turf at 0.712 m, the game at 0.72 m. Across the route the boards were exactly
0.78 m with 11 mm joints, gravel 4 to 8 mm above turf level before the small
stones, and the grass surfaces 8 to 16 mm below. The bare rock shoulder
under the last 6 cm of the jetty can be 7 cm below the board tops. Phone
additions are now 17,340 triangles before culling and distance cuts.
