no new light

# Puerto Colibrí · weight-es · round 2

Base `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes and Spanish game in the assignment. The hour tests use scripted time. This machine has software graphics, so browser timings describe this machine, not an iPhone or a laptop. I count the main picture separately from the sun and personal shadow passes.

## Longest measured build stop, entering the market

A learner approaching Doña Licha's counter could get no response through the build of six whole piles. Step 22 of `market` took 4,263 ms. The caller in `turns.ts` can only check the time budget and cancellation between generator steps. `rooms/cosecha.ts` and `rooms/market.ts` now offer breaks in the separation passes, between fruit, while detailing the skins and between the nearby crates. The original transforms are restored before each break.

- `VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/fruit_times.mjs /tmp/fruit.png` on both versions. Isolating the six calls, the original 2,577 ms of synchronous placement (longest individual crate 612 ms) now has 396 measured steps with a maximum of 139 ms. Detail went from six calls to 356 steps. The two overhead depth pictures compared byte equal. All 588 pieces matched including colours and UVs.
- `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/room_times.mts market` gave identical SHA-256 `99670e4e0503d784a55e2c3633eb1845a7c2b405c85d3dd9e4804d3d8b69616f` across the whole room, 275,649 vertices and 309,865 triangles. The worst step moved to 444 (3,247 ms here). Build totals were 18.4 s and 30.5 s on this machine. This repair allows input and painting during the original stop. It doesn't establish a shorter total load or a 50 ms upper bound.

## Automatic quality after a pause

On a computer a slow stretch before hiding the tab counted towards the next drop. Four slow seconds, a second hidden with frames still arriving, then 1.25 s at 20 fps took the learner from Middle to Light. In the other direction, eleven fast seconds before a ten-second talk counted towards recovery. Only about a second of fast play after the quiet period put a busy machine back on Middle.

`src/game/real/pace.ts` now discards both runs and the unfinished second on an interruption. Choosing a step starts a fresh measurement too. No step, resolution, drawing or threshold changed. `npx tsx tools/real/check_pace.mts` failed both cases before and passes both now. The two interrupted traces stay at steps 3 and 2. A continuous slowdown still drops a step after five full samples and continuous recovery below the starting estimate still raises it after twelve. A short busy spell alone does nothing. Manual Full holds. A failed trial within three minutes still caps further automatic retries in that session.

The current computer step appears in Graphics when Settings opens (`ui/steps.ts`). There is no popup. On phones `cinematic.ts` has no Pace instance. Below the texture limit it hands pixel ratio back to `Game.adaptResolution` (two-second averages, quarter steps down to 1, three easy samples to go back up, up to 1.75 on High). That automatic pixel ratio is not shown. I left these controls and the first round's startup safeguards alone.

## Inland streets paid for the whole offshore fleet

The first sail moved the rest in its draw callback, so simply turning culling on could have frozen the other vessels. In `src/game/real/town/shore.ts` I move the fleet once per time change before Three tests the camera. All hulls, sails and the wake now use their ordinary bounds. The single buoy batch has another 14 cm for the full travel in the waves. Nothing changed in the shapes, light, route or speed.

`VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_offing.mjs /tmp/sea.png` samples the 24 standard views at ten times, including both sides of ferry reversals and after an hour. On the phone, **1,920 drawings and 1,166,400 triangles became 162 and 168,958**, summed over 240 views. 170 views needed none. At laptop aspect, 384 drawings and 303,038 triangles remained, 130 empty views. Twice looking out from shore, the projected silhouettes with the wake compared byte for byte equal before and after. All boat matrices and buoy instances matched throughout both runs (SHA-256 `f695d626fa6117f64b749f3a187846539b53e640535fbb7cc02fc6ac072468da`). These are isolated projections of the real geometry, without water or scenery.

## Opening the café and restaurant

The gap placement for the leaves shading the three café windows did 391,001, 424,082 and 404,171 distance tests. Some batches took 95 ms here even before cutting the sheet. In `src/game/real/rooms/boughs.ts` I kept the order of the holes, the random stream and the exact distance test. A grid with a cell just larger than two maximum radii plus clearance limits the search to nine squares. There are now 20,081, 21,538 and 23,606 tests (95% fewer overall). The larger gaps at the restaurant went from 90,265 to 32,808. This applies to every room using leaves.

`VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/window_times.mjs /tmp/after` against the same run on the base. All four before/after 640 × 420 pictures of the masks compared byte for byte equal. All ordered polygon coordinates hashed equal too (765, 815, 769, 245 gaps). The masks show the apertures before triangulation. Measured totals for the three café masks combined were 825 ms before and 318 ms after, but the slowest new slice still took 143 ms with this machine under load. The work counts are more reliable.

## Walking past closed houses

`src/game/real/squares.ts` was clipping lines against every house even when neither end could reach that far. The new cheap rejection compares the rectangle between eye and target centre against the house in plan, allowing for the parallel-line epsilon in `meets`. The same eight corners must still be hidden by one house. This applies to people, vegetation and material squares. It doesn't skip any frames.

`VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_squares.mts 3600 /tmp/plan.png` on both versions. One numerical hour, 60 Hz, 25 boxes each frame. Only 13.4% of sampled pairs overlap in plan. Exactly 2,928,100 of 5,400,000 boxes hidden, identical bit sequence (SHA-256 `057c2f6fab0f280c4614d45c1888ea9ae5e81ca187ceb015ae0b45c06723e74f`). The 640 × 400 pictures of visibility from the avenue are byte identical. These are diagnostic plans, with grey houses and dark hidden ground.

Separate full walks took 15.7 and 20.9 s here. To control for changing machine load I alternated the order of the two implementations in **one process**, eight pairs of the same 80,000 seeded boxes near walkers on the avenue. All 16 passes hid 34,243 boxes. Median time fell from 408.5 to 242.5 ms, faster in every pair. These are timings of this test alone.

## First approach to each door

I timed each individual generator step of the real phone builders in Node. Columns show the single worst uninterrupted step in ms in each phase. A dash means no separate detail step. The first column is the biggest risk for a walker who approaches the door while the room is being made. These are elapsed times on the shared machine, including scheduling and garbage collection. They exclude shader compilation, textures and people. The untimed hash covers mesh names, all exported vertex buffers and indices in order.

| Room | Build | Light layout | Detail | Mesh buffers |
| --- | ---: | ---: | ---: | ---: |
| market | 4263 | 507 | 497 | 439 |
| gas-station | 4103 | 1186 | 1199 | 944 |
| post-office | 4018 | 303 | 228 | 511 |
| hotel | 3637 | 128 | 121 | 122 |
| sproutly | 3310 | 882 | 591 | 678 |
| clinic | 2940 | 261 | 680 | 317 |
| sunny-cup | 2678 | 420 | 288 | 538 |
| threads | 2407 | 230 | 1417 | 491 |
| salon | 2165 | 74 | – | 174 |
| trattoria | 1994 | 505 | 346 | 178 |
| police | 1874 | 13 | – | 256 |
| car-rental | 1781 | 193 | 196 | 177 |
| museum | 1748 | 53 | 142 | 222 |
| library | 1278 | 393 | – | 407 |
| dans-house | 1261 | 84 | 142 | 38 |
| station | 1240 | 137 | – | 337 |
| pool-hall | 1198 | 82 | 428 | 515 |
| visitor-center | 1196 | 304 | – | 689 |
| the-pier | 1078 | 78 | 203 | 263 |
| pharmacy | 1005 | 496 | 303 | 373 |
| gym | 885 | 22 | – | 293 |
| apartments | 855 | 35 | 120 | 123 |
| office | 744 | 282 | 300 | 228 |
| town-hall | 674 | 48 | – | 104 |
| airport | 531 | 144 | 183 | 274 |
| bank | 346 | 53 | 208 | 54 |

## Ten heaviest street views by triangles

`REAL_PORT=5211 node tools/real/heavy_places.mjs`, 24 standard positions, Spanish phone tier, folks present, no learner. This table is the second shot as that tool takes it, 64 × 139 at the upright phone aspect. Distance detail and shadow refresh depend on framing, resolution and movement. A drawing here is one nonempty Three mesh pass. A phone without multi-draw may submit several element ranges for that pass.

| Place | Triangles | Drawings | Shade triangles | Shade drawings |
| --- | ---: | ---: | ---: | ---: |
| taxi | 231237 | 176 | 26726 | 12 |
| square | 225989 | 211 | 33855 | 20 |
| bandstand | 204493 | 201 | 33916 | 17 |
| beach | 176212 | 109 | 7996 | 6 |
| avenue-east | 156183 | 252 | 3757 | 4 |
| sea | 132198 | 136 | 3040 | 4 |
| south | 128908 | 200 | 908 | 1 |
| gas | 117065 | 162 | 1064 | 2 |
| side-street | 108979 | 145 | 1964 | 2 |
| market | 107946 | 167 | 961 | 1 |

The airport had the largest separate shadow work (124,280 triangles in 11 drawings). Avenue east had the most main passes at 252. The brief's 949 does not reproduce under these exact conditions. The all-view means flag `real-far-jungle` (16.8 drawings for 1,663 triangles), `real-streets` (13.2 for 1,489) and `real-offing` (8 for 4,860). The first two share materials within their type, but need their spatial culling. Streets also have two draw orders. Grouping by order and using visible ranges as the districts already do could combine them. The sea itself is already one drawing. On the base, all five sailboats, the ferry, its wake and the buoy mesh went through even with the camera pointing inland.

### The room counter also counted skipped meshes

`tools/real/heavy_rooms.mjs` counted a callback even when `squares.ts` had placed the start one index beyond the buffer. Three's `WebGLRenderer.renderBufferDirect` returns immediately for that negative intersection. I used the same guard as `heavy_places.mjs` and printed the separate number of shadow drawings. Feeding the real counter a 30-index wall and a clipped range starting at 31 gave 10 triangles and **two** drawings before. It now gives 10 and **one**, verified for both perspective and shadow cameras. This changes measurement only and may account for part of the difference from earlier street counts.

## What stays in memory

I used a Spanish build of the base revision, with world styles enabled. The software renderer reported no parallel shader compilation. Two normal-shader attempts at cinematic startup failed to clear the loading condition in 300 and 900 seconds here. Those are test timeouts. They can't tell us what a real GPU or phone will do. In particular I could not separate first shader compilation from first texture upload in those waits.

I added `tools/real/weight.mjs` with `weight_games.mjs` and `weight_walk.mjs` to repeat the run. Serve the built game on 5321 and run `GAME_PORT=5321 node tools/real/weight.mjs --talks=200 --games=1 --walk=1`. The counters are Three's renderer memory and programs, Chromium after explicit GC, DOM listeners, and started Web Audio buffer/oscillator/constant sources less their ended events. Indexed rasterization is suppressed. `--dry` also suppresses array draws. `--quick` replaces shader sources in the test browser only, which makes the texture counts incomplete. `--control` isolates the same game's ordinary world. These modes pause the render loop during the repeated dialogue test in quick and control runs.

### Puerto Colibrí control, phone, --control --dry --talks=200 --games=1

I opened Vinnie's taxi talk, waited for the live conversation and store to agree, closed it and waited for both to clear, 200 times. I took the following measurements in town. Memory columns are MiB. Sources are still playing at the snapshot.

| Point | Geometries | Textures | Programs | JS heap | Backing stores | Listeners | Sources |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Start | 172 | 58 | 50 | 51.0 | 94.1 | 250 | 42 |
| Talk 50 | 186 | 62 | 64 | 54.2 | 95.2 | 391 | 0 |
| Talk 100 | 186 | 62 | 64 | 54.6 | 95.3 | 391 | 0 |
| Talk 150 | 186 | 62 | 64 | 54.8 | 95.3 | 391 | 0 |
| Talk 200 | 186 | 62 | 64 | 55.1 | 95.5 | 391 | 0 |

All 46 sources started by the first sample had ended by talk 50. DOM nodes stayed at 435 from talk 50 on. The 0.9 MiB heap drift since talk 50 needs a retaining-path comparison before calling it a leak. The first jump includes travelling to Vinnie and first UI use. Missing recordings limit the sound test.

`Game.getZone` keeps each visited base room's group, colliders and navigation grid in `Game.zones`. Expect first-visit growth even with the cinematic look off. In the cinematic layer, `rooms/inside.ts` holds one current or recently left room. The next preparation drops it, or a street hint tidies it once the learner is more than 24 m away. That releases the room's geometry, material and watch references. The pool hall can also prepare both arcade and billiards. `cinematic.ts` returns from the indoor picture before the street draw. On the street, the two-second cleanup considers surf, cave, pool and lotería separately after 20 seconds outside their radii.

### Room and activity coverage

The control reached taxi, photo walk, lotería, swimming pool, surf, cenote tour, barista, arcade, billiards and gym. I checked the active mode on entry and requested exit. This tests resource lifetime across changes of mode, without completing their challenges. In the first pass the cabinet road game rejected a direct start and sea and glyph did not show an active game within eight seconds. I changed the probe to use the cabinet's Play action, wait for the slower transitions and support a list such as `--games=road,sea,glyph,karaoke`.

At the first return to town after all 26 attempts, 25 rooms had opened. The library timed out. Its base room requires `LIBRARY_ENABLED` in `world/interiors.ts`, set by the book source configuration. The build had no book or radio configuration. Its realistic room was included in the separate 26-builder sweep. I added a check for an unavailable room to avoid waiting on a nonexistent scene. The quick cinematic fallback still had no usable first scene after more than 15 minutes on this CPU. I stopped that attempt and kept the control results separate. No live cinematic retention conclusion follows from them.

The second lap also opened 25 of 26, with just the library unavailable. The focused run confirmed sea, the first glyph in the grotto and the road cabinet. It confirmed the library was absent from this build and karaoke reported music unavailable. Thus 13 activities reached their active state. Library reading and karaoke remain untested.

| Back in town | Geometries | Textures | Programs | JS MiB | Backing MiB | Listeners | Active sources | DOM nodes |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Lap 1 | 763 | 215 | 111 | 84.2 | 135.1 | 447 | 1 | 847 |
| Lap 2 | 766 | 216 | 111 | 84.7 | 135.1 | 480 | 24 | 847 |

The second return had 23 more sounds in flight and 33 more listeners. Each source carries a one-shot ended listener in the probe. In the last room before each return (town hall), listeners were 453 both times, sounds zero, heap 82.1 then 82.5 MiB. The small residual increases in geometry and textures need a longer idle comparison. No unbounded growth demonstrated. This was an accelerated sequence of entries and exits, not a continuous hour of rendered play.

## One hour of numerical walking

`VITE_EDITION=es tools/real/heavy.sh node --import tsx --import ./tools/edition-hook.mjs tools/real/walk_profile.mjs --view`. 216,000 frames at 60 Hz, six-second walks from the 24 standard positions, 4,392 m travelled between resets, 179,725 camera collision triangles and 2,808,875 hidden boxes out of 5.4 million. Upright phone aspect. This used the actual Walk, Follow, View and street map with the new house rejection, before any changes to map or camera allocations. It omits animation, moving people, traffic, rendering and audio. For the whole loop with those included the browser probe has a separate `--walk=1` option, which did not clear loading here.

Inspector self time at 2 ms sampling and estimated allocation bytes per frame at 128 KiB sampling, including objects collected during the run. The percentages use all samples. The rows exclude tester, runtime and transpiler functions. “–” means below the printed allocation list. Elapsed time in the loop was 342 s. The sampler attributed 15.35 GB of cumulative allocations including temporary objects. This number is highly sensitive to the test runner. For example, the generated function naming helper for the map alone took 12.72% of samples. Garbage collection took 4.15%.

| Function | Self % | ms/frame | Bytes/frame | What to look at |
| --- | ---: | ---: | ---: | --- |
| View.hit | 27.33 | .442 | 88 | Triangle intersections, reuses grid and visit stamps |
| View.aside | 8.45 | .137 | 21589 | Destructuring each post in an inner loop |
| Ways.floor | 6.89 | .111 | 28426 | Neighbour sampling closure and number boxing |
| View.free | 3.61 | .058 | 5291 | Five pairs of lens offsets and iterations |
| squares.behind | 3.18 | .051 | – | Box centre and corners, reuses buffer |
| Follow.update | 3.13 | .051 | 2440 | Camera easing and ray probes, vectors mainly reused |
| Ways.room | 1.62 | .026 | 5350 | Local function closing over step height |
| townGround.free | .93 | .015 | 1102 | Up to eight floor samples, reuses low point |
| Walk.step | .90 | .014 | 478 | Collision and movement, transient values |
| planDrop | .52 | .008 | 980 | Step and landing probes |

Keep the camera obstruction and feet tests every frame. A stale hit for two pictures can put a wall between the learner and the camera. `stage.ts` still advances life, offshore motion and traffic, and checks detail, stands, litter, plants and cars when looking the other way. Candidates for a three-frame rotation are distant static stand and litter visibility, with a conservative margin and an immediate refresh on a turn, sprint or teleport. I left that unproved change out. Door hints already run only once in twenty frames. The phone skips moving shade refresh when redrawing the sun.

### Temporary functions while finding the pavement

`src/game/real/town/ways.ts` used to create local functions capturing the map and height every time the walker or camera asked about an even patch of ground or the distance to a wall. I moved just those two lookups out of the queries. The seam guards and the first round's step epsilon are unchanged.

`VITE_EDITION=es node --import tsx --import ./tools/edition-hook.mjs tools/real/check_ways.mjs /tmp/ways.png` on both revisions. The two clearance pictures matched byte for byte. All 120,000 points matched for height, clearance and both push components (SHA-256 `8ce33b7871276e21e39a4c25f522b46c97b9a7da1e4b36825760b64863a32ac9`). Sampled allocations attributed to floor and room fell from 42.2 MB to 1.34 MB under tsx. This runner adds a function naming helper. I also ran those methods compiled to ES2022 without name preservation, alternating versions in one V8 process with GC tracing. The first sweeps had 30, 25 and 28 young collections before and 10, 8 and 20 after. Once warm, both usually had eight. Expect the benefit mainly while warming up. I found no consistent speed gain after optimization.

## Light-map packing on first approach

Before the first room picture, the café sorted 14,436 pieces at 14 scales. At nine scales the padded pieces alone exceeded the entire sheet. The restaurant (17,378 pieces) had 14 impossible scales out of 20 and the pharmacy (20,846) had eight out of 16. In `src/game/real/kit.ts` I stop sizing as soon as the rectangles plus their right and bottom padding exceed the square remaining after the left and top border. They cannot overlap in the row layout. This skips 31 of 50 sorts. On viable scales sizing can now pause every 2,048 pieces. The accepted scale, padding and ordering are unchanged.

`VITE_EDITION=es node --expose-gc --import tsx --import ./tools/edition-hook.mjs tools/real/room_times.mts sunny-cup trattoria pharmacy --sheets=/tmp/test` before and after. All three pairs of projected sheets were byte identical. All full sheet hashes matched, as did the mesh buffer hashes including light UVs. Scales were 1.000, 0.783 and 0.922. A further 200 seeded layouts with both edge settings agreed on every position, size, scale and used fraction. They took 2,876 sorts before and 542 after.
