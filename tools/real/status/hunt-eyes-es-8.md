New light needed — town east (Brotecito exterior), west cenote (ticket hut, path sign and deck), west ruins (easel and visitors’ book)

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

## Repairs and checks

1. **Bend and shop approach** · `town/east.ts`. I replaced the overlapping, hard-ended trail with a few soft-edged marks inside the kerb, following the bend. The eight in front also used the town's default 0.157 m on top of the shop's 0.15 m, so they floated 15.5 cm above the walk. They now use 0.005 m locally, 3 mm above the paving. 25 quads → 15. `npx tsx tools/real/check_brotecito.ts` finds zero misplaced soil patches. In particular S8, turning from the bike rack to look at the lighthouse, used to have a thick brown comb in the lower left.

2. **Overhead timber and steel** · `town/east.ts`. I closed the eaves and back gable, bedded the standing seams into the roof and extended the downpipes to the underside. The canopy now bears on two braces against the masonry, with the three beams and 13 slats touching and closed below. Small caps meet the pendant cords and the brick trim sits against the wall. The same check now gets 16 bottoms for 16 boards (was 0). In 800×496 fixed views the counts of reverse-facing pixels at the eave, rear and under the shade went from 2,461 / 1,489 / 183,234 to 36 / 0 / 16,918. Most residual red in the last picture is beside the window at the edge of the projection. No daylight through the timber. Slightly fewer roof seams and hidden brick faces omitted. Original → revised triangles for this shop alone, including nearby detail, 10,252 → 10,214 on computer, 10,160 → 10,122 with phone thinning. Without fine detail both go from 5,946 to 5,932.

3. **Cenote entrance** · `west/hut.ts`. Four dark straps now run from the mask rims to the beam at 2.42 m, the snorkels meet the rims, and the five vests hang with 59 cm spacing instead of 42 cm for 51 cm shoulders. The front and rear cloth meet along both sides and have top and bottom seams. In the behind-the-hut projection the four straps are continuous, with reverse pixels reduced from 4,050 to 2,018. The close vest view goes from 9,829 to 3,743, remaining red chiefly at the thatch fringe. Sign ties now meet the boards at 2.03 and 1.40 m. I extended the teal boarding to meet the unchanged counter top at 1.010 m, closing a 5 cm gap.
4. **Steps from the sacbé** · same place and file. Tread positions, heights and collision all unchanged. Instead of two single faces behind the treads there are solid notched stringers supporting both boards of each step. A fourth riser closes the gap from the path up to the lowest board (underside 0.20 m). Shorter ropes use fewer segments and the hidden ends of the counter boards are omitted. Hut 22,822 → 21,022 triangles, deck 13,536 → 13,022. With `thinner` and PC detail removed, hut 15,280 → 13,984, deck 10,590 → 10,580. The same close projection from (−125.3,0.5,−5) has 95 reverse-facing pixels instead of 3,520, the side profile 76 instead of 1,720.

5. **Painter's easel and visitors' book** · `west/site.ts`. I matched the front legs to the tilt of the unchanged painting and joined the rear leg to a crossbar. At tray height the legs are now centred at z = 0.321, inside the tray's 0.270–0.410. At y = 0.953 the canvas extends to about z = 0.358. Three paint sticks that passed through it now sit at 0.374–0.392, visible, separate and closed at both ends. I checked front and profile with a 0.78 × 0.60 × 0.022 box rotated −0.1 rad in the exact pose from `west/ruins.ts`. At the table the two triangular book supports faced inward and stopped short of the cover. I turned them out, closed the back and brought the cover down to them. U3 now shows the support under the red cover. The stool stays put, with three fewer radial divisions. `buildSite` 155,752 → 155,740 triangles, 155,012 → 155,000 with phone thinning.

## Walk log

Each code is one camera from the list below. Scores out of ten. P is the initial phone picture, D the computer picture. Repeats use the same positions and fields of view.

### Brotecito

- S1 P5.5 · Looking along the bend, dirty teeth across asphalt.
- S2 P6 · Dark overlapping strips at the front of the shop.
- S3 P7.5 · Green framing reads cleanly, soft glass beyond the leaf band.
- S4 P7.2 · Bike silhouettes clear against the water, soil cuts into the left edge.
- S5 P6 · A brace stops mid-pane above the picnic bench.
- S6 P7.5 · Splitting leaves in the pot, slight shimmer at their tips.
- S7 P6.5 · Closer still the unsupported timber is unmistakable.
- S8 P5 · Worst reverse view of the same dirt, lighthouse otherwise excellent.
- S9 P7.5 · Chillers meet their slab, hard end to the pavers before the airport.
- S10 P7.5 · Back wall plain, convincing brick relief and ocean opening.

### Eastern hills and roads

- R1 P8 · Curving centre line leads to the gable, no break at the bend.
- R2 P7.5 · Wall of identical windows, relief from shadow and cracked asphalt.
- R3 P8 · Power lines sag between poles, runway fence and plane read at a distance.
- R4 P7.7 · Fine white edge markings get noisy, hills meet road cleanly.
- R5 P7.5 · Pale blank hotel sides at the far bend, good surf line.
- R6 P7.7 · Boulders ease the water edge, distant bare concrete still conspicuous.
- R7 P8 · Control tower, taxi and road patch set the scale.
- R8 P8.5 · Clear line to the church up the hill, believable wall lettering and laundry.
- R9 P8 · Parked car gives depth, visible turn through the flowering trees.

### Cenote meadow

- M1 P8 · From behind the learner, white path reads well against the grass.
- M2 P6.5 · Obvious light below the last step, isolated plank ends.
- M3 P6.5 · Price list clear, jackets merge at the shoulders.
- M4 P5.8 · Four masks suspended in air at eye level, thin jacket edges.
- M5 P7.2 · Directions legible beside the path, two loose rope ends.
- M6 P6.3 · Follow camera sees straight under the first step.
- M7 P8.6 · Best view from the deck, light shafts and water beyond the handrail.
- M8 P7.3 · Vests look like a single strip under the thatch.
- M9 P6.8 · Side of step support looks like paper from the grass.
- M10 P7.8 · Good path edges and shadows looking back, stand-in town beyond.

### Ruins

- U1 P8 · Clear view over the boundary wall, varied stone joints.
- U2 P8.5 · Footpath, palms and sea frame the temple.
- U3 P6.5 · Open book looks suspended at an angle on the table.
- U4 P8 · Legible warning and visible entrance between the stair flanks.
- U5 P8 · Uneven stones and moss up close, very dark lines at some risers.
- U6 P8 · Climb reads well from behind the learner.
- U7 P8.5 · Dappled light on the columns, sea through the rear opening.
- U8 P7.5 · Good sightlines back into the court, odd pool in the stand-in surroundings.
- U9 P6 · Painter's scene is recognisable. Centre leg pokes up alone, tray disconnected in profile.
- U10 P7.5 · Weathering and roots fine at the stela, hard edge at the sign.
- U11 P8 · Broken stones settle into the grass under the wall.

### Distant scenery and sky

- F1 P8.5 · Boats stand well below the cumulus, continuous water horizon.
- F2 P8 · Hills visible through the street, convincing depth past wires and rooflines.
- F3 P8 · Palapa, breakwater and ferry separate cleanly against the water.
- F4 P8 · Water tower and hillside line up with the street, good cloud scale.
- F5 P6 · Brotecito against the hotels, floating dirt still visible from 27 m out.
- F6 P7.5 · Surf carries to the hotel bend. Plain end walls through the haze.
- F7 P8 · Aerial check of roads and mountain silhouettes, noticeably simpler distant blocks.
- F8 P8 · Clean blue above the kiosk and flags. No seam in the high sky.
- F9 P8 · Looking up into the sun glow between the palms, no hard boundary.
- F10 P8 · Western headland fades naturally behind the beach, good foam and shallows.
