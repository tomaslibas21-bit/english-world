New light needed · Maple Harbor town/centre (brightness and colour, both tiers)

# Maple Harbor on foot · eyes-en-3

I took the coordinate limits as the exterior walk. Market means the farm stands on this side of the square and the vendors on Main Street. I left the separate Harbor Market store and room interiors out of this exterior pass. Fifty minutes per the order. I started at the fetched realistic-sample tip edb71bce7. The sample config needs REAL_EDITION=en. The first round fixed the bandstand approach in play.ts and town/solid.ts. I retained that route, all doorways and all occupied places.

## Findings and repairs · worst first

Scores here are the initial marks out of ten. Paths in the repair notes are relative to src/editions/en/game/real unless noted.

### 5.5 · Main Street · o1, o6, o7

Main Street at x 46. English town/props.ts originally built a pale concrete strip with five yellow bands across 9.2 m of pavers. Cars brake at x 46 in town/traffic.ts, so I kept the hump and its approach.

Main Street · town/props.ts. Kept the crown at y .095 m and the same footprint and let the ends return to street level over 30 cm. Four wedges of the existing worn road paint face with traffic, two in each lane. I checked the normals and the vertices against the five-point profile. Paint clears asphalt by at least 5 mm. Still 48 drawn triangles. The centre paint slot stays empty so later pieces keep their light.

### 5.6 and 6.1 · Bicycle baskets · s2, s6, s8, o4

Square at (14.74, −16.9). The shared bike in src/game/real/town/things.ts uses a solid of revolution for its basket, 37 cm across and 21 cm high. Its nearest rim is 31.5 cm ahead of the frame origin, right by the steering tube. No separate support. The teal bike at Brightline used the same basket.

- Rack · town/centre.ts and maple/street.ts. The pink bike gets an open, flat-backed basket with clipped corners, a bound lip and a darker inside. It follows the bike's lean. 29.2 cm across by 24.4 front to back by 17.5 high, 7.5 cm above the mudguard. I measured y .915–1.09 from the generated mesh, 112 triangles in place of 120. The shared bike and the other loads stay as they were.
- Office rack · maple/street.ts, maple/s6-brightline.ts, town/centre.ts. Both active bikes in this district that had the round tub use one fitted basket now, each with its own steering angle and lean. On the teal bike it spans world z .554–.854, leaving 14.6 cm to the wall plane at z 1. Its floor at .913 clears the rack's top at .924 by horizontal offset (rail centred at z .38). Both bikes retain their stands, wheels and positions.

### 5.8 · String lights · s1, s7

Square at (30, −16). In English town/square.ts the 10.2 cm wooden shafts start at WALK_Y. Both metal pieces were at the far end, over four metres up. The market canopies have boots at ground level.

Square · town/square.ts. Reused the metal at the tops for a socket and a simpler rain cap. All five supports on this one bandstand rig have a 16.6 cm foot from y .152 to .344, checked from the generated vertices. This includes the two far ends of strings running north past the walk limit. Same shaft, cord attachments and triangle count.

### 5.9 · Dark door panels on phones · b1, b2, p4, t2

The bank, police station and post office entrances all discarded the fronts of their raised panels on phones, revealing boards shadowed by the missing faces. Compare b2 to b8, p4 and the bottom of t2 to t8. In maple/house.ts, maple/bank.ts and maple/s6-police.ts only these three entrances now keep the front and two upright bevels in exchange for four narrow backing edges. All mesh positions stay identical. I built the openings both ways and compared positions, front normals and triangle counts. The bank and station each show 12 lit faces with 322 phone triangles instead of 346. The post office shows four with 274 instead of 282. Desktop counts stay 982, 982 and 502.

I sampled the green channel at the centre of each face's packed rectangle on public/real-en/light-centre-s.webp. The mean brightness code out of 255 goes from 56 on the exposed backing to 130 on the bank panels, 59 to 124 at police and 62 to 118 at the post office. This measures the inputs to the shader. The main set of repeat cameras was already loaded when I made this fix.

The full type check found one other caller of field() in the shop window helper. I made the new flag default to false there, preserving the existing panels for every place outside these entrances.

### 6.0 and 6.4 · Station wall and beds · p2, p4, p6, p8

The scooter looked as if a spiky plant were growing from the seat. The old planting points at (65.2, −18.2) and (50.8, −18.2) are inside the new hydrangea beds. Green patches floated ahead of the stone.

- Police foundation · town/buildings.ts. Four Mexican red-paint flake decals at z .063 hung 2 cm ahead of the .043 granite face defined in maple/house.ts. Removed just those four. Checked the generated YEARS list for flake vertices at that plane. None remain. No change to leaf shadows or walls.
- Station · maple/s5-land.ts. Omit only the old grass placements in these two beds, after the random draws. Recounted on both tiers with planting(). Three clumps became zero, all three hydrangeas, both ferns and the mums remain. No change to the scooter or its parking.

### 6.7 · Patrol car · p1, p7

The car at (54.15, −17.6) had POLICE alone on each side.

Cruiser · cars/pictures.ts. Kept the door paint in the existing 512 × 96 patch. A smaller town line over POLICE, a brass rule and unit 07 in navy. I chose 07 for the single station cruiser. The model uses the same paint on both sides. No extra texture, lettering mesh or shader.

### 6.9 · Farm stand and newsstand · m4, m6

- Farm Fresh · town/produce.ts. The exposed husks were flat colours from root to tip. Added a darker throat and a brighter turning edge on the existing vertices. The box at (47, −35.6) now has 72 shaded blades. No additional vertices, changed seed sequence or new texture.
- Newsstand · town/centre.ts. Kept two copies of each of the 12 covers but broke up the mechanical diagonal pattern. I counted neighbouring pairs in the built SIGNS array. All 21 horizontal pairs are distinct now, up from 12, with the same 24 slots and artwork.

## What still needs a look

- Check contact shadows again under the new light, particularly where metal meets brick. The lamp shadow on the police door and the glass at the office merit another look after baking.
- Corn tips and hydrangea petals still have angular edges at arm's length. I kept the original triangles. The small town line on the patrol car is easier to read when close. An existing bench breaks the view from the food truck to the stairs. It is an occupied place and both approaches remain open.
- The tree occupies most of m7. It is a useful check of bark at eye height but a poor overview of the stand. I used m1, m2 and m8 to judge the stalls.
- At the early cutoff I had reviewed 12 phone repeats and one desktop repeat. The main changes have matching phone frames. The last door adjustment has the geometry and light checks above only. The new bank, police and post office door close-ups and the remaining desktop repeats had not finished. I left these views without new scores.

## What held up

Doorways, ramps, steps, window joins, wheel contact and the routes past occupied benches held up in the views and approach tests. The post office transom and the bandstand trusses read especially well from across Main Street and the square.

## Checks on foot

Baseline map check with the English edition hook · 1,056,698 triangles, map fits.

I added office and police to the English doors.ts test, plus two 5 cm sweeps across the hump and up the bandstand. Running `node --import tsx tools/real/maple/doors.ts` before the repairs, the four door approaches have 0.93–0.98 m of clear width on axis with a maximum step of 13 cm. The bandstand has 1.02 m and 20 cm, Main Street 1.02 m and 1 cm. The baseline TypeScript check printed nothing after filtering audio.

## Map, light and cost

- Rebuilt only the English town/ways.json with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/paths.ts`. Round trip succeeded, 43,610 uneven cells. Repeated with `--check` after the panel changes. The signature fits at 1,056,682 triangles, down 16. Regenerate from the combined geometry at integration.
- Compared decoded heights, subcells, wall distances, low obstacles and tops to edb71bce7. Of 1,343,023 cells, 123 differ, all at the hump, two baskets and five post feet. The 14 wall-distance changes are at bikes and all increase clearance. The eight cells beyond z −36 only have fine floor changes at the two northern anchors of this same set of lights.
- All 15 sweeps in tools/real/maple/doors.ts pass on the new file. Bank, post office and Brightline have 93 cm of clear width on axis, police 98 cm. Each has a 13 cm maximum step. Main Street and the bandstand have 102 cm clear and a maximum step of 1 and 20 cm respectively. These figures match the original.
- Compared the packed rectangles of all 36,122 centre pieces in `buildTown().centre.pack(2048)` before and after. No x, y, width or height changed. Please rebake the centre because the geometry within those rectangles changed. The centre kit's visible fixed triangles on computer went from 260,068 to 260,052. Separate savings include 56 triangles on phone doors, four decal quads and three plant clumps.
- The packed map grew 28 bytes. Added source lines under the English look total under 6 KB before subtracting deletions. No additional pictures, shaders, downloads from elsewhere or resolution changes.

The 49 initial frames peaked at 316,689 phone triangles and 707,895 desktop triangles. The 12 repeat phone views peaked at 421,356 in o1. The repeat phone captures have fewer settling frames so counts are not directly comparable. The fixed geometry comparisons above isolate the actual changes.

The full `npx tsc --noEmit -p . | grep -v audio` run after all edits printed nothing, with status 0 from tsc. `git diff --check edb71bce7` was clean. The desktop repeat o7 drew 655,254 triangles, down from 655,318. The English `walk_town.ts 300 7` run completed all 44 stair and platform routes with zero failures. I stopped it during the random walks at the early cutoff. There is no result for that part.

## Marks by view

I inspected 49 initial frames, 36 phone and 13 desktop. I repeated 13 views at the same camera positions. Each line starts with the original mark. A second mark means I inspected that camera again.

### Main Street and the office

- o1 · 5.5 · The broad yellow and pale bands read as a barrier across the bricks. Its near end has no side. **After 8.0** · Worn white wedges follow the crown. The taper meets the gutter and the crossing stands out again.
- o2 · 8.0 · Clear office entrance, a little repetition in the upper floors.
- o3 · 7.8 · You can tell which way to open the glass door. The lobby beyond looks rather empty.
- o4 · 6.1 · The teal bike outside Brightline has the same bucket, visible behind the people at the window. **After 7.8** · Shorter, narrower load above the teal mudguard. There is a gap to the rack and glass, the cane is dark in shade.
- o5 · 7.6 · The plant inside the side window is soft at arm's length.
- o6 · 5.5 · From the other lane the same conspicuous yellow stripes run curb to curb. **After 8.0** · From the other lane the white wedges turn the right way, the asphalt blends down to the bricks.
- o7 · 5.5 · Looking west, the hump's alternating paint is more prominent than the crossing ahead. **After 8.2** · The westward view now leads to the distant crossing. The low slope and white paint remain visible in tree shade.
- o8 · 7.8 · Crisp office name and reflection. The street tree hides the end of the rack.

### Square and bandstand

- s1 · 5.8 · Bare timber meets the brick with only a sliver of shade and no attachment. **After 8.0** · A dark sleeve and flared foot sit flush with the pavers, with a ring of shadow.
- s2 · 5.6 · A wooden bucket hides the handlebars and appears to balance on the pink mudguard. **After 8.0** · There is air above the mudguard. The handlebar and the turned rim are distinct.
- s3 · 7.6 · The roof trusses and ironwork read well against sky. An existing bench breaks the straight sightline from the truck to the steps.
- s4 · 8.0 · Clear edges to the treads, a little bright on the nearest white post.
- s5 · 7.8 · Baskets hang visibly from the roof. A few rail spindles look identical.
- s6 · 7.5 · The bikes sit between the hoops from behind. The pink load still reads as a pail. **After 7.9** · The new basket follows the lean and the top sits below the grip. The bikes clear the rack.
- s7 · 5.8 · The brown pole ends abruptly next to a properly seated street lamp.
- s8 · 5.6 · Looking into the basket makes the continuous round wall especially obvious.
- s9 · 7.7 · Market and players look settled beneath the awning. The foreground lamp masks a few letters from here.

### Bank

- b1 · 6.7 · The clock and sign distinguish the bank from the street but the deep black doors detract.
- b2 · 5.9 · Two black leaves inside a walnut frame. The panels look like missing textures.
- b3 · 7.7 · Sturdy ramp rails and joined bases. Hard reflections blur the view into the room.
- b4 · 7.6 · A little bare between the lamp and the side window, good stone joints.
- b5 · 7.7 · Clear path between buildings. The warm window lacks detail from this angle.
- b6 · 7.5 · Petals look angular up close, good change from shade to sunlight.
- b7 · 8.0 · Clear white columns and visible grain in the panels even from across the street.
- b8 · 8.1 · The wood shows on all 12 panels. ATM privacy screens read as flat plates.

### Police

- p1 · 6.7 · The door reads clearly from the curb but could belong to any police force. **After 7.7** · POLICE and 07 clear the handle. The town line is small at phone size, legible in the crop.
- p2 · 6.4 · Spikes appear to sprout from the scooter seat. On both tiers the English planting pass converts agave to grass (maple/s5-land.ts). Two grass clumps at (64.84, −18.20) and (65.32, −17.84) crowd the hydrangea. **After 8.1** · Pink and green flowers behind the seat, a clear gap at the wall and no stray flake.
- p3 · 7.7 · Distinct entrance, lamps, flag and shutters. Fleck on the right, camera p6 shows it better.
- p4 · 6.6 · A similar fleck beside the pumpkin. The lantern's shadow looks nearly black on the dark door. **After 7.7** · Clean stone beside the pumpkin. The lamp still casts a hard shadow. This run predates the door fix.
- p5 · 7.9 · Tires, grille, mirrors and the nearby planting read well. The lettering lacks an identifier.
- p6 · 6.0 · From behind the scooter a mint-green fleck stands proud of the granite. **After 8.0** · Granite joints remain visible behind the scooter. There is a little bare soil at this end of the bed.
- p7 · 6.7 · The door is bright and sharp but anonymous.
- p8 · 6.4 · Several clumps of pale blades swallow the hydrangea. Clear noticeboard and hinges.

### Market and newsstand

- m1 · 8.0 · Good sag and support at the apple canopy, a rigid line of fruit boxes below.
- m2 · 7.7 · Labels and fruit agree, the rows of pears look very orderly.
- m3 · 7.9 · The Farm Fresh canopy fits against the building. Square-edged timbers show below the counter.
- m4 · 6.9 · Pumpkins have real ridges but the corn husks beside them look like cut paper. **After 7.5** · Darker husk bases and highlights along the folds give the corn some depth. Tips still look stiff in the crop.
- m5 · 7.6 · Solid wheel contact, almost blank side panel under the truck sign.
- m6 · 6.9 · The same five covers recur in the same order diagonally down the display. **After 7.9** · Booklets still sit neatly on the rack. The diagonal run of identical covers is gone.
- m7 · 7.7 for the bark · A trunk fills this chosen view, so it only tests the tree beside the stand.
- m8 · 8.1 · Lines from the canopy feet match the brickwork. One pole masks the seller from here.

### Post office

- t1 · 8.1 · Post office sign, both pots and the bike fit the frontage. The door itself is quite dark.
- t2 · 7.7 · Readable handles against glass. Flat dark panels below.
- t3 · 7.6 · Saddle bags clear the bin. Very thin wheel detail at phone size.
- t4 · 7.6 · Clean brick and window joins. A passerby hides part of the second pot.
- t5 · 7.5 · The post office scooter clears the bed. The hubs look flat in shade.
- t6 · 7.6 · The bush fills the narrow gap between the buildings. Blooms are soft.
- t7 · 8.2 · Distinct entrance, lamps and transom. Bin partly masks the rear wheel.
- t8 · 8.0 · Fine reflection and clear brass on blue. Blooms are a little angular.

## Camera key

Phone 1–6 at 640 × 360 and computer 7 onward at 960 × 540. Eye y 1.65 m. Each entry below gives eye x,z then target x,y,z. Vertical angle 55° unless given. Use tools/real/town_at.mjs with --phone for the first set.

```
b1  13,-10.5 → 13,3.3,0
b2  13,-2.35 → 13,1.6,0
b3  7,-2.3 → 9,1.4,0
b4  19,-2.45 → 17,1.4,0
b5  21.4,2 → 20,1.2,5
b6  4.6,-1 → 6,1.35,2
b7  8,-6 → 13,2.3,0
b8  15,-2.5 → 13,1.65,0
m1  17,-28 → 10,1.65,-28
m2  12.25,-28.5 → 10,1.1,-28
m3  45,-30 → 46,1.6,-36
m4  47,-34.2 → 46,1.22,-35.4
m5  33,-13.1 → 33,1.7,-17
m6  42,-15 → 42,1.45,-17
m7  14,-25 → 10,1.55,-28
m8  42,-32 → 46,1.6,-36
o1  41,-6 → 46,0.2,-8
o2  51,-10 → 52,4.6,1 62°
o3  52,-2 → 52,1.6,1
o4  43,-2.5 → 47,1,1
o5  61,-2 → 58,1.2,1
o6  49,-10 → 46,0.4,-8
o7  53,-9 → 45,0.8,-7 44°
o8  45,-5.7 → 51,2,1
p1  54,-14.5 → 54,0.96,-17.6
p2  61.6,-16.3 → 63.4,1,-17.8
p3  58,-10 → 58,3.45,-19
p4  57,-16.1 → 58,1.7,-19
p5  51,-16 → 53,1.1,-17.65
p6  64.8,-16.6 → 63.6,1.1,-18.3
p7  56.3,-14.5 → 54.1,1,-17.5 42°
p8  62,-16 → 63.4,1.1,-18
s1  29,-15.1 → 30,0.55,-16
s2  13.15,-15.6 → 14.75,1,-16.5
s3  30,-20 → 30,3.25,-30 60°
s4  27.5,-24.5 → 30,1.8,-28
s5  36,-33 → 30,2,-30
s6  16,-20 → 15,1,-17
s7  31.45,-14.6 → 30,1.2,-16
s8  13.6,-16.9 → 14.7,0.98,-16.33 46°
s9  21,-19 → 30,2.4,-30
t1  30,-10 → 30,3,0
t2  29.5,-2 → 30,1.55,0
t3  24,-2.4 → 26,1.35,0
t4  36,-2.25 → 34,1.25,0
t5  39.9,-2.3 → 38.55,0.93,-1
t6  22,-1.7 → 21.5,1.5,4
t7  24,-6 → 30,2,0
t8  32,-2.6 → 31,1.5,0
```

### How I looked

Used the English sample on port 5212, CHROME=/usr/bin/chromium, BROWSERS=2. I captured the original scene before editing, working through the first batch of leads as the other original views finished. Phone originals used town_at.mjs with --phone --size=640x360. For the desktop batch the default page wait expired. I used the same browser.mjs and sample scene with a 900 s wait, one S.windows and S.shot per view, run 3.7, film true at 960 × 540. The repeats used the single shot on both tiers with film off on phone. People can be at different points in their walk or level of detail. I compared the fixed features at full size and checked crops of the changes. This was the town camera with folk, who=none. I tested routes separately from these views. No over-the-shoulder learner or live conversations in these frames.
