no new light

# Puerto Colibrí outdoors · eyes-es-8

Base `edb71bce7` fetched from origin's realistic-sample. Fifty minutes as requested. I took Sproutly to mean the exterior of Brotecito (the room has its own assignment), the road to include the exits and the view on the desert drive, and the meadow to include the approach, hut and deck. I found no tomas.md in the branch.

## First walk

I set up the Spanish sample on 5211 with Chromium and the two browser slots. Matching cameras for both tiers, phone 640×360 and computer 960×540. The first pass uses `town_at.mjs` for Brotecito, street exits, distant scenery and sky, and `west.mjs` for the sacbé and ruins. Eye height 1.65 m on level ground, plus the follow camera, raised landings and an aerial check. The west sample has a stand-in horizon and the town sample alone lacks the west extension and taxi turnouts. The landscape outside each sample's coverage does not count as a hole in the game.

## First findings, before changes

- **Brotecito approach 5.5/10**. From (121,1.65,−55) looking east a brown sawtooth hangs across the bend left of the bicycles. At (130,1.65,−55) a second run of dark rectangular ends crosses the footway. In `town/east.ts` 17 overlapping path patches lie at 0.155 m. All 17 have corners above the road at 0.02 m. A 13.5 cm step in the dirt stays in the air as the eye moves.
- **Cenote ticket hut 5.8**. From (−123.3,1.65,−2.3) the masks are four thin rings against the trees, each snorkel separate. From behind, the ends at 2.16 m are 20.5 cm short of the bottom of the beam and the rings hang still lower. The vest fronts and backs have daylight between them. The painted sign beside the sacbé has two ropes that end at 2.42 m, 27.7 cm above its top plank. From the path (follow camera at −125,−6) one sees daylight under the lowest step.
- **Brotecito shade 6**. At (134.1,1.65,−54) the middle diagonal brace ends in air in front of the window. From underneath one looks through all 13 slats and three beams. `Kit.box` leaves out the bottom by default. A run of `check_back.ts` limited to x ≥ 120 and −72 ≤ z ≤ −34 found 80 back hits in 100,000 looks (seed 11, 20 m), including 39 hits on the two roof slopes. The eaves and back gable also have an open 4 cm edge.
- **Ruins easel 6**. A side view of the fixed pieces at (−128.8,1.65,−67.15) shows the tray floating in front of the legs. At tray height their centres are at local z = 0.219, radius 0.018. The shelf starts at 0.275. The rear leg also ends between the two uprights without a crosspiece.

I checked the backs by projecting the fixed triangles from the kits, marking first hits on their reverse in red. This isolates gaps even when the scenery behind them has the same colour. Those diagnostic views omit moving and loose detail, including the actual painted canvas.
