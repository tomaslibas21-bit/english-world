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
| Hotel corner | 131849 / 109 / 124 | pending |
| Ring | 115118 / 80 / 125 | pending |
| Stair | 161251 / 274 / 135 | pending |
| Mouths | 90521 / 53 / 135 | pending |
| Surf school | 119383 / 147 / 144 | pending |
| Jetty | 93904 / 101 / 144 | pending |
| Keeper | 77176 / 64 / 144 | pending |
| Harbor Road | 132923 / 119 / 144 | pending |

Type check passed with no diagnostics on the worker implementation. Build, pictures, before/after comparison and browser timing still running.
