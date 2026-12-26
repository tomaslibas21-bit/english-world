no new light

# Maple Harbor performance · weight-en

Round two, starting at `edb71bce7` on `origin/realistic-sample`. I tested Maple Harbor only and stopped at the early cutoff. I took an hour to mean an hour on the game clock, with sampled drawings on this CPU-only machine. The sample server needs `REAL_EDITION=en`, the game `VITE_EDITION=en VITE_WORLD_STYLES=1`. I measured in Chromium. No physical phone or laptop was available.

## Repairs

### The first picture inside a room still had to upload its contents

Sunny Cup's first indoor frame took 5,016 ms in the game script, the worst first room frame on the initial route. Four texture transfers alone took 187, 130, 114 and 215 ms. The shaders were requested, but the existing one-object-at-a-time upload path only ran when the arrival flight was playing. In `src/game/real/rooms/inside.ts` I also use that path on foot in the English phone game. It runs after both shader warmups in the existing picture queue, with the same cancellation check and viewport restoration.

I compared the first barista picture in two fresh loads of the English activities page at 430 × 932. `REAL_PORT=5212 node tools/real/maple/first_cup.mjs /tmp/cup` reproduces the switch. Identical JPEG bytes and 263 draws including the fixed shadow both times. On the first draw `bufferData` fell 535 → 429, `texSubImage2D` 28 → 14, program log reads 64 → 16, uniform lookups 3,035 → 587. Links were 4 → 5. The slowest texture update fell 893 → 57 ms. TypeScript clean.

There is a cost. Preparation on SwiftShader took 62.6 → 72.5 s, and the first rendered frame 47.2 → 19.3 s (including readback). The initial 85 s test timeout was too short on one run. I extended it and repeated the same camera. Load on the machine differed, so use the call counts for comparison. More objects are uploaded in advance, including ones initially outside the frame. Through that first picture total buffer transfers rose 1,089 → 1,630 and texture updates 44 → 130. The change spreads work while approaching a room. It does not get everything below 50 ms. Log reads are development checks already switched off by `early.ts` in production. Please check door approaches and memory on a real low-end phone.

### The distant woods cost up to 28 drawings in one material

`src/game/real/far/shapes.ts` split Maple Harbor's phone woods into 141 meshes. A sphere around a square of trees extends well outside it, and each patch got its own turn even behind a whole house. The phone game now sends the same squares through the existing desktop batching and visibility path, keeping the 130 m divisions. This is gated to the English game. Computer and baking paths are unchanged.

`EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/woods.mjs` compares the two actual `countryShapes` outputs. Same triangles in the same order with every position, normal and crown value equal. Across the 24 upright phone views, 40,471 triangles in 411 draws became 19,161 in 19 submissions, or 97 individual GL calls on the fallback without multi-draw. No view gained triangles. TypeScript clean.

### The walker tested houses far beyond the line of sight

In the first 18,000 game ticks the top cinematic function by own time was `meets` in `src/game/real/squares.ts` (2,075 ms in 1,080 sampled pictures). For every visible square it started a ray intersection even for houses entirely to one side. I reject them first using the ground bounds of the ray to the box centre, including the original parallel-ray epsilon. The eight corner tests are unchanged.

On the same 26 closed house volumes and 120,000 boxes, alternating the old and new implementations seven times, median process CPU fell from 66.1 to 51.0 ms in the initial comparison and 67.2 to 61.2 ms in a loaded rerun. These are batch figures. The visibility bits agreed for all 120,000 (49,808 hidden) plus 89,856 tests on and near walls. `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/walls.mjs` also agrees with independent Three.js ray intersections from all 24 cameras. Shared cinematic maths only. TypeScript clean.

### The Atlantic followed the learner inland

The English town sheet drew all 13,232 phone triangles even at the bank facing inland. The wet bands on 31 pier piles (558 more triangles) also had culling switched off. In `src/editions/en/game/real/town/water.ts` I skip the draw if the eye and all four far corners are inland of −68 m. The nearest row is at −69 m and the shader can shift it only farther out. After drawing I restore the range for the swimming mesh. In `town/standing.ts` the fixed strips use Three's normal instance bounds again. The moving gulls and boats have different rules and still move.

`EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/sea_views.mjs` checks the actual meshes at the 24 cameras of `town_shots.mjs`. For every skipped view it checks all eight corners independently and the restored index range. Phone 430 × 932 skips 11 sea and 21 piling draws, saving 157,270 triangles across 24 pictures. Computer 1280 × 720 skips 1 and 19 respectively, saving 71,898. No changes to the light, shader, resolution or the waves.

### Automatic graphics could get stuck on Light

On a laptop that had just tried Full automatically, selecting Middle and returning to Automatic left the old trial running. After ten seconds at 30 fps it mistook Middle for a failed trial and capped the rest of the session at Light, even after 40 seconds at 60 fps. Two shorter periods of load separated by a hidden tab could also cause a premature drop. I reproduced both with the Iris Xe clock in `tools/real/check_pace.mts`. Both ended at step 2 instead of 3.

In the shared cinematic controller `src/game/real/pace.ts`, a choice now cancels the previous trial, a step clears its partial second and hidden frames break the streak. Both simulations now end at Middle, including recovery 16 s after stepping down. Run `node --import tsx tools/real/check_pace.mts` for the assertions. No rendering settings or shaders changed at any given step.

## Other checks

- A sustained 35 fps gave Middle → Light at 10 s including the startup grace. At 60 fps it climbed back. A genuine failed attempt at Full settled at Middle. A minute in a talk at 20 fps left the step alone. The computer's Graphics row in `real/ui/steps.ts` reports the current name and lets the learner choose. The three internal Light scales have one label.
- On phones `cinematic.ts` leaves the ratio to `Game.adaptResolution` except for the texture-size cap. It can drop by 0.25 per two seconds averaging over 22 ms to a floor of 1, and recover after six seconds below 17 ms, up to 1.75 on High. No automatic step label there.

## Phone baseline

The ten busiest of 24 `heavy_places.mjs` street cameras at the starting commit, ranked by colour draws. The tool uses a 64 × 139 target, phone detail, townspeople, no learner, and counts material submissions after empty ranges are skipped. The shade column covers the second picture at each spot. The occasional complete shadow refresh is separate. This reduced-height sample alone cannot confirm the brief's 1,081 at the harbour.

| Camera | Triangles | Draws | Shade triangles | Shade draws |
| --- | ---: | ---: | ---: | ---: |
| Avenue east | 119,099 | 239 | 3,667 | 3 |
| Square | 201,394 | 213 | 33,855 | 20 |
| Bandstand | 161,045 | 180 | 33,916 | 17 |
| South | 90,406 | 171 | 908 | 1 |
| Avenue centre | 83,480 | 154 | 8,126 | 6 |
| Park | 79,902 | 154 | 0 | 0 |
| Market | 91,646 | 153 | 961 | 1 |
| Taxi | 172,430 | 151 | 26,546 | 10 |
| Gas station | 85,749 | 147 | 974 | 1 |
| Sea | 115,888 | 146 | 3,040 | 4 |

Across all 24 the far woods average 17.1 draws in the same material, street markings 13.2 in two layers. Distant walkers (6,464 triangles) and cars (5,310) already have one draw each. Their instances cover the whole outskirts even when the learner sees only a few.

`tools/real/heavy.sh npx tsc --noEmit -p .` passed with no diagnostics after both repairs.

## In the game

430 × 932 touch viewport, English Vite game, cinematic phone tier with learner and traffic. I moved the learner to the 24 street positions plus the pier and three wharf views, turned to the given heading and counted the fifth picture there. The east and west wharf views start at (−16, −67.5) and (15, −67.5) looking along the water. These numbers include the ocean fix and precede the woods change. I counted increments of Three's render counters around each direct draw, separating perspective and shadow cameras. The JS and driver boundaries differ when the browser lacks multi-draw. I suppressed rasterization for this long run as in `weigh.mjs`.

| View | Colour triangles | Draws | Shade triangles | Shade draws |
| --- | ---: | ---: | ---: | ---: |
| Avenue east | 164,028 | 299 | 16,781 | 6 |
| Wharf east | 273,670 | 269 | 27,371 | 13 |
| Wharf west | 257,307 | 214 | 20,320 | 10 |
| Square | 199,263 | 197 | 30,692 | 15 |
| Bandstand | 195,153 | 197 | 31,260 | 16 |
| Wharf inland | 203,724 | 191 | 24,553 | 10 |
| South | 113,966 | 185 | 17,657 | 7 |
| Avenue centre | 124,006 | 183 | 17,003 | 7 |
| Market | 133,420 | 183 | 17,083 | 7 |
| Taxi | 157,828 | 167 | 17,772 | 7 |

On arrival at the east wharf, colour was 265,993 / 258 and shadows 87,773 / 81. Of 307 colour requests and 117 shadow requests only 258 and 81 reached Three's draw counters. Empty ranges are common. The bank's first 88 shade draws became 9 once settled. A full moving sun update must be counted separately from a stationary picture.

## Same picture at full phone size

`REAL_PORT=5212 node tools/real/maple/weight_views.mjs /tmp/weight` restores the separate woods, old ocean range and uncullable wet bands for the control. Each pair renders the same frozen scene twice, without advancing the simulation or refreshing the shadow. The comparison follows the JS visibility change, which was checked independently above. The four 430 × 932 PNG pairs were **byte-identical**. I checked them at full size and inspected the windows, horizon, branches and distant buildings in crops. Pictures stay out of git.

| Frozen view | Before triangles / draws | After triangles / draws |
| --- | ---: | ---: |
| Bank | 101,779 / 148 | 85,177 / 121 |
| Beach facing the pier | 140,688 / 123 | 140,688 / 123 |
| Avenue east | 183,276 / 265 | 181,897 / 238 |
| Clinic | 144,603 / 142 | 128,314 / 116 |

With multi-draw disabled, I then counted actual GL calls, including the individual ranges inside a single Three draw, without rasterization. These are colour-only repeats of the 24 standard views and the two wharf headings, with townspeople and no learner. No view gained triangles. Together they saved **178,974 triangles, 473 Three draws and 382 fallback GL calls**. The ten highest initial GL counts follow.

| View | Triangles before → after | GL calls before → after |
| --- | ---: | ---: |
| Avenue east | 183,276 → 181,897 | 501 → 480 |
| Wharf east | 176,479 → 176,297 | 385 → 367 |
| South | 128,114 → 113,822 | 342 → 320 |
| Square | 243,207 → 242,649 | 328 → 324 |
| Wharf west | 158,398 → 158,186 | 302 → 284 |
| Avenue centre | 113,972 → 112,247 | 279 → 259 |
| Market | 123,354 → 108,989 | 262 → 241 |
| Bandstand | 176,211 → 176,211 | 253 → 253 |
| Park | 146,175 → 145,411 | 232 → 221 |
| Taxi | 226,453 → 211,757 | 222 → 204 |

Wharf east still sends 26 ranges of steel, 20 granite, 20 distant road and 18 land on the fallback. Some belong to different draws for shadows or distance. Joining them unconditionally would bring hidden triangles back. All sampled colour counts are under 700. I couldn't reproduce 1,081 with these exact views and can't generalize to a different camera, sun update or device.

## Walking

`GAME_PORT=5312 node tools/real/maple/walking.mjs` repeats the test on the English game server. The helper is the cleaned-up version of the capture script. The run started before the two visibility changes to woods and houses. Fixed 1/60 s simulation, W down on six stretches of street, reset every 20 s, including time pushing at obstacles. The picture code has its own wall clock with a 50 ms cap. I kept game ticks running between samples. First minute one picture in ten, through minute 20 one in twenty, then one in sixty. Profiled with Chromium at 500 µs, grouped the self time of samples under `profileFrame` by source and function. These timings include CPU contention, shader and GL waits and the game tick in a drawn frame. They cannot predict handset fps.

The last complete profile at handover covered **37 of the requested 60 simulated minutes**, 133,200 ticks, 4,800 drawings and about 6,346 m moved. Samples in those frames covered 361,689 ms. GC over the entire trace took 30,501 ms of the 1,227,043 ms trace span. Here are the ten most expensive functions in the cinematic sources, excluding Three.js and browser code. Allocations are from reading the paths. GC is measured for the whole trace, so I cannot assign it to individual functions.

| Function in `real/` | Self ms per sampled picture | Temporary work |
| --- | ---: | --- |
| `squares.ts` meets | 1.472 | Scalar slab intersections, no array |
| `squares.ts` choose | 1.369 | Reuses planes, indices and flags. Fills visibility bits when the eye moves |
| `folk.ts` update | 0.803 | Foot contacts and callbacks. Tests distance even for people behind the eye |
| `green/herd.ts` update | 0.739 | Local put function per kind. Checks every plant, reuses instance buffers |
| `cinematic.ts` draw | 0.507 | Player and call state, short arrays passed to updates |
| `hero-move.ts` update | 0.458 | Pose and gait helpers, short foot lists |
| `squares.ts` behind | 0.451 | Reads existing house boxes, no new vectors |
| `hero.ts` update | 0.283 | Fresh list of face and hair influences, optional wind input |
| `drive/index.ts` begin | 0.255 | Car boxes, filtered lists for walkers and drivers |
| `sound/desk.ts` loop | 0.254 | Short array for a silent loop, result object for an active one. Reuses the source while playing |

A candidate for every third picture is the **search** for the next distant person to load, or how far an offscreen tree lies from the next detail threshold. Keep visibility, near people, traffic hazards, plant fades and the feet current. A camera cut or fast turn needs the full check immediately. I left these schedules alone. `cinematic.ts` returns from the indoor or game path before the town update. Outdoors, door hints run every 20 pictures, cleanup every two seconds. A room can be building before its door is reached, and `Inside.tidy` keeps the last nearby one up to 24 m. Far traffic and people share a mesh each and the plant list is still scanned behind the camera. The earlier listener fix in `shaders/warm.ts` still detaches the learner on removal.

## First sight

Times below are ms on this four-core software renderer with two browsers busy, in a development build. I timed individual game frames and wrapped WebGL calls. I excluded batch times for loops of scripted movement. Both long tests had loaded the old entry code. Names use room IDs. A dash means no individual call over 50 ms for that category. Texture columns show the maximum `texSubImage2D` during the first indoor sequence, then during preparation behind the door. Query is the maximum `getProgramParameter` across those stages. Frame is the whole first game frame after switching zone. Repeat is the next visit, with a different browser baseline for the first 21 as explained below. The library could be prepared but the game stayed outside, so neither street frame counts as a library measurement.

| Room | Frame | Texture in room | Texture preparing | Query | Repeat |
| --- | ---: | ---: | ---: | ---: | ---: |
| sunny-cup | 5016 | 215 | 266 | — | 878 |
| salon | 3970 | 667 | 143 | 944 | 450 |
| hotel | 2479 | 176 | 153 | — | 996 |
| station | 1842 | 70 | 839 | 56 | 874 |
| visitor-center | 1499 | 103 | 660 | 568 | 104 |
| clinic | 1484 | 170 | 146 | 280 | 245 |
| airport | 1312 | 290 | 343 | — | 355 |
| police | 1258 | 91 | 340 | 166 | 241 |
| market | 1138 | 169 | 189 | — | 323 |
| post-office | 1107 | 106 | 227 | 103 | 1498 |
| trattoria | 1103 | 112 | 116 | — | 863 |
| threads | 1102 | 222 | 139 | 53 | 658 |
| pharmacy | 1065 | 85 | 378 | 305 | 1645 |
| the-pier | 606 | — | — | — | 508 |
| bank | 472 | — | 93 | 57 | 355 |
| car-rental | 437 | — | 53 | 304 | 1073 |
| apartments | 359 | — | 847 | — | 635 |
| dans-house | 334 | — | 324 | 110 | 331 |
| gym | 312 | — | 1454 | 58 | 196 |
| pool-hall | 277 | — | 597 | — | 86 |
| museum | 241 | — | 283 | — | 248 |
| sproutly | 236 | — | 348 | — | 312 |
| town-hall | 230 | — | — | 276 | 297 |
| office | 229 | — | 591 | — | 251 |
| gas-station | 169 | — | 441 | 148 | 84 |
| library | — | — | 110 | 105 | — |

**Outdoor first frames above 50 ms** in route order, rounded to the nearest ms. Airport 479, taxi 635, gas 232, avenue east 157, bank 207, avenue centre 151, cafe 297, pharmacy 214, square 1,180, bandstand 231, museum 300, market 471, hotel 64, police 163, park 188, beach 295, sea 137, lighthouse 93, south 126, station 120, Sophie 150, Las Palmas 157, side street 162, clinic 304, wharf east 1,314, wharf west 487, wharf inland 182, pier 309. The frame includes scene work and fresh shadows. Individual texture stalls on the street were at the square (88), bandstand (52), park (138 and 82), clinic (91), and while facing west along the wharf (1,200). An asynchronous upload can complete after the camera moves.

Before the learner could move the largest texture call was 1,094 ms. Buffer transfers at startup took 55, 130 and 197 ms and one during a talk at Dan's house took 64 ms. In the first café preparation CPU profile, 4.89 s accumulated in development program-log reads, 2.13 s in GC, 436 ms in `Kit.grid` and 432 ms in `Block.fill`. The latter two are totals over many operations. I did not identify a single half-second geometry constructor. The market accumulated 2.09 s in canvas text measurement with the development font problem. I left lettering alone.

The busiest indoor frame in the live route including shade was Sunny Cup with 293,821 colour triangles / 100 draws plus 185,745 / 47 for shade. After settling there were 16,855 shade triangles / 6 draws. The standalone barista page's first picture reports 629,272 including its initial shadow work, over the nominal phone budget in that combined counter even before the change. Its next picture reports 466,610. I did not cut any shapes.

## Play test

The route opens the 26 rooms via `cinematic.prepare`, enters and leaves through the game's zone calls, tests four directions on the first pass, and visits each again. It checks the conversation store on entry and after close. The timer advances by 50 ms per game tick. The first session completed 21 returns and 105 talks in 1,160 simulated seconds. An extra counter I added then read a null scene in a shadow pass and ended that harness. Its existing snapshots are intact. I continued in the walking browser with the counter fixed and a new baseline. I paused its walking profile during this separate play run. I collect garbage before sampling Three counters, V8 heap, external backing stores, DOM counters and weak references to Web Audio sources. This run measures the original entry path. The diagnostics setting matches the shipped game from the first house visit (`dans-house`) on, with non-indexed rasterization suppressed there too. Development font requests from the linked dependencies were blocked by Vite's serving list, so lettering time is not a shipping estimate.

`GAME_PORT=5312 node tools/real/maple/revisit.mjs` is a compact rerun of the door and talk loop. It checks which zone was actually entered. The capture also sampled GL calls, profiled room builds and exercised the activities separately. I syntax-checked the cleaned-up scripts. I ran the instrumented versions for the long tests.

### Memory after play

Session B completed the five remaining door attempts, the second pass of all 26 and 13 further visits from Sunny Cup through Dan’s house. It reached 200 verified conversation starts and closes in that session alone and finished outside after 3,648 seconds of simulation. Both library attempts stayed outside. The two passes cover 25 enterable rooms across A and B. Compare within each session because B started in a town already warm from walking.

| Snapshot | Game seconds | Talks | Geometries | Textures | Programs | Heap MiB | Backing stores MiB | Listeners | Sound sources alive / created |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| A start | 0 | 0 | 730 | 165 | 156 | 397 | 409 | 438 | 5 / 34 |
| A after streets | 9 | 0 | 1137 | 309 | 234 | 417 | 449 | 423 | 17 / 120 |
| A after car rental | 1160 | 105 | 1231 | 450 | 264 | 511 | 417 | 419 | 13 / 1,215 |
| B warm start | 0 | 0 | 1151 | 357 | 245 | 448 | 479 | 420 | 8 / 8 |
| B after second pass | 2414 | 95 | 1235 | 469 | 262 | 511 | 420 | 436 | 16 / 580 |
| B finish | 3648 | 200 | 1215 | 486 | 250 | 526 | 433 | 436 | 17 / 1,045 |

B gained 78 MiB of V8 heap and 129 textures against its warm start. Over the final 13 visits and 105 additional talks the heap gained 15 MiB and textures rose by 17. Listeners held at 436, geometries fell by 20 and programs fell by 12. No sampled B frame reported context loss. The audio probe counts sources created since instrumentation began and misses any already playing at the warm start.

After collection, weak references still resolved for 6 of 77 tracked scenes, 310 of 3,200 geometries and 213 of 2,538 materials. Shadow and shared objects can be counted at the first room that draws them. The most common surviving name was `person-folk2` (132). `folk.ts` keeps packs, prints and geometry promises in module maps. `Inside.tidy` can retain a nearby room and `Inside.drop` releases its scene and watchers. These figures leave the extra heap and textures worth checking on a device. They do not establish an unbounded leak or assign the growth to a particular room.

### Activities

Barista and billiards reached their indoor stages, as did gym. The photo walk started. I entered the road from Oak Avenue on foot and reached the offer. For the sea, the first shortcut left the mode inactive. Boarding the actual `pier` boat and taking it to z = −143.9 at speed 3 reached `sea` / `drive`. I checked entry and exit, not complete scores or all possible endings.

The game registered seven modes at startup. The karaoke menu needs the unavailable music flag. I tested the silent karaoke scene through `real-games.html?game=karaoke&tier=phone` (pick, sing, clap, end). Its 175 geometries, 133 textures and 73 programs fell to 38, 52 and 24 on leaving and disposing the room. The arcade cabinet was absent from the English registry, but its sample ran. The library needs a configured book source (`src/content/library.ts`). I prepared it twice and checked the separate reading scene twice, including two chairs. On disposal 83 / 79 / 48 fell to 34 / 32 / 24. No taxi, surf, pool or lotería mode appeared in this English build. I did not switch editions to test those. Missing recordings were excluded.
