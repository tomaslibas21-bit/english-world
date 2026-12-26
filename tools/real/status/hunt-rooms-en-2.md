no new light

# Maple Harbor · rooms-en-2

Round two on `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes in the assignment. The sample server needs `REAL_EDITION=en` and the command-line room checks need `EDITION=en` with `tools/edition-hook.mjs`. I treated the four English interiors and their own props as the scope. I kept the original edition, people, lessons and paths out of it.

## First checks

- **Market.** In `maple/r-market-shelves.ts`, a row of five or more loses every fourth package on phones. Wine and beer lose two in seven. That leaves holes exactly where the bake expects stock. The dairy case already has six doors, handles, milk jugs, egg cartons, labels and lamps. Check their visibility through the glass before adding anything.
- **Market door.** The ATM was already lettered on both sides in `e10823fcf` and relit in `0c02796fd`. Its cabinet tops out at 1.69 m. The self-checkout board starts at 2.53 m. Check the actual sightline and read the lettering from a moving camera.
- **Trattoria.** The wall recess on the left has 60 bottles, five rows of twelve. Its back, sides and shelves are all dark wood. Check the angle from the host desk and the view of the name above the pass from the door.

## Method

I used `tools/real/room.mjs` with guests and the woman learner. Six views per room on the phone tier at 800 × 450 and four on computer at 1120 × 630 include the follow and talking cameras and close views from 1.65 m. I recorded the packed positions and light coordinates, lamps, glass and obstacles for comparison. No pictures in Git.

| Room | Phone triangles in room | Computer triangles in room | Fixed pieces |
| --- | ---: | ---: | ---: |
| market | 262,582 | 394,726 | 34,513 |
| trattoria | 172,074 | 348,290 | 17,410 |
| sunny-cup | 203,423 | 403,635 | 20,233 |
| the-pier | 142,382 | 263,416 | 21,936 |

These counts include loose pieces, before people and shadow passes.
