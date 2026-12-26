New light needed — Maple Harbor east (Sproutly) and beach (coast road)

# Maple Harbor · Sproutly to the eastern headland

I took Sproutly to mean its exterior. The room belongs to rooms-en-5. I included the sand and stones below the mill and left the lighthouse and swimming beach to eyes-en-6. I used the requested 50 minutes, starting from `origin/realistic-sample` at `edb71bce7`. The English sample reads `REAL_EDITION=en`. No first-round report changed this entrance or the shore here.

## First walk

- **Sproutly approach.** A learner going straight in has to walk through plants. In `maple/s8-verge.ts` I counted the roots inside the 3 m opening projected out across the lawn (127 < x < 137, |z + 55| < 1.5). The phone has 22 and the computer 29, including a hydrangea at (132.79, −55.47) and grass at (133.24, −55.00). They do not stop the player. The existing map fits 1,056,698 triangles. At 5 cm intervals from x 127 to 136.45, at z −56, −55 and −54, the minimum clearance returned by Ways.room was .51 m.
- **Door furniture.** The two casks are 1.10 and 1.09 times the same model, with different flowers. Both sills carry the same 2.63 m clay box. In the English planting pass both sets of blooms become daisies.
- **Coast road.** In `town/ground.ts` the sand from x 134 starts at z −71.98, y .03 and drops straight to −.42 at z −75. At z −72.4 that puts it some 15 cm above the bed the water uses for foam. The rocks are six-sided rings with vertical skirts in `far/things.ts`.

## Coast road below the bikes

- **The road hid the waterline.** Looking east along the road and out between the bikes, a pale stripe meets a row of squared-off stones. In `town/ground.ts` I cooled the tint of this stretch of asphalt and gave the narrow sand shoulder a scalloped drop to the wash. Its inside edge stays tucked below the road. I kept the original waves and foam.
- **Moving water test.** On the actual sand triangles I interpolated y at z −72.4, x 135 through 181 in half-metre steps, and compared to `seaY` every tenth of a second for 12 seconds. Water reached the bed on 525 of 11,160 samples before, 7,113 after. On the phone mesh the new count is 7,106. All 93 positions now go both wet and dry on each tier. Run `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/coast.ts` for this check. At z −72.25 the count went from 153 to 2,793. This checks moving water contact. The renders show the foam.
- **Block-shaped stones.** In `far/things.ts` I split up the piles, angled and tapered the granite, darkened the wet bases, softened the sides and left a small broken stone near each outcrop. The road stays clear. The two tiers each save 146 landmark triangles (11,720 to 11,574 on phone, 16,958 to 16,812 on computer). The extra sand rows cost 126 triangles on computer and 118 on phone after the cut at x 182.

## Work on the entrance

- I moved the hydrangea to a mulched border beside the bikes and gathered the small plants there. Both tiers now have zero roots in the approach. `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/sproutly.ts` checks both sets of plants, the hydrangea’s position in the bed and the 570 clearance samples. It failed on both original sets of plants and passes here.
- Looking straight at the mill, the white window boxes and tubs came in mirrored pairs. `maple/s3-planting.ts` keeps the rust-coloured mums by the picnic table and `maple/s3-sproutly.ts` keeps the white box by the rack. In the street view behind the glass, I put two demonstration pots and the “Soil sensors” label above the safety strip, added labels and left gaps between sample cartons (`maple/s8-lobby.ts`, mill only). This is the product in the existing Sproutly slides. Built house plus barrels went from 9,678 + 448 triangles to 9,704 + 224 before culling. Door, lamps, seats and table stay put.

## A remaining collision at the missing barrel

- Leaving the old walk map would have kept the cask at (136.25, −57.4) solid. Its old floor was .594 m, with zero clearance. The rebuilt English `town/ways.json` reports .15 m paving and .51 m clearance. The red barrel still has zero clearance. The entrance test checks both. The map adds 148 bytes to the file, 114 with gzip. I compared the decoded cell heights, uneven subcells and wall distances. All 5,147 changed cells fall at the mill (106) and the sand shoulder (5,041).
- `tools/real/maple/paths.ts --check` reports that the map fits all 1,056,614 triangles. With the English hook, I ran `Walk.step` for the following eight straight sections, forward and back, walking and running at 12 and 60 steps per second. From x 127 to 136.35 at each of z −56, −55, −54. From x 135, 133, 155 and 153 respectively to 181 along z −71.48, −68, −39 and 38. South from (0,82) to (0,94). With no moving traffic, both original and rebuilt maps passed 64 of 64 within .26 m, no airborne frames, minimum room .51 m.

## Road exits

- The out-of-town views showed daylight under three road ends and both southern pavements. The first row of the eastern lanes sits 4 and 8 mm above town asphalt. At the south boundary the difference is 12 mm. The north edge of the coast road was 3.94 mm low and the two outside edges of the southern pavements floated 65 mm above the grass.
- `far/plan.ts` cancels the 4 mm per-road crossing lift from `roadShape` only at the four joins and lands the southern pavements on the grass. No change to layout or face count. `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/exits.ts` measured all 24 road vertices at .02 m and all four southern pavement ends at .10 m in each tier (tolerance .01 mm).

## A dark rectangle in the haze

- From `above` the deep floor was visible beyond the water, even though the waves faded into haze. In English `town/water.ts`, the surface runs x −700 to 740, z out to −900. The rectangle below it extended from −720 to 780 and out to −976. I brought those three edges in to match, still at y −1.6 and still two triangles. No change to a shader.
- Projecting the old deep corner (780, −1.6, −976) gives pixel (429, 130) at 640 × 360, the visible bend. I cast a ray through each pixel centre against the two planes at −.125 m and −1.6 m. Before, 822 pixels hit exposed floor past the three edges. The equivalent count at 960 × 540 was 1,833. With the new size both counts are zero. This is most obvious from above. The last two elevated checks (`far` and `above`) are additional views outside the walking route.

- The English run of `tools/real/walk_town.ts 300 7` also passed all 44 fixed stair and platform routes. I stopped its optional random sweep after the fixed routes to leave time for the final type check.

## What I kept

I used the beacon on the wooded headland and the ferry route to check the offshore view. The open water in the middle of the sound is deliberate in `far/plan.ts` and `far/green.ts`. There was no separate island silhouette to grade in these views. I left the distant yard walls and a tree without a visible soil cut in the concrete beyond the walkable boundary. They show at close zoom in `hill` and `houses`, but do not obstruct the learner.

## Checks and handover

- All 36 cameras were inspected on both tiers. The original phone views peak at 193,486 triangles in `sun` and the computer views at 739,719 in `rear`. Even on that tier the small line under the road is visible across the bottom of `southVerge`. The two trees behind the runway fence have trunks meeting grass when enlarged. On the high hill views the autumn tree colours repeat but the hills step back convincingly. I kept the sky, distant slopes, beacon and boats as they are.
- I could not verify a reduction on **every individual frame**. In the unchanged first PC camera order, `front` drops from 307,819 to 299,131. On phone the original `town_at` warms up four times before counting and the fast repeat draws once. Its cold `front` records 259,921 versus 78,755 warm. The next view `lawn` drops from 73,082 to 71,046. Some reordered PC shots also have higher raw counts. The edited meshes together use fewer triangles and every observed frame stays inside the hard limits.
- The nine game source files total 116,384 bytes, previously 113,141. Gzipping the concatenated sources adds 1,196 bytes, an estimate before bundling. No new assets, longer shaders or changes to resolution.
- The coordinator should refresh **east** and **beach** lighting with the combined shapes. Rebuild the English walk map with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts` at integration, as in the Maple Harbor handover notes. The standalone English map commit `188f9189c` can be dropped on integration in favour of that combined rebuild. No baked light or screenshots committed.

## Views

Marks out of 10 from identical positions. A dash means no mark for that pass.

| View | Phone before | PC before | Phone after | PC after | What I saw |
| --- | ---: | ---: | ---: | ---: | --- |
| front | 6.3 | 6.4 | 8.2 | 8.3 | Twin boxes and casks frame a clump right in the entrance. The bed now frames the open approach on the left. |
| lawn | 5.5 | 5.2 | 8.1 | 8.1 | A hydrangea and straw grow straight through the route from the pond. Continuous grass leads to brick with no clump in the way. |
| door | 6.9 | 6.3 | — | 7.7 | Through the safety strip the sample cartons are a repeated row of blank blocks. Soil sensors reads above the strip. The samples are faint through reflected sky. |
| left | 6.6 | 6.5 | — | 7.8 | Identical white sprays hang above a bare clay face. The mill looks out on square rocks. Paving now opens up from the bike rack to the door. |
| right | 6.7 | 6.9 | — | 8 | A duplicate box behind the second cask makes a mirror of the west front. The single rust-red barrel and exposed stone sill now read clearly. |
| cycles | 6.2 | 6.3 | 7.8 | 7.8 | A clean diagonal slices the pale ground off at the water. Tan blocks rise beyond it. Grey asphalt now reads as road, with sloped rock faces beyond. |
| picnic | 7.1 | 7.2 | — | — | The table casts a good shadow. Behind it the second identical window box stands out. |
| side | 6.5 | 6.8 | — | — | The north glass catches the clouds, but the road shoulder is an abrupt seam lined in blocks. |
| rear | 7.8 | 7.9 | — | — | Consistent brick, stone sills and reflected sky. The tree brushes the high brickwork. |
| approach | 6.5 | 6.9 | — | — | Legible mill sign and tall steel glazing, but the lawn boils down to two isolated tufts. |
| bikesSea | 5.6 | 5.6 | — | 7.8 | Behind the rack, flat tan blocks and an uninterrupted edge undercut a convincing bay. From the rack the edge breaks into separate groups with water in between. |
| shore | 5.8 | 5.9 | — | 7.6 | From the bend the sunlit road reads as sand, and the block ends line up. The cracks and centre stripe stand out on greyer asphalt, with gaps between the piles. |
| wet | 5.1 | 5.3 | 7.5 | 7.5 | There is brown sand up close but the wash breaks offshore. The contact line is straight. Wash meets the low edges. The near boulder still has a sharp ridge. |
| rocks | 5.2 | 5.1 | 7.5 | 7.5 | Six straight walls, a constant bevel and a flat lid. No wet foot. Distinct dark feet and a ragged white fringe. The granite remains faceted close up. |
| east | 6.5 | 6.7 | — | — | The trees frame the headland well. Pale road surface runs unbroken to the water. |
| return | 5.5 | 5.6 | — | 7.6 | Looking back along the wall shows the same shape over and over beside a straight pink strip. From behind the stones, new foam runs up to the narrow strip. The asphalt itself still has a straight edge. |
| bend | 7.6 | 7.9 | — | — | The grey road leads the eye around a wooded point. Stones on the outer bend look softer. |
| road | 7.6 | 7.7 | — | — | A broad cut edge to the lawn, but road, wires, runway and distant hills all read clearly. |
| out | 7.8 | 8 | — | — | Foliage, utility lines and the worn yellow stripe lead naturally to the turn. |
| southVerge | 6.5 | 6.6 | — | — | A bright hairline crosses the road at the end of the town asphalt. |
| lane | 6.3 | 6.4 | — | — | A second white slit across the lane, particularly visible between the kerbs. |
| houses | 7.6 | 7.5 | — | — | Repetitive shutters, convincing gables and overhead wires. A far street tree meets bare concrete. |
| field | 7.5 | 7.7 | — | — | Similar grass clumps at the touchline. The goal and field markings remain clear. |
| hill | 7.6 | 7.7 | — | — | Varied crowns, shadows and trunks. The flat garden wall ends abruptly. |
| country | 7.6 | 7.7 | — | — | The light picks out the understorey. The nearest bushes repeat. Denser and darker on computer. |
| woods | 6.5 | 6.4 | — | — | Looking into town, sky shows under the end of the left pavement. |
| steeple | 6.4 | 6.4 | — | — | The right pavement ends above the grass. The tall spire reads well down the hill. |
| far | 7.7 | 8.1 | — | — | Convincing distant folds. Individual treetops resolve abruptly in the middle distance. |
| bay | 8.2 | 8.4 | — | — | A ragged foam crest, a ferry and a convincing soft horizon behind the lantern. |
| islands | 7.6 | 7.7 | — | — | Long view between fishing boats. The hulls repeat but the broken reflections work. |
| sound | 8 | 8.1 | — | — | Different scales of waves and high cloud give depth to the channel. |
| headland | 7.1 | 7.3 | — | — | A wooded point and beacon beyond the harbour, spoiled by a block on the near left. |
| sun | 8 | 8.3 | — | — | The leaves and wisps of cloud catch the light without losing the lamp silhouette. |
| cloud | 7.7 | 7.8 | — | — | Convincing high streaks through the branches. Some leaf edges stair-step on phone. |
| pines | 7.6 | 7.8 | — | — | Pleasant light shaft between the trees. The right pair of shrubs repeat. |
| above | 5.6 | 5.4 | — | — | Extra check at 55 m up. The sea fades into the haze, then a dark square edge appears. |

The first computer load hit the 400 s timeout in `town_at`. For the computer pass I used `CHROME=/usr/bin/chromium REAL_PORT=5212 node tools/real/eastern-pass.mjs OUT CAMS.json` with the same cameras, sample page, people and film. It gives the page longer to open and renders scenery once after the windows load. The phone option uses the game's thrift setting. Incidental passers-by can differ between passes. For the post-fix comparisons I put the worst views first. The comparison order on PC was `front wet lawn cycles rocks door bikesSea left right shore return southVerge lane woods approach side east road steeple headland picnic out bend rear`, and on phone `front lawn wet rocks cycles door left right bikesSea shore above return lane southVerge woods steeple approach picnic east side headland road out bend rear`. A view marked in the table has been read. The full-frame counter includes other moving objects, nearby rooms and shadow passes. It varies with the route and warm-up. For geometry costs I counted the changed meshes directly.

<details><summary>Full-frame triangle counts (including transient draws)</summary>

| Camera | Phone before | Phone after | PC before | PC after |
| --- | ---: | ---: | ---: | ---: |
| front | 78755 | 259921 | 307819 | 299131 |
| lawn | 73082 | 71046 | 191090 | 271351 |
| door | 64828 | 123414 | 192900 | 270947 |
| left | 62050 | — | 159553 | 159837 |
| right | 89192 | — | 244589 | 331388 |
| cycles | 62958 | 117406 | 223268 | 150817 |
| picnic | 75371 | — | 283020 | — |
| side | 66061 | — | 243132 | — |
| rear | 95938 | — | 739719 | — |
| approach | 68461 | — | 266121 | — |
| bikesSea | 84460 | — | 257873 | 255339 |
| shore | 59159 | — | 192449 | 190081 |
| wet | 56589 | 96703 | 131425 | 179926 |
| rocks | 53098 | 92572 | 124429 | 171797 |
| east | 71107 | — | 218658 | — |
| return | 176163 | — | 523427 | 483809 |
| bend | 70936 | — | 245168 | — |
| road | 82056 | — | 273934 | — |
| out | 77560 | — | 280139 | — |
| southVerge | 80431 | — | 225410 | — |
| lane | 83629 | — | 249378 | — |
| houses | 83150 | — | 271475 | — |
| field | 84305 | — | 310823 | — |
| hill | 66352 | — | 230726 | — |
| country | 69543 | — | 246862 | — |
| woods | 89136 | — | 252724 | — |
| steeple | 91877 | — | 232672 | — |
| far | 87471 | — | 235041 | — |
| bay | 86982 | — | 159674 | — |
| islands | 50994 | — | 126400 | — |
| sound | 61810 | — | 155036 | — |
| headland | 57919 | — | 177372 | — |
| sun | 193486 | — | 425155 | — |
| cloud | 57869 | — | 238408 | — |
| pines | 72799 | — | 277659 | — |
| above | 54178 | — | 140831 | — |

</details>

## Cameras

Use the following JSON with `tools/real/town_at.mjs`, once with `--phone --size=640x360` and once with `--size=960x540`. Eyes at 1.65 m except the approach and two views from the air. Angles in degrees.

<details>
<summary>Positions, targets and fields of view</summary>

```json
{
  "front":[[128,1.65,-55],[137,2.4,-55],55],
  "lawn":[[131.3,1.65,-54.4],[134,0.45,-55],60],
  "door":[[134.9,1.65,-55.1],[137,1.28,-55],58],
  "left":[[134.6,1.65,-56.2],[136.6,1.05,-59],60],
  "right":[[134.8,1.65,-54.1],[136.4,1,-51.8],59],
  "cycles":[[132,1.65,-58.1],[134,0.96,-61.4],58],
  "picnic":[[130.7,1.65,-48.3],[134,0.8,-50.5],58],
  "side":[[137,1.65,-62.8],[147,1.9,-62],61],
  "rear":[[163,1.65,-59],[156,2.7,-55],60],
  "approach":[[131,1.8,-44],[137,2.1,-54.5],54],
  "bikesSea":[[135,1.65,-58.6],[134,0.96,-65],57],
  "shore":[[133,1.65,-64],[145,0.43,-73],52],
  "wet":[[136.5,1.65,-71.1],[140,0.02,-73.3],52],
  "rocks":[[145,1.65,-71],[147,0.15,-73.5],60],
  "east":[[152,1.65,-68.5],[193,1.45,-69],52],
  "return":[[172,1.65,-71],[151,0.48,-72.6],52],
  "bend":[[180.5,1.65,-70],[215,1,-68],53],
  "road":[[155,1.65,-42.9],[190,1,-40],52],
  "out":[[180,1.65,-39],[207,1,-39],55],
  "southVerge":[[178,1.65,-34.1],[207,2,-32],53],
  "lane":[[172,1.65,33.2],[218,2,38],53],
  "houses":[[179,1.65,43.6],[211,2.5,50],55],
  "field":[[163,1.65,66],[199,3,77],52],
  "hill":[[166,1.65,88],[240,9,180],48],
  "country":[[105,1.65,88],[122,5,170],50],
  "woods":[[8,1.65,93],[0,6,170],49],
  "steeple":[[-8,1.65,92],[-33,8,198],50],
  "far":[[140,30,49],[253,9,105],54],
  "bay":[[133,1.65,-70],[98,4,-144],53],
  "islands":[[48,1.65,-75],[62,1,-160],46],
  "sound":[[-34,1.65,-94],[25,4,-150],50],
  "headland":[[179,1.65,-71],[280,5,-125],46],
  "sun":[[131,1.65,-64],[99,16,-78],55],
  "cloud":[[168,1.65,-49],[189,29,-57],56],
  "pines":[[174,1.65,88],[157,13,157],54],
  "above":[[150,55,-38],[190,28,-170],54]
}
```

</details>
