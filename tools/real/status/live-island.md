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
  Kit.loose. The 7,117 fixed pieces keep their geometry and light slots.
  Non-shadowing grass at the keeper’s feet is hidden in place. No assets,
  code outside the look or dependencies added to the branch.

## Checks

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

The game on a saved island visit showed the motorboat prompt at the outer
landing. Full-size geometry views at 960×540 and 428×926 caught a detached
downspout and loose grass on the gravel by the landing, both addressed.
These views test mesh placement only. They omit the game, water, lighting
and sign atlas. Full game picture checks are still in progress.

## Findings outside the three files

* At the exact join (95, -83.15), islandGroundY gives 0.78 m while
  town/ground.ts gives 0.72 m. One uses inclusive bounds, the other strict.
  The visible gravel there is 0.724 m.
* Game.ts offers sitting only at VISITOR_BENCH in town. The island bench
  has a collider and no sit interaction. The keeper is a separate island
  actor, outside the regular npcs list passed to the cinematic cast.
* The existing rockShore foam and rotating daylight flash belong to
  town/water.ts and life/air-lamps.ts. The flash is at y 15.50, near
  the sill of the tower glass in town/faro.ts, below its middle at 16.20.
  I left those systems and the existing 3 m shore buffer intact.
