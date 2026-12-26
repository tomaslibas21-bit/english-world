no new light

# Maple Harbor on foot · eyes-en-7

Base `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes in the assignment. I took “park” within z 14–85 to mean the playground by No. 31 and the green with the domino tables across from the station. The pond park in `ground.ts` is north of z 0. I kept to the English street exteriors. The sample config reads `REAL_EDITION=en`.

## First checks

- The gym at (−18.5, 49) and the station at (45, 49) have separate brick aprons laid by `town/buildings.ts`. On this side of Oak Avenue the 3.2 m pavement by the kerb is concrete. I am checking the shade on the actual brick, z 45.7–49.
- The gym planter at (−20.01, 48.31) is scaled 1.09 and the apartments one at (−88.26, 45.51) is scaled 1.17. In `maple/s4-planting.ts` one is rust, the other yellow. Both go through the same sixteen oak staves and black bands in `maple/garden.ts` and use the same mum flower heads.
- I sampled the English `Ways` map every 5 cm from z 38 towards each entrance, stopping 50 cm short of the wall, as in `maple/doors.ts`. Every approach had a floor. The biggest step was 13 cm. Minimum clearance from the centre line was 50 cm at the gym, station and apartments, 51 cm at Nos. 12 and 24, 46 cm at The Corner Pocket. No furniture or doorway needs moving to open these routes.

## Repeatable measurements before editing

The reference in `tools/real/maple/targets/station.jpg` has muted brown brick under the canopy. Both real walks showed purple in the foreground. In a second patch farther towards the wall the same cast remained. These are arithmetic means of the RGB bytes of the camera JPEG, rounded. Pixel boxes start at top left and exclude the right and bottom bounds.

| Phone view at 720 × 405 | Near box | Before | Second box | Before |
| --- | --- | --- | --- | --- |
| stationWalk | 58,292–346,389 | 67 52 63 | 360,231–490,275 | 69 55 68 |
| gymWalk | 101,292–317,381 | 68 54 66 | 403,239–518,267 | 73 58 72 |

Both use `REAL_PORT=5211 node tools/real/town_at.mjs OUT '…' --phone --size=720x405` with these cameras. For the computer omit `--phone`.

```json
{"stationWalk":[[47,1.65,44.4],[44,0.65,47.7],58],"gymWalk":[[-16,1.65,44],[-19.5,0.7,48.5],58],"gymTub":[[-18.85,1.65,47.48],[-20.01,0.85,48.31],61],"aptTub":[[-87,1.65,44.58],[-88.26,0.9,45.51],60]}
```

With the English edition hook, `maple/paths.ts --check` found 1,056,698 triangles and a matching map. `EDITION=en node tools/real/check_pavements.mjs` checked 1,242 objects and 64 routes over both tiers, with and without parked cars, with zero object and path reports. The south kit has 47,227 pieces, 275,457 fixed triangles on computer and 244,773 with `thinner` and phone omissions, before visibility cuts. The baseline project type check printed nothing.
