no new light

# live-phone · Maple Harbor

I used the supplied live cameras on mh/live (818e6b94) as the eight fixed views. The pair of cave entrances shares one view, as in the brief. I interpret the budget as the visible pass in heavy_places.mjs, separate from the sun's pass. Textures are all resident textures reported by Three.js after a shot.

The eight names now work in PLACES and in the picture tool. Try `REAL_PORT=5211 node tools/real/town_shots.mjs OUT live --phone --size=430x932` or replace live with a comma-separated selection. It loads the Cove and the roads together. Use `node tools/real/heavy_places.mjs live` for the repeatable count without waiting for window interiors.

Initial inspection found 83,188 triangles in the phone Cove before culling and 48,738 in its camera collision index. Leaving hid the meshes indefinitely. Timings, counts, release and return checks are in progress.
