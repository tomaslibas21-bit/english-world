no new light

# Puerto Colibrí · rooms-es-3

I used the 50 minutes in the assignment over the general round-two timing. Base `edb71bce7` from `git fetch origin realistic-sample` matches the remote branch. This checkout tracks only main by default, so I checked the fetched commit against `git ls-remote origin refs/heads/realistic-sample`. The round-one key numbers, museum prices, sunset times, chalk and library text are the starting point. I found no tomas.md.

## First look

I chose ten views per room on each tier, eleven in the museum to include both speakers. I used the Spanish sample with guests and the woman learner, the game's follow and talk cameras, and close views at 1.65 m. The library has no speaker in its plan, so I used the new arrivals and reading chairs. Phone is 640 × 360 with the desk and conversations in portrait at 384 × 672. Computer is 832 × 468. These are software-rendered samples, not measurements on a physical phone.

## Checks in progress

- Hotel on entry to the hunt, `check_ways.ts` passed. At 3 cm tolerance `check_room.ts` found zero unsupported pieces and 29 pieces first seen from their backs. Two of those account for 70 rays at the activities board (2.75, 1.02, 6.35). I am checking that warning from the door and the lobby.
- Before any edits I am recording the fixed vertices, indices, light coordinates and packed rectangles together with the plan, extra solids, interior walls, guests, lamps and windows. Counts include the room's wear marks and loose objects.
