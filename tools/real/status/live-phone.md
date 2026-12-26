no new light

# live-phone · Maple Harbor

All eight standard phone views fit the triangle and draw budgets. The busiest view fell from 161,251 triangles and 274 draws to 134,433 and 260. The wider stair view still exceeds 420 draws. The sixfold slowdown test still exceeds 60 ms. Three returns after warm-up stayed under 3 MB of growth in the isolated renderer. A cold comparison and full game timing need separate treatment below.

I used the supplied live cameras on mh/live (818e6b94) as the eight fixed views. The pair of cave entrances shares one view, as in the brief. I interpret the budget as the visible pass in heavy_places.mjs, separate from the sun's pass. Textures are all resident textures reported by Three.js after a shot.

The eight names now work in PLACES and in the picture tool. Try `REAL_PORT=5211 node tools/real/town_shots.mjs OUT live --phone --size=430x932` or replace live with a comma-separated selection. It loads the Cove and the roads together. Use `node tools/real/heavy_places.mjs live` for the repeatable count without waiting for window interiors.

Initial inspection found 83,188 triangles in the phone Cove before culling and 48,738 in its camera collision index. Leaving hid the meshes indefinitely.

## Release and assembly

Phones keep the original distant town shadow. The Cove has its own height-map shading and casts close shadows through the existing incremental SunShade as one approaches. This avoids redrawing the entire town on arrival, at the cost of distant cast shadows outside that map. Computers extend the stage shadow once. Twenty seconds after leaving the phone fetch line by another ten metres, once invisible, the Cove detaches and disposes its own geometry and materials. The camera index, fade and promise are released too. Coming near starts the same build and shader warm-up again. Coming straight to a cave by a jump still uses the game's cover.

A local lifecycle exercise used Out with a stub renderer, the real generator and an advanced away clock. In three rounds it verified a turn back before expiry, removal after expiry, a single replacement, a clear group on departure, the stair height, and one distant shadow update before the phone-specific shadow change. Before batching it freed 36 geometries each time and after batching 10 each time. The 10 use the town's own square visibility and detail rules. Only fine detail such as grass and rune highlights gets a distance cut-off. The paths, steps and mouths have none.

## Phone measurements

Visible triangles / draws / resident textures. Same eight named views, 430 × 932. I used a scratch copy of heavy_places.mjs with a read of S.renderer.info.memory.textures immediately after each measured shot. No camera or draw changes. Each column runs in one browser from the hotel to the bend, so later texture totals include earlier uploads.

| Camera | Before | After |
| --- | ---: | ---: |
| Hotel corner | 131849 / 109 / 124 | 117967 / 86 / 125 |
| Ring | 115118 / 80 / 125 | 99994 / 60 / 125 |
| Stair | 161251 / 274 / 135 | 134433 / 260 / 135 |
| Mouths | 90521 / 53 / 135 | 85137 / 47 / 135 |
| Surf school | 119383 / 147 / 144 | 119383 / 147 / 144 |
| Jetty | 93904 / 101 / 144 | 93904 / 101 / 144 |
| Keeper | 77176 / 64 / 144 | 77176 / 64 / 144 |
| Harbor Road | 132923 / 119 / 144 | 109091 / 94 / 144 |

The final npx tsc --noEmit -p . passed. All 44 tests in 12 real- files and the full cinematic production build passed earlier in the hunt. A separate import check caught a dependency on the game entry (document) in a first worker implementation. The worker now runs only the arithmetic for shading and the camera grid. Its inputs and results travel as typed arrays. If workers are unavailable the same generator runs in steps on the page. I rebuilt with the public asset copy disabled and executed the minified worker function in isolation. It returned shading and the camera grid without importing the page. The final Cove chunk is 8.08 KB gzipped. The final asset-free rebuild also passed, and the isolated minified worker again returned the expected arrays.

## Cove on its own

A separate Three.js check used the same cameras, the same small 64 × 139 and 64 × 30 count buffers, frustum tests and each mesh's onBeforeRender draw range. I compared the original generator against the revised buildCove, including its numerical fallback. I used the phone's distance multiplier of 1.75 for these small buffers. This is a geometry check, independent of moving traffic or people.

| View | Original Cove triangles / draws | New Cove triangles / draws |
| --- | ---: | ---: |
| Hotel | 83058 / 33 | 69176 / 10 |
| Ring | 72500 / 29 | 57376 / 9 |
| Stair | 50780 / 19 | 23962 / 5 |
| Mouths | 48612 / 14 | 43228 / 8 |
| Surf school, jetty, keeper (each) | 0 / 0 | 0 / 0 |
| Harbor bend | 83140 / 35 | 59308 / 10 |

The 48,738 indexed collision triangles compared equal, coordinate for coordinate, as did both cell index arrays. Geometry attributes plus indices went from 4,085,988 to 3,549,428 bytes before upload. The game releases their CPU copies on upload. I checked for non-empty trail/floor draw ranges looking in from (-111, -59), towards the cleft from (-121, -61.5) and towards the main mouth from (-131, -63) at 430 × 932 and 932 × 430 at the reach of every STEPS entry. All passed. Phones use their own tier, while the dynamic steps in pace.ts are for computers.

The wider 932 × 430 check is additional to the default heavy_places phone view. In that stair view the original Cove alone had 52,566 triangles / 22 draws and the new one has 36,790 / 9. The baseline measured by heavy_places with weigh.mjs blind() had 480 draws, leaving 458 from outside the Cove. The full second run gave 309,722 triangles / 468 draws / 147 textures on the stair, 459 draws outside the Cove. Changes in west/ alone cannot take that whole view under 420. I kept the original stair camera and left town rendering outside my files alone.

## Returning from the pier

For a repeatable comparison I used a scratch Chromium harness around the real Out, phone tier, THRIFT and a Three.js renderer. It uses the gap and profiler measurements of hitches.mjs and stall.mjs and two collections before each Runtime.getHeapUsage as in heap.mjs. This isolates assembly from town traffic, shader compilation and software rasterization. The stage is a stand-in, the material is basic and drawing is intercepted as in weigh.mjs. These are isolated results. A complete cinematic game run timed out here.

From (-30, -71), advancing 3.2 m/s west and stopping at x = -100, first load took 15.13 s to be ready and 16.70 s to finish the fade. After walking east to (84, 0), fading out and waiting 20.3 s, all four departures left zero stage children, zero renderer geometries and zero textures. The presence, fade and promise all cleared. Each visit rebuilt ten meshes and the same camera index.

| After collection | Heap plus backing stores in bytes |
| --- | ---: |
| Cold, before importing the Cove | 13,608,105 |
| Warm, after first departure | 18,075,859 |
| Return 1 | 18,489,847 |
| Return 2 | 18,562,403 |
| Return 3 | 18,566,163 |

Growth over three returns was 490,304 bytes from warm. Comparing to the cold page includes one-time code and renderer initialization and gives 4,958,058 bytes, above 3 MB. Backing stores stayed flat at 8,119,879 bytes after warm-up.

On return 1 of the first measurement, with CDP sixfold CPU throttling, assembly took 28.74 s, fade complete at 30.74 s. The 60 ms target failed. The two longest gaps on approach were 1,931 and 1,825 ms, dominated by Kit.making and sketched building distant index lists. Maximum measured work in five frames per stop was 258.6 ms at the hotel, 16.4 at the gate, 92 at the ring, 69.1 on the stair, 43.5 by the mouths and 72.7 at the beach. The machine also had gaps of 318 ms in an unthrottled idle control.

## Sideways and upright

The additional 932 × 430 run followed the portrait run in the same browser. Before used the blind() raster skip from weigh.mjs. After drew the actual frames. Counts include the moving street. Small differences even where the Cove has no visible geometry are expected.

| Camera | Before | After |
| --- | ---: | ---: |
| Hotel corner | 140649 / 158 / 144 | 136205 / 139 / 144 |
| Ring | 129052 / 116 / 144 | 119590 / 91 / 144 |
| Stair | 324916 / 480 / 147 | 309722 / 468 / 147 |
| Mouths | 98747 / 79 / 147 | 97173 / 68 / 147 |
| Surf school | 225703 / 377 / 151 | 226859 / 379 / 151 |
| Jetty | 133408 / 180 / 151 | 134094 / 182 / 151 |
| Keeper | 98543 / 101 / 151 | 99209 / 103 / 151 |
| Harbor Road | 144847 / 168 / 151 | 135191 / 150 / 151 |

I inspected the full-size 932 × 430 hotel, 1280 × 720 stair and 430 × 932 mouths pictures at phone quality. From the hotel both dark entrances, sign and path are visible. On the stair one sees over the ring back into town. At the supplied point between the mouths the narrow upright frame catches a path, grass, rocks and the sea. For an actual look inside each entrance I added separate cove-main and cove-cleft cameras to town_shots.mjs alongside the fixed eight.

## Changes following the profile

I split the trail slabs, wall blocks and stair work into shorter steps. On phones each square now builds its own distant index lists. The ranges are reassembled into one mesh per material before upload. After shader warm-up the phone uses the game's unseen strokes to send ready meshes to the card before they appear.

The full visible-pass tables and the four departure measurements above were taken before that last subdivision. Rechecking the final generator in Three.js gave the same ten batches, byte count and collision arrays, and identical Cove counts for all eight cameras in both orientations. The trail checks still pass.

I also tested the final assembly cold at 6×, including first imports. This is a different starting point from the warm 6× return above. Under load it took 74.43 s to assemble and 80.45 s to finish the fade. The longest approach gap was 4,006 ms, still dominated by sketched within Kit.making. The longest gap at the hotel was 3,772 ms, including square selection and initial buffer uploads. The isolated renderer has no compiled Cove shaders for unseen to prime. The ring, stair, mouths and beach had up to 109.7, 481.3, 91 and 89.6 ms respectively of work inside the measured frame. The first departure cleared all geometries and left the two shared textures used by the shader stroke helper. The 60 ms criterion remains open. A useful next change in kit.ts would be to yield within the distance-list loop itself, including within a single crowded square.

On one further unthrottled return with the final code, the Cove was ready after 21.72 s and fully shown after 23.47 s. After release the renderer again had zero geometries and two shared textures. Collected heap plus backing stores went from 18,854,706 to 18,927,442 bytes, an increase of 72,736 bytes. Backing stores were unchanged.

## Game controls

The cinematic game startup exceeded the wait here. For the shared controls I used the game with the block look, touch enabled and the learner at (-121, -63.3) facing the cleft. At 390 × 844 the Slate cleft prompt and entry button are to the lower right, clear of the learner, jump and movement pad. At 844 × 390 the prompt sits on the right above the entry button and the learner is clear in the centre. The jump and movement controls are separate. This checks the shared UI only. No UI, game logic or lighting assets changed.
