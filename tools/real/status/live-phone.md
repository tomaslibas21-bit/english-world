no new light

# live-phone · Maple Harbor

I used the supplied live cameras on mh/live (818e6b94) as the eight fixed views. The pair of cave entrances shares one view, as in the brief. I interpret the budget as the visible pass in heavy_places.mjs, separate from the sun's pass. Textures are all resident textures reported by Three.js after a shot.

The eight names now work in PLACES and in the picture tool. Try `REAL_PORT=5211 node tools/real/town_shots.mjs OUT live --phone --size=430x932` or replace live with a comma-separated selection. It loads the Cove and the roads together. Use `node tools/real/heavy_places.mjs live` for the repeatable count without waiting for window interiors.

Initial inspection found 83,188 triangles in the phone Cove before culling and 48,738 in its camera collision index. Leaving hid the meshes indefinitely. Timings, counts, release and return checks are in progress.

## Release and assembly

Phones keep the original distant town shadow. The Cove has its own height-map shading and casts close shadows through the existing incremental SunShade as one approaches. This avoids redrawing the entire town on arrival, at the cost of distant cast shadows outside that map. Computers extend the stage shadow once. Twenty seconds after leaving the phone fetch line by another ten metres, once invisible, the Cove detaches and disposes its own geometry and materials. The camera index, fade and promise are released too. Coming near starts the same build and shader warm-up again. Coming straight to a cave by a jump still uses the game's cover.

A local lifecycle exercise used Out with a stub renderer, the real generator and an advanced away clock. In three rounds it verified a turn back before expiry, removal after expiry, a single replacement, a clear group on departure, the stair height, and one distant shadow update before the phone-specific shadow change. Before batching it freed 36 geometries each time and after batching 10 each time. The 10 use the town's own square visibility and detail rules. Only fine detail such as grass and rune highlights gets a distance cut-off. The paths, steps and mouths have none.

The first full heavy_places phone pass at 430 × 932 peaked at 161,251 triangles and 274 draws on the stair. A supplementary sideways run with rasterization skipped reached 480 draws there. Measuring the contribution of the rest of the town separately.


## Phone measurements

Visible triangles / draws / resident textures. Same eight named views, 430 × 932. I used a scratch copy of heavy_places.mjs with a read of S.renderer.info.memory.textures immediately after each measured shot. No camera or draw changes. Each column runs in one browser from the hotel to the bend, so later texture totals include earlier uploads.

| Camera | Before | After |
| --- | ---: | ---: |
| Hotel corner | 131849 / 109 / 124 | 117967 / 86 / 125 |
| Ring | 115118 / 80 / 125 | 99994 / 60 / 125 |
| Stair | 161251 / 274 / 135 | 134433 / 260 / 135 |
| Mouths | 90521 / 53 / 135 | 85137 / 47 / 135 |
| Surf school | 119383 / 147 / 144 | pending |
| Jetty | 93904 / 101 / 144 | pending |
| Keeper | 77176 / 64 / 144 | pending |
| Harbor Road | 132923 / 119 / 144 | pending |

The first type check, all 44 tests in 12 real- files and the cinematic production build passed. A separate import check caught a dependency on the game entry (document) in a first worker implementation. The worker now runs only the arithmetic for shading and the camera grid. Its inputs and results travel as typed arrays. If workers are unavailable the same generator runs in steps on the page. A revised bundle and the remaining browser measurements are under test.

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

The wider 932 × 430 check is additional to the default heavy_places phone view. In that stair view the original Cove alone had 52,566 triangles / 22 draws and the new one has 36,790 / 9. The baseline measured by heavy_places with weigh.mjs blind() had 480 draws, leaving 458 from outside the Cove. Changes in west/ alone cannot take that whole view under 420. I kept the original stair camera and left town rendering outside my files alone.
