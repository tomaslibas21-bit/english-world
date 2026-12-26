New light needed for Puerto Colibrí, town east (airport forecourt, taxi rank and welcome sign).

# Puerto Colibrí · from the terminal to the avenue

Round two, eyes-es-1. Started from `origin/realistic-sample` at edb71bce7. I followed the shorter time limit in the order and stopped on the early call. I covered the outside only, x 100–175 and z −30 to 5. The filling station, booth beyond z 5, airport interior, cars and people have their own owners. I included the stand's fare board centred at z 4.92. No tomas.md in this checkout.

The three biggest problems were the unreadable taxi fares, carts running through a planter and through each other, and duplicate hanging signs cutting into the columns. All 24 second-look marks are at least 7.5/10, subject to the lighting and coverage limits below.

## Before touching the scene

- Luggage trolleys at arrivals. A traveller walking past the bin sees carts parked through a pot. In the built east pieces the last upright runs up through (132.95, −14.03), only 27 cm from the axis of the clay pot (132.9, −14.3). The rim has a radius of 50 cm. Adjacent steel decks at the same height (0.314 m) overlap by 59 cm. The turquoise plates are 46 cm wide with a gap to either upright.
- Both suspended wayfinding signs have two complete wooden frames in the same place. In `town/east.ts`, each call to `board` adds a box centred at local z = 0.03 − 0.03. Outer ends at z −13.61 and −2.39 come within 14 and 4 cm of the column axes (radius over 20 cm), even before allowing for braces.
- At the taxi crossing the two stone borders in `town/east.ts` are level at y 0.0293. The brickwork beneath rises from 0.026 to 0.02985 across each one. The surfaces cross about 5 cm before the inner edge.
- First-round checks. The five fares recorded by hunt-signs-es are still in the built list ($100, $120, $100, $120, $120 in board order). Airport changes in hunt-es-r6 concern the interior. I left the shared movement and shader work alone.

## Cameras

Use `tools/real/town_at.mjs`, computer 960×540 and `--phone` 768×432. A is the terminal, T the taxi stand, R the road. T1 repeats the town-taxi target. The others have an eye height of 1.65 m.

```json
{
  "A1": [[132.2,1.65,-8],[122,1.7,-8],59],
  "A2": [[121,1.65,-8],[134,3.8,-8],56],
  "A3": [[128,1.65,-1],[146,3.6,-8],58],
  "A4": [[132,1.65,-10.7],[133.2,0.95,-13.7],55],
  "A5": [[132.2,1.65,-5.7],[133.25,1.2,-5.55],55],
  "A6": [[131.7,1.65,-4.3],[133,0.72,-3.3],60],
  "A7": [[126,1.65,-12.3],[128,2.95,-12.4],53],
  "A8": [[129.6,1.65,-19],[134,2,-23],60],
  "T1": [[116.5,2.2,-7.4],[125,1.7,-1],42],
  "T2": [[130,1.65,-6.3],[125,1.45,0],54],
  "T3": [[124,1.65,-3.2],[125.95,1.8,0.95],52],
  "T4": [[125.5,1.65,4.7],[127,1.55,4.92],59],
  "T5": [[127.5,1.65,1.4],[129.4,0.8,2.7],53],
  "T6": [[128.6,1.65,4.4],[126,2,0.8],55],
  "T7": [[121,1.65,-1.7],[124,1,-1.5],56],
  "T8": [[131,1.65,-1],[125,1.1,1.6],58],
  "R1": [[130.3,1.65,-8],[109,1.2,-8],50],
  "R2": [[123.7,1.65,-6.7],[127,0.25,-4],55],
  "R3": [[120,1.65,-12],[115,1,-13.5],56],
  "R4": [[114,1.65,-8],[100,1,-8],54],
  "R5": [[109,1.65,-3.8],[107,1,-1.4],57],
  "R6": [[101,1.65,-10],[127,2,-7],57],
  "R7": [[117,1.65,-15],[128,1.3,-23],58],
  "R8": [[131.5,1.65,-27.5],[121,1,-16],55]
}
```

## Before · looking from the kerb and the doors

I checked the meshes at the listed eyes with a separate depth pass, then checked the game with the normal textures, lettering and lighting. The depth pass uses the built triangles and solid sign rectangles, so I judge text in the game only.

- A1 · 6/10. Looking out from the doors, both boards run out of the picture at the ends. The road reads clearly through the centre.
- A2 · 5/10. From the kerb the two signs run into the posts. The shaded entrance is easy to find.
- A3 · 5/10. At an angle the wall lamps hang in space. Each of six iron plates ends at x 133.858, leaving 14.2 cm of air to the plaster at x 134.
- A4 · 3/10. Up close, the trolley handles disappear into the planting and the panels hang loose.
- A5 · 6/10. The cash machine has a big blank blue face and little indication of what the parts do.
- A6 · 8/10. The bags and bench sit down well on the paving.
- A7 · 5/10. A post takes the end of the arrivals board when approaching from the side.
- A8 · 7/10. Repeated arches, but the openings and the line of the walk are clear.
- T1 · 7/10. The rank has a strong silhouette and flowers against the shade. The Salidas frame disappears into the column.
- T2 · 6/10. Even the back of Salidas cuts the round shaft beside the driver.
- T3 · 8/10. From the talk approach the driver, taxis sign and shaded seats are easy to pick out.
- T4 · 2/10. From 1.5 m the phone shows the ends of two prices and no complete destination. The climber hides even the heading.
- T5 · 8/10. Suitcase and chairs by the bench sit well in the shade. The legs clear the posts.
- T6 · 6/10. Looking up through the shelter, blue sky shines between boards under the tiles.
- T7 · 6/10. Clear view to the driver, but the transition between brick and stone breaks up on the approach.
- T8 · 7.5/10. The side view catches a column across SITIO, a normal occlusion. The driver and cars are easy to see.
- R1 · 8/10. A straight view from under the eaves through the open centre of the crossing.
- R2 · 6/10. Low diagonal across the other end of the apron. Here too the stone sinks below the brickwork.
- R3 · 8/10. A tidy corner and a clear turn onto the avenue.
- R4 · 8/10. The stripes stand out even at a distance and land on the two walks.
- R5 · 7.5/10. Plain paving in front, with a clear kerb and the street lamp at the corner.
- R6 · 6/10. The roof and frieze read from the avenue. The high name has only a 2 cm cube behind a 9.4 m sign.
- R7 · 5/10. The tree trunk cuts both lines of the welcome sign from the bend in the full phone view.
- R8 · 7/10. The walk is clear but branches emerge through the back of the welcome sign.

These are paired marks for the phone and computer geometry, checked with the full game as the views finish drawing. The comparison pass at 640×360 includes the paving, building and fixtures. It omits vegetation and actors. In particular T4 would score too high without the normal phone picture. The support at (126.75, 4.48) hides one edge, and the flower sprays centred at (126.6, 4.62) cover all the names on the sign behind it at x 126.944. No prices or dialogue need changing.

## A closer look before the changes

T4 comes first. The fare board hides the information a learner is likely to look up before speaking to the driver. Its lettering is 34.4 cm **behind** the centre of the climber. Both the steelwork and the plant are in the way. A4 is next, then the overhead signs and wall fixtures, the crossing, the ATM and the roof seams. The original geometry fails all eight assertions in `npx tsx tools/real/check_forecourt.ts`.

The complete phone render changed two assessments from the initial depth pass. R5 is **8/10** with the mural and tree pits visible. R7 is **5/10** looking into the welcome sign from the bend. A trunk crosses the middle of “¡Bienvenidos a Puerto Colibrí!” and hides the middle of “Caribe Mexicano”. The geometry pass alone misses that obstruction.

## Repairs and proof

Paths are relative to `src/game/real/`. The shape checks use the assembled east kit before lighting.

- **T4 · Fares.** In `town/east.ts` I brought the stand to (126.05, 4.72) on the same paving, just behind the line of the SITIO posts at x 125.95. I narrowed the foot spacing to clear the pot. Lettering now sits 60.6 cm ahead of the climber centre. The clearance check counts the heading and all five fares. Text and prices are unchanged.
- **A4 · Trolleys.** In `town/east.ts` I fitted four carts between the two existing pots, tapered the rails, put the front tyres under a crosspiece, extended the coloured panels to their uprights and folded all but the leading deck against the handles. The minimum conservative clearance to a rim went from −46.4 cm to +14.6 cm. There is now just one horizontal platform, so the steel surfaces no longer lie on one another.
- **A1, A2, A7, T1, T2 · Where to go.** In `town/east.ts` I brought both hanging signs 90 cm towards the middle of the span and gave each its reverse lettering on the same frame. The two broad wood faces per frame used to be four. Both faces still carry each bilingual label. The measured clearance to the shaft is now 83.3 cm for Llegadas and 73.3 cm for Salidas, up from −6.7 and −16.7 cm. At A1 the full widths fit under the beam.
- **A3 · Wall fittings.** In `town/east.ts` I seated all six lantern plates and the two small steel housings on the wall, clear of the drainpipes. Twelve side edges of the plates now run 1 mm into the plaster. The back edge of each housing reaches x 134.003, formerly 133.89.
- **R6 · Airport name.** In `street.ts` I replaced the tiny placeholder cube with a painted backing, 9.5 m × 1.23 m, from x 133.866 to 134.002. It spans the wall behind the 9.4 m × 1.15 m lettering and stops 6 mm behind its face. The roof and the lettering stay in place.
- **R2, T7 · Paving.** In `town/east.ts` the two end strips take their slopes from the outer segments of the brickwork. The minimum difference at the corners went from −0.546 mm to +2 mm. The strips and bricks now have the same gradient throughout their shared length. No changes to the road profile or the kerbs.
- **A5 · Cash machine.** Both tiers showed a blue rectangle and a single black bar from arm’s length. In `town/east.ts` I used the existing sign system for a welcome screen in its bezel, set twelve keys on a ledge and separated the card reader and cash slot. This is still a street prop. No new interaction or instructions.
- **T6 · Taxi roof.** In `street.ts` I closed the 8 mm gaps between the nine underboards. The top tiles are one-sided, so these gaps used to show blue sky even under solid tiles. The boards now share their edges in both height and depth, with the same nine quads and the variation in wood tone.

### Checks on the assembled forecourt

`npx tsx tools/real/check_forecourt.ts` passes ten checks, including one lowered cart deck (six before) and a maximum 0 mm opening under the tiled roof (8 mm before). These are geometry checks. The price check measures the streetward offset from the flowering post. Individual moving sprays also need a visual check.

With the same x/z bounding rectangle applied to the east kit, the original 140,864 fixed triangles became 140,292. The phone subset fell from 69,348 to 68,776 and the coarser phone subset from 50,890 to 50,678. The screen adds one sign quad. There are no new textures, shader changes or downloaded assets. The busiest original phone view here was T8 with 500,876 triangles. The full A1 desktop view had 1,144,319.

The first `npx tsx tools/real/walkmap.ts` rebuild used 1,378,740 town triangles. The packed file is 123 KB and the read-back and `--check` both pass. It must be generated again after combining branches that change other streets. The game TypeScript check printed nothing.

## Second look

I repeated the same 24 eyes on both sets of meshes. Marks cover what both tiers share. For texture and lettering I also used the town sample. The original game shots cover all 24 on phone and A1–A7 on computer. After the first eight repairs I got phone shots of A1–A5, A7, T1–T4, T6–T7 and R1–R7, plus desktop T4, T9 and A4. I used one frame per camera for this second pass, with film and baked light off. This is a check of the shapes and the sightlines. Shadows on the changed parts still need a look after the bake. The rest of the comparison uses the 640×360 triangle views described above.

- A1 · 8/10. Both signs now fit, with the road straight down the middle.
- A2 · 8/10. You can see daylight between the columns and the signs. The middle of the entrance stays open.
- A3 · 8/10. The iron plates meet the plaster, including in the low raking view along the glass.
- A4 · 7.5/10. The foreground plant still masks parts of the handles, but the rims clear the carts and each panel fits its frame.
- A5 · 7.5/10. Card, cash, keypad and welcome screen are distinct. At this distance the lettering looks a bit soft.
- A6 · 8/10. No change to the bags, the bench or their feet.
- A7 · 7.5/10. The brace clears the sign. The close crop now loses the far end of the frame.
- A8 · 7.5/10. The arches still repeat. Real recesses, reflective glass and the continuous walkway carry this view.
- T1 · 8/10. Clear departure sign at the edge, with the rank and its flowers in the centre.
- T2 · 8/10. The reverse side of Salidas clears both columns.
- T3 · 8/10. The driver's approach and the view of the seats under the tiles stay open.
- T4 · 7.5/10. This eye now stands about half a metre from the board. The three centre rows fill the picture, with some softness at this magnification.
- T5 · 8/10. The suitcase still clears the chair legs and roof supports.
- T6 · 8/10. Continuous planks overhead with no strips of blue sky.
- T7 · 8/10. The line along the crossing stays level with the bricks all the way to the yellow kerb.
- T8 · 7.5/10. The near column still masks part of the back of SITIO. The route around it is clear.
- R1 · 8/10. Clean sight down the avenue from the eaves, with the taxis on the left.
- R2 · 8/10. Both ends of the crossing have a continuous pale border.
- R3 · 8/10. The gutter and curved kerb make the corner easy to read.
- R4 · 8/10. The stripes stand out against the road and the trees beyond.
- R5 · 8/10. The tree pit and mural give the walk a distinct landmark.
- R6 · 8/10. The full airport name has a narrow painted rim against the plaster.
- R7 · 7.5/10. A foreground palm still covers the extreme right in this oblique view. The middle of the sign is visible below the canopy.
- R8 · 8/10. From behind, the sign is tucked away in the shrubs with a clear walk beside it.

I checked the same reading distance as the old T4 with T9 at `[[124.55,1.65,4.7],[126.05,1.6,4.72],57]`. All five destinations and prices now read on both devices. A diagonal phone view from (123.45, 1.65, 2.38) confirms this. On computer I could still see a pink spray above TARIFAS and leaf tips across Hotel in T9, so I checked the actual sprigs too.

### The welcome sign on the bend

In `town/props.ts` I moved the board off the paving onto the small patch of grass at (123.35, −17.08), below the branches. Both feet are in the grass, with their bases 4 mm below the surface. The face is 3.7 × 1.36 m, down from 4.4 × 1.6 m. I kept both lines of the original text. The trees stay where they were.

For these last two eyes I added the near trees from `planting` to the phone and computer depth views, treating whole leaf cards as opaque. I clipped their triangles to the oriented frame box. **27 computer and 22 phone wood triangles** passed through the old frame. Zero do now on either tier, even counting the leaf cards. For R7 I cast 101 evenly spaced lines to the middle 92% of the sign against the trunk discs. 51 were blocked before and nine now. From (121, 1.65, −9) looking at (123.35, 1.5, −17) at 55 degrees, the entire front and both supports are clear on both tiers. These checks cover static plants. This last move happened after the textured shots.

I rebuilt `town/ways.json` with the welcome posts in place. The file passed its read-back. I flood-filled the cells from (130, −8) with four neighbours, 34 cm of clearance and at most a 30 cm step, inside x 100–134 and z −30 to 5. All 12 probes connect on both maps, including the driver approach, T4, T9, the trolley and ATM eyes, both sides of the bend, and (105, −8) on the avenue. The earlier map also passed all 44 named routes in `walk_town.ts`. I stopped its random run for the second build.

### The last leaves across the fares

I shortened the sprays on the airport pergola in `plants.ts`, before any other climbers are populated. Same number of plants, same random draw order, same stem and bed. The route past the board stays open.

With the sign in its new position, the untrimmed near leaves still put 27 computer and 13 phone triangles through the wooden frame. I checked the frame and each printed rectangle separately against the transformed bougainvillea meshes, allowing 2.5 mm on each side of the ink. **Zero leaf triangles now intersect the near frame or any printed row** on either tier. T4 and T9 in the two depth views also show clear faces. The more distant phone mesh has three leaf triangles in the back of the frame, none reaching the printed face. I left those alone. This is a conservative test on full leaf rectangles without wind. The final trim was checked with geometry after the textured T9 close-up.

The final `npx tsc --noEmit -p .` passed with no diagnostics.

## Final checks and handover

The final `npx tsx tools/real/walkmap.ts --check` reported that the map fits the shapes. All ten checks in `check_forecourt.ts` passed again. `npx tsx tools/real/walk_town.ts 0` passed all 44 named routes with zero jerks. No random routes were requested in this final run.

I also used the same `walkTo` function on ten local paths, walking and running each at 12 and 60 frames per second. They cover the doors to the driver, driver to T9, T9 to T4, back to the terminal, the carts, the bend in both directions around the sign, the avenue and the cash machine. All 40 runs finished. Across 7,819 steps the closest sampled distance from the body centre to a hard shape was 48 cm.

### Outstanding

- The east light sheets need a fresh bake. Check contact shadows at the posts, folded carts and brackets afterwards. The final welcome and vine changes were checked with geometry. The full desktop render covered only the views listed above.
- Some phone shots exceeded 515,000 triangles immediately after a camera jump. The highest was A1 at 705,035, with T9 at 637,284. The normal `town_at.mjs` takes four warm-up frames. My second pass took one frame per position. A jump over 7 m can trigger a shadow redraw in `stage.ts`, counted in the sample render. The two runs cannot establish the change in settled cost. I left the shared renderer alone. The fixed geometry fell by 572 triangles in the measured area and the five changed game files together grew by 1,325 bytes before compression.
- The close phone lettering is soft at the ATM and within half a metre of the fares. I kept the shared atlas and resolution. A palm still crosses one edge of the welcome sign from an oblique angle.

### Sound

I found no mismatch between the five fares and the earlier signs report. The taxi conversation approach, bags, seats, glass, tree pits, drains and crossing to the avenue all worked from the tested positions. No seats, people, doors, conversations or road alignments moved.
