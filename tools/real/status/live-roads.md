no new light

# Driving out and back · live-roads

Started at `mh/live` 818e6b94 in `/workspace/look`. Only the cinematic renderer changes. The town's fixed meshes and the game's controls, entry and return points stay as they were.

## What I found

- From (−106, 3, −9.5) looking west down Main Street the first picture showed the old pasture gate, its stone wall, trees and undergrowth across the road. They are loose scenery from `maple/s5-hills.ts` and `maple/s5-borders.ts`. The latter plants **after** the usual road exclusions. The live game clears the pasture's own draw ranges and the plant roots when putting in its taxi turnouts. The plain sample page only calls `buildExits`. For the full scene use the game or also add `turnouts(S.stage)` to the sample.
- Harbor Road at the hotel matches the live traffic curve. At exactly x = −94 both strict tests in `town/ground.ts:onRoad` exclude the asphalt and report a sidewalk 13.2 cm too high. East of the park, `groundY` returns the beach under Harbor Road. The car now uses street height at both places and makes tire marks instead of kicking up sand there. No baked geometry change needed.
- The van on Oak east and two parked scenery cars on Center south stood between the learner and the crest. Removed them, plus a farther parked car in Oak traffic. Filled the gap in Oak west's yellow dashes and the long breaks in the other two western lines. The green boards read Desert Road outbound and Maple Harbor inbound.
- Beyond Slate Cove, eastbound wheels left the painted road at x ≈ −262 to −244. The far road now follows the incoming lane farther before turning. The dune height formerly jumped at the inland cutoff. The road and wheels meet at the edge of the meadow.

## Reading of the order

The named town limits are landmarks. I use the seven actual ROAD_EDGES for entry and the crest 32 m farther on. A parked car can drive straight onto the strip. Desert Road itself is a forward word game. I count leaving that mode through its normal exit as the return, with stopping, turning around and getting out tested separately where allowed. The walking offer is the taxi that can enter Desert Road, distinct from the in-town taxi lesson. The fifty-minute user deadline overrides the general brief.

## Checks in progress

Chromium with SwiftShader. The supplied drive.mjs seeds the other edition's save. A temporary copy outside the checkout uses english-world-progress-v1 and waits for the look's veil. The live server on 5312 disables hot reload and permits the linked node_modules so the bundled fonts load. No voice files required.

I sampled trafficPose every 20 cm in both directions on all three through streets. I tested both wheel tracks against onRoad and the indexed far asphalt triangles on both detail levels. After the changes I found no wheel off road, ground above a lane, or height jump over 25 mm except the three designed speed humps. Mesh interpolation still differs from the wheel calculation by about 2 cm in parts of distant Harbor Road. On both detail levels I built the real country geometry and plants and checked the hidden ranges. They removed the gate (488 triangles on phone, 616 on computer) and no unrelated geometry in those batches.

The declining taxi formerly continued straight, drifting over 3.5 m from the through lane on every east/west road. It now joins that lane, or follows Center south's painted line. The first town frame after taking the lift also stops staging a departure for a second taxi when the returned one is already there. I exercised LiftFilm with simulated mode states for each exit, checked 130 m of travel in 10 cm steps, and verified the taxi leaves after a refusal and the staged one is absent after an accepted return.

RoadView kept the game's original rig on the briefing even though the last town picture came from the cinematic chase. The look now carries the actual framing relative to the car across the crest and eases onto the road's lens during the first 0.8 s of play. During play the board overlay sees that same projection. It also brings the town's sun into local coordinates, then follows the desert's afternoon, and starts a fresh suspension state on repeat visits. I compared eight projected car corners in all seven frames at three heading offsets (0 and ±0.25 rad) in 720×405 and 320×640, checked the end of the ease and transformed the starting sun back to the town. The largest initial error was below 0.001 px and the sun agreed to floating-point precision. This is a transform test, separate from checking rendered frames.
