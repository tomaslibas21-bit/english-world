no new light

# Lighthouse island

Scenery on mh/live at 818e6b94. I used the 50-minute order, the specified
worktree and the three assigned maple files. I treated changes to controls,
camera, people or the baked rock and tower as findings for their owners.

## What changed

* Cooler silvered planks with end checks and spike heads, tide weed and
  barnacles on six piles, and two woven fenders outside the ladder.
* Five clear sashes with recessed rooms, tied curtains, shelves and books.
  Shaded lamps show through the front and both end windows. A painted
  “Harbor Light · 1871” board and three lobster buoys flank the entry.
  A copper gutter feeds an oak rain barrel and a net dries behind the house.
* Sea lavender and low grass soften the turf edge. Three resting gulls sit
  on high points of the actual ledges. This branch has life/flocks.ts for
  birds in flight and no life/gull.ts. These perched birds are local geometry.
* All additions use a separate Kit and borrow existing surface light through
  Kit.loose. The keeper’s grass clump and seven beach-grass clumps rooted
  in gravel retain their light slots but no longer draw. They cast no shadows.
  No external assets, new dependencies or changes outside the look.

## Checks

A local comparison with the original 818e6b94 sources found identical
positions, normals, indices, texture coordinates and packed light rectangles
for all 7,800 fixed pieces including the rocks and tower. Every loose support
exists, its light coordinates are in range and all geometry is finite. The
loose detail adds at most 25,300 desktop or 17,192 phone triangles before
distance cuts, less the grass removed. No new loose grass roots on gravel.

I sampled 1,500 points at most 6 cm apart from (85.75, -83.1) along the
jetty and way to (108.4, -83.55), north round the tower and back to the
south, round to the sea side of the bench and back to the jetty. Feet.here
excludes the island. With the actual floorY, groundY and the four island
colliders from world/town.ts at radius 0.38, all sampled heights matched
and none were blocked. A vertical triangle check found the boards at
0.78 m with 11 mm joints, gravel at 0.724–0.728 m before pebbles, turf at
0.704–0.712 m and occasional exposed stone up to 7 cm below the walking
plane. The keeper at (110, -85.05) stands over 0.712 m turf. A clump was
12 cm from the keeper’s legs. Clearance at sampled heights is now over 62 cm.

With the same route at 1.8 m/s and 30 frames/s, Follow.update using
townGround and View over the lighthouse kit kept the camera at least
2.54 m above datum on desktop and 2.74 m on phone. The water camera is
different and has a reproducible fault below.

The game on a saved island visit showed the motorboat prompt at the outer
landing. Full-size geometry views at 960×540 and 428×926 caught a detached
downspout and loose grass on the gravel by the landing, both addressed.
These views test mesh placement only. They omit the game, water, lighting
and sign atlas. Full game picture checks are still in progress.

## Findings outside the three files

* Swimming south off the jetty at x 86.6 can put the camera under the boards.
  In a standalone run of Shore.film with View.free, flat water at -0.125 m,
  no dive, yaw 0 and pitch 0.47, at z -81.20 the desktop eye was at
  (86.6, 0.530, -84.123). At z -80.86 the phone eye was at
  (86.6, 0.659, -84.977). The deck is at 0.78. Each board is narrower
  than the 0.30 m cutoff in real/view.ts and the sight line can be below
  the deck anyway. View reads fixed pieces only. The surface camera in
  real/sea/shore.ts needs to keep the eye above or outside the jetty bounds.
* At the exact join (95, -83.15), islandGroundY gives 0.78 m while
  town/ground.ts gives 0.72 m. One uses inclusive bounds, the other strict.
  The visible gravel there is 0.724 m.
* Game.ts offers sitting only at VISITOR_BENCH in town. The island bench
  has a collider and no sit interaction. The keeper is a separate island
  actor, outside the regular npcs list passed to the cinematic cast.
* From the promenade (80, 1.8, -61) the original town_at picture showed
  white against sky and foam along the ledge. The existing rockShore foam and rotating daylight flash belong to
  town/water.ts and life/air-lamps.ts. The flash is at y 15.50, near
  the sill of the tower glass in town/faro.ts, below its middle at 16.20.
  I left those systems and the existing 3 m shore buffer intact.
