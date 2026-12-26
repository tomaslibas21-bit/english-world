New light needed — town east (Brotecito exterior), west cenote (ticket hut, path sign and deck), west ruins (easel and visitors’ book)

# Puerto Colibrí outdoors · eyes-es-8

Base `edb71bce7` fetched from origin's realistic-sample. Fifty minutes as requested. I took Sproutly to mean the exterior of Brotecito (the room has its own assignment), the road to include the exits and the view on the desert drive, and the meadow to include the approach, hut and deck. I found no tomas.md in the branch.

## First walk

I set up the Spanish sample on 5211 with Chromium and the two browser slots. I set up matching cameras for both tiers, phone 640×360 and computer 960×540. The first pass uses `town_at.mjs` for Brotecito, street exits, distant scenery and sky, and `west.mjs` for the sacbé and ruins. Eye height 1.65 m on level ground, plus the follow camera, raised landings and an aerial check. The west sample has a stand-in horizon and the town sample alone lacks the west extension and taxi turnouts. The landscape outside each sample's coverage does not count as a hole in the game.

## First findings, before changes

- **Brotecito approach 5.5/10**. From (121,1.65,−55) looking east a brown sawtooth hangs across the bend left of the bicycles. At (130,1.65,−55) a second run of dark rectangular ends crosses the footway. In `town/east.ts` 17 overlapping path patches lie at 0.155 m. All 17 have corners above the road at 0.02 m. A 13.5 cm step in the dirt stays in the air as the eye moves.
- **Cenote ticket hut 5.8**. From (−123.3,1.65,−2.3) the masks are four thin rings against the trees, each snorkel separate. From behind, the ends at 2.16 m are 20.5 cm short of the bottom of the beam and the rings hang still lower. The vest fronts and backs have daylight between them. The painted sign beside the sacbé has two ropes that end at 2.42 m, 27.7 cm above its top plank. From the path (follow camera at −125,−6) one sees daylight under the lowest step.
- **Brotecito shade 6**. At (134.1,1.65,−54) the middle diagonal brace ends in air in front of the window. From underneath one looks through all 13 slats and three beams. `Kit.box` leaves out the bottom by default. A run of `check_back.ts` limited to x ≥ 120 and −72 ≤ z ≤ −34 found 80 back hits in 100,000 looks (seed 11, 20 m), including 39 hits on the two roof slopes. The eaves and back gable also have an open 4 cm edge.
- **Ruins easel 6**. A side view of the fixed pieces at (−128.8,1.65,−67.15) shows the tray floating in front of the legs. At tray height their centres are at local z = 0.219, radius 0.018. The shelf starts at 0.275. The rear leg also ends between the two uprights without a crosspiece.

I checked the backs by projecting the fixed triangles from the kits, marking first hits on their reverse in red. This isolates gaps even when the scenery behind them has the same colour. Those diagnostic views omit moving and loose detail, including the actual painted canvas.

## Repairs and checks

1. **Bend and shop approach** · `town/east.ts`. I replaced the overlapping, hard-ended trail with a few soft-edged marks inside the kerb, following the bend. The eight in front also used the town's default 0.157 m on top of the shop's 0.15 m, so they floated 15.5 cm above the walk. They now use 0.005 m locally, 3 mm above the paving. 25 quads → 15. `npx tsx tools/real/check_brotecito.ts` finds zero misplaced soil patches. In particular S8, turning from the bike rack to look at the lighthouse, used to have a thick brown comb in the lower left.

2. **Overhead timber and steel** · `town/east.ts`. I closed the eaves and back gable, bedded the standing seams into the roof and extended the downpipes to the underside. The canopy now bears on two braces against the masonry, with the three beams and 13 slats touching and closed below. Small caps meet the pendant cords and the brick trim sits against the wall. The same check now gets 16 bottoms for 16 boards (was 0). In 800×496 fixed views the counts of reverse-facing pixels at the eave, rear and under the shade went from 2,461 / 1,489 / 183,234 to 36 / 0 / 16,918. Most residual red in the last picture is beside the window at the edge of the projection. No daylight through the timber. Slightly fewer roof seams and hidden brick faces omitted. Original → revised triangles for this shop alone, including nearby detail, 10,252 → 10,214 before district simplification, 9,494 → 9,456 with the actual near settings on both platforms. Without fine detail both go from 5,946 to 5,932.

3. **Cenote entrance** · `west/hut.ts`. Four dark straps now run from the mask rims to the beam at 2.42 m, the snorkels meet the rims, and the five vests hang with 59 cm spacing instead of 42 cm for 51 cm shoulders. The front and rear cloth meet along both sides and have top and bottom seams. In the behind-the-hut projection the four straps are continuous, with reverse pixels reduced from 4,050 to 2,018. The close vest view goes from 9,829 to 3,743, remaining red chiefly at the thatch fringe. Sign ties now meet the boards at 2.03 and 1.40 m. I extended the teal boarding to meet the unchanged counter top at 1.010 m, closing a 5 cm gap.
4. **Steps from the sacbé** · same place and file. Tread positions, heights and collision all unchanged. Instead of two single faces behind the treads there are solid notched stringers supporting both boards of each step. A fourth riser closes the gap from the path up to the lowest board (underside 0.20 m). Shorter ropes use fewer segments and the hidden ends of the counter boards are omitted. Hut 22,822 → 21,022 triangles, deck 13,536 → 13,022. With the actual west phone settings, hut 21,782 → 19,982, deck 12,708 → 12,194. The same close projection from (−125.3,0.5,−5) has 95 reverse-facing pixels instead of 3,520, the side profile 76 instead of 1,720.

5. **Painter's easel and visitors' book** · `west/site.ts`. I matched the front legs to the tilt of the unchanged painting and joined the rear leg to a crossbar. At tray height the legs are now centred at z = 0.321, inside the tray's 0.270–0.410. At y = 0.953 the canvas extends to about z = 0.358. Three paint sticks that passed through it now sit at 0.374–0.392, visible, separate and closed at both ends. I checked front and profile with a 0.78 × 0.60 × 0.022 box rotated −0.1 rad in the exact pose from `west/ruins.ts`. At the table the two triangular book supports faced inward and stopped short of the cover. I turned them out, closed the back and brought the cover down to them. U3 now shows the support under the red cover. The stool stays put, with four fewer radial divisions. `buildSite` 155,752 → 155,730 triangles, 155,534 → 155,530 on phones.

## Walk log

Each code is one camera from the list below. Scores out of ten. All 50 initial P marks are from the game samples on the phone tier. The second P number, when present, is the phone retake. G is a separate geometry mark from an 800 × 496 projection of the computer meshes. Arrows mark before → after at the same camera. A single G for a road or vista is the check of the distant shapes. Missing marks mean that view could not be judged by that method. No computer browser scores are inferred from the phone.

The desktop town run timed out at the 400 s readiness check and the desktop west run still had no first picture after 14 minutes. In the meantime I projected the relevant fixed kits at full detail, including both faces of each triangle, then repeated the views with the edits. These test support and silhouette. They omit textures, plants, the animated sky and other loose detail. They also drop triangles crossing the camera plane, so e.g. S10 is judged only in the game. For the country I used the PC shapes from `countryShapes` and the ground cut at `openFar`. The unshaded land alone covers some of the first road quads. The game's shader removes it in the `LOW` rectangles in `far/surface.ts`, consistent with the continuous phone views.

### Brotecito

- S1 P5.5 G5.5→8 · Looking along the bend, dirty teeth across asphalt.
- S2 P6 G6→8 · Dark overlapping strips at the front of the shop.
- S3 P7.5 G7.5→7.5 · Green framing reads cleanly, soft glass beyond the leaf band.
- S4 P7.2 G7→7.5 · Bike silhouettes clear against the water, soil cuts into the left edge.
- S5 P6 G6→8 · A brace stops mid-pane above the picnic bench.
- S6 P7.5 G7.5→7.5 · Splitting leaves in the pot, slight shimmer at their tips.
- S7 P6.5 G7→7.5 · In close the outer brace seems loose. The projection shows its foot just proud of the wall, distinct from the unsupported middle brace in S5.
- S8 P5 G5→8 · Worst reverse view of the same dirt, lighthouse otherwise excellent.
- S9 P7.5 G7.5→7.5 · Chillers meet their slab, hard end to the pavers before the airport.
- S10 P7.5 · Back wall plain, convincing brick relief and ocean opening.

### Eastern hills and roads

- R1 P8 G8 · Curving centre line leads to the gable, no break at the bend.
- R2 P7.5 G7.5 · Wall of identical windows, relief from shadow and cracked asphalt.
- R3 P8 G8 · Power lines sag between poles, runway fence and plane read at a distance.
- R4 P7.7 G7.5 · Fine white edge markings get noisy, hills meet road cleanly.
- R5 P7.5 · Pale blank hotel sides at the far bend, good surf line.
- R6 P7.7 G7.5 · Boulders ease the water edge, distant bare concrete still conspicuous.
- R7 P8 G8 · Control tower, taxi and road patch set the scale.
- R8 P8.5 G8 · Clear line to the church up the hill, believable wall lettering and laundry.
- R9 P8 G7.5 · Parked car gives depth, visible turn through the flowering trees.

### Cenote meadow

- M1 P8 · From behind the learner, white path reads well against the grass.
- M2 P6.5 G6.5→8 · Obvious light below the last step, isolated plank ends.
- M3 P6.5→8 G6.5→8 · Price list clear, jackets merge at the shoulders.
- M4 P5.8→7.8 G5.8→7.8 · Four masks suspended in air at eye level, thin jacket edges.
- M5 P7.2 G7→7.5 · Directions legible beside the path, two loose rope ends.
- M6 P6.3 · Follow camera sees straight under the first step.
- M7 P8.6 G8→8 · Best view from the deck, light shafts and water beyond the handrail.
- M8 P7.3 G7→7.8 · Vests look like a single strip under the thatch.
- M9 P6.8 G6.5→7.8 · Side of step support looks like paper from the grass.
- M10 P7.8 · Good path edges and shadows looking back, stand-in town beyond.

### Ruins

- U1 P8 · Clear view over the boundary wall, varied stone joints.
- U2 P8.5 G8→8 · Footpath, palms and sea frame the temple.
- U3 P6.5 G6.5→8 · Open book looks suspended at an angle on the table.
- U4 P8 · Legible warning and visible entrance between the stair flanks.
- U5 P8 G7.5→7.5 · Uneven stones and moss up close, very dark lines at some risers.
- U6 P8 · Climb reads well from behind the learner.
- U7 P8.5 G8→8 · Dappled light on the columns, sea through the rear opening.
- U8 P7.5 G7.5→7.8 · Good sightlines back into the court, odd pool in the stand-in surroundings.
- U9 P6 G6→8 · Painter's scene is recognisable. Centre leg pokes up alone, tray disconnected in profile.
- U10 P7.5 G7.5→7.5 · Weathering and roots fine at the stela, hard edge at the sign.
- U11 P8 G8→8 · Broken stones settle into the grass under the wall.

### Distant scenery and sky

- F1 P8.5 · Boats stand well below the cumulus, continuous water horizon.
- F2 P8 G7.5 · Hills visible through the street, convincing depth past wires and rooflines.
- F3 P8 G7.5 · Palapa, breakwater and ferry separate cleanly against the water.
- F4 P8 G8 · Water tower and hillside line up with the street, good cloud scale.
- F5 P6 G7.5 · Brotecito against the hotels, floating dirt still visible from 27 m out.
- F6 P7.5 G7.5 · Surf carries to the hotel bend. Plain end walls through the haze.
- F7 P8 G8 · Aerial check of roads and mountain silhouettes, noticeably simpler distant blocks.
- F8 P8 · Clean blue above the kiosk and flags. No seam in the high sky.
- F9 P8 · Looking up into the sun glow between the palms, no hard boundary.
- F10 P8 G7.5 · Western headland fades naturally behind the beach, good foam and shallows.

## Second look

Phone retakes use the same cameras with `light=0` to avoid reading the wrong light maps before the bake. Judge attachment and clearance here, not final colour. M3 shows daylight between the jackets and a continuous counter edge. M4 shows all four straps reaching the beam and each snorkel touching its rim. The plain jar still reads weakly.

I also checked cloud coverage in F1–F10 on both maps using the angular lookup, fade and desktop curl in `light.ts` at zero drift. These are bilinear coverage projections only. The greatest difference in mean coverage between the maps was about 0.04 percentage points. At 1,200 elevations the largest change from −π to +π was 0.00000073 on computer, 0.00000041 on phone. Horizon and zenith were clear. I found no reason to touch the sky.

## Checks and limits

- The repeated 100,000-ray scan of the same eastern area found 14 reverse hits, down from 80, with none left on the two roof slopes. The remaining hits include a few narrow edges on the front trim, bike parts and tubular ends. I saw no corresponding large holes on the walk. I left these and the fringe of the thatch alone.
- `npx tsx tools/real/check_brotecito.ts` returned 0 misplaced soil patches, 16 shade boards and 16 undersides. For triangle counts I built the original and revised kits separately, summed index counts divided by three, and repeated with `thinner` and PC pieces excluded. I then checked the actual `Kit.making` settings in `town/shapes.ts` and `west/west.ts`. West keeps the PC-marked pieces, including the masks, and applies `sketched(p, 0.008, 0.0055)` to fine pieces on the phone. This caught a six-triangle increase on the ruins that the earlier test missed. Changing the stool rim from 17 divisions to 16 left four fewer than the original. I also compared without fine pieces. All four kits are now smaller in each comparison. West sample counters include extra render passes, so the raw counter alone cannot certify the single-view cap.
- `bash tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no diagnostics on the pass covering all three areas. No shaders, picture sizes, dialogue, collisions or walking routes changed. No new download assets.
- The separate desert word-gate drive was an extra interpretation of “road out of town”. I prioritised the streets through the boundary, the terrain beyond them and repeating the repairs. I inspected the turnout construction and the Spanish label in source. I did not run the race or the lift sequence. The PC sky and full lit desktop views still need a game check after the new light.

## Sound on this walk

The three eastern road continuations start at x = 182, centred at z = −67.5, −39 and 38 as they leave town. No visible break at these joins, the southern rise or the western turn in the phone sample. Across the town views the distant church, water tower, hotel bend, foreshore and mountain ridge give consistent bearings. The cloud banks did not show a seam at the horizon or towards the sun. At the ruins the stair flanks, doorway, altar and broken wall read well on approach. At the cenote the sacbé is clear from behind the learner and the water view framed by the rails is worth keeping.

## Repeatable views

Use the Spanish sample with `tools/real/town_at.mjs` for S, R and F, and `tools/real/west.mjs` for M and U. Each row gives eye xyz, target xyz, then vertical FOV in degrees (55 by default). For follow shots it gives the learner's x, z and turn in radians. Phone uses 640 × 360, west at t = 3. Additional close checks use a narrower crop or a low or reverse view.

```text
S1 121 1.65 -55 137 2.4 -55 55
S2 130 1.65 -55 137 2.1 -55 60
S3 134 1.65 -55 137 1.65 -55 55
S4 134.7 1.65 -56 136 1 -59 58
S5 134.1 1.65 -54 136 1 -51 58
S6 136 1.65 -57.2 137 0.85 -57.8 65
S7 136 1.65 -52 137 1.6 -51 65
S8 135 1.65 -62 126 1.65 -65 58
S9 137 1.65 -46 156 1.65 -48 56
S10 158.7 1.65 -51 156 2 -56 60
R1 120 1.65 -28 135 1.65 -42 55
R2 133 1.65 -39 160 1.65 -39 55
R3 156 1.65 -42 182 1.65 -39 55
R4 171 1.65 -39 202 1.65 -39 53
R5 147 1.65 -67 190 1.65 -67 55
R6 170 1.65 -67 195 1.65 -69 50
R7 163 1.65 38 210 1.65 38 56
R8 0 1.65 85 0 1.65 120 55
R9 -131 1.65 38 -170 1.65 38 54
F1 0 1.65 -78 0 5 -100 55
F2 -48 1.65 -8 -82 3 -8 50
F3 33 1.65 -62 0 4 -72 48
F4 43 1.65 76 80 6 77 50
F5 110 1.65 -55 165 4 -56 45
F6 130 1.65 -70 161 9 -74 52
F7 124 70 -120 102 2 20 55
F8 13 2 -19 26 12 -30 55
F9 13 2 -19 -4 45 -19 55
F10 -94 1.65 -70 -141 7 -73 50
M1 follow -115 -6.5 -1.57
M2 -119 1.65 -6 -125 1 -3
M3 -122 1.65 -3 -125 1.3 -1.4
M4 -123.3 1.65 -2.3 -125.5 1.1 -1.5
M5 -122.5 1.65 -7 -123.8 1.65 -8.4
M6 follow -125 -6 -1.57
M7 -129 2.51 -6 -135 1 -6
M8 -122 1.65 3 -129 1 -1
M9 -122 1.65 -14 -128 1 -11
M10 -126 1.65 -5 -118 1 -6
U1 follow -116.5 -55 3.14
U2 -116.5 1.65 -58 -124 2.5 -72
U3 -116.5 1.65 -62 -115.25 1 -63.3
U4 follow -124 -63 3.14
U5 -124 1.65 -67.7 -124 1 -69.8
U6 follow -124 -71 3.14
U7 -124 6.95 -74 -124 6.7 -77
U8 -124 6.95 -74 -124 1 -60
U9 -128.8 1.65 -65.8 -130 1.15 -67.25
U10 -130.8 1.65 -61 -133 1.4 -60.4
U11 -128 1.65 -62 -129 0.85 -59
shade 135.5 1.65 -50.5 136.4 3.35 -50.6 65
eave 141 2 -44 141 5 -48 48
rear 163 1.65 -55 157 5 -55 55
vest -123 1.65 -1.7 -125 2.3 -2.53 46
mask -128 1.65 -1.4 -126.67 2.05 -1.4 55
sign -121.6 1.65 -8.4 -123.8 1.7 -8.4 54
tread -125.3 0.5 -5 -127.5 0.4 -6 60
profile -127 0.4 -3 -127 0.4 -6 50
book -116 1.65 -64 -115.55 1.1 -63.3 48
easel -128.8 1.65 -67.15 -129.9 1 -67.15 80
paint -129.3 1.15 -66.55 -129.91 1 -66.92 40
```
