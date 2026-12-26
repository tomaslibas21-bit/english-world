New light needed — clinic, airport.

# Maple Harbor rooms · rooms-en-1

I followed the assignment’s 50-minute limit and stopped at the early cutoff. I checked the four English interiors at `origin/realistic-sample` (`edb71bce7`). The sample server needs `REAL_EDITION=en` as well as the game's `VITE_EDITION=en`. No `tomas.md` was present. I treated the round-one clinic and airport changes in `hunt-es-r6.md` as leads to check in the English copies. Paths below start at `src/editions/en/game/real/` unless noted.

## Repairs

- **Gas & Go lacked its lesson cashier.** The phone sample showed a cashier with a Paco badge. The shared plan lists only `tienda`, while `src/game/world/interiors.ts` and `src/content/situations/s71b-gas.ts` use `dot`. In play `Game.ts` passes the real actors to `src/game/real/rooms/inside.ts`. Both its stand-in loop and `src/game/real/rooms/talkers.ts` hide anyone missing from that list. With Dot present, neither can show the plan’s Paco and the plan lacks Dot. In English `rooms/room.ts` I now copy just the gas-station entry with `dot` at this till. I loaded the two `PLANS` exports separately with esbuild. The English one now lists Dot and the shared one still lists Paco. Both keep (−3, −3.8) facing the same mark (−3, −1.7). `tools/real/check_goods.mjs` now also checks this ID. The repeat phone sample now shows the existing female stand-in under Pay Here. The portrait approach shows her face above the learner's shoulder. I verified the plan and the views. I did not play through a purchase. No change to a character, the lesson or the light.
- **The airport plants came into the lens at the split for arrivals.** Walk north from the compass to (0.14, 5.17), yaw π, pitch 0.12. Seed heads from the round bed loom into the right edge. The taller divider and both bench beds had the same problem. In `rooms/airport.ts` I opted those four beds into shorter grass in `maple/r-airport.ts`. Stems and blades grow to 55% of their old height with the same width, spread, number and distribution. The carousel and outdoor planting stay as they were. `tools/real/check_reeds.ts` failed in all eight bed/tier combinations at the 1.65 m eye line, then passed all eight. The entrance now peaks at 1.152 m and the divider at 1.294 m on both. Arrivals and departures peak at 1.237 and 1.231 m on computer and 1.174 and 1.183 m on phone. Geometry stays at 383,216 triangles on computer and 183,112 on phone.
- **The clinic entrance did not lead to an exam bay.** At eye height (0.1, 1.65, 1.2) the steel track strikes through the clinic name on both tiers. The English room missed the first round’s changes to the common hook shape. In `rooms/clinic.ts` I hung a return along the couch and two pleated panels on the front rail, which now meets all 18 hooks 41 cm above the cloth. The clinic name and Exam Room 1 face forwards on the track, 6 cm in front of the metal. The front opening measures 3.55 m, with a metre between the talk mark and the right curtain. Number 1 sits just before the bay and the strip ends at the exact mark. I ran `tools/real/check_exam.mjs` against both versions. All 18 hook tops missed the track before. All 18 meet it now. The nearest edge of the 66 mm strip went from 1.604 m to 0.033 m from the mark. `check_ways` passed again. In the camera sweep, neither tier looked outside the room in 9,100 frames each.
- **Other clinic contacts and letters.** The computer close-up shows daylight under one side of the level bolster and its other edge inside the incline. The bolster now follows the paper's slope. In the view back from the doctor, the reader’s bench and the play table occupied the same space, including 20 mm of solid oak in common. The table now rests on the bench between the pads at the same centre (−2.6, 0.3), with the drawing and crayons on top. The exit text broke up into dots, so it too uses a continuous sign face. Same file and light pass. Fixed geometry counts fell from 192,712 to 192,490 on computer and 117,346 to 117,228 on phone.
- **Baggage claim advertised a departing flight.** From behind the arrivals benches the carousel read “Flights 223 & 482”. The departures board, gate sign and `s64c-gate.ts` put 223 on its way to Boston. The arrivals board and `s65b-baggage.ts` put the missing bag on 482 from New York. Both faces of the sign in `rooms/airport.ts` now use “Flight 482 from New York”. Gate 8 and the boarding pass still say Boston 223.
- **A wooden block crossed the reader's shoe.** The closer look from (−4.1, 1.65, 0.18) caught an overlap the ordinary contact summary missed. I used the skinned vertices from a temporary copy of `check_folk.ts clinic --who=6 --feet --moments=6`, testing the lowest 16 cm in the rotated axes of the 88 mm cube. At (−3.2, 0.95), 9 phone and 40 computer vertices fell inside by up to 32 and 36 mm respectively. I moved just this loose block on the rug to (−3.54, 0.92) in `rooms/clinic.ts`. Zero penetrations with at least 176 mm of clearance on both tiers over six poses. The reader and bench stay put. Same clinic light pass.

## Left for others

- The camera sweep marked one jump over 1.2 m. At (17.7, −12.4) in the airport, yaw 4.900896 on a portrait phone, frame 55,757 pulls the lens from (20.554, 2.238, −12.980) to (19.321, 2.212, −12.833) in 1/60 s. This is the rear wall limit, with no tall partition nearby. The room extends to z = −13, and `Follow.update` brings a shot back in if it would see through the wall. I left the shared camera and the room boundaries alone. Neither tier saw outside in 62,500 samples each. I used esbuild with the English file overlay and `import.meta.env.DEV=false` for `check_camera.ts`, since plain Node stops in `six.ts`.
- In the first three computer pictures of car rental with guests, Mark's white coffee cup and the dark shoe contacts near the guide rack appeared without him. The basket and paper by the car have the same issue. The matching phone picture shows the owners. The customer at the right stool also appeared only on the second computer shot. `src/game/real/folk.ts` waits up to three seconds for the room guests and has no lighter model ready in the meantime. The test ran on a slow software renderer. I could reproduce the missing owners but cannot time this on player hardware. This belongs to guest loading and rendering. I left the people and their belongings alone.
- Characters are out of scope. Jake’s badge says Andrés and the computer close-up on Dr. Carter shows a rigid grey band at her neck. The doctor, rental agent and five English airport contacts have matching actor IDs. The sample also draws an extra customs officer from the shared plan, filtered in normal English play. In the clinic, `check_folk.ts --moments=12` checked through the seated reader, then stopped at `check_folk.ts:108` on an undefined count. The reader's check showed 3 mm of contact with his paper and no knee strike. I did not change people or infer a knee strike from the table overlap.

## First pass, phone

| Room | Mark /10 | What the learner sees |
| --- | ---: | --- |
| gas-station | 4.0 | The boxes have print again. The lesson's cashier and the one at the register have different IDs. |
| airport | 4.7 | Tall plumes get between the camera and the learner at the fork towards passport control. |
| clinic | 5.2 | The rail strikes through the name at aisle height. The hooks stick up. The blue strip stops in open floor. The reader sits on a bench built through a play table. |
| car-rental | 7.8 | Good working counter and key board. The clerk’s badge reads Andrés, although the lesson calls him Jake. Cast is outside this assignment. |

## Initial measurements and checks that passed

- **Clinic.** The two original 62 cm curtains left 5.04 m open across the front of the exam bay. The shared `wardCurtain` now puts its hook tops 42 cm above the cloth. English `rooms/clinic.ts` put the rail only 2 cm above it. The tops stuck 38 cm above the 22 mm rail. The original blue strip finished at (1.35, −1.60), 1.607 m from the learner's mark (1.50, −3.20) for Dr. Carter. The other route leads to Exam Room 2. `check_ways.ts clinic` passed before edits, as did all three other rooms. The 3 cm support check found no disconnected pieces before or after in the clinic.
- **Airport.** I checked both likely readings of the oval bed. I measured the highest linen or leaf vertex in each bed on the computer and phone. Before repair, the round bed seen at an angle at (1.75, 7.55) reached 1.709 m on both. The slatted divider reached 1.981 m, the two bench beds up to 1.823 m on computer and 1.725 m on phone. The oval baggage carousel island tops out at 1.403 m.
- **Gas & Go shelf, 8.0 on phone and 8.3 on computer.** The fronts already read Dory Oats, Quay Tea, Gull Crackers and more from (1.14, 1.65, 4.1) towards (1.14, .6, 3.01). They also show in the portrait walking view. The computer close-up has print down to the last row, including the soap boxes. The isolated dark gaps are places without boxes. The second ATM blocks the direct view from (2, 1.65, 4.52), inside its collider.
- Commit `852e2fbc8` already guards against reusing a canvas after the game shrinks it to a pixel. A single fresh visit to a sample room runs with thrift off. I left `goods.ts` alone and added `tools/real/check_goods.mjs` to exercise the real upload and release with thrift on. All 64 labels matched byte for byte after rebuilding at 1024 and at 2048. All box centres were opaque. The repeated test also passed the Dot check.
- **Car rental.** The key, licence, card, map, contract, pen and GPS screens are on the counter. The sign and `s71a-rental.ts` agree on $39, $45, $55, $75 and $85 per day. Three days in the compact comes to the displayed $135. The $300 card hold, GPS at $12 and child seat at $10 also match. Stools, bags and the brochure stand leave a clear route to Jake.
- **Other checks.** The airport boards show New York 482 arriving and Boston 223 departing at Gate 8. The two queue signs include the learner’s group 3. The forecourt prices inside Gas & Go read $3.49, $4.19 and $3.89 per gallon as in `s71b-gas.ts`. I checked the doctor’s clipboard, lamp, step, pain scale, glove sizes and the second exam-room sign.

The final `check_ways.ts clinic gas-station car-rental airport` with the English overlay passed all four. Triangle totals use the assembled visible pieces including the phone reduction in `thinner`. The clinic and airport need fresh light. I did not bake. No shader, asset or shared file changed. The four English runtime source files together grew by 1,096 bytes, or 517 bytes when gzipped individually. This estimates code growth before bundling.

The busiest pictures I measured were at the airport. The entrance gave 494,574 triangles on phone and the walking view gave 1,387,832 on computer, within 515,000 and 1,600,000 respectively.

The baseline and subsequent `tools/real/heavy.sh npx tsc --noEmit -p .` checks printed nothing, including before filtering audio.

## Views and marks out of 10

The marks on each line are for the same view. A dash means I have no reviewed, valid view for that cell. A fixed camera is 1.65 m high. ‘In’ and ‘walk’ follow the learner. Phone frames are 800 × 450 or 390 × 844 for entry and talk. Computer frames are 1280 × 720. I took the first set with the baked light, guests and the woman learner. The gas-station talk view is an approach shot because the sample has no close-up for a stand-in.

I prioritised a full phone pass, then repeated the problem views. The computer pass is partial, especially at car rental and Gas & Go, where the first frame with guests took 3–4 minutes on the software renderer. I used the original light for Gas & Go. In the clinic and airport I used `--raw` after the repairs. Those marks judge the shapes and lettering. The final colour and contact shadows need another look after baking. The second computer pass used the same camera positions without guests, learner or film effects.

### Gas & Go

| View | Phone | Computer | Phone after | Computer after | What stands out |
| --- | ---: | ---: | ---: | ---: | --- |
| door | 8.0 | 8.0 | — | — | Clear coffee and payment signs above the open aisle. |
| shelf | — | — | — | — | Invalid camera inside the ATM. Taken again from the open aisle in pack. |
| pack | 8.0 | 8.3 | 8.0 | — | Print and coloured bands on all three levels. A few dark gaps. Print on all three rows, also on the repeat visit. |
| in | 8.0 | — | — | — | Cartons are still legible behind the shoulder. |
| walk | 8.0 | — | — | — | The hand truck clears the walk to the till. |
| snack | 7.7 | — | — | — | A shopper covers part of the price strip. |
| till | 4.0 | — | 8.0 | — | The sample shows Paco. The actual lesson needs Dot here. The register now has the stand-in for Dot. |
| talk | 4.0 | — | 7.8 | — | The two IDs do not match at the handover. The cashier is visible over the learner’s shoulder. |
| exit | 7.8 | — | — | — | An unobstructed door, a bare shelf end. |
| cool | 7.6 | — | — | — | Repetitive bottles, but the glass strips and the water price read. |

### Airport

| View | Phone | Computer | Phone after | Computer after | What stands out |
| --- | ---: | ---: | ---: | ---: | --- |
| door | 7.6 | 7.6 | 8.3 | 8.3 | Baggage and check-in signs are easy to find. Dark stems rise into the gap. The opening and both boards are easy to see over the flowers. |
| in | 7.6 | 7.6 | 8.0 | — | Compass inlay and signs carry the route in portrait. Thin plumes are jagged. The entrance tufts sit below the slats and counters. |
| fork | 4.7 | 4.5 | 8.1 | 8.0 | Magnified seed heads enter from the lower right at the fork towards arrivals. Two tips graze the bottom edge on phone. The aisle stays clear. On computer the nearest tips now reach about 74 pixels up from the bottom instead of 380. |
| bed | 5.2 | — | 7.9 | 8.0 | A few spires loom over the asters in the round bed. Full-width tufts now sit among the flowers. |
| reeds | 5.5 | — | 7.8 | 7.8 | Dark, spindly tufts reach through the top of the divider. Short tufts clear the top rail. There are gaps between plants. |
| seat | 5.0 | — | 7.9 | — | Plumes break up heads over the benches. The sign lists departing Flight 223. The belt is easy to see over the grasses. The board now gives the arriving flight. |
| customs | 8.0 | — | — | — | Clear floor, good glazing and directional sunlight on the counters. |
| bags | 8.0 | — | — | — | Tags, pen and papers on the desk. Hands on the counter. |
| talk | 7.5 | — | — | — | Face clear, hands and arms bright in the sun, bare backdrop. |
| gate | 8.0 | — | — | — | Gate 8, Boston 223, group sign and lane agree. |
| exit | 8.0 | — | — | — | Exit and taxi signs line up well at the return split. |
| right | 7.7 | — | 8.0 | — | The long divider frames the check-in desk. Clear floor ahead. The grass sits below the slats. Check-in is visible over the learner. |
| claim | — | — | 8.4 | — | Close view of the carousel sign. Both lines fit with the luggage icon. The flight and city read clearly. |

### Harbor Family Clinic

| View | Phone | Computer | Phone after | Computer after | What stands out |
| --- | ---: | ---: | ---: | ---: | --- |
| door | 5.5 | 5.7 | 8.1 | 8.2 | Two strips of dark cloth far apart, hooks above their track. Both curtains frame the doctor. Nothing protrudes above the track. |
| in | 6.0 | 6.0 | 8.3 | — | Fine letters break up. The blue strip peters out before the doctor. The entire name is readable above the blue route in portrait. |
| rail | 4.5 | 4.5 | 8.4 | 8.3 | Steel cuts through the whole name. Both sets of hooks stick up. Both lines on the panel read intact above the bay. The desk plaque is behind the right curtain at this angle. |
| walk | 5.5 | 5.5 | 7.8 | — | The right curtain covers part of the doctor's plaque. Exam Room 1 and the doctor stay clear. The small desk plaque reads from inside. |
| bed | 6.0 | 5.9 | 7.8 | 8.0 | The head cushion sits level on an incline, step and lamp in place. The pillow now lies along the headrest. The bay has a side screen. The desk plaque is readable from the bay. |
| way | 5.0 | 5.0 | 8.2 | 8.1 | The floor number floats in the middle of the aisle. The strip now meets the opening below the Exam Room 1 sign. |
| talk | 8.0 | 7.5 | 8.0 | — | Face and clipboard clear. The computer close-up shows a rigid neck band. The curtains stay out of the conversation. |
| exit | 5.7 | 5.7 | 8.0 | — | The play tabletop grows through the bench. The exit greeting breaks up. The greeting is legible above the door and the bench has one top. |
| kids | 7.8 | 8.0 | — | — | The other low table at the window clears both seated patients. |
| seats | 7.6 | 7.9 | — | — | The second exam door is well marked. The flower heads look dark. |
| play | — | — | 7.5 | 7.9 | Close view from the play mat. Paper, crayons and pad edges are separate. The closer view revealed a block inside a shoe, now moved. The computer close-up shows the loose block on the rug away from the stack. |
| mark | — | — | 8.0 | — | Looking at Carter from the end of the stripe. Face and clipboard fill the opening. The sign by the desk is visible. |

### Car rental

| View | Phone | Computer | Phone after | Computer after | What stands out |
| --- | ---: | ---: | ---: | ---: | --- |
| door | 8.2 | 5.5 | — | — | Counter and bags clear. On computer the cup and contact shadows appear without a guest. |
| in | 8.0 | 5.5 | — | — | The lamp grazes the portrait edge. Cup and basket hang in midair on computer. |
| walk | 8.0 | 5.9 | — | — | Clear approach. The cup and paper still lack owners on computer. |
| key | 8.0 | 8.0 | — | — | Metal key on its tray with the cards and daily rates close by. |
| counter | 7.9 | — | — | — | Forms and a pen lie flat. Hands look stiff. |
| talk | 7.5 | — | — | — | The key rack reads clearly. Jake's badge says Andrés. |
| exit | 8.1 | — | — | — | Both suitcases are clear of the way out. |
| map | 7.7 | — | — | — | The map is pale. Chairs and coffee cups meet their supports. |
| car | 7.9 | — | — | — | A little flat in the headlights. Good wheel and sill shadows. |
| guide | 7.7 | — | — | — | Repeated brochure covers, distinct place names. |
