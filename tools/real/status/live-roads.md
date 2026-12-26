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

## Geometry and handoff checks

Chromium with SwiftShader. The supplied drive.mjs seeds the other edition's save. A temporary copy outside the checkout uses english-world-progress-v1 and waits for the look's veil. The live server on 5312 disables hot reload and permits the linked node_modules so the bundled fonts load. No voice files required.

I sampled trafficPose every 20 cm in both directions on all three through streets. I tested both wheel tracks against onRoad and the indexed far asphalt triangles on both detail levels. After the changes I found no wheel off road, ground above a lane, or height jump over 25 mm except the three designed speed humps. Mesh interpolation still differs from the wheel calculation by about 2 cm in parts of distant Harbor Road. On both detail levels I built the real country geometry and plants and checked the hidden ranges. They removed the gate (488 triangles on phone, 616 on computer) and no unrelated geometry in those batches.

After a refusal the taxi formerly continued straight, drifting over 3.5 m from the through lane on every east/west road. It now joins that lane, or follows Center south's painted line. The first town frame after taking the lift also stops staging a departure for a second taxi when the returned one is already there. I exercised LiftFilm with simulated mode states for each exit, checked 130 m of travel in 10 cm steps, and verified the taxi leaves after a refusal and the staged one is absent after an accepted return.

RoadView kept the game's original rig on the briefing even though the last town picture came from the cinematic chase. The look now carries the actual framing relative to the car across the crest and eases onto the road's lens during the first 0.8 s of play. During play the board overlay sees that same projection. It also brings the town's sun into local coordinates, then follows the desert's afternoon, and starts a fresh suspension state on repeat visits. I compared eight projected car corners in all seven frames at three heading offsets (0 and ±0.25 rad) in 720×405 and 320×640, checked the end of the ease and transformed the starting sun back to the town. The largest initial error was below 0.001 px and the sun agreed to floating-point precision. This is a transform test, separate from checking rendered frames.

## Road and traffic checks

- I exercised the real Motion and RoadEntry with a ready track stand-in. For every exit the car accelerated to the crest. In a separate attempt it stopped 8.25 m into the approach, reversed back into town and released the strip. A pedestrian crossing outward could trigger the lift and one heading back in could not.
- I inspected full-size top-down diagnostics every two seconds plus the crest and return on all seven routes. I drew them from the town triangles after openWest and openFar, buildExits and roadShape, using portrait for Main west and both Harbor exits and landscape for the other four. They use the designated return positions, following trafficPose round the hotel after the first frame. These diagrams measure pavement coverage. They do not show what the player sees through the chase camera.
- I sampled the four offsets ±1.1 and ±2.7 m every 5 cm to the crest and 8 m beyond. The far mesh adds 4 mm per successive street. The approaches now compensate at the town seam, including a square start to Oak west. On both detail levels I found no missing asphalt and no wheel discrepancy over 19 mm through any of the seven crests. At z = 130.75, about five metres past the playable crest on Center, a cross street sits 44 mm above the road. It can affect a departing background taxi.
- With a standing pedestrian I exercised Ambient.updateCar at 49 positions from x = −114 to −90 on each of the six lanes, with other traffic removed. All 294 cars braked and resumed after the pedestrian moved away. Closest centre distance on Harbor was 3.05 m.
- The game's default Harbor west return (−106.8, −40) faces due east across the bend. The left rear test wheel (−108.14, −40.85) lies on the pavement. The straight returns put the driver on the outbound side facing inward. These are ROAD_EDGES.return in src/content/road.ts, outside this order. The parking check can choose another position when occupied. I did not move the visual car away from its collision body.

## Test results

The requested tests/real- run had 39 passes and five timeouts. Both the rooms and harbour files passed on a longer timeout (7/7). All three real-town-in-parts cases set their own 60 s limit. The additional road-exits, traffic, road and road-feel run passed 121/122. Streaming and releasing road geometry timed out at 180 s. The streaming test passed on its own with a 420 s timeout. No assertion failure was reported.

Both npx tsc --noEmit -p . and VITE_WORLD_STYLES=1 npx vite build exited 0 during the hunt. The final change to the sign posts and trees came after the build. I checked the new turnouts on both tiers and repeated the full type check on b892dad7. It passed with no diagnostics.

## Signs, controls and remaining visual checks

I compared Slate Cove's stone vertices with the two Harbor west posts, inset the posts and moved the board 40 cm toward the roadway. At Oak west a maple was only 13 cm from the plane of the board and within its width. Two oaks stood directly in front of and behind Main west's sign. Both approaches now have room to see the lettering. I built the real turnouts on both tiers with planting data, verified the sign normals and UVs, checked the cleared areas and read both faces at full size from Chromium's canvas output. The boards stand 8.55–13.55 m past the triggers, ahead of the playable crests.

For each exit I exercised Rides.board with the first kerb car's model and position, moved it to the approach, stopped in the strip and checked that a dismount there had no legal landing. Using the game's steering and one reversal I turned 3.10 radians, drove back in and got a valid Rides.leave result. The host had empty colliders and no other vehicles. I skipped the boarding animation. These are control tests, so they cannot rule out a collision in the full town.

**Incomplete visual pass.** I inspected the actual cinematic town_at pictures looking west down Main and Harbor, the diagnostic runs and the signs. The desktop game was still starting after 17 minutes. On the phone shape the game reached the built town but did not clear shader preparation after more than 28 minutes. I did not obtain the seven complete in-game picture sequences or play through a taxi trip. Check for a black frame, car or lighting jump, sign readability at speed, walking back and triangle totals in the live game on a GPU. The hotel return and the three timed-out town tests remain open.
