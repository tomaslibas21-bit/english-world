no new light

# Maple Harbor on foot · eyes-en-7

Base `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes in the assignment. I took “park” within z 14–85 to mean the playground by No. 31 and the green with the domino tables across from the station. The pond park in `ground.ts` is north of z 0. I kept to the English street exteriors. The sample config reads `REAL_EDITION=en`.

## First checks

- The gym at (−18.5, 49) and the station at (45, 49) have separate brick aprons laid by `town/buildings.ts`. On this side of Oak Avenue the 3.2 m pavement by the kerb is concrete. I am checking the shade on the actual brick, z 45.7–49.
- The gym planter at (−20.01, 48.31) is scaled 1.09 and the apartments one at (−88.26, 45.51) is scaled 1.17. In `maple/s4-planting.ts` one is rust, the other yellow. Both go through the same sixteen oak staves and black bands in `maple/garden.ts` and use the same mum flower heads.
- I sampled the English `Ways` map every 5 cm from z 38 towards each entrance, stopping 50 cm short of the wall, as in `maple/doors.ts`. Every approach had a floor. The biggest step was 13 cm. Minimum clearance from the centre line was 50 cm at the gym, station and apartments, 51 cm at Nos. 12 and 24, 46 cm at The Corner Pocket. No furniture or doorway needs moving to open these routes.
