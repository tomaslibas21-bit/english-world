no new light

# Maple Harbor lettering · signs-en

Round two on origin/realistic-sample at edb71bce7. I used the requested 50 minutes as the limit. The sample config selects Maple Harbor with REAL_EDITION=en. Lessons live in src/content/situations. Paths below are relative to src/editions/en/game/real unless marked shared (src/game/real).

## Repairs and checks

- **Gas & Go.** Drivers saw Premium 4.29 and Diesel 3.99 outside, ten cents more per gallon than the clerk (s71b-gas) and the store board (maple/r-gas-station.ts). Changed the two prices in maple/s3-gas.ts. Read all four rows on both faces from (100, 1.7, 2.2) and (108, 1.75, 2.2) on phone. Regular 3.49, Plus 3.89, Premium 4.19 and Diesel 3.89. Kept Plus, a separate grade on the pump with no spoken quote. The canopy can obscure part of the name from close up.
- **Street directions.** In src/content/ask-way-lines.ts:44–45 the player walks down Center Street to Harbor Road. The very intersection said Oak St and Shore Rd. All three cross streets plus two east–west roads differed from src/game/world/layout.ts:40–47. Replaced Wharf, Oak and Bridge streets with West, Center and East streets, Shore Rd with Harbor Rd and Pine St with Station Rd in town/props.ts. Kept Main St and Oak Ave. Replayed the names and compared every blade against the nearest parallel road by position and rotation. 36 wrong faces corrected, 48 of 48 now match. Rechecked the Oak Ave handbill in maple/s6-police.ts, carrier routes and Harborview mail slot in rooms/post.ts. Kept Elm and Maple from s66 as additional postal routes.
- **Corner Pocket.** In the pool hall the display changes when the live machines replace the room props. The English canvas recorded CARRETERA / DEL DESIERTO, BILLAR, Spanish prompts, two Spanish game names and 10 m / 37 km/h after a second at unit speed. Gated the marquee, deck, instructions, coin plate, scores, lists and start sequence in shared games/arcade-things.ts by edition. Matched rooms/billiards.ts to the Pool title in arcade/cabinets.ts. The same draw calls now read Desert Road, Pool, 1 PLAYER, TOWN GAMES and 33 ft / 23 mph (10.35 m/s). Used US quarters for the decorative coin slot. The existing front and back already select “Arcade” and “Arcade games & jukeboxes” in English. Kept the first round's Spanish units and gear marks. Type check clean.
- **Arcade coin doors.** On phone the English word touched the frame. Measured y = 33–69 against 28–68 available between the rule and the top of the metal door, on both cabinets. Moved and slightly reduced the English front script only in shared games/arcade-things.ts:93. Both passed the same bounds test. Repeated games.mjs arcade --phone from (2.76,1.4,4.87) and (2.98,0.82,3.8). Read Desert Road, 1 PLAYER, LET’S DRIVE!, Arcade and QUARTERS ONLY with a gap above the plate. Also read Pool on the other marquee and tube.
- **Visitor Center.** The phone view from (−2.7, 1.66, −1.7) showed “← Restroom” beside a solid wall. The spoken answer is down the hall on the left. No hall is modeled here. I used the existing plaque in rooms/visitor.ts to identify the four actual lobster buoys on its left (maple/r-visitor-center.ts). Repeated the view, read the full label and saw the same 183,500 triangles.
- **Vehicles.** The police sedan said only POLICE. Gave the existing decal in cars/pictures.ts the station’s full name (maple/r-police.ts). Checked both directions in cars.mjs on phone from x = ±2.4. The full lettering is upright, correctly oriented and below both handles. Found a Celsius gauge on the same sheet. Converted 40/80/120 °C to 104/176/248 °F, with the same needle and spacing.
- **Vehicles while loading.** Traced shared desert/car.ts:17–22,49–51. It creates shared taxi.ts cars until the detailed garage model arrives, also on a failed load. Instantiating that fleet yielded PUERTO COLIBRÍ, A·027·PC, TAXI 027 and SITIO AEROPUERTO. Repeated the phone construction and checked MAPLE HARBOR, MH 4821 (cars/garage.ts:96, plate 101), Harbor Cab and MAPLE HARBOR AIRPORT. The Spanish sheet is still selected in Spanish.
- **Union Station.** At (51,49) and (39,49) the outside signs sent riders to Boston at 10:25 and Downtown at 10:40. s67a-tickets:31–38 assigns Track 1 to Boston at 11:05 a.m. and Track 2 to Seaside at 10:15 a.m. Replayed both boards in maple/s4-station.ts, the departures in maple/r-station.ts (also Portland on Track 3 and New York via Boston) and the $38 Boston ticket arriving at 1:50 p.m. All agree. Used scheduled times, before any delay.
- **Union Station buses.** Denise drives the 7. She refers riders to the 12 right behind it (s67b:1–6,540). The pair of city buses on Oak Avenue said Boston in front and Downtown behind. Neither had a route number. In town/props.ts the front signs now read 7 Downtown at (63,41) and 12 Downtown at (37,41), both facing east. Checked the indoor side blind (maple/r-station.ts), front number, next bay, 20-minute service, $2.50 fare, $5 day pass, two-hour transfers and 11:30 p.m. return.
- **Airport.** Baggage claim listed departing Boston flight 223. Replayed rooms/airport.ts and maple/r-airport.ts. Claim now lists inbound 117 and 482, both on Arrivals, including New York 482 in s65b. Clock times on both boards, the gate and pass use a.m./p.m. Confirmed 223, gate 8, group 3, 7:30 boarding and 8:10 departure against s64c before any gate change. Security now gives the s64b per-container limit in ounces alone.
- **Keepsakes.** Replayed shared gifts.ts with each keepsake. The key said 12 and the boarding stub repeated 223 instead of showing the group Nina tells you to find. Now 412 (s68 default) and GROUP 3 (s64c). Dr. Carter’s slip dropped an unsupported 500 mg and now gives the five days from s31:898, like the clinic. A single $18.40 receipt was used for everything from a taxi ride to rent (content/keepsakes.ts), so the slip now simply confirms payment. Clarified the time on the reminder. These are fixed examples, independent of story twists.
- **Office.** Facing the entrance at Brightline, ← Restrooms aimed at glazing and the kitchen. The hall in s88-first-day:404,436 has no modeled restroom entrance. Pointed to the actual kitchen at the left in rooms/linea.ts:64. Rechecked at eye level from [2.4,1.66,4.7] and farther back on the phone tier. The wider gap keeps the arrow visible beside the open door frame. A narrow mullion can still cross the word from some angles.
- **Clinic.** The outside notice (maple/s3-clinic.ts) promised 8 to 8 even on Saturday. The waiting room (rooms/clinic.ts) said weekdays 9 to 5 and Saturday 9 to noon, yet reception (maple/r-clinic.ts:177) has an 8:30 office visit. With no stated opening hour in s31, kept the outside opening on weekdays and the indoor closing and Saturday hours. Checked the two painted notices for Mon–Fri 8 a.m.–5 p.m. and Sat 9 a.m.–noon.
- **Harbor tours.** The booth offered 9, 1 and 4 while the Visitor Center sent people to the pier at 10 and 2. Its 11:20 high tide conflicted with both highs at Harborview. Took the visitor’s excursion board as the timetable and the hotel’s three readings at Gull Isle as local tides. Rechecked maple/s2-sheds.ts and maple/r-visitor-center.ts for departures at 10 a.m. and 2 p.m. and the next high at 7:38 p.m. The morning sailing fits Rosa’s advice (s69).
- **Video call.** The picture over the learner’s shoulder said LÍNEA CLARA · REUNIÓN when joining Brightline in s89-video-call. Checked the screen painter in shared phone.ts before and after the edition choice. It now says BRIGHTLINE · TEAM MEETING. Names still come from the participants.
- **Sunny Cup.** The cups handled on a shift used the La Ceiba logo even at the English counter (s72, content/barista.ts). Shared games/barista-things.ts now prints Sunny Cup on both backgrounds and fits the script to 92% of the label. Replayed both cup painters.
- **Library.** The book in the player’s hands opened on “La mañana” with “Capítulo cinco” on the turning leaf. Repainted all four pages at 392 × 586 after translating the story in shared games/reading.ts. Checked the English lines and Chapter Five, retaining the first round’s gutter, page order and Spanish text. Page 63 is prepared but the animation currently uses only 60–62.
- **Desert Road.** The road texture still had TACOS / Doña Chelo, KM and km 52. Repeated boards asserted fixed distances even after driving past them. In shared desert/things.ts kept the first round’s Spanish boards. The English sheet now shows a Route 47 deli offering subs, a route number on both markers, arrows to Red Mesa and Dry Creek and hours instead of repeating distances. Replayed the whole sheet.
- **Boats.** Both motorboats used Mexican names and QR numbers in shared/sea/boats.ts. My initial English pair repeated on five more boats at anchor. The preloaded fleet in shared/sea/harbour.ts has only two, but src/game/world/town.ts:3016–3038 adds five to the list passed by src/game/Game.ts:4148 to shared/sea/shore.ts:38. With all seven on the phone tier, MH-0417 appeared four times and MH-1130 three times. Gave the other five separate English names and MH numbers. Both final font runs used the full fleet and checked seven distinct names and seven distinct numbers. They are listed below.
- **Harbor Pharmacy and Harbor Family Clinic.** Both displays read 4.2 °C and 2–8 °C. Converted them in maple/r-pharmacy.ts and checked both painted rows for 39.6°F and 36–46°F (range rounded to whole degrees). Both medicine price tiers match s75, including $8.99 versus $5.99 for ibuprofen and a $13.48 total with bandages.
- **Contact details and brands.** Found 14 Pine St., 203 West End, 8 Dock Lane, 22 Pine Street and 120 Main Street on parcels, a missing pet poster and the office window. Replayed maple/r-post-office-parcels.ts, rooms/post.ts and town/decals.ts. Only towns and the square remain. Replaced the named ballpark reference in maple/r-station.ts with the pennant race and checked both stamp captions (also maple/r-post-office-art.ts). s79:538 names a branded stamp. I honored the no-brand rule by describing its use and preserving Europe and $1.75 each. Also corrected “Air mail” to “Airmail”.
- **Cut-off lettering.** The Sproutly neon overran the bottom by 10 px, Snip & Style ran 9 px above the canvas, the gas register’s $41.99 lost 4 px and the Maple Harbor script nicked the bottom edge. Reduced their lettering in rooms/letters.ts (only Sproutly uses neon here), maple/r-salon.ts, maple/r-gas-station.ts and town/signs.ts. Measured the same four canvases after the fix. At that step both full scans returned 981 grouped rows and zero out-of-bounds warnings with the game fonts and with fallback fonts.
- **Hours.** Signs alternated between 9am, 9 AM and 9 am, with ambiguous 8–5 and 9–12 on the post office leaflet. Used a.m./p.m. across the English room and street notices, boarding stub in shared gifts.ts and printed appointment reminders. Labeled the partial bus schedule at the Visitor Center as morning service. Compared both post office notices to s79:594 (5 p.m. weekdays and noon Saturdays) and local hours to s62:1653–58. Checked all 25 rooms and the street sheets with both font sets. No clip warnings. Left short times in ordered appointment books, message lists and reservation grids.
- **Harborview.** The 144 × 288 flyer in rooms/hotel.ts:63 printed the s68:494 distance ‘2 blocks away’ in normalized coordinates. The font did not scale below one CSS pixel as expected. Actual bounds x = 29 to 252, far beyond 144. Set the text after restoring pixel coordinates. Repainted all six brochures, same wording, zero overrun.
- **Live feeds.** The four police cameras showed 10:14:32 below an afternoon clock. The Gas & Go monitor said 10:42 beside a 4:12 clock. Replayed maple/r-police.ts and rooms/tienda.ts. All eight views now read 3:42 PM, matching the default hands in shared rooms/office.ts:108. Kept compact uppercase PM on the digital feeds. The smaller gas timestamp is constrained to its own quadrant.
- **Farmers’ Market.** The stall sign and tourist map dropped the apostrophe in src/content/locations.ts:34. Police and the fridge had a lower-case “market”. Checked the new town/props.ts board, maple/r-visitor-center.ts map and local hours, rooms/police.ts notice and rooms/casa.ts note. All now use Farmers’ Market. Saturday 8 a.m.–1 p.m. matches s69:666.
- **Pool hall.** The street advertised Friday league nights in maple/s1-shops.ts and maple/s6-words.ts. The sole results board said Thursday Pool. Treated the bracket as the league’s and verified the same Pool League heading in maple/r-pool-hall-art.ts. Tina still beats Sam 5–4.
- **Harbor Bank.** The bags beside the teller printed “$ 10” (shared rooms/postal.ts:174). Added the English spelling to maple/in-words.ts. Repainted the counter at rooms/bank.ts:149 and checked $10, leaving Puerto Colibrí’s formatting alone.
- **Civic dates.** In rooms/police.ts the two versions of the same Town Hall notice used Sept. and Sept respectively. Replayed all seven printed dates and read Sep 23 on both, plus Sep 9–12 on the dock notice. No year is printed. A Tuesday Sep 23 fits the street boards (e.g. 2025). The library’s earlier returns are stamped in month-first order at three-week intervals.
- **Small signs.** The bank’s “24 HOUR ATM” lacked the hyphen and the station split the noun “Shoe Shine”. Read 24-HOUR ATM on the street in town/centre.ts and Shoeshine over the price list in rooms/station.ts:219. No overflow warnings.
- **Nautical charts.** The scan flagged 13 coastal chart depth labels losing part of a 6 or 8 at the edge across Sunny Cup, Lucia’s, airport, hotel, apartments, bank, clinic, police and library. Excluded figures in the margin after consuming the seeded random value in maple/in-art.ts:46. Rechecked transformed coordinates on every room print.
- **Repeatable check.** Added tools/real/signs-en.mjs to list what the painters actually write, fail on bad prices or street directions, check selected English labels and measure text against room prints, the town atlas and the arcade coin frames. It can also list the English build’s modules. The graph check uses an isolated output path so edition cleanup hooks leave existing builds alone. The last two full runs each yielded 1,005 groups and zero warnings. Only the book’s line breaks changed with fallback fonts.

## Findings left open and decisions

- **Name tags can teach the wrong name.** Of 22 tag or lanyard entries, 16 give a different name from src/content/npcs.ts and one spells Maria with an accent. Three match (Gloria, Reyes, Vanessa) and two belong to extras without a corresponding English speaker. See all 22 under “cast” below. Follow shared/cast/people.ts:84–207 through shared/cast/extras.ts:80,82 and shared/cast/prints.ts:18,20. In a phone close-up with cast.mjs, Chloe clearly wears Valeria. Dr. Carter’s tag says Herrera in the data, with only the ending visible behind the clipboard in my shot. The common brief reserves cast and clothing for others. No changes there.
- **The lesson map and the walk disagree.** The diagram in maple/r-visitor-center.ts:92–111 follows Chuck in s62-visitor-center:16–24,111. It puts Sunny Cup on Oak Avenue opposite the post office and has Harbor Road turn off Main. In town/plan.ts:12–17 the café at (−58,7.5) faces the Visitor Center at (−56,−22) across Main Street. Harbor Road runs parallel to Main. Kept the lesson route on the lesson map and used the actual street grid for signs on foot. Reconciling both needs a decision about the lesson or street layout. Neither was changed. The Visitor Center and Brightline restroom directions still refer to unmodeled halls.
- **Time of day.** The fixed clock hands in maple/s4-masonry.ts:84 show about 3:25, the bank hands in maple/bank.ts:38–39 show a different minute, and there is a distant clock in maple/s5-hills.ts:31. Left those shapes alone. The room clock default is 3:42. Kept the morning station scene for the “good morning” ticket lesson, and individual appointment, meal and shift times where the lesson sets them. Used default scenarios for fixed art (e.g. gate 8, group 3, room 412). They do not update for a changed gate or alternate outcome.
- **What can be seen.** A clear print can still be hidden by a door, the canopy or another object, or be illegible from far away. Bounds checks apply to the measured canvases and tiles. They do not prove every camera angle, material or texture mapping. I checked the named places in the phone view. On this software renderer the arcade tool got cabinet pictures but logged “game took too long” for billiards during another load. That run does not establish a gameplay fault. I did not play through every conversation.
- **Scope.** I treated words on objects in the cinematic world as signs, including small games and keepsakes. Dialogue, menus outside the scene, recordings, fixed shapes and cast are unchanged. Shared edits select English by edition. Existing Spanish work from round one stands.

## Checks that passed

- **Travel.** s66 and town/east.ts agree on $24.50 for Harborview, $18.50 for Union Station, $21.75 for the museum and $20.50 for Town Square. s71a and rooms/rental.ts agree on $39/$45/$55/$75/$85 per day. The silver B4 compact is $45 × 3 = $135, due Friday by 5 p.m. The $300 hold is separate. Station singles are $12/$19/$38/$89. The Visitor Center’s 5 to the station every half hour, 3 to the lighthouse and Union Station’s 7 every 20 minutes serve different routes.
- **Local services.** Checked s68 breakfast in the Harbor Room from 6:30 to 10 a.m., $129/$159/$179 room rates, $15 parking and noon or paid 2 p.m. checkout. The museum’s $18 adult, $10 student, $15 senior, free under 12 and $5 guide agree with s70, as do Monday closure and the upstairs painting. “Spanish” is a language on offer. The gym has $35 memberships, $10 day passes and free towels (s35).
- **Totals.** At Sunny Cup two medium lattes and a cookie give $9.50 + $2.50 = $12.00. At Threads $59.99 + $3.60 = $63.59. At Gas & Go $40 + $1.99 = $41.99. At the post office $76.40 + two $1.75 stamps = $79.90. At the pharmacy $8.99 + $4.49 = $13.48. The Visitor Center’s $2 + $0 + $5 = $7. Checked the register, card display or paper slip where present.
- **Local conventions.** The remaining contact numbers 555-0134, 207-555-0142 and 207-555-0148 are in the reserved block. 911 is emergency instruction. The example email uses .test. Kept inches and centimeters together on the salon ruler (s77 converts the measurement), standard tire sizes on vehicles, café as an English word, and business and character names from the lessons. No claim of a worldwide trademark search.
- **Edition checks.** Replayed shared paints on a separate Spanish sample, including the fallback cars, both boats, four pages, video call, coffee cups, keepsakes and both live cabinets. Also ran signs-es.mjs arcade. Puerto Colibrí retained Carretera del Desierto, Maquinitas, Billar, 10 m / 37 km/h, Capítulo cinco, Línea Clara, La Ceiba, Lupita and La Güera. No other edition’s source was edited.
- **Build.** The English Vite build with workers completed twice with the same 1,329 contributing src modules, including 207 English and 391 shared modules under game/real. The full TypeScript check printed nothing, even before filtering audio. The 54 game source files grew by 2,684 bytes total before bundling, with no external assets, shader, mesh or texture resolution changes. The test and report are outside the build. Compared minified English builds using the baseline and final versions of all 54 files. The 279 JavaScript files went from 5,756,917 to 5,758,152 bytes summed after individual gzip compression, an increase of 1,235 bytes.

## How to repeat the check

Run the sample server from the root, then the remaining commands in a second shell.

```sh
REAL_EDITION=en VITE_EDITION=en REAL_PORT=5211 npx vite --config tools/real/sample.config.ts
export CHROME=/usr/bin/chromium BROWSERS=2 REAL_PORT=5211
node tools/real/signs-en.mjs
FALLBACK=1 node tools/real/signs-en.mjs
VITE_EDITION=en VITE_WORLD_STYLES=1 tools/real/heavy.sh node --max-old-space-size=8192 tools/real/signs-en.mjs --graph
tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio
```

## English lettering by place

The graph check builds without writing output. I followed the active edition through the graph, including lazy chunks and workers. A module in a chunk does not by itself establish visibility.

- Checked the 25 English interiors in src/content/locations.ts. The additional town-hall room is Spanish only. The Spanish cinema exit, lotería board, surf school and western ruins are outside the English routes. See src/game/Game.ts:950, src/game/loteria/mode.ts:94, src/game/world/surf.ts and src/game/world/theme.ts:516. The west begins beyond x = −112 (shared/west/plan.ts:76), the English world boundary.
- The four sign layers painted by shared/far/sheets.ts:56 are read by shared/far/houses.ts. The English far/houses.ts does not put those signs on its houses. English town/signs.ts filters the shared airport signs. The “Marimba Colibrí” entry is an intermediate paint in shared/band.ts:77. maple/s6-band.ts covers the panel at (308,887) with a 408 × 114 patch and paints “Harbor Trio” before upload. Both calls appear below.
- src/game/Game.ts:824 checks roomExtras.cantina, empty for English in src/game/world/theme.ts:450. Loading billiards also fetches the other pool hall scene in shared/rooms/inside.ts:125. I checked the idle cabinets in place and exercised the menu, scores and start sequence directly in the painter. The extra states below do not imply the English player has the full arcade menu enabled.

The short table adds geometry and conditional or variable text to the canvas list. Numbers that depend on the player are represented by examples.

| Place | File and line | Lettering |
|---|---|---|
| Town clocks | maple/s4-masonry.ts:62 and maple/bank.ts:29 | I II III IV V VI VII VIII IX X XI XII |
| Taxi stand | shared/street.ts:258 | TAXI |
| Drive entrance | shared/drive/lift.ts:111 and src/content/road.ts:52 | Desert Road |
| Driving course | shared/desert/gates.ts:133 | CHECKPOINT / FINISH |
| Pool score | shared/games/billiards-things.ts:169 | +1 |
| Cabinet records and drive | shared/games/arcade-things.ts:223–232 | HIGH SCORE or GAMES with count, distance in ft and speed in mph |
| Vehicle plates | cars/pictures.ts:89–100 | MAINE / MH plus number / MAPLE HARBOR, 32 fleet examples below |

The full run follows. Town positions are rounded x, z. A room entry points to its picture placement or painter, using the Vite source map. The street boards include the resulting print sheets on both tiers. A slash separates calls on one print and a dot separates variants or repeated placements at one source line. A helper can serve several objects. The same words can therefore occur at a town coordinate and again on its sheet.

| Place | File and line | Lettering |
|---|---|---|
| Gas & Go · west | maple/s3-gas.ts:25 | Regular / 3.49 • Plus / 3.89 • Premium / 4.19 • Diesel / 3.89 |
| Gas & Go · east | maple/s3-gas.ts:25 | Regular / 3.49 • Plus / 3.89 • Premium / 4.19 • Diesel / 3.89 |
| town -87, -21 | maple/north.ts:141 | Lobby |
| town -87, -18 | maple/north.ts:154 | Harborview Hotel |
| town -58, -16 | maple/north.ts:19 | Town Maps |
| town -56, -13 | maple/north.ts:27 | Visitor Center |
| town -16, -43 | maple/north.ts:68 | First Light |
| town -26, -43 | maple/north.ts:68 | Working Water |
| town -34, -43 | maple/north.ts:68 | Home Tide |
| town -26, -18 | maple/north.ts:82 | MUSEUM OF ART |
| town -32, -19 | maple/north.ts:88 | Museum\|of Art |
| town -20, -19 | maple/north.ts:88 | Museum\|of Art |
| town 66, -27 | town/fittings.ts:68 | 75796 / kWh |
| town 58, -19 | maple/s6-police.ts:129 | Police |
| town 54, -17 | maple/s6-colors.ts:19 | Stars and Stripes |
| town 62, -19 | maple/s6-police.ts:38 | PUBLIC NOTICES |
| town 62, -19 | maple/s6-police.ts:44 | Lost dog / Brown Lab · Oak Ave • Beach Cleanup / Sun · 8 a.m. |
| town 63, -19 | maple/s6-police.ts:44 | Bike Safety / Sat · 10 a.m. • Town Meeting / Tue · 7 p.m. |
| town 60, -19 | town/fittings.ts:81 | 117 |
| town -42, -33 | maple/s1-shops.ts:168 | Deliveries |
| town -52, -40 | maple/s1-shops.ts:187 | Fresh from the Harbor |
| town -52, -46 | maple/s1-shops.ts:190 | Harbor Market |
| town -44, -47 | maple/s1-farms.ts:62 | $2 / lb • $6 / doz |
| town -45, -47 | maple/s1-farms.ts:62 | $4 each |
| town -59, -47 | maple/s1-farms.ts:62 | $2 / lb • $6 / doz |
| town -60, -47 | maple/s1-farms.ts:62 | $4 each |
| town -88, 0 | maple/main.ts:56 | Harbor Pharmacy |
| town -80, 8 | maple/main.ts:70 | Harbor Pharmacy |
| town -80, 0 | maple/main.ts:103 | Rx |
| town -58, 0 | maple/main.ts:12 | Sunny Cup Café |
| town -65, 9 | maple/main.ts:22 | Sunny Cup |
| town -41, 0 | maple/main.ts:56 | Lucia's Trattoria |
| town -33, -1 | maple/main.ts:103 | Lucia's Trattoria |
| town -24, 0 | maple/main.ts:56 | Threads |
| town -17, -1 | maple/main.ts:103 | Threads |
| town -10, 0 | maple/main.ts:56 | Snip & Style |
| town -8, 1 | maple/display.ts:52 | Cuts\|& Color |
| town -12, 1 | maple/display.ts:52 | Wash\|& Style |
| town -5, 8 | maple/main.ts:66 | Snip & Style |
| town -5, -1 | maple/main.ts:103 | Snip & Style |
| town 13, -1 | maple/bank.ts:63 | Harbor Bank |
| town 30, 0 | maple/bank.ts:77 | U.S. Post Office |
| town 52, 0 | maple/s6-brightline.ts:94 | Brightline |
| town 55, 1 | town/fittings.ts:81 | 120 |
| town 60, 19 | town/fittings.ts:68 | 58322 / kWh |
| town 57, 19 | town/fittings.ts:81 | 120 |
| town 62, 3 | maple/s6-brightline.ts:136 | Brightline |
| town 62, 15 | maple/s6-brightline.ts:138 | DELIVERIES |
| town 62, 14 | town/fittings.ts:68 | 77031 / kWh |
| town 137, -8 | maple/s8-lobby.ts:81 | Baggage Claim |
| town 134, -4 | maple/s3-terminal.ts:52 | Maple Harbor Airport |
| town 134, -8 | maple/s3-terminal.ts:81 | Arrivals |
| town 134, -1 | maple/s3-terminal.ts:81 | Departures |
| town 170, 4 | maple/s3-terminal.ts:106 | 1 |
| town 170, -10 | maple/s3-terminal.ts:106 | 2 |
| town 170, -24 | maple/s3-terminal.ts:106 | 3 |
| town 83, 0 | maple/s3-rental.ts:109 | Key drop |
| town 86, 0 | maple/s3-rental.ts:23 | Harbor Car Rental |
| town 79, 0 | maple/s3-rental.ts:25 | Returns |
| town 83, 0 | maple/s3-rental.ts:26 | Open / 8 a.m. – 8 p.m. |
| town 92, 7 | maple/s3-rental.ts:31 | Harbor Car Rental |
| town 84, 13 | maple/s3-rental.ts:37 | Harbor Car Rental |
| town 112, 12 | maple/s3-gas.ts:82 | Gas & Go |
| town 117, 11 | maple/s3-gas.ts:100 | ICE |
| town 114, 12 | maple/s3-gas.ts:102 | Coffee / $1.99 |
| town 107, 12 | maple/s3-gas.ts:103 | Cold drinks |
| town 106, 7 | maple/s3-gas.ts:65 | Pay inside / or insert card |
| town 106, 7 | maple/s3-gas.ts:66 | 2 • 1 |
| town 106, 7 | maple/s3-gas.ts:72 | 87 • 89 • 93 |
| town 107, 7 | maple/s3-gas.ts:72 | 87 • 89 • 93 |
| town 110, 7 | maple/s3-gas.ts:65 | Pay inside / or insert card |
| town 110, 7 | maple/s3-gas.ts:66 | 4 • 3 |
| town 110, 7 | maple/s3-gas.ts:72 | 87 • 89 • 93 |
| town 116, 7 | maple/s3-gas.ts:65 | Pay inside / or insert card |
| town 116, 7 | maple/s3-gas.ts:66 | 6 • 5 |
| town 116, 7 | maple/s3-gas.ts:72 | 87 • 89 • 93 |
| town 116, 8 | maple/s3-gas.ts:65 | Pay inside / or insert card |
| town 116, 8 | maple/s3-gas.ts:66 | 8 • 7 |
| town 116, 8 | maple/s3-gas.ts:72 | Diesel |
| town 104, 2 | maple/s3-gas.ts:25 | Gas & Go • Regular • Plus • Premium • Diesel • 3.49 • 3.89 • 4.19 |
| town 104, 3 | maple/s3-gas.ts:25 | 3.49 • 3.89 • 4.19 • Regular • Plus • Premium • Diesel |
| town 116, 3 | town/east.ts:46 | Gas & Go |
| town 119, 10 | town/east.ts:49 | AIR / Water |
| town 98, 28 | maple/s3-clinic.ts:16 | Harbor Family Clinic |
| town 96, 28 | maple/s3-clinic.ts:22 | Mon–Fri • 8 a.m.–5 p.m. • Sat 9 a.m.–noon |
| town 92, 24 | maple/s3-clinic.ts:33 | Harbor / Family Clinic |
| town -82, 46 | maple/s4-apartments.ts:150 | Maple Grocery |
| town -86, 46 | maple/s4-apartments.ts:180 | Maple Street Apartments |
| town -75, 58 | maple/s4-apartments.ts:193 | Maple Street\|Apartments |
| town -97, 52 | maple/s4-apartments.ts:193 | Maple Street\|Apartments |
| town -55, 47 | maple/s4-homes.ts:169 | 12 |
| town -31, 47 | maple/s4-homes.ts:169 | 24 |
| town 21, 49 | maple/s4-homes.ts:169 | 31 |
| town 107, 49 | maple/s4-homes.ts:169 | 53 |
| town 92, 51 | maple/s4-civic.ts:42 | Town Meeting\|Tuesday  7 p.m. |
| town 88, 51 | maple/s4-civic.ts:43 | 1927 |
| town 90, 49 | maple/s4-civic.ts:74 | Town Hall |
| town 45, 51 | maple/s8-lobby.ts:70 | Ticket Office |
| town 45, 49 | maple/s4-station.ts:96 | Union Station |
| town 41, 65 | maple/s4-station.ts:149 | Baggage & Freight |
| town 55, 45 | maple/s4-station.ts:18 | Track 1 |
| town 35, 45 | maple/s4-station.ts:18 | Track 2 |
| town 31, 46 | maple/s4-station.ts:18 | Oak Avenue |
| town 58, 49 | maple/s4-station.ts:164 | Union\|Station |
| town 32, 49 | maple/s4-station.ts:164 | Union\|Station |
| town 51, 49 | maple/s4-station.ts:165 | Boston\|11:05 a.m. |
| town 39, 49 | maple/s4-station.ts:165 | Seaside\|10:15 a.m. |
| town 48, 48 | maple/s4-station.ts:174 | Cold Drinks |
| town -9, 56 | maple/s4-civic.ts:100 | Harbor Fitness |
| town -14, 49 | maple/s4-civic.ts:108 | Harbor Fitness |
| town 137, -55 | maple/s3-sproutly.ts:23 | Sproutly |
| town -8, 23 | maple/s1-shops.ts:261 | BILLIARDS |
| town -14, 29 | maple/s1-shops.ts:278 | The Corner Pocket |
| town -11, 29 | maple/s1-shops.ts:281 | OPEN |
| town -11, 29 | maple/s1-shops.ts:283 | Pool League / Friday nights |
| town -14, -64 | maple/s2-walk.ts:66 | Lemonade |
| town -14, -63 | maple/s2-walk.ts:66 | Lemonade |
| town 15, -65 | maple/s2-walk.ts:45 | Maple Harbor |
| town -30, -65 | town/beach.ts:61 | The Pier |
| town -30, -72 | maple/s2-pier.ts:131 | Fresh Seafood |
| town -28, -75 | town/beach.ts:141 | Today / Clam chowder |
| town -37, -63 | maple/s2-sheds.ts:79 | Harbor Tours |
| town -37, -63 | maple/s2-sheds.ts:80 | Whale Watching |
| town -37, -65 | maple/s2-sheds.ts:81 | Whale Watching · Harbor Tours |
| town -37, -65 | maple/s2-sheds.ts:85 | Departures / 10 a.m.   ·   2 p.m. |
| town -47, -68 | maple/s2-sheds.ts:51 | Harbor Kayaks |
| town -46, -68 | maple/s2-sheds.ts:52 | Rentals & Lessons |
| town 47, -69 | town/beach.ts:211 | LIFEGUARD |
| town 47, -41 | maple/s1-meeting.ts:30 | MEETING HOUSE |
| town -46, 46 | maple/s4-gardens.ts:51 | 12 |
| town -37, 46 | maple/s4-gardens.ts:51 | 24 |
| town 115, 47 | maple/s4-gardens.ts:51 | 53 |
| town -10, 44 | maple/s4-station.ts:194 | Oak Avenue |
| town 81, 50 | town/south.ts:33 | Oak Avenue Chowder |
| town 79, 49 | town/south.ts:40 |   • TODAY • Chowder   $8 • Clam roll  $12 • Fries   $4 • Cider   $3 |
| town 160, 46 | town/south.ts:74 | Oak Avenue Field / Saturday Soccer |
| town 126, 1 | town/east.ts:99 | Taxi |
| town 133, -6 | town/east.ts:101 | ATM |
| town 127, 5 | town/east.ts:76 | Harbor Cab • Harborview   $24.50 • Union Station   $18.50 • Museum   $21.75 • Town Square   $20.50 |
| town 98, 7 | town/east.ts:89 | Harbor Press |
| town 96, 6 | town/east.ts:89 |   • Juice  $4 • Cider  $3 • Lemonade  $3 • Donut  $2 |
| town 22, -1 | maple/street.ts:52 | MAIL |
| town -60, 0 | maple/street.ts:90 | Sunny Cup / Coffee & pies |
| town -43, 0 | maple/street.ts:90 | Lunch / Pizza & pasta |
| town -75, 32 | maple/street.ts:74 | STOP |
| town 5, 32 | maple/street.ts:74 | STOP |
| town 65, 32 | maple/street.ts:74 | STOP |
| town -5, -14 | maple/street.ts:74 | STOP |
| town 75, -14 | maple/street.ts:74 | STOP |
| town -64, -14 | maple/street.ts:61 | Main St • West St |
| town -64, -15 | maple/street.ts:61 | Main St |
| town -64, -49 | maple/street.ts:61 | Harbor Rd • West St |
| town 6, -14 | maple/street.ts:61 | Main St • Center St |
| town 6, -15 | maple/street.ts:61 | Main St |
| town 6, -49 | maple/street.ts:61 | Harbor Rd • Center St |
| town 64, -14 | maple/street.ts:61 | Main St • East St |
| town 64, -15 | maple/street.ts:61 | Main St |
| town 64, -49 | maple/street.ts:61 | Harbor Rd • East St |
| town -64, 44 | maple/street.ts:61 | Oak Ave • West St |
| town -6, 32 | maple/street.ts:61 | Oak Ave • Center St |
| town 76, 32 | maple/street.ts:61 | Oak Ave • East St |
| town -64, 70 | maple/street.ts:61 | Station Rd • West St |
| town 6, 70 | maple/street.ts:61 | Station Rd • Center St |
| town 64, 70 | maple/street.ts:61 | Station Rd • East St |
| town 14, -41 | maple/s1-farms.ts:57 | Flowers |
| town 14, -42 | maple/s1-farms.ts:62 | $8 a bunch |
| town 26, -42 | maple/s1-farms.ts:57 | Orchard |
| town 25, -42 | maple/s1-farms.ts:62 | Macs |
| town 26, -42 | maple/s1-farms.ts:62 | $2 / lb |
| town 27, -42 | maple/s1-farms.ts:62 | $3 / lb • Cortland |
| town 38, -41 | maple/s1-farms.ts:57 | Produce |
| town 37, -41 | maple/s1-farms.ts:62 | $3 each • $2 / lb |
| town 38, -41 | maple/s1-farms.ts:62 | 3 for $2 |
| town 46, -35 | maple/s1-farms.ts:57 | Farm Fresh |
| town 45, -35 | maple/s1-farms.ts:62 | $2 / lb |
| town 46, -35 | maple/s1-farms.ts:62 | $4 each |
| town 47, -35 | maple/s1-farms.ts:62 | $6 / doz |
| town 20, -42 | maple/s1-farms.ts:57 | Pumpkins |
| town 19, -43 | maple/s1-farms.ts:62 | $4 each |
| town 20, -43 | maple/s1-farms.ts:62 | $2 / lb |
| town 21, -43 | maple/s1-farms.ts:62 | $4 each |
| town 32, -42 | maple/s1-farms.ts:57 | Wild Honey |
| town 31, -43 | town/pinatas.ts:25 | HONEY |
| town 32, -43 | town/pinatas.ts:25 | HONEY |
| town 33, -43 | town/pinatas.ts:25 | HONEY |
| town 34, -43 | town/pinatas.ts:25 | HONEY |
| town 32, -43 | maple/s1-farms.ts:62 | $9 / jar |
| town 44, -42 | maple/s1-farms.ts:57 | Sweet Corn |
| town 43, -43 | maple/s1-farms.ts:62 | $6 / doz • $2 / lb |
| town 45, -43 | maple/s1-farms.ts:62 | $2 / lb |
| town 11, -38 | maple/s1-farms.ts:57 | Maple Syrup |
| town 10, -36 | town/pinatas.ts:25 | MAPLE |
| town 10, -37 | town/pinatas.ts:25 | MAPLE |
| town 10, -38 | town/pinatas.ts:25 | MAPLE |
| town 10, -39 | town/pinatas.ts:25 | MAPLE |
| town 10, -40 | town/pinatas.ts:25 | MAPLE |
| town 10, -38 | maple/s1-farms.ts:62 | $12 / pint |
| town 11, -28 | maple/s1-farms.ts:57 | Apples |
| town 10, -27 | maple/s1-farms.ts:62 | Pears |
| town 10, -28 | maple/s1-farms.ts:62 | $2 / lb |
| town 10, -29 | maple/s1-farms.ts:62 | Golden |
| town 34, -19 | maple/s1-truck.ts:93 | Harbor Lobster Rolls |
| town 32, -18 | maple/s1-truck.ts:107 | Rolls / $18 |
| town 33, -16 | maple/s1-truck.ts:128 | Harbor / Lobster Rolls |
| town 32, -17 | maple/s1-truck.ts:138 | MH 082 |
| town 32, -17 | maple/s1-truck.ts:141 | Harbor / Lobster Rolls |
| town 23, -25 | town/props.ts:106 | Farmers’ Market · Saturday |
| town 32, 43 | town/props.ts:92 | Maple Harbor Transit |
| town 32, 40 | town/props.ts:92 | Maple Harbor Transit |
| town 37, 41 | town/props.ts:93 | 12  Downtown • MH  031 |
| town 25, 41 | town/props.ts:93 | MH  031 |
| town 58, 43 | town/props.ts:92 | Maple Harbor Transit |
| town 58, 40 | town/props.ts:92 | Maple Harbor Transit |
| town 63, 41 | town/props.ts:93 | 7  Downtown • MH  057 |
| town 52, 41 | town/props.ts:93 | MH  057 |
| town 127, -22 | town/props.ts:176 | Welcome to Maple Harbor / MAINE • Maple Harbor Airport / Arrivals  •  Departures |
| town 11, 0 | town/centre.ts:32 | Welcome • Insert your card |
| town 11, 0 | town/centre.ts:34 | 24-HOUR ATM |
| town 39, 0 | town/centre.ts:76 | V7K 2R |
| town 64, -17 | town/centre.ts:76 | M9A 4T |
| town 41, -17 | town/centre.ts:88 | TIDELINE / Fall tides • Crosswords / No. 88 • Yarn / Wool hats • Cut & Sew / Autumn • Orchard / Picking time • Pebbles / Tide pools |
| town 42, -17 | town/centre.ts:88 | North Star / Meteor watch • Yarn / Wool hats • Cut & Sew / Autumn • The Harbor Post / Saturday edition • Orchard / Picking time • Pebbles / Tide pools • Extra Innings / Playoffs • Outboard / The boatyard • The Galley / Chowder • Pine Woods / Trail maps |
| town 43, -17 | town/centre.ts:88 | Orchard / Picking time • Pebbles / Tide pools • Outboard / The boatyard • The Galley / Chowder • TIDELINE / Fall tides • Crosswords / No. 88 |
| town 42, -17 | town/centre.ts:89 | Harbor Newsstand |
| town -58, -13 | town/west.ts:29 | Bike Rentals • Hourly • or daily • Helmet included |
| town -53, -13 | town/west.ts:61 | You are here |
| town -35, -2 | town/west.ts:97 | T6M 1K |
| town -47, -2 | town/west.ts:97 | R2C 9P |
| town -15, 83 | maple/s4-boatyard.ts:148 | Harbor Boat Yard |
| town -44, 88 | maple/s4-boatyard.ts:165 | Harbor Boat Works |
| town 31, 89 | maple/s4-boatyard.ts:165 | North Coast Lumber |
| town 59, 86 | town/edge.ts:27 | Harbor Garage / Service & Repairs |
| town 76, 85 | town/edge.ts:57 | Cedar Hill Nursery |
| town 126, 97 | town/edge.ts:68 | Maple Harbor / Community Courts |
| street boards | maple/s6-band.ts:9 | Marimba Colibrí |
| street boards | maple/s6-band.ts:27 | Harbor Trio |
| street boards | town/signs.ts:128 | Lobby • Harborview Hotel • Town Maps • Visitor Center • MUSEUM OF ART • Museum • of Art • MAPLE HARBOR • Police • PUBLIC NOTICES • 117 • Deliveries • Fresh from the Harbor • Harbor Market • $2 / lb • $4 each • $6 / doz • Harbor Pharmacy • Sunny Cup Café • Lucia's Trattoria • Threads • Snip & Style • Cuts • & Color • Wash • & Style • Harbor Bank • U.S. Post Office • Brightline • 120 • DELIVERIES • Baggage Claim • Maple Harbor Airport • Arrivals • Departures • 1 • 2 • 3 • Key drop • Harbor Car Rental • Returns • Open • Gas & Go • ICE • Coffee • $1.99 • Cold drinks • Pay inside • or insert card • 87 • 89 • 93 • 4 • 6 • 5 • 8 • Diesel • 7 • Regular • 3.49 • Plus • 3.89 • Premium • 4.19 • AIR • Water • Harbor Family Clinic • Mon–Fri • 8 a.m.–5 p.m. • Sat 9 a.m.–noon • Harbor • Family Clinic • Maple Grocery • Maple Street Apartments • Maple Street • Apartments • 12 • 24 • 31 • 53 • Town Meeting • Tuesday  7 p.m. • 1927 • Town Hall • Ticket Office • Union Station • Baggage & Freight • Track 1 • Track 2 • Oak Avenue • Union • Station • Boston • 11:05 a.m. • Seaside • 10:15 a.m. • Cold Drinks • Harbor Fitness • Sproutly • BILLIARDS • The Corner Pocket • OPEN • Lemonade • Maple Harbor • The Pier • Fresh Seafood • Today • Harbor Tours • Whale Watching • Whale Watching · Harbor Tours • 10 a.m.   ·   2 p.m. • Harbor Kayaks • Rentals & Lessons • LIFEGUARD • MEETING HOUSE • Oak Avenue Chowder • TODAY • Chowder   $8 • Clam roll  $12 • Fries   $4 • Cider   $3 • Oak Avenue Field • Saturday Soccer • Taxi • ATM • Harbor Cab • Harborview   $24.50 • Union Station   $18.50 • Museum   $21.75 • Town Square   $20.50 • Harbor Press • Juice  $4 • Cider  $3 • Lemonade  $3 • Donut  $2 • MAIL • Sunny Cup • Lunch • Main St • West St • Harbor Rd • Center St • East St • Oak Ave • Station Rd • Flowers • $8 a bunch • Orchard • Macs • $3 / lb • Cortland • Produce • $3 each • 3 for $2 • Farm Fresh • Pumpkins • Wild Honey • HONEY • $9 / jar • Sweet Corn • Maple Syrup • MAPLE • $12 / pint • Apples • Pears • Golden • Harbor Lobster Rolls • Rolls • $18 • Lobster Rolls • MH 082 • Farmers’ Market · Saturday • Maple Harbor Transit • 12  Downtown • MH  031 • 7  Downtown • MH  057 • Welcome to Maple Harbor • MAINE • Arrivals  •  Departures • Welcome • Insert your card • 24-HOUR ATM • V7K 2R • M9A 4T • Harbor Newsstand • Bike Rentals • Hourly • or daily • Helmet included • You are here • T6M 1K • R2C 9P • Harbor Boat Yard • Harbor Boat Works • North Coast Lumber • Harbor Garage • Service & Repairs • Cedar Hill Nursery • Community Courts |
| street boards | maple/s7-prints.ts:74 | FIRST LIGHT • WORKING WATER • HOME TIDE |
| street boards | maple/s7-prints.ts:77 | COASTAL PRINTS • MAPLE HARBOR  •  MUSEUM OF ART |
| street boards | town/signs.ts:68 | 75796 • 58322 • 77031 |
| street boards | town/signs.ts:70 | kWh |
| street boards | maple/s6-notices.ts:15 | LOST DOG • BIKE SAFETY • BEACH CLEANUP • TOWN MEETING • POOL LEAGUE |
| street boards | maple/s6-notices.ts:16 | Brown Lab · Oak Ave • Sat · 10 a.m. • Sun · 8 a.m. • Tue · 7 p.m. • Friday nights |
| street boards | town/signs.ts:123 | PHARMACY |
| street boards | town/signs.ts:157 | 8 a.m. – • 8 p.m. • Clam • chowder • Coffee • & pies • Pizza & • pasta |
| street boards | town/signs.ts:77 | STOP |
| street boards | maple/s6-news.ts:20 | TIDELINE • Fall tides • Crosswords • No. 88 • North Star • Meteor watch • Yarn • Wool hats • Cut & Sew • Autumn • The Harbor Post • Saturday edition • Orchard • Picking time • Pebbles • Tide pools • Extra Innings • Playoffs • Outboard • The boatyard • The Galley • Chowder • Pine Woods • Trail maps |
| windows | town/decals.ts:13 | Lucia’s • Trattoria • Flu Shots • Walk-ins welcome • Heart Health • Free blood pressure checks • Car Rentals • Daily or weekly • Brightline • MAPLE HARBOR • ICE • Unlimited miles • AUTOMATIC DOOR • Tickets • OPEN • PULL |
| wall posters | town/patina.ts:83 | Wharf Ice Co. • BLOCK & CRUSHED ICE • Pier Hardware • Nails · Paint · Rope • HARBOR CINEMA • Saturday matinee • Maple Dairy • Milk delivered daily • For Rent • 207-555-0148 • Bay Birch Beer • Bottled in Maine |
| murals | town/murals.ts:15 | N • MAPLE   HARBOR • HARBOR MILLS • FLOUR  ·  1908 • WEST • EAST • S |
| delivery bikes | life/wheel-names.ts:15 | Sunflower • BREAD · MUFFINS · DONUTS • Fresh Bread • Lobster Rolls • West Pier • Morning Lark |
| delivery bikes | life/wheel-names.ts:21 | MAINE • K4M 7T |
| street covers and paint | town/streets.ts:62 | WATER / SEWER / POWER / PHONE / GAS / DRAIN / MAPLE HARBOR / STOP |
| sunny-cup | maple/in-menu.ts:67 | Sunny Cup · Drinks / small / medium / large / Latte / $4.25 / $4.75 / $5.25 / Cappuccino / $4.00 / $4.50 / $5.00 / Americano / $3.00 / $3.50 / $4.00 / Mocha / $4.75 / $5.25 / $5.75 / Drip coffee / $2.50 / $3.00 / $3.50 / Hot chocolate / $3.50 / $4.00 / $4.50 / Espresso · Flat white / $2.75 · $4.50 / Tea (black, green, mint, chamomile) / $3.00 / Oat, almond or soy milk / +$0.75 / Iced drinks / +$0.50 • Food / Croissant / $3.25 / Blueberry muffin / $3.50 / Chocolate muffin / $3.50 / Cinnamon roll / $3.75 / Bagel / $3.00 / Cookie / $2.50 / Turkey sandwich / $7.25 |
| sunny-cup | rooms/cafe.ts:87 | Wi-Fi: SunnyCup · password: sunnycup22 |
| sunny-cup | rooms/cafe.ts:98 | Cold drinks • Milk run / Monday • Invoice • Shifts / Thu Fri Sat |
| sunny-cup | rooms/cafe.ts:102 | Restroom |
| sunny-cup | rooms/cafe.ts:112 | Sunny Cup |
| sunny-cup | rooms/cafe.ts:285 | Blueberry muffin  $3.50 • Chocolate muffin  $3.50 • Bagel  $3.00 • Turkey sandwich  $7.25 |
| sunny-cup | maple/in-art.ts:103 | Croissant / $3.25 • Cinnamon roll / $3.75 • Cookie / $2.50 |
| sunny-cup | rooms/cafe.ts:117 | Table 4 / 2 × Latte / $9.50 / 1 × Cookie / $2.50 / CHARGE |
| sunny-cup | maple/r1-payment.ts:39 | $12.00 • $12.00 / Tap or insert |
| sunny-cup | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| sunny-cup | rooms/cafe.ts:122 | Sunny Cup / TABLE 4 / 2   Latte   M / 1   Cookie / $12.00 |
| sunny-cup | rooms/cafe.ts:141 | Menu / Scan for menu • Thank you! |
| sunny-cup | rooms/cafe.ts:142 | Freshly / baked |
| sunny-cup | rooms/cafe.ts:144 | NIGHT WATCH / dark roast / 132 lb • NORTH JETTY / house blend |
| sunny-cup | rooms/cafe.ts:152 | Shared / table |
| sunny-cup | rooms/karaoke.ts:28 | Songbook |
| sunny-cup | rooms/cafe.ts:160 | Sunny Cup / Hot coffee / Fresh bagels / Blueberry muffins / Cinnamon rolls / Come on in! |
| sunny-cup | rooms/cafe.ts:167 | Sunny Cup |
| sunny-cup | maple/in-art.ts:73 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| sunny-cup | rooms/cafe.ts:174 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| sunny-cup | rooms/cafe.ts:184 | EXIT |
| trattoria | maple/r-trattoria.ts:486 | Flour • Sugar • Coffee • Penne |
| trattoria | maple/r-trattoria.ts:135 | RED • WHITE |
| trattoria | maple/r-trattoria.ts:188 | Olive oil • Parmesan |
| trattoria | maple/r-trattoria.ts:394 | Table 1 / Salad / 1   Water • Table 4 / Steak / 1   Water • Table 3 / Soup / 1   Water • Table 8 / Penne / 1   Water • Table 5 / Pizza / 1   Water • Table 7 / Risotto / 1   Water • Table 2 / Cake / 1   Water |
| trattoria | rooms/trattoria.ts:44 | Lucia’s Trattoria / Buon appetito! |
| trattoria | rooms/trattoria.ts:45 | Pasta / Pizza / Tiramisu |
| trattoria | maple/r-trattoria.ts:410 | Lucia’s • To go |
| trattoria | maple/r-trattoria.ts:155 | Lucia’s / ROSSO • Lucia’s / BIANCO |
| trattoria | maple/r-trattoria.ts:473 | Dinner / $9 / Bruschetta / $10 / Caesar salad / $7 / Minestrone soup / $6 / Garlic bread / $15 / Margherita pizza / $19 / Lasagna with salad / $17 / Penne arrabbiata with salad / $18 / Mushroom risotto with salad / $21 / Chicken parmesan with spaghetti / $26 / Grilled salmon with a side / $32 / Steak with a side / $16 / Burger with a side / $5 / Fries or roasted potatoes / $5 / Green salad or grilled vegetables |
| trattoria | maple/r-trattoria.ts:474 | Lucia’s / Gluten-free pasta available / Mushroom risotto is gluten-free / Chocolate cake contains hazelnuts / Tell us about any food allergies / Steak cooked to order / Rare • Medium-rare • Medium / Medium-well • Well-done / Separate checks available / Tip not included |
| trattoria | maple/r-trattoria.ts:428 | Lucia’s / 2 Tiramisu $18 / 1 Red wine $11 / 1 Tap water $0 / Total      $29 / Tip   ________ / Thank you! |
| trattoria | rooms/trattoria.ts:163 | Reservations / 5:15   Baker • 5 / 5:30   Kit • 2 / 6:00   Cook • 4 / 7:15   Ava • 2 / 7:30   Nora • 3 • Walk-ins / 5:30   Sam • 2 / 5:45   Jules • 6 / 6:15   Lee • 2 / 6:25   Ellis • 8 |
| trattoria | rooms/trattoria.ts:165 | Lucia’s / Dinner |
| trattoria | maple/r-trattoria.ts:438 | Tonight / Grilled salmon / $26 / Mushroom risotto / $18 |
| trattoria | rooms/trattoria.ts:87 | Firewood / Thursday • Hours • Order / 10 lb flour |
| trattoria | rooms/trattoria.ts:88 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| trattoria | maple/in-art.ts:73 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| trattoria | rooms/trattoria.ts:103 | Restroom |
| trattoria | maple/r-trattoria.ts:64 | Dinner / $9 / Bruschetta / $10 / Caesar salad / $7 / Minestrone soup / $6 / Garlic bread / $15 / Margherita pizza / $19 / Lasagna with salad / $17 / Penne arrabbiata with salad / $18 / Mushroom risotto with salad / $21 / Chicken parmesan with spaghetti / $26 / Grilled salmon with a side / $32 / Steak with a side / $16 / Burger with a side / $5 / Fries or roasted potatoes / $5 / Green salad or grilled vegetables • Desserts & drinks / $9 / Tiramisu or chocolate cake / $8 / Cheesecake or panna cotta / $7 / Gelato / $3 / Coffee, decaf or tea / $4 / Espresso / $5 / Cappuccino / $11 / Red wine / $10 / White wine / $7 / Beer / $4 / Lemonade or iced tea • refills / $3 / Cola, diet cola or lemon-lime soda / $4 / Still or sparkling water / Free / Tap water |
| trattoria | rooms/trattoria.ts:180 | Table 4 / 2 × Tiramisu / $18 / 1 × Red wine / $11 / 1 × Tap water / $0 / CHARGE • Menu / Scan for menu • Orders |
| trattoria | maple/r-trattoria.ts:70 | Add a tip? / 15%   18%   20% / Skip |
| market | maple/r-market.ts:11 | Harbor Market • Self-Checkout • AISLE 4 / Coffee · Tea • AISLE 3 / Rice · Pasta • AISLE 5 / Drinks · Snacks • AISLE 7 / Dairy · Eggs • AISLE 9 / Paper Goods • AISLE 11 / Wine · Beer • Fresh Produce • Bakery • Cut Flowers • Customer Service |
| market | maple/r-market-shelves.ts:58 | Whole Milk / 1 GALLON • Skim Milk / 1 GALLON |
| market | maple/r-market-checkout.ts:148 | Register 4 / Milk / $3.99 / Bread / $2.99 / Bananas / $1.29 / Chips / $4.49 / CHARGE |
| market | maple/r-market-checkout.ts:83 | Tap here / Debit / Credit |
| market | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| market | maple/r-market.ts:38 | Chips   $4.49 / 2 for $5 • Harbor Rewards / Join free today • Checkout / Cash or card • Chips   2 for $5 / One bag  $4.49 • Harbor Market • Paper or plastic / 10¢ per bag • 4 • Closed • Bagging Area • Maple Harbor • Chips   $4.49 each   ·   2 for $5 • Restrooms • Pharmacy • Wine   $8.99 / Please have your ID ready • Local Apples • ATM • Welcome / Insert your card • Cash 24 hours • Customer Service |
| market | maple/r-market-checkout.ts:157 | Harbor Rewards |
| market | maple/r-market.ts:47 | Apples / $1.69 / lb • Bread / $2.99 • Tomatoes / $2.49 / lb • Lettuce / $1.99 • Oranges / $1.79 / lb • Bananas / $1.29 • Pasta / $2.49 • Rice / $3.79 • Crackers / $2.99 • Water / $1.19 • Orange Juice / 2 for $5 • Chips / 2 for $5 • Tea / $3.49 • Coffee / $7.99 • Whole Milk / $3.99 • Skim Milk / $3.99 • Yogurt / $1.29 • Cheddar / $4.29 • Farm Eggs / $3.49 • Butter / $3.19 • Toilet Paper / $6.99 • Paper Towels / $4.99 • Red Wine / $8.99 • White Wine / $8.99 • Lager / $2.99 • Potatoes / 99¢ / lb • Onions / $1.39 / lb • Corn / 59¢ each |
| market | maple/r-market-checkout.ts:179 | Register 5 / Lane closed / CHARGE |
| market | maple/r-market-checkout.ts:115 | Harbor Market / Unexpected item / in the bagging area. / Please wait for assistance. • Harbor Market / Welcome! / Scan your first item. / Scan Harbor Rewards |
| market | maple/r-market-shelves.ts:46 | Pasta / PENNE • Rice / LONG GRAIN • Crackers / SEA SALT • Orange Juice / NO PULP • Tea / EARL GREY • Cheddar / SHARP • Farm Eggs / ONE DOZEN • Butter / SALTED • Toilet Paper / 6 ROLLS • Paper Towels / TWIN PACK |
| market | maple/r-market-shelves.ts:84 | Water / SPRING |
| market | maple/r-market-shelves.ts:97 | Yogurt / BLUEBERRY |
| market | maple/r-market-shelves.ts:65 | Red Wine / HARBOR RED • White Wine / HARBOR WHITE • Lager / AMBER |
| market | maple/r-market-checkout.ts:286 | Harbor Market / Customer Service / Returns / Harbor Rewards / CHARGE |
| market | maple/in-art.ts:78 | Lunch Counter / Sandwich / $6.50 / Bagel / $2.25 / Coffee / $2.00 |
| market | rooms/market.ts:41 | EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| pool-hall | rooms/billiards.ts:51 | Bar / 3 × Amber ale / $18 / 1 × Cider / $5 / 2 × Pretzels / $6 / CHARGE • Jukebox fund |
| pool-hall | maple/r-pool-hall.ts:137 | Cold drinks |
| pool-hall | rooms/billiards.ts:55 | Pool League / Final / Tina / 5 / Lee / 3 / Kit / 4 / Sam / 5 / Tina / 5 / Sam / 4 |
| pool-hall | rooms/billiards.ts:70 | Keep drinks / off the felt |
| pool-hall | rooms/billiards.ts:71 | Tina's lessons / Saturdays |
| pool-hall | rooms/billiards.ts:72 | Lost cue? / Ask at the bar |
| pool-hall | rooms/billiards.ts:73 | Wanted / Doubles partner |
| pool-hall | rooms/billiards.ts:77 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| pool-hall | maple/r-pool-hall.ts:69 | Amber ale / LIGHTHOUSE • Pale ale / LIGHTHOUSE • Cider / ORCHARD • Porter / WHARF • Gin / NORTH POINT • Seltzer / STILLWATER • Tonic / STILLWATER |
| pool-hall | maple/r-pool-hall.ts:185 | ALE • CIDER |
| pool-hall | maple/r-pool-hall-art.ts:50 | T / H / E / C / O / R / N / E / R / P / O / C / K / E / T / T / H / E / C / O / R / N / E / R / P / O / C / K / E / T • Call your shot / Call your shot |
| pool-hall | rooms/billiards.ts:140 | 20 / 1 / 18 / 4 / 13 / 6 / 10 / 15 / 2 / 17 / 3 / 19 / 7 / 16 / 8 / 11 / 14 / 9 / 12 / 5 |
| pool-hall | rooms/billiards.ts:166 | Tina’s house rules / Call the ball and the pocket. / Solids / Stripes / Far left corner / Left side pocket / Near left corner / 1 / 2 / 3 / 7 / Far right corner / Right side pocket / Near right corner / 9 / 10 / 11 / 12 / 7 / “Seven ball, corner pocket.” / Sink your four balls, then the eight ball. |
| pool-hall | rooms/billiards.ts:193 | Dad’s garage • Tina, age 10 |
| pool-hall | rooms/billiards.ts:216 | Desert / Road • 8 • Pool |
| sproutly | rooms/sproutly.ts:67 | Sproutly |
| sproutly | rooms/sproutly.ts:71 | Sproutly / This week · 1,204 happy plants / Molly · Aloe / Water me! / Soil moisture this week / M / T / W / T / F / S / S / 312 / Watered / 47 / Thirsty / 208 / In sun / 1M / Cactus alerts |
| sproutly | rooms/sproutly.ts:76 | Ideas / Launch / Leaf ID / Window / light / ✓ / Pet safe? / ✓ / Ask a / gardener / Winter / mode / Plant / swap / Soil / tests / Try basil / Save / water / Photo log / Plant / names / Light / meter / Gift / codes / Local / farms / Bug / reports / Code / Ben / Customer / emails / Rachel / Print / deck / Investor / slides / Friday / at noon / Budget / Launch / party / Newsletter / photo / Kevin / Cake / order / Invite / list / Party / lights • Sproutly / Week one   /   Wednesday / Tyler / Founder / Investor slides / Friday at noon / Rachel / Sales / Budget / Payroll & snacks / Kevin / Marketing / Launch party / Newsletter photo / Ben / Developer / Code / Bug reports / Brad   /   Sales & ping-pong / Wi-Fi   /   Best employee |
| sproutly | rooms/sproutly.ts:79 | sensor / app / Water me! / Friday at noon / Investor slides! • This week / Wed / 6 p.m. / Launch check / 9 p.m.? / Paid overtime / Thu / 8 a.m.? / Touch base / Fri / Noon / Slides due / 2 p.m. / Investors arrive |
| sproutly | rooms/sproutly.ts:110 | One at a time / No socks |
| sproutly | maple/r-sproutly.ts:243 | Sproutly   /   Investors / 01    A plant that talks / 02    Soil sensors / 03    Monthly sales / 04    Customer stories / Draft   /   Friday at noon • Newsletter / Kevin / Launch party / Marketing / Order cactus cake / Check guest list / Photo needed • Customer emails / Today   /   Support / Too many texts / Pause alerts? / My plant is fine / Can you help? |
| sproutly | maple/r-sproutly.ts:185 | Sproutly / 6 p.m. / Cactus alert / Water me! / Water me! / Water me! |
| sproutly | maple/r-sproutly.ts:298 | HARBOR  •  KOMBUCHA / Cranberry • HARBOR  •  KOMBUCHA / Apple • HARBOR  •  KOMBUCHA / Ginger |
| sproutly | rooms/sproutly.ts:130 | Coffee · Kombucha · Good vibes |
| sproutly | maple/r-sproutly.ts:216 | Plant Care Lab |
| sproutly | rooms/sproutly.ts:173 | Customer emails / Today   /   Support / Too many texts / Pause alerts? / My plant is fine / Can you help? • Ben   /   Plant alerts / 27 / if (soil.dry) { / 28 / queueReminder(plant) / 29 / recordLastAlert() / 30 / } / 41 passed / 1 failed • Sproutly / This week · 1,204 happy plants / Molly · Aloe / Water me! / Soil moisture this week / M / T / W / T / F / S / S / 312 / Watered / 47 / Thirsty / 208 / In sun / 1M / Cactus alerts • Newsletter / Kevin / Launch party / Marketing / Order cactus cake / Check guest list / Photo needed |
| sproutly | maple/r-sproutly.ts:176 | Bug reports / #12   Duplicate alerts / Cactus   ·   Water me! / 1,000,000 messages / Ben   /   Check the code / Roll back update / Notify customers • Customer emails / Today   /   Support / Too many texts / Pause alerts? / My plant is fine / Can you help? |
| sproutly | rooms/sproutly.ts:238 | Sproutly / 24 soil sensors |
| sproutly | rooms/sproutly.ts:206 | HARBOR ICE / Warehouse No. 4 |
| sproutly | rooms/sproutly.ts:207 | EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| sproutly | maple/r-sproutly.ts:192 | Quiet · Wi-Fi asleep |
| sproutly | maple/r-sproutly.ts:253 | Investor / slides • Launch / party • Newsletter / photo |
| sproutly | maple/r3-surfaces.ts:91 | tab / Q / W / E / R / T / Y / U / I / O / P / [ / ] / delete / caps / A / S / D / F / G / H / J / K / L / ; / ' / return / shift / Z / X / C / V / B / N / M / , / . / / / shift / ctrl / alt / alt / ← / ↑ / ↓ / → |
| airport | rooms/airport.ts:111 | Wait here |
| airport | rooms/airport.ts:64 | Maple Harbor |
| airport | rooms/airport.ts:134 | 1 • 2 |
| airport | rooms/airport.ts:140 | U.S. Citizens • All Passports |
| airport | rooms/airport.ts:141 | Fingerprints |
| airport | rooms/airport.ts:144 | Passport Control / U.S. Citizens   \|   All Passports • Maple Harbor Airport |
| airport | rooms/airport.ts:181 | Baggage Claim / Flights 117 & 482 |
| airport | rooms/airport.ts:216 | Baggage Services / Missing or damaged bags • Maple Harbor Airport |
| airport | rooms/airport.ts:220 | Delayed baggage / Flight  ·  Claim tag / Name / Bag  ·  Color  ·  Size / Contents / Hotel  ·  Room / Phone / File reference |
| airport | rooms/airport.ts:232 | MHR-47219 / File reference • MHR-58306 / File reference |
| airport | rooms/airport.ts:234 | Overnight kits |
| airport | rooms/airport.ts:248 | Customs |
| airport | rooms/airport.ts:250 | Customs • Maple Harbor Airport |
| airport | rooms/airport.ts:261 | Taxis & Tours |
| airport | rooms/airport.ts:263 | Lighthouses • Old Town • Whales • Islands • Trails |
| airport | rooms/airport.ts:264 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| airport | rooms/airport.ts:270 | Check-in / Harbor Air • Maple Harbor Airport |
| airport | rooms/airport.ts:271 | 1 • 2 • 3 |
| airport | rooms/airport.ts:274 | Harbor Air / BOARDING PASS / 223    Boston    8:10 a.m. / Boarding 7:30 a.m.     Group 3 / BOS / GATE / 8 / Seat 12A |
| airport | rooms/airport.ts:280 | 0.0 lb |
| airport | rooms/airport.ts:282 | Flight 223 / Boston / 8:10 a.m.  ·  Gate 8 • Checked bags / 50 lb / $100 overweight fee • Power banks / ? / Carry-on only / No spare batteries in checked bags |
| airport | rooms/airport.ts:289 | Coffee / $3 / Drip coffee / $4.50 / Cappuccino / $4 / Cocoa • Bakery / $3.50 / Muffin / $4 / Croissant / $2 / Cookie |
| airport | rooms/airport.ts:297 | Coffee Shop • Maple Harbor Airport |
| airport | rooms/airport.ts:301 | Women • Men |
| airport | rooms/airport.ts:302 | Restrooms |
| airport | rooms/airport.ts:317 | In the bin / Laptop · tablet / Keys · coins / Jacket · belt / Liquids ≤ 3.4 oz each |
| airport | rooms/airport.ts:333 | Security • Maple Harbor Airport |
| airport | rooms/airport.ts:335 | ID & Boarding Pass |
| airport | rooms/airport.ts:344 | Quart bags / Please take one |
| airport | rooms/airport.ts:353 | Gate 8 / Flight 223 to Boston • Maple Harbor Airport |
| airport | rooms/airport.ts:355 | Flight 223 · Boston / Boarding 7:30 a.m. |
| airport | rooms/airport.ts:356 | Gates 10 & 12 • Maple Harbor Airport |
| airport | rooms/airport.ts:358 | Groups 1–2 • Groups 3–4 |
| airport | rooms/airport.ts:369 | Departures / 8:10 a.m. / Boston / 223  ·  Gate 8 / 9:25 a.m. / New York / 118  ·  Gate 10 / 12:15 p.m. / Portland / 264  ·  Gate 6 / 1:50 p.m. / Chicago / 142  ·  Gate 12 |
| airport | rooms/airport.ts:370 | Arrivals / 7:20 a.m. / Halifax / Flight 117 / 7:45 a.m. / New York / Flight 482 / 9:05 a.m. / Dublin / Flight 370 / 1:30 p.m. / Boston / Flight 141 |
| airport | rooms/airport.ts:408 | Maple Harbor |
| airport | rooms/airport.ts:415 | Maine Gifts |
| airport | rooms/airport.ts:435 | Arrivals / Departures • Exit |
| airport | rooms/airport.ts:456 | MAPLE HARBOR AIRPORT |
| airport | rooms/airport.ts:71 | EXIT |
| airport | rooms/airport.ts:384 | BOS / BOS / BOS / BOS |
| airport | maple/r2-lettering.ts:21 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / × / 0 / ✓ |
| airport | maple/r2-lettering.ts:61 | TAP OR INSERT / READY |
| airport | rooms/airport.ts:389 | HARBOR AIR / BOS / Boston   /   223 / 0 223 048162 / CLAIM CHECK / BOS   048162 |
| airport | rooms/airport.ts:399 | Free / map • Beaches • Taxis • Museums |
| airport | rooms/airport.ts:74 | Maple Harbor • 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| station | maple/r-station.ts:329 | UNION STATION / UNION STATION / MH |
| station | rooms/station.ts:172 | UNION / BOSTON |
| station | maple/r-station.ts:219 | One-way  /  Round-trip / Seaside    $12   /   $24 / Portland    $19   /   $38 / Boston    $38   /   $76 / New York    $89   /   $178 / Change in Boston for New York / Business class   +$20 each way • Union Station / Coach seats are unreserved / Free Wi-Fi on board / Café car    ·    Snacks & coffee / Senior   10% off    ·    Student   15% off / Show ID for discounts / Cash or card    ·    Tap or insert |
| station | maple/r-station.ts:221 | UNION STATION    /    ONE-WAY / TRACK / 1 / Maple Harbor to Boston / 11:05 a.m.   Arrives 1:50 p.m. / COACH    /    $38.00 |
| station | maple/r-station.ts:381 | SEA   1 • BOS   2 • POR   2 • SEA   2 • NYC   2 • BOS   3 • BOS   4 • SEA   4 • BOS   5 • SEA   5 • NYC   5 • POR   6 • NYC   6 • BOS   7 • POR   7 • NYC   7 • POR   8 • SEA   8 |
| station | rooms/station.ts:197 | Tickets |
| station | rooms/station.ts:204 | Tickets • Touch to start / Seaside / Portland / Boston / New York |
| station | rooms/station.ts:205 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / UNION |
| station | rooms/station.ts:207 | Departures / 10:15 a.m. / Seaside / Track 2 / Direct / 10:40 a.m. / Portland / Track 3 / Direct / 11:05 a.m. / Boston / Track 1 / Direct / 11:05 a.m. / New York / Track 1 / via Boston / 5:15 p.m. / Salem / Track 2 / Direct |
| station | rooms/station.ts:209 | Parcel Service |
| station | rooms/station.ts:212 | Cold Drinks |
| station | rooms/station.ts:217 | New York / Boston / Salem / Portland / Seaside / Maple Harbor / Union Station / COASTAL RAIL SERVICE / G U L F   O F   M A I N E / N |
| station | rooms/station.ts:219 | Shoeshine / WHILE YOU WAIT / Shoes  $8 / Boots  $12 / Sneakers  $10 |
| station | rooms/station.ts:221 | ATM • Insert your card |
| station | rooms/station.ts:230 | Maple Harbor |
| station | rooms/station.ts:234 | Papers & Candy |
| station | rooms/station.ts:235 | The Coast / Under sail / SEPTEMBER • Kitchen / Orchard suppers / SEPTEMBER • New England / The back roads / SEPTEMBER • Home / Old houses / SEPTEMBER • Baseball / The pennant / SEPTEMBER • Travel / Beacon trail / SEPTEMBER • The Coast / The Atlantic Cup / OCTOBER • Kitchen / Apple season / OCTOBER • New England / Fall color / OCTOBER • Home / On the Cape / OCTOBER • Baseball / Extra innings / OCTOBER • Travel / Lights of Maine / OCTOBER • The Coast / Island towns / FALL SPECIAL • Kitchen / Pie from scratch / FALL SPECIAL • New England / Into the woods / FALL SPECIAL • Home / Front doors / FALL SPECIAL • Baseball / The fall pennant race / FALL SPECIAL • Travel / The outer islands / FALL SPECIAL |
| station | rooms/station.ts:241 | The Harbor Gazette / FALL FERRY SCHEDULE |
| station | rooms/station.ts:250 | Local calls / 50¢ |
| station | rooms/station.ts:253 | Telephone |
| station | rooms/station.ts:262 | Track 1 Coffee |
| station | rooms/station.ts:272 | Today / Coffee  $3 / Tea  $2 / Ham sandwich  $7 / Muffin  $3 / Croissant  $4 |
| station | rooms/station.ts:295 | 7 / DOWNTOWN |
| station | rooms/station.ts:298 | ME·07·MH |
| station | rooms/station.ts:300 | Maple Harbor / CITY TRANSIT |
| station | maple/r-station.ts:179 | Next stop   ·   Riverside |
| station | maple/r-station.ts:191 | Tap / Card or / phone |
| station | maple/r-station.ts:192 | $2.50 / Exact / change |
| station | maple/r-station.ts:199 | 7   Downtown |
| station | rooms/station.ts:280 | City Buses / 7   ·   12   Downtown |
| station | rooms/station.ts:281 | 7   Downtown • Union Station |
| station | rooms/station.ts:132 | ROUTE / 7 • 7   Downtown / Riverside   ·   Main Street / Hotel / Oak Avenue / Library   ·   Town Square / Museum   ·   Water Street / Old Town / Hospital   ·   Pier   ·   Beach Road / Every 20 min   ·   Last return 11:30 p.m. / Return stop across the street • NEXT BAY / 12 • City buses / 7    Downtown     ·     12    Downtown / 20    Airport & Mall   ·   West side / Single ride   $2.50     ·     Day pass   $5 / Exact change or tap a card or phone / Free transfers for 2 hours with a card / Pull the cord or press the red button |
| station | maple/r-station.ts:173 | City buses / 7    Downtown     ·     12    Downtown / 20    Airport & Mall   ·   West side / Single ride   $2.50     ·     Day pass   $5 / Exact change or tap a card or phone / Free transfers for 2 hours with a card / Pull the cord or press the red button • 7   Downtown / Riverside   ·   Main Street / Hotel / Oak Avenue / Library   ·   Town Square / Museum   ·   Water Street / Old Town / Hospital   ·   Pier   ·   Beach Road / Every 20 min   ·   Last return 11:30 p.m. / Return stop across the street |
| station | rooms/station.ts:136 | Photo ID / for discounts • Cash or card / Tap or insert |
| station | maple/r2-lettering.ts:21 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / × / 0 / ✓ |
| station | maple/r2-lettering.ts:61 | TAP OR INSERT / $38.00 |
| station | rooms/station.ts:140 | 1 • 2 • 3 • 4 • 5 • 6 • 7 • 8 • 9 • 10 • 11 • 12 • 13 • 14 • 15 • 16 • 17 • 18 • 20 • 22 • 23 • 24 |
| station | rooms/station.ts:142 | Lockers / $5 per day |
| station | rooms/station.ts:145 | WET / FLOOR |
| station | rooms/station.ts:147 | EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 |
| station | rooms/station.ts:155 | Route 7 • Beaches • Towns • Timetables |
| station | rooms/station.ts:64 | Union Station • Track 1   → • Tracks 2 & 3 |
| station | rooms/station.ts:82 | Seaside / BY RAIL FROM MAPLE HARBOR • Portland / BY RAIL FROM MAPLE HARBOR |
| museum | rooms/museum.ts:146 | Finding Latitude / Brass and glass · 1862 / A sextant measures the height of the sun. |
| museum | maple/r-museum-art.ts:341 | The Channel Light / Maritime collection / 21 • Brass Sextant / Maritime collection / 22 • Wheel of the Dart / Maritime collection / 23 • The Cabin Lamp / Maritime collection / 24 • Captain of the Rose / Oil on canvas · 1876 / 4 • West Pier, Low Tide / Oil on canvas · 1905 / 9 • The Inlet in Fog / Oil on canvas · 1919 / 3 • September in the Hills / Oil on canvas · 1915 / 6 • October, Mill Pond / Oil on canvas · 1907 / 13 • One More Crossing / Oil on canvas · 1885 / 8 • Running Before the Wind / Oil on canvas · 1903 / 2 • The Squall / Oil on canvas · 1897 / 15 • The Lobsterman / Bronze · 1928 / 17 • The Shipwright’s Daughter / Oil on canvas · 1880 / 10 • Red Lobster and Pewter / Oil on canvas · 1898 / 5 • Schooner Rose / Scale model · 1896 / 16 • Moon over the Sound / Oil on canvas · 1921 / 11 • Last Light on the Water / Oil on canvas · 1913 / 12 • Breakers at the Light / Oil on canvas · 1889 / 1 • Along the Shoals / Oil on canvas · 1867 / 7 |
| museum | rooms/museum.ts:86 | Maple Harbor Museum of Art |
| museum | rooms/museum.ts:170 | On the Banks / The crew set sail on / a clear morning. / Only the gulls saw / the storm coming. / Listen to track 15. • New Exhibition / The sea at night / in shades of blue. / Upstairs on the right / by stairs or elevator. / Included with admission • Audio Guides · $5 / English   ·   Spanish   ·   French   ·   German / Chinese   ·   Russian   ·   Polish / Press the number beside a painting. • Visitor Information / Open 10 a.m. – 5 p.m.   ·   Closed Mondays / Free guided tour at 2 p.m.   ·   Allow 2 hours / Groups of 10 or more must book ahead. / Cash, card or phone   ·   Tickets valid today • In the Galleries / Photos welcome / No flash, please / Please do not touch the art. / Large bags and coats / Free coat check by the door |
| museum | rooms/museum.ts:123 | FINE ART • THIS SIDE UP • FRAGILE |
| museum | rooms/museum.ts:125 | Thank you for / your gift |
| museum | rooms/museum.ts:127 | Floor / Plan • The Colors / of the Night • Paintings / of the Sea • Family / Guide • Museum / Cinema |
| museum | rooms/museum.ts:166 | Maple Harbor · 1887 |
| museum | rooms/museum.ts:188 | One Wave, Please |
| museum | rooms/museum.ts:191 | Cinema |
| museum | rooms/museum.ts:198 | The Colors of the Night |
| museum | rooms/museum.ts:214 | Gallery 2 |
| museum | rooms/museum.ts:215 | The Colors of the Night ↑ / New exhibition · Upstairs on the right |
| museum | rooms/museum.ts:299 | Tickets / Audio Guides |
| museum | rooms/museum.ts:301 | Adult / $18 / Student with ID / $10 / Senior 65+ / $15 / Under 12 / Free / Audio guide / $5 |
| museum | rooms/museum.ts:302 | EN • ES • FR • DE • ZH • RU • PL |
| museum | rooms/museum.ts:305 | Adult / $18 / Student with ID / $10 / Senior 65+ / $15 / Under 12 / Free / Audio guide / $5 |
| museum | maple/r2-lettering.ts:21 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / × / 0 / ✓ |
| museum | maple/r2-lettering.ts:61 | TAP OR INSERT / READY |
| museum | rooms/museum.ts:308 | Cinema |
| museum | rooms/museum.ts:318 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / ‹ / 0 / › |
| museum | rooms/museum.ts:329 | Floor Plan / ★  You are here / Elevator / Galleries / Cinema / Stairs / ★ Tickets / Restrooms / Coat Check / Gift Shop / Café / Exit / UPSTAIRS ON THE RIGHT / The Colors of the Night |
| museum | rooms/museum.ts:334 | No. / 0518 / Maple Harbor Museum of Art / Admit One / VALID TODAY / The Colors of the Night |
| museum | rooms/museum.ts:337 | Tickets |
| museum | rooms/museum.ts:345 | Men • Women • Restrooms |
| museum | rooms/museum.ts:348 | Coat Check / Free · Please leave large bags here |
| museum | rooms/museum.ts:351 | Elevator · Floors 1 & 2 |
| museum | rooms/museum.ts:369 | Maple Harbor |
| museum | rooms/museum.ts:385 | Gift Shop |
| museum | rooms/museum.ts:391 | Café • Café / $3 / Coffee / $4 / Latte / $3 / Muffin / $2 / Cookie / $5 / Cake |
| museum | rooms/museum.ts:51 | EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 • Compost • Recycling • Trash |
| the-pier | maple/r-the-pier.ts:203 | No. 31 / Beet soup / Extra dill • No. 32 / Hot potatoes / Table 2 • No. 33 / Clam chowder / Table 3 • No. 34 / Grilled cod / Table 4 • No. 35 / Oysters / Table 5 • No. 36 / Haddock / Table 6 |
| the-pier | maple/r-the-pier.ts:220 | Sea salt • Black pepper • Dill • Thyme • Paprika • Garlic • Parsley • Chives |
| the-pier | rooms/pier.ts:157 | Kitchen |
| the-pier | rooms/pier.ts:187 | Haddock • Cod • Lobster • Oysters |
| the-pier | rooms/pier.ts:200 | Table 2 / 2 × Haddock / $48 / White wine / $9 / CHARGE |
| the-pier | maple/r1-payment.ts:39 | $57.00 • $57.00 / Tap or insert |
| the-pier | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| the-pier | rooms/pier.ts:206 | Dock deliveries |
| the-pier | rooms/pier.ts:213 | Maple Harbor • The Pier |
| the-pier | maple/r-the-pier.ts:147 | Drinks / White wine / Red wine / Beer / Cocktail / Still water / Sparkling water / Lemonade / Iced tea / Coffee / Tea |
| the-pier | maple/r-the-pier.ts:151 | The Pier / Guest check / Table 2 / $48 / 2 × Haddock / $9 / White wine / $57 / Total |
| the-pier | rooms/pier.ts:54 | Menu / Scan for menu |
| the-pier | rooms/pier.ts:56 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| the-pier | rooms/pier.ts:83 | Tonight’s Specials / Cold beet soup / $8 / Hot potatoes / $5 / Clam chowder / $11 / Grilled haddock / $24 / Lobster roll / $29 |
| hotel | rooms/hotel.ts:171 | HARBORVIEW HOTEL • RECEPTION |
| hotel | rooms/hotel.ts:173 | 509 • 510 • 511 • 512 • 513 • 514 • 515 • 516 • 517 • 518 • 405 • 406 • 407 • 408 • 409 • 410 • 411 • 412 • 413 • 414 • 301 • 302 • 303 • 304 • 305 • 306 • 307 • 308 • 309 • 310 • 201 • 202 • 203 • 204 • 205 • 206 • 207 • 208 • 209 • 210 |
| hotel | maple/r-hotel.ts:106 | Harborview Hotel / GUEST REGISTRATION / Last name / First name / Nights / Photo ID  /  Passport / Credit or debit card / Signature / Incidentals   ·   $50 hold per night / or a $100 cash deposit |
| hotel | maple/r-hotel.ts:107 | Harborview Hotel   /   Reservations |
| hotel | maple/r-hotel.ts:108 | Harborview    /    Guest requests / Maintenance / Air conditioning / In progress / Maintenance / Hot water / Open / Maintenance / TV / Done / Housekeeping / Minibar / Open / Front desk / Earplugs / Done / Housekeeping / Extra pillow / Done / Front desk / New key card / Done |
| hotel | maple/r2-lettering.ts:21 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / × / 0 / ✓ |
| hotel | maple/r2-lettering.ts:61 | TAP OR INSERT / READY |
| hotel | maple/r-hotel.ts:140 | PASSPORT |
| hotel | maple/r-hotel.ts:153 | CREDIT / ••••   ••••   ••••   0124 |
| hotel | maple/r-hotel.ts:162 | Harborview / KEY CARD |
| hotel | maple/r-hotel.ts:175 | ROOM / 412 |
| hotel | maple/r-hotel.ts:190 | Guest Wi-Fi / Network / Harborview Guest / Password / harborview / Breakfast included / 6:30–10 a.m.   ·   Harbor Room / First floor • Guest services / Check-in / 3 p.m. / Check-out / 11 a.m. / Late check-out / Ask us / Noon   Free / 2 p.m.   $30 / Parking / $15 a night • Nightly rates / Queen   $129      King   $159 / Two queens   $179 / Ocean view   +$20 per night / Plus tax   ·   All rooms non-smoking • Concierge / Luggage storage   ·   Taxis / Wake-up calls   ·   Extra towels / Room service until 10 p.m. / Gym   ·   Floor 2   ·   Open 24 hours |
| hotel | rooms/hotel.ts:216 | 1 • 3 • Elevators |
| hotel | maple/in-art.ts:73 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| hotel | rooms/hotel.ts:247 | Harbor Tides / Gull Isle / High     7:15 a.m. / Low     1:27 p.m. / High     7:38 p.m. / Maple Harbor |
| hotel | rooms/hotel.ts:254 | Harbor / tours / MAPLE HARBOR • Lighthouses / MAPLE HARBOR • Lucia's / Trattoria / 2 blocks away / MAPLE HARBOR • Bird / walks / MAPLE HARBOR • Bike / rentals / MAPLE HARBOR • Fishing / MAPLE HARBOR • 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| hotel | rooms/hotel.ts:255 | Afternoon tea |
| hotel | rooms/hotel.ts:99 | Today / 6:30 a.m. / Breakfast / 10:30 a.m. / Harbor walk / 1 p.m. / Lighthouse tour / 4 p.m. / Tea by the fire / 6 p.m. / Sunset sail |
| hotel | rooms/hotel.ts:106 | EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 |
| office | rooms/linea.ts:48 | Brightline |
| office | rooms/linea.ts:49 | Q4 Goals / Web / Sales / Clients / Team / Mon / 9 a.m. / App / launch / New / photos / Call / Sara / Budget / Friday / demo |
| office | rooms/linea.ts:55 | Maple Harbor / Beacon Light / The Pier / North Beach / Shell Cove / Mill Pond / Fort Point / Atlantic Ocean / Harbor trails / Brightline  ·  1 : 10 000 |
| office | rooms/linea.ts:63 | Meeting Room |
| office | rooms/linea.ts:64 | ←  Kitchen |
| office | rooms/linea.ts:65 | Emily • Team Room |
| office | rooms/linea.ts:67 | Brightline / WEBSITE LAUNCH    /    FRIDAY / 09 / Conversion rate / 4% / 3% / 2% / 1% / 0% / Apr / May / Jun / Jul / Aug / Sep / 60% / of visitors use phones / Old site   $4,000 / month |
| office | rooms/linea.ts:69 | Brightline / INTERVIEW     /     9:30 / Resume   /   Experience / Strengths / Teamwork / Questions for us / Next steps / Ms. Brooks    /    Human Resources |
| office | rooms/linea.ts:72 | Sara / Muted • Team meeting / Quick updates / App launch / Budget / Next deadline / Any other business? |
| office | rooms/linea.ts:74 | Year in review / Self-assessment / Feedback / Goals for next year / Training budget / Next check-in |
| office | rooms/linea.ts:196 | Brightline / Web team / App launch / Select photos / Sara / Ready / Test mobile / Kate / Review / Update copy / Paul / Ready / Add account / Maria / Today / Check links / Dave / Today / Export files / Sara / Review / Share notes / Kate / Ready • Maple Harbor / Beacon Light / The Pier / North Beach / Shell Cove / Mill Pond / Fort Point / Atlantic Ocean • Brightline / Inbox / App launch / Sara / New photos / 10:20 / Kate / Friday demo / 10:12 / Paul / Web copy / 9:41 / Maria / New hire / 9:06 / Dave / Map / Mon / Sara / New logo / Mon / Kate / Team call / Fri |
| office | rooms/linea.ts:222 | Brightline |
| office | maple/r-office.ts:229 | Brightline / Email / Password |
| office | maple/r-office.ts:256 | Welcome to Brightline / Login / staff@brightline.test / Password / Harbor27 / Wi-Fi / BlueJay6 |
| office | maple/r-office.ts:257 | Brightline / STAFF |
| office | rooms/linea.ts:249 | Maple Harbor / Beacon Light / The Pier / North Beach / Shell Cove / Mill Pond / Fort Point / Atlantic Ocean / Harbor trails / Brightline  ·  1 : 10 000 |
| office | maple/r-office.ts:263 | Tap badge / Select document |
| office | rooms/linea.ts:84 | Printer |
| office | rooms/linea.ts:86 | Maple Harbor / Beacon Light / The Pier / North Beach / Shell Cove / Mill Pond / Fort Point / Atlantic Ocean / Harbor trails / Brightline  ·  1 : 10 000 |
| office | maple/r-office.ts:330 | The Coast / MAPLE HARBOR • 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Trail Map / SOUNDINGS IN FATHOMS / W / N / E / S / Trail Map / MAPLE HARBOR • Mill Pond / MAPLE HARBOR • The Market / MAPLE HARBOR • 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Lighthouse / SOUNDINGS IN FATHOMS / W / N / E / S / Lighthouse / MAPLE HARBOR • Museum / MAPLE HARBOR |
| office | rooms/linea.ts:88 | Visitor log • Brightline |
| office | maple/r-office.ts:281 | BREW |
| office | maple/r-office.ts:298 | DAVE |
| office | rooms/linea.ts:148 | Kitchen |
| office | rooms/linea.ts:159 | TEA |
| office | rooms/linea.ts:274 | Maple Harbor / Beacon Light / The Pier / North Beach / Shell Cove / Mill Pond / Fort Point / Atlantic Ocean / Harbor trails / Brightline  ·  1 : 10 000 |
| office | rooms/linea.ts:278 | Maple Harbor / Beacon Light / The Pier / North Beach / Shell Cove / Mill Pond / Fort Point / Atlantic Ocean / Harbor trails / Brightline  ·  1 : 10 000 |
| office | rooms/linea.ts:280 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EXIT • Wash your cup! |
| office | maple/r3-surfaces.ts:91 | tab / Q / W / E / R / T / Y / U / I / O / P / [ / ] / delete / caps / A / S / D / F / G / H / J / K / L / ; / ' / return / shift / Z / X / C / V / B / N / M / , / . / / / shift / ctrl / alt / alt / ← / ↑ / ↓ / → |
| office | maple/r3-surfaces.ts:90 | tab / Q / W / E / R / T / Y / U / I / O / P / [ / ] / delete / caps / A / S / D / F / G / H / J / K / L / ; / ' / return / shift / Z / X / C / V / B / N / M / , / . / / / shift / ctrl / alt / alt / ← / ↑ / ↓ / → |
| apartments | maple/r-apartments-hall.ts:37 | LOBBY |
| apartments | rooms/palmas.ts:71 | 2C |
| apartments | rooms/palmas.ts:72 | Hallway · 2nd floor |
| apartments | rooms/palmas.ts:76 | Welcome |
| apartments | maple/r-apartments-hall.ts:95 | 1A • 1B • 1C • 1D • 2A • 2B • 2C • 2D |
| apartments | maple/r-apartments-hall.ts:93 | 1C / Maple Street • 2C / Maple Street |
| apartments | maple/r-apartments-hall.ts:99 | Maple Street Apartments |
| apartments | maple/r-apartments-hall.ts:100 | Collection days / Trash pickup on Monday / Use the bins out back. / Blue bins for recycling / Cans, bottles and paper / Flatten cardboard boxes. / Keep the lobby clear. |
| apartments | maple/r-apartments.ts:138 | 2B |
| apartments | maple/r-apartments.ts:139 | Around the building / Upstairs   ·   Apartments 2A – 2D / First floor   ·   Mr. Patel / Basement laundry   ·   Bring quarters / Parking in back   ·   One space per unit / Please leave deliveries by the front door. / Quiet hours after ten |
| apartments | maple/r-apartments.ts:145 | Hold for 2B / Maple Street |
| apartments | maple/r-apartments.ts:146 | For you! / Rita |
| apartments | maple/r-apartments.ts:151 | Stairs to the lobby |
| apartments | maple/r-apartments.ts:156 | Florida |
| apartments | maple/in-art.ts:73 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| apartments | rooms/palmas.ts:93 | For Rent |
| apartments | maple/r-apartments.ts:19 | Maple Street / Building directory / Mr. Patel   ·   First floor / Apartment 2B   ·   Second floor / Laundry   ·   Basement |
| apartments | maple/r-apartments.ts:46 | 55°F / HEAT ON    68°F |
| apartments | rooms/palmas.ts:116 | Maple Street Apartments / Rental application / Full name / Current address / Phone number / Employment / References / Bring to your appointment / ID and proof of income |
| apartments | rooms/palmas.ts:117 | Heat and water / included |
| apartments | maple/r-apartments.ts:238 | Water shutoff |
| apartments | maple/r-apartments.ts:73 | DISHWASHER / 1:25 / Normal / Rinse / Start |
| apartments | maple/r-apartments.ts:97 | Milk • Sugar |
| apartments | maple/r-apartments-paper.ts:81 | Moving in / Water and heat included / Electricity averages $60 a month / Internet billed separately / Basement laundry takes quarters / Stop on the corner, two minutes on foot / Bus downtown every fifteen minutes / Grocery store two blocks away • Bank statement / Checking account ending in 0421 / Opening balance / $4,129.28 / Payroll deposit / $2,125.40 / Withdrawals / −$1,770.00 / Card payments / −$516.12 / Closing balance / $3,968.56 / Monthly summary   /   Page 1 of 1 • Mr. Patel / Maple Street Apartments / 207-555-0142 • Maple Street Apartments / RESIDENTIAL LEASE    /    2B / Page 1 / 1 / One bedroom, unfurnished / 2 / Lease term of twelve months / 3 / Monthly rent of $1,400 / 4 / Due on the first of each month / 5 / Pay by check or online / 6 / Security deposit of $1,400 / 7 / First month and deposit due at signing / 8 / Early departure forfeits the deposit / 9 / Heat, water and hot water included / 10 / Trash collection included / 11 / Tenant pays for electricity and internet / 12 / No smoking in the building / Landlord / Date • Maple Street Apartments / RESIDENTIAL LEASE    /    2B / Page 2 / 1 / Cats and small dogs only / 2 / One free parking space behind building / 3 / Laundry in basement, quarters only / 4 / Keep stairs and landings clear / 5 / Put recycling in blue bins / 6 / Break down all cardboard boxes / 7 / Trash pickup on Monday / 8 / Please keep noise down at night / 9 / Report leaks and loss of heat promptly / 10 / Repairs are the landlord’s responsibility. / 11 / Contact Mr. Patel on the first floor / 12 / Boiler room for service staff only / Tenant · Sign here / Date • PASSPORT • Employment / To Mr. Patel / This letter confirms / full-time employment. / Personnel Office • RENT RECEIPT / Apt. 2B     $1,400 / Received by __________ • Maple Harbor     /     CHECK     102 / Mr. Patel             $1,400.00 / Rent · 2B • 2B • Heat  ·  Gus on Friday / 9 a.m. – noon |
| apartments | maple/r-apartments-paper.ts:150 | Coffee on Sunday? / 2 o’clock / Rita   ·   2C |
| apartments | rooms/palmas.ts:162 | Kitchen • Books |
| apartments | rooms/palmas.ts:205 | Keep? |
| apartments | rooms/palmas.ts:215 | Apartment 2B / Maple Street Apartments / One bedroom   ·   $1,400 a month / Heat and water included / Security deposit of $1,400 / New kitchen, no furniture / One free parking space / Bring ID and proof of income / Please see Mr. Patel downstairs |
| dans-house | maple/r-dans-house.ts:173 | 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 |
| dans-house | rooms/casa.ts:252 | Coffee / Milk • Call Mom / 8 p.m. • Mittens / Vet Fri • Farmers’ / Market • BBQ / Sat 4 p.m. |
| dans-house | rooms/casa.ts:220 | HARBOR / ALE |
| dans-house | rooms/casa.ts:229 | My family / Aunt Nora cooks / and Uncle Dan / sets the table. / Mittens the cat / sleeps all day. / A+ |
| dans-house | maple/r-dans-house-dinner.ts:208 | NORTH POINT / Red wine • NORTH POINT / White wine • NORTH POINT / Sparkling • WHARF / Beer • ORCHARD / Juice • ORCHARD / Soda |
| dans-house | maple/r-dans-house-dinner.ts:242 | Veggie lasagna |
| dans-house | maple/r-dans-house-dinner.ts:259 | Nora’s lasagna / Tomato sauce, beef / Ricotta, Parmesan |
| dans-house | maple/r-dans-house-dinner.ts:262 | Chocolates |
| dans-house | maple/r-dans-house.ts:151 | Dan’s skiff / 14 feet / Still to do / seat, rails and oars |
| dans-house | maple/r-dans-house.ts:94 | Dan’s skiff / 14 feet / Still to do / seat, rails and oars |
| dans-house | rooms/casa.ts:71 | MHS 2 - 1 BAY |
| gym | maple/r-gym.ts:86 | One more rep! • Lockers • Water • Free towels • Jumping jacks! / Touch your toes! / Do a squat! / Do arm circles! / Run in place! / Reach up! / Do a lunge! / Do a push-up! • Boxing   •   Weights   •   Cardio   •   Yoga |
| gym | maple/r-gym.ts:104 | Front desk |
| gym | rooms/gimnasio.ts:58 | 3.0 / 05:00 / mph / Time |
| gym | maple/r-gym.ts:306 | Bike / 5 MIN  •  WARM UP • Elliptical / 5 MIN  •  WARM UP |
| gym | maple/r-gym.ts:181 | Leg press  /  Chest press / 50 lb    •    3 sets of 10 reps / Rest 1 minute between sets |
| gym | maple/r-gym.ts:187 | 10 lb / 20 lb / 30 lb / 40 lb / 50 lb / 60 lb / 70 lb / 80 lb / 90 lb / 100 lb |
| gym | maple/r-gym.ts:206 | OUT OF / ORDER? / Please tell / the front desk |
| gym | maple/r-gym.ts:354 | 45 / lb |
| gym | maple/r-gym.ts:320 | Harbor Fitness |
| gym | rooms/gimnasio.ts:77 | Member check-in / Search by name or scan a card / Membership / Day pass |
| gym | rooms/gimnasio.ts:78 | Harbor Fitness / MEMBERSHIP FORM / Name / Phone / Email / Emergency contact / Photo ID / Signature |
| gym | maple/r-gym.ts:111 | Membership / Open daily   5 a.m. – 11 p.m. / Monthly membership / $35 / Day pass / $10 / No sign-up fee • Cancel anytime / First session with a trainer free / Free parking & Wi-Fi |
| gym | maple/r-gym.ts:119 | Tap here |
| gym | maple/r-gym.ts:130 | Harbor Fitness / Day pass   $10.00 / Thank you! |
| gym | maple/r-gym.ts:132 | Payment / Cash • Card • Phone |
| gym | maple/r-gym.ts:144 | Harbor Fitness / MEMBERSHIP CARD |
| gym | maple/r-gym.ts:161 | Scan / member card |
| gym | rooms/gimnasio.ts:102 | 1 • 2 • 3 • 4 • 5 • 6 • 7 • 8 • 9 • 10 • 11 • 12 • 13 • 14 • 15 • 16 • 17 • 18 |
| gym | rooms/gimnasio.ts:107 | Cold drinks |
| gym | rooms/gimnasio.ts:109 | Classes / Monday / Spin / Tuesday / Yoga / Wednesday / Spin / Thursday / Yoga / Friday / Boxing / Saturday / Yoga / Sunday / Spin / Free for members |
| gym | rooms/gimnasio.ts:191 | 3 · 2:47 |
| gym | rooms/gimnasio.ts:199 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EXIT • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 |
| gym | rooms/gimnasio.ts:205 | Locker room / Downstairs on the right / Showers & sauna / Restrooms / Bring your own lock / Locks at the desk • $5 / Towels are free • Check-ins • Locks $5 |
| gym | rooms/gimnasio.ts:234 | 20 in • 15 in |
| bank | rooms/bank.ts:87 | Harbor Bank · Since 1912 |
| bank | rooms/bank.ts:169 | VAULT · 1912 |
| bank | rooms/bank.ts:91 | 101 • 102 • 103 • 104 • 105 • 106 • 107 • 108 • 109 • 110 • 111 • 112 • 113 • 114 • 115 • 116 • 117 • 118 • 119 • 120 • 121 • 122 • 123 • 124 • 125 • 126 • 127 • 128 • 129 • 130 • Safe deposit boxes |
| bank | rooms/bank.ts:95 | Staff only |
| bank | rooms/bank.ts:134 | Teller 1 • Teller 2 • Teller 3 |
| bank | rooms/bank.ts:139 | Harbor Bank |
| bank | rooms/bank.ts:140 | Harbor Bank / Deposit slip / Account number / Name on account / Cash / Checks / Total deposit / Signature / HB  1924      /      MAPLE HARBOR • Harbor Bank / New account / Checking   □       Savings   □ / Full name / Street address / City, state, ZIP / Opening deposit    $25 minimum / Signature / HB  1925      /      MAPLE HARBOR • Harbor Bank / Cash withdrawal / Account number / Name on account / Amount in dollars / Amount in words / Photo ID / Signature / HB  1926      /      MAPLE HARBOR |
| bank | maple/r2-lettering.ts:61 | TAP OR INSERT / READY |
| bank | rooms/bank.ts:144 | How did / we do? • Ask about / wire transfers • Coin service / Tue and Thu |
| bank | rooms/bank.ts:143 | Harbor Bank / CURRENCY EXCHANGE / €1 = $1.15 / Service fee     $5.00 |
| bank | rooms/bank.ts:145 | International wire / $40 per transfer / 1–2 business days |
| bank | rooms/bank.ts:149 | $10 |
| bank | rooms/bank.ts:151 | Fall hours / Mon–Fri / 9 a.m. – 5 p.m. / Sat–Sun closed • Please end calls / at the counter • Euro / exchange / €1 = $1.15 / $5 fee • Loose change / Bring your coins / in rolls / Tue and Thu • Check / your bills / Feel · Look · Tilt |
| bank | rooms/bank.ts:152 | Please have / your ID ready • Count cash / before leaving |
| bank | rooms/bank.ts:156 | HARBOR BANK / Service fees / Currency exchange / $5 / Purchases abroad / 3% / International wire / $40 / Savings per month / $0 |
| bank | rooms/bank.ts:104 | New accounts |
| bank | rooms/bank.ts:107 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| bank | rooms/bank.ts:110 | Savings / $0 • Debit / $0 • Wires / → • Home / ⌂ • Travel / ✈ |
| bank | rooms/bank.ts:111 | Banking guides |
| bank | rooms/bank.ts:112 | Opening an / account / Photo ID / Passport or license / Proof of address / Lease or utility bill / Opening deposit of $25 or more / Ask a teller • Savings account / No monthly fee / Save a little each week • Harvest fair / Sat 10 a.m. • Inventory • Order / new bulbs |
| bank | rooms/bank.ts:118 | Hand sanitizer |
| bank | rooms/bank.ts:119 | Harbor Bank / Welcome / Insert your card • ATM |
| bank | rooms/bank.ts:121 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S / HARBOR |
| bank | rooms/bank.ts:125 | Thank you for visiting • EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 • Lobby hours / Mon–Fri / 9 a.m.–5 p.m. / Saturday / Closed / Sunday / Closed |
| threads | rooms/threads.ts:49 | Pick up / Saturday • Inventory • Pearl buttons / ½ inch |
| threads | rooms/threads.ts:51 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| threads | rooms/threads.ts:73 | Threads / M A P L E   H A R B O R |
| threads | rooms/threads.ts:77 | Fall collection / $59.99 / Jackets / $34.99 / Shirts / $19.99 / T-shirts / $44.99 / Sweaters / $54.99 / Jeans / $49.99 / Pants / $69.99 / Dresses / $129.99 / Coats / $24.99 / Scarves / $79.99 / Shoes / $69.99 / Sneakers |
| threads | rooms/threads.ts:79 | Sale / 20% off |
| threads | rooms/threads.ts:84 | Returns & exchanges / 30 days with receipt |
| threads | rooms/threads.ts:88 | Fitting / Room |
| threads | maple/r-threads.ts:124 | S • M • L • XL |
| threads | maple/r-threads.ts:111 | Threads / $129.99 • Threads / $59.99 • Threads / $34.99 • Threads / $19.99 • Threads / $69.99 |
| threads | rooms/threads.ts:110 | Sale |
| threads | rooms/threads.ts:111 | EXIT |
| threads | maple/in-art.ts:103 | Dress / $69.99 • Sweater / $44.99 • Jeans / $54.99 • Pants / $49.99 |
| threads | rooms/threads.ts:128 | Threads |
| threads | rooms/threads.ts:130 | Threads / 1 × Jacket / $59.99 / Sales tax / $3.60 / Total / $63.59 / CHARGE |
| threads | maple/r1-payment.ts:39 | $63.59 • $63.59 / Tap or insert |
| threads | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| threads | maple/r-threads.ts:313 | Rewards / Scan to join |
| threads | maple/r-threads.ts:336 | Receipt / Print / Email / Gift |
| threads | rooms/threads.ts:148 | Threads |
| threads | rooms/threads.ts:163 | US 7 • US 8 • US 9 • US 10 • US 11 |
| threads | rooms/threads.ts:165 | Shoes  $79.99 / Sneakers  $69.99 |
| threads | maple/r-threads.ts:294 | Threads |
| threads | rooms/threads.ts:185 | Fitting Rooms |
| salon | rooms/salon.ts:134 | Reserved / 3:00 p.m. |
| salon | rooms/salon.ts:137 | Mochi |
| salon | maple/r-salon.ts:119 | Snip & Style |
| salon | maple/r-salon.ts:120 | Services / Haircut / $35 / Bangs trim / $15 / Wash / +$5 / Blow-dry / +$5 / Walk-ins welcome |
| salon | maple/r-salon.ts:121 | Straight / Waves / Layers / Bangs |
| salon | maple/r-salon.ts:124 | in / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / 11 / 12 / cm / 2 / 4 / 6 / 8 / 10 / 12 / 14 / 16 / 18 / 20 / 22 / 24 / 26 / 28 / 30 |
| salon | rooms/salon.ts:145 | Beach rose |
| salon | rooms/salon.ts:164 | Goldenrod • Beach rose |
| salon | rooms/salon.ts:172 | Curl cream • Sea salt spray • Hair mask • Shampoo • Conditioner • Hair oil |
| salon | rooms/salon.ts:194 | Snip & Style / FALL   •   SOFT LAYERS |
| salon | rooms/salon.ts:199 | 9:00 / Cut and wash / 10:00 / Layers / 11:30 / Bangs trim / 12:00 / Blow-dry / 1:00 / Lunch / 2:00 / Walk-in / 3:00 / Jessie • Cut / 4:00 / Manicure / 5:00 / Wash / 9:00 / Wedding party / 11:00 / Trim / 2:00 / Blow-dry |
| salon | maple/r-salon.ts:212 | Snip & Style / Haircut / $35.00 / Wash / $5.00 / Blow-dry / $5.00 / Total / $45.00 / CHARGE / Cut / Bangs / Wash / Dry / Nails / Style / Oil / Soap / Card / Cash / $10 off / Void |
| salon | maple/r-salon.ts:230 | $45.00 |
| salon | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| salon | maple/r-salon.ts:235 | $45.00 |
| salon | maple/r-salon.ts:205 | Add a tip? / 15% / 20% / Other / No tip |
| salon | rooms/salon.ts:206 | Tips |
| salon | maple/r-salon.ts:253 | Snip & Style / Next appointment / Jessie   •   3:00 p.m. / In six weeks |
| salon | rooms/salon.ts:220 | Mochi • Jessie / 3 p.m. • Hours • Order / shampoo |
| salon | rooms/salon.ts:227 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| salon | maple/r-salon.ts:242 | Beach rose  •  Bar soap |
| salon | rooms/salon.ts:239 | Rose soap / 2 for $8 |
| salon | maple/r-salon.ts:141 | Snip & Style / Shampoo / MAPLE HARBOR / Snip & Style / Shampoo / MAPLE HARBOR • Snip & Style / Conditioner / MAPLE HARBOR / Snip & Style / Conditioner / MAPLE HARBOR • Snip & Style / Hair oil / MAPLE HARBOR / Snip & Style / Hair oil / MAPLE HARBOR • Snip & Style / Curl cream / MAPLE HARBOR / Snip & Style / Curl cream / MAPLE HARBOR • Snip & Style / Sea salt spray / MAPLE HARBOR / Snip & Style / Sea salt spray / MAPLE HARBOR • Snip & Style / Hair mask / MAPLE HARBOR / Snip & Style / Hair mask / MAPLE HARBOR |
| pharmacy | rooms/pharmacy.ts:56 | Please wait here |
| pharmacy | rooms/pharmacy.ts:63 | A • B • C • D • E • F • G • H • I • J • K • L • M • N • O • P • Q • R • S • T • U • V • W • X • Y • Z |
| pharmacy | maple/r-pharmacy.ts:115 | HARBOR / Throat / lozenges / Honey & lemon • HARBOR / Allergy medicine / Non-drowsy • HARBOR / Aspirin / Tablets • HARBOR / Iron / With vitamin C • HARBOR / Herbal tea / Peppermint • HARBOR / Antacid / Mint chewables • HARBOR / Electrolytes / Orange mix • HARBOR / Thermometer / Digital • HARBOR / Arm cuff / Blood pressure • HARBOR / Lip / balm / Mint • HARBOR / Bandages / Adhesive strips  •  40 • HARBOR / Face masks / 50 count • HARBOR / Gauze / Sterile pads • COASTAL / Acetaminophen / Pain & fever  •  24 tablets • HARBOR / Cold medicine / Nighttime • HARBOR / Sterile / Syringes • HARBOR / Rx / supply / Vials • HARBOR / Rx / Single dose • HARBOR / Cotton swabs / 200 count • HARBOR / Tissues / Travel pack • HARBOR / Cotton pads / 80 count • HARBOR / Toothpaste / Peppermint • HARBOR / Bar soap / Unscented • HARBOR / Diapers / Size 3 • HARBOR / Baby wipes / Cotton  •  80 • HARBOR / Tape / First aid • HARBOR / Ginger / Chewables |
| pharmacy | maple/r-pharmacy.ts:74 | HARBOR / Cough / syrup / Cherry • HARBOR / Kids’ / relief / Children’s liquid • DAILY / Fish / oil / Softgels • DAILY / Vitamins / Daily multi • DAILY / Vitamin / D / Softgels • DAILY / Vitamin / C / Tablets • DAILY / Zinc / 30 tablets • HARBOR / Alcohol / First aid • HARBOR / Digestive / aid / Liquid • HARBOR / Peroxide / First aid • DAILY / Fiber / Oat bran • DAILY / Moisturizer / Daily care • HARBOR / Hair / rinse / Rose • HARBOR / Shampoo / Oat milk • HARBOR / Hand / soap / Clove • DAILY / Chest rub / Menthol • HARBOR / Sunscreen / SPF 50 • HARBOR / Aloe / gel / After sun • HARBOR / Oat / lotion / Unscented • DAILY / Face cream / Night • HARBOR / Bug / spray / Outdoors • DAILY / Baby / lotion / Sensitive skin • HARBOR / Baby / wash / Fragrance free • HARBOR / Ibuprofen / Store brand • HARBOR / Acetaminophen / Store brand |
| pharmacy | rooms/pharmacy.ts:299 | ROSEMARY • EUCALYPTUS • FENNEL • SAGE • MINT • MALLOW • YARROW • LINDEN • ORANGE • CHAMOMILE • HARBOR 1912 |
| pharmacy | rooms/pharmacy.ts:75 | Harbor Pharmacy • Prescriptions |
| pharmacy | rooms/pharmacy.ts:83 | Sugar maple |
| pharmacy | maple/r-pharmacy.ts:204 | 39.6°F / Refrigerated / 36–46°F |
| pharmacy | rooms/pharmacy.ts:85 | Cold drinks |
| pharmacy | maple/r-pharmacy.ts:199 | Harbor Family Clinic |
| pharmacy | rooms/pharmacy.ts:119 | Prescriptions |
| pharmacy | maple/r-pharmacy.ts:201 | Rx 410 / Ready • Rx 412 / Ready • Rx 416 / Ready • Rx 418 / Ready |
| pharmacy | rooms/pharmacy.ts:121 | Order 214 / 1 × Ibuprofen / $8.99 / 1 × Bandages / $4.49 / Total / $13.48 / CHARGE |
| pharmacy | maple/r1-payment.ts:39 | $13.48 • $13.48 / Tap or insert |
| pharmacy | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| pharmacy | rooms/pharmacy.ts:125 | Bandages / $4.49 |
| pharmacy | maple/r-pharmacy.ts:232 | Harbor Pharmacy / PRESCRIPTION PICKUP / Last name / Date of birth / Insurance / Without insurance / $24.50 / Copay / $10.00 / Rx 420 |
| pharmacy | maple/r-pharmacy.ts:235 | Insurance / MEMBER CARD |
| pharmacy | maple/r-pharmacy.ts:247 | Children’s liquid / Measuring cup inside |
| pharmacy | maple/r-pharmacy.ts:67 | COASTAL / Ibuprofen / Pain relief  •  24 tablets |
| pharmacy | rooms/pharmacy.ts:128 | Drop off • Pick up |
| pharmacy | maple/r-pharmacy.ts:138 | Cough & Cold • Skin Care • Supplements • Baby Care • First Aid  ·  Pain Relief |
| pharmacy | maple/r-pharmacy.ts:96 | $3.99 • $10.99 • $2.49 • $8.59 • $3.49 • $3.79 • $8.99 • $5.49 • $4.99 • $7.99 • $14.99 • $6.79 • $7.39 • $11.99 • $12.99 • $6.99 • $8.49 • $2.99 • $4.49 • $6.59 • $7.49 • $9.99 • $8.79 • $29.99 • $2.29 • $6.49 • $5.99 • $9.49 • $5.29 |
| pharmacy | maple/r-pharmacy.ts:144 | Over the counter |
| pharmacy | maple/r-pharmacy.ts:165 | Little Skipper / Diapers   •   Size 2 • Little Skipper / Diapers   •   Size 3 • Little Skipper / Diapers   •   Size 4 • Little Skipper / Diapers   •   Size 5 |
| pharmacy | rooms/pharmacy.ts:147 | Diapers / $12.99 |
| pharmacy | rooms/pharmacy.ts:150 | Ice Cream / Blueberry  •  Vanilla  •  Maple |
| pharmacy | maple/r-pharmacy.ts:80 | Contents |
| pharmacy | rooms/pharmacy.ts:200 | Store brand / Ibuprofen $5.99  •  Acetaminophen $5.49 |
| pharmacy | maple/in-art.ts:83 | Vitamins |
| pharmacy | rooms/pharmacy.ts:214 | Sun Care |
| pharmacy | rooms/pharmacy.ts:218 | 120 / 80 • Blood Pressure |
| pharmacy | rooms/pharmacy.ts:219 | 0 / 50 / 100 / 150 / 200 / 250 / 300 / lb |
| pharmacy | rooms/pharmacy.ts:252 | Sugar maple • Yarrow / Tansy / Chamomile / Mint |
| pharmacy | rooms/pharmacy.ts:253 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EXIT • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 • Hand sanitizer • Consultation |
| gas-station | maple/r-gas-station-goods.ts:97 | Maple Nuts / MAPLE HARBOR • Taffy / MAPLE HARBOR • Toffee / MAPLE HARBOR • Caramels / MAPLE HARBOR • Mints / MAPLE HARBOR • Pecans / MAPLE HARBOR • Fudge / MAPLE HARBOR • Almonds / MAPLE HARBOR |
| gas-station | maple/r-gas-station-goods.ts:101 | Wharf Bar • Kite Rock • Salt Rock • Bell Buoy • Berry Hill • North Point |
| gas-station | maple/r-gas-station-goods.ts:92 | Cove / POTATO CHIPS / Sea Salt / NET WT  3 OZ • Pine / POTATO CHIPS / Sour Cream / NET WT  3 OZ • Cove / POTATO CHIPS / Barbecue / NET WT  3 OZ • Cove / POTATO CHIPS / Kettle Chips / NET WT  3 OZ • Pine / POTATO CHIPS / Sea Salt / NET WT  3 OZ • Cove / POTATO CHIPS / Salt & Vinegar / NET WT  3 OZ • Pine / POTATO CHIPS / Cracked Pepper / NET WT  3 OZ • Cove / POTATO CHIPS / White Cheddar / NET WT  3 OZ • Pine / POTATO CHIPS / Kettle Chips / NET WT  3 OZ • Cove / POTATO CHIPS / Honey Mustard / NET WT  3 OZ • Cove / POTATO CHIPS / Original / NET WT  3 OZ • Pine / POTATO CHIPS / Sweet Onion / NET WT  3 OZ • Acorn / MAPLE HARBOR / Cashews / NET WT  3 OZ • Cairn / MAPLE HARBOR / Trail Mix / NET WT  3 OZ • Acorn / MAPLE HARBOR / Peanuts / NET WT  3 OZ • Cairn / MAPLE HARBOR / Almonds / NET WT  3 OZ • Acorn / MAPLE HARBOR / Mixed Nuts / NET WT  3 OZ • Cairn / MAPLE HARBOR / Cranberry Mix / NET WT  3 OZ • Keeper / COFFEE / House Blend / NET WT  1 LB • High Pine / COFFEE / Dark Roast / NET WT  1 LB • Keeper / COFFEE / Light Roast / NET WT  1 LB • High Pine / COFFEE / Decaf / NET WT  1 LB • Keeper / COFFEE / Espresso / NET WT  1 LB • High Pine / COFFEE / Medium Roast / NET WT  1 LB |
| gas-station | maple/r-gas-station.ts:215 | Gas & Go |
| gas-station | maple/r-gas-station.ts:220 | Pay Here |
| gas-station | maple/r-gas-station.ts:221 | Fresh Coffee |
| gas-station | maple/r-gas-station.ts:222 | Price per gallon / Regular / $3.49 / Premium / $4.19 / Diesel / $3.89 / Diesel   •   Pumps 7 & 8 |
| gas-station | maple/r-gas-station.ts:224 | Per cup   $1.99 |
| gas-station | rooms/tienda.ts:59 | PUMP 1 / 3:42 PM / PUMP 3 / 3:42 PM / ENTRY / 3:42 PM / AISLE / 3:42 PM |
| gas-station | rooms/tienda.ts:63 | House / Decaf / Latte / Cocoa |
| gas-station | maple/r-gas-station.ts:266 | Decaf |
| gas-station | rooms/tienda.ts:68 | Prepay inside / Cash or card / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / Pick your grade at the pump |
| gas-station | rooms/tienda.ts:69 | Gas & Go / Pump 3 / $40.00 / Coffee / $1.99 / Total / $41.99 / CHARGE |
| gas-station | maple/r-gas-station.ts:349 | $41.99 |
| gas-station | maple/r-gas-station.ts:337 | Restroom |
| gas-station | maple/r-gas-station.ts:311 | X • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| gas-station | maple/r-gas-station.ts:314 | Gas & Go / Pump 3    $40.00 / Coffee      $1.99 / Total      $41.99 |
| gas-station | maple/r-gas-station.ts:356 | Enter PIN / •  •  •  • |
| gas-station | maple/r-gas-station.ts:364 | 25¢ / U S A • 10¢ / U S A • 5¢ / U S A |
| gas-station | maple/r-gas-station.ts:385 | 95 / Maple Harbor |
| gas-station | maple/r-gas-station.ts:390 | Maine |
| gas-station | maple/r-gas-station.ts:392 | Road Maps    $4.99 |
| gas-station | maple/r-gas-station.ts:291 | Fresh Muffins |
| gas-station | rooms/tienda.ts:76 | Candy Bar / $1.79 |
| gas-station | rooms/tienda.ts:80 | Hot Dogs |
| gas-station | rooms/tienda.ts:81 | Tap your card / Debit or credit |
| gas-station | maple/r-gas-station-goods.ts:126 | Gull / Ginger Ale • Sunfin / Orange • Pine / Spring Water • Cove / Cola • Jetty / Lemonade • Mooring / Iced Tea • Gull / Seltzer |
| gas-station | rooms/tienda.ts:86 | Cold Drinks     •     Bottled Water   $1.50 |
| gas-station | maple/r-gas-station-store.ts:32 | Potato Chips   $1.99 • $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $3.49 / $3.49 / $3.49 / $3.49 / $3.49 / $3.49 / $2.99 / $2.99 / $2.99 • $6.99 / $6.99 / $6.99 / $6.99 / $6.99 / $1.79 / $1.79 / $1.79 / $1.79 / $1.79 / $1.79 / $1.79 / $1.79 / $1.79 • $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 / $2.49 • $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 / $1.99 • Pantry • $2.39 / $2.39 / $2.39 / $2.39 / $2.39 / $2.99 / $2.99 / $2.99 / $2.99 / $2.99 / $2.99 / $3.49 / $3.49 / $3.49 • $3.79 / $3.79 / $3.79 / $3.79 / $3.79 / $2.19 / $2.19 / $2.19 / $2.19 / $2.19 / $2.19 / $2.79 / $2.79 / $2.79 • $6.99 / $6.99 / $6.99 / $6.99 / $6.99 / $4.49 / $4.49 / $4.49 / $4.49 / $4.49 / $4.49 / $2.99 / $2.99 / $2.99 |
| gas-station | rooms/tienda.ts:105 | Ice Cream & Pops • ICE |
| gas-station | maple/r-gas-station.ts:25 | Berry / ICE BAR • Mint / ICE BAR • Orange / ICE BAR • Fudge / ICE BAR • Vanilla / ICE BAR |
| gas-station | maple/r-gas-station.ts:40 | Maple Harbor / D A I R Y • Bagged Ice / C U B E S |
| gas-station | rooms/tienda.ts:107 | ICE / ICE / ICE / ICE / ICE / ICE / ICE / ICE / ICE |
| gas-station | rooms/tienda.ts:108 | Snacks |
| gas-station | maple/r-gas-station-store.ts:33 | Welcome / Withdraw cash / Check balance / Transfer funds |
| gas-station | maple/r1-payment.ts:9 | × • 0 • OK • 7 • 8 • 9 • 4 • 5 • 6 • 1 • 2 • 3 |
| gas-station | maple/r-gas-station-store.ts:38 | ATM • Harbor Bank |
| gas-station | rooms/tienda.ts:118 | ATM |
| gas-station | rooms/tienda.ts:124 | Restroom around the side / Ask for the key at the counter |
| gas-station | rooms/tienda.ts:125 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 |
| gas-station | rooms/tienda.ts:127 | 95 NORTH / Turn right. Go through two lights. / Follow signs for 95 North. / Mike’s Auto Repair / Two blocks down on the left / Flat tire? Car won’t start? |
| gas-station | rooms/tienda.ts:131 | Tire Air   $1.50 / Around the back |
| gas-station | rooms/tienda.ts:132 | Paying at the pump? / No ZIP code? Prepay inside. / Regular / Premium / Diesel / Green handle for diesel / Pumps 7 and 8 / Cash fill-up? Come back for your change. |
| gas-station | rooms/tienda.ts:146 | Roadside Assistance / Ask at the counter. Allow about 30 minutes. / Rental car? Call the number on your key tag. |
| gas-station | maple/r-gas-station-store.ts:42 | Cold Bay / Windshield / Washer Fluid / 1 GALLON |
| gas-station | maple/r-gas-station-store.ts:51 | Cold Bay / 5W-30 / MOTOR OIL |
| gas-station | maple/r-gas-station-store.ts:59 | Cold Bay / ANTIFREEZE / COOLANT |
| gas-station | maple/r-gas-station-store.ts:90 | Windshield Washer Fluid |
| gas-station | rooms/tienda.ts:158 | Travel Mugs / $9.99 |
| gas-station | maple/r-gas-station-store.ts:102 | Pine   •   Spring Water |
| gas-station | rooms/tienda.ts:161 | Water   12 pack / $8.99 |
| gas-station | rooms/tienda.ts:162 | EXIT |
| gas-station | rooms/tienda.ts:164 | CAUTION / WET FLOOR |
| post-office | maple/r-post-office-parcels.ts:18 | East Wharf Ice / Portland, ME • M. Green / Kaunas, Lithuania • A. Reed / Rockland, ME • S. Green / Boston, MA • D. Hall / Salem, MA • E. Nash / Maple Harbor, ME |
| post-office | maple/r-post-office-parcels.ts:21 | FRAGILE |
| post-office | rooms/post.ts:72 | Oak Ave 1–20 • Elm St 1–20 • West St 1–20 • Main St 1–20 • East St 1–20 • Center St 1–20 • Harbor Rd 1–20 • Maple St 1–20 • Town Hall • Boston • Forward • Oak Ave 21–40 • Elm St 21–40 • West St 21–40 • Main St 21–40 • East St 21–40 • Center St 21–40 • Station Rd 21–40 • Harbor Rd 21–40 • Maple St 21–40 • Portland • Returns • Oak Ave 41–60 • Elm St 41–60 • West St 41–60 • Main St 41–60 • East St 41–60 • Center St 41–60 • Station Rd 41–60 • Harbor Rd 41–60 • Maple St 41–60 • School • Rockland • Airmail • Oak Ave 61–80 • Elm St 61–80 • Main St 61–80 • East St 61–80 • Center St 61–80 • Station Rd 61–80 • Harbor Rd 61–80 • Maple St 61–80 • Market • South Point • Hold mail • Oak Ave 81–100 • Elm St 81–100 • West St 81–100 • Main St 81–100 • East St 81–100 • Station Rd 81–100 • Harbor Rd 81–100 • Maple St 81–100 • Harborview • New York • Priority • Oak Ave 101–120 • Elm St 101–120 • West St 101–120 • Main St 101–120 • East St 101–120 • Center St 101–120 • Station Rd 101–120 • Harbor Rd 101–120 • West Pier • Overseas • Registered |
| post-office | rooms/post.ts:76 | ZONE A • ZONE B • OVERSEAS • FRAGILE |
| post-office | rooms/post.ts:93 | Call / Customs • Hours • Route 3 / leaves early |
| post-office | rooms/post.ts:94 | U.S. POST OFFICE |
| post-office | rooms/post.ts:95 | MAPLE HARBOR |
| post-office | rooms/post.ts:97 | Stamps · Packages |
| post-office | rooms/post.ts:178 | Maple Harbor / 2 × Stamp / $3.50 / Priority / $76.40 / Total / $79.90 / CHARGE |
| post-office | maple/r2-lettering.ts:61 | TAP OR INSERT / $79.90 |
| post-office | rooms/post.ts:179 | Cash or card |
| post-office | rooms/post.ts:180 | Cash or card |
| post-office | rooms/post.ts:181 | Pickup / Photo ID |
| post-office | rooms/post.ts:182 | PICKUP / Show photo ID |
| post-office | rooms/post.ts:192 | Customs form / Return address / To   •   Kaunas, Lithuania / Contents   /   List each item / Scarf, chocolate, tea / Value in dollars / $50.00 / Gift / Signature |
| post-office | rooms/post.ts:195 | TRACKING NUMBER / CP 482 915 736 US / – – – – – – – – – – – / 3 lb 4 oz  •  LT / 6–10 business days / Priority    $76.40 / 2 stamps     $3.50 / Card paid   $79.90 |
| post-office | rooms/post.ts:196 | Pickup notice / Photo ID required / Signature  __________ |
| post-office | rooms/post.ts:205 | Parcels to Lithuania / Service / Delivery / 1 lb 12 oz / 3 lb 4 oz / Express / 3–5 days / $86.30 / $98.65 / Priority / 6–10 days / $67.10 / $76.40 / First Class / Up to 4 weeks / $38.95 / $61.25 / Business days   •   Extra insurance $4.35 / Postcard stamps   •   Europe   $1.75 each |
| post-office | rooms/post.ts:207 | USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 / USA   $1.75 |
| post-office | rooms/post.ts:209 | 3 lb 4 oz |
| post-office | rooms/post.ts:211 | 3 lb 4 oz |
| post-office | rooms/post.ts:214 | MAPLE HARBOR |
| post-office | rooms/post.ts:221 | OVERSEAS • DOMESTIC |
| post-office | rooms/post.ts:106 | MAPLE HARBOR |
| post-office | maple/r-post-office.ts:72 | U.S. MAIL / COLLECTION   •   5 p.m. |
| post-office | rooms/post.ts:111 | 101 • 102 • 103 • 104 • 105 • 106 • 107 • 108 • 109 • 110 • 111 • 112 • 113 • 114 • 115 • 116 • 117 • 118 • 119 • 120 • 121 • 122 • 123 • 124 • 125 • 126 • 127 • 128 • 129 • 130 • 131 • 132 • 133 • 134 • 135 • 136 • 137 • 138 • 139 • 140 • 141 • 142 • 143 • 144 • 145 • 146 • 147 • 148 • 149 • 150 • 151 • 152 • 153 • 154 • 155 • 156 • 157 • 158 • 159 • 160 • 161 • 162 • 163 • 164 • 165 • 166 • 167 • 168 • 169 • 170 • 171 • 172 • 173 • 174 • 175 • 176 • 177 • 178 • 179 • 180 • 181 • 182 • 183 • 184 • 185 • 186 • 187 • 188 • Box 118 / Renewal due • Inventory • English / classes • P.O. BOXES |
| post-office | rooms/post.ts:112 | Canada / Ireland / Lithuania / Spain / Argentina / Australia / New Zealand / Maple Harbor / From Maine to the world |
| post-office | rooms/post.ts:115 | How many stamps? / $1.75 / $1.75 / $1.75 / 1 / 2 / 5 / 10 • STAMPS |
| post-office | rooms/post.ts:122 | STAMPS / sold here / USA / $1.75 / USA / $1.75 / USA / $1.75 / USA / $1.75 / USA / $1.75 / USA / $1.75 / Postcard stamps   ·   $1.75 |
| post-office | rooms/post.ts:145 | Hours / Mon–Fri / 8 a.m.–5 p.m. / Saturday / 9 a.m.–noon / Sunday / Closed • Sending gifts / Check the gift box / Sign the form / Keep your receipt • Missed delivery? / Bring your notice / and a photo ID / Sign at the desk • MISSING / Smokey / Near Town Square • No loose batteries / No perfume / Declare liquids / or perishables • Insurance / Up to $200 / Extra cover $4.35 • English classes / Public library / Tuesday at 6 • Room for rent / Near the pier • Collection / 5 p.m. |
| post-office | rooms/post.ts:124 | Mailing a parcel / 1 · Full address / 2 · Return address / 3 · Customs form / 4 · Fragile or liquid? / 5 · Keep your receipt / Domestic and international mail • MAPLE HARBOR / Send a / postcard! |
| post-office | rooms/post.ts:126 | Change of address • Pickup notice |
| post-office | rooms/post.ts:127 | Domestic • Overseas • Customs • Stamps • Mailing rates |
| post-office | rooms/post.ts:129 | Hours / Mon–Fri / 8 a.m.–5 p.m. / Saturday / 9 a.m.–noon / Sunday / Closed • EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 |
| post-office | rooms/post.ts:130 | Compost • Recycling • Trash • Hand sanitizer |
| car-rental | maple/r-car-rental.ts:84 | A1 • C1 • A2 • C2 • A3 • C3 • A4 • C4 • A5 • C5 • A6 • C6 • A7 • C7 • A8 • C8 • B1 • D1 • B2 • D2 • B3 • D3 • B4 • D4 • B5 • D5 • B6 • D6 • B7 • D7 • B8 • D8 |
| car-rental | rooms/rental.ts:57 | Harbor Car Rental / Harbor Car Rental |
| car-rental | rooms/rental.ts:67 | FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| car-rental | rooms/rental.ts:75 | Rental agreement / 3 × Compact / $135.00 / Total / $135.00 / CHARGE |
| car-rental | maple/r2-lettering.ts:61 | TAP OR INSERT / $135.00 |
| car-rental | rooms/rental.ts:80 | ↰   Main Street • ↑   Town Pier • ↱   Route 1 |
| car-rental | rooms/rental.ts:82 | Driver’s license / & credit card |
| car-rental | maple/r-car-rental.ts:111 | B4 |
| car-rental | rooms/rental.ts:87 | Driver’s license / SAMPLE / Passenger car • Harbor Bank / CREDIT / ••••  ••••  ••••  0124 |
| car-rental | rooms/rental.ts:89 | Daily rates / Class / Color / Spot / Per day / Economy / Red / B2 / $39 / Compact / Silver / B4 / $45 / Midsize / Blue / C2 / $55 / SUV / Black / D1 / $75 / Minivan / White / D3 / $85 / Automatic   •   Unlimited mileage / Basic liability included / GPS $12   •   Child seat $10 • Before you drive / Lot outside on the left / Photograph any scratches / Show us when you return / Gas station on this street / Full coverage   $25 per day / Midsize upgrade   $10 per day / Airport drop-off   $50 / 30-minute grace period / After that, one extra day / $300 hold released in / 3–5 business days after return |
| car-rental | rooms/rental.ts:95 | Rental agreement / Harbor Car Rental    /    B4 / Compact / Silver   •   Automatic / Rental / 3 days at $45   •   $135 / Return / Friday by 5 p.m. / Card hold / $300 / Liability / Included / Full coverage / Optional   •   $25 a day / Fuel / Return full or prepay / Initial here / Coverage signature / Driver’s signature |
| car-rental | rooms/rental.ts:119 | Providence / Boston / Cape Cod / Portsmouth / Portland / Camden / Bar Harbor / Eastport / Bangor / Concord / Maple Harbor / M A I N E / N.H. / M A S S. / G u l f   o f   M a i n e / A T L A N T I C   O C E A N / N / New England Coast / R O A D   M A P / Coastal route / Inland roads / Maple Harbor |
| car-rental | maple/r-car-rental-roadster.ts:41 | MAINE / MH  01 |
| car-rental | rooms/rental.ts:137 | Foliage drives / White Mountains • Coastal drives / Maine lighthouses |
| car-rental | rooms/rental.ts:151 | Coastal drives / Penobscot Bay / VISITOR GUIDE • Coastal drives / Cape Cod / VISITOR GUIDE • Coastal drives / Portland / VISITOR GUIDE • Coastal drives / Maple Harbor / VISITOR GUIDE • Providence / Boston / Cape Cod / Portsmouth / Portland / Camden / Bar Harbor / Eastport / Bangor / Concord / Maple Harbor / M A I N E / N.H. / M A S S. / G u l f   o f   M a i n e / A T L A N T I C   O C E A N / N / New England Coast / R O A D   M A P / Coastal route / Inland roads / Maple Harbor / Coastal drives / New England / VISITOR GUIDE |
| car-rental | rooms/rental.ts:168 | Providence / Boston / Cape Cod / Portsmouth / Portland / Camden / Bar Harbor / Eastport / Bangor / Concord / Maple Harbor / M A I N E / N.H. / M A S S. / G u l f   o f   M a i n e / A T L A N T I C   O C E A N / N / New England Coast / R O A D   M A P / Coastal route / Inland roads / Maple Harbor |
| car-rental | rooms/rental.ts:169 | Find your car / A1 / A2 / A3 / A4 / A5 / A6 / A7 / A8 / B1 / B2 / B3 / B4 / B5 / B6 / B7 / B8 / C1 / C2 / C3 / C4 / C5 / C6 / C7 / C8 / D1 / D2 / D3 / D4 / D5 / D6 / D7 / D8 / ←  Lot outside on the left |
| car-rental | rooms/rental.ts:170 | Car returns / 01   Fill the tank / Gas station on this street / Skip if you prepaid / 02   Check the car / Take all personal items / Show us any scratches / 03   Bring in the keys / Return to this office / or ask about airport drop-off |
| car-rental | rooms/rental.ts:182 | EXIT |
| car-rental | rooms/rental.ts:183 | ←  Rental lot outside |
| clinic | rooms/clinic.ts:51 | 1 • 2 |
| clinic | rooms/clinic.ts:65 | Harbor Family Clinic |
| clinic | rooms/clinic.ts:70 | E / F P / T O Z / L P E D / P E C F D / E D F C Z P / F E L O P Z D |
| clinic | rooms/clinic.ts:71 | Pain scale / 1 / 2 / 3 / 4 / 5 / 6 / 7 / 8 / 9 / 10 / Mild / Moderate / Severe |
| clinic | rooms/clinic.ts:73 | Dr. Carter / Family Medicine |
| clinic | rooms/clinic.ts:75 | 120 / 80 / 68 |
| clinic | maple/r-clinic.ts:198 | S / Gloves / Nitrile • 100 • M / Gloves / Nitrile • 100 • L / Gloves / Nitrile • 100 |
| clinic | maple/r-clinic.ts:251 | °F |
| clinic | rooms/clinic.ts:66 | Wash your hands / With soap and water / for 20 seconds |
| clinic | rooms/clinic.ts:79 | Lab pickup • Receipt • Flu shots / Tuesday • Hours |
| clinic | rooms/clinic.ts:81 | Maple Harbor College / Medical School / Dr. Carter / Doctor of Medicine • Maple Harbor College / Family Medicine / Dr. Carter / Doctor of Medicine |
| clinic | rooms/clinic.ts:103 | Cleaning log |
| clinic | maple/r-pharmacy.ts:204 | 39.6°F / Refrigerated / 36–46°F |
| clinic | maple/r-pharmacy.ts:115 | HARBOR / Sterile / Syringes • HARBOR / Rx / supply / Vials • HARBOR / Rx / Single dose |
| clinic | rooms/clinic.ts:106 | Biohazard / Waste |
| clinic | rooms/clinic.ts:191 | Patient chart / DR. CARTER / Intake / Vitals / History / Notes / Reason for visit / Symptoms / Onset / Date / Temperature / °F / Pain scale / 1  –  10 / Allergies / Check • Harbor Family Clinic / Prescription / Harbor Pharmacy / Main Street  •  Maple Harbor / One pill twice a day / After meals / For five days / Dr. Carter |
| clinic | rooms/clinic.ts:192 | Harbor Family Clinic / Patient chart / Date of birth / Temperature   °F / Blood pressure / Pain scale    1–10 / Allergy check    •    Penicillin / Ibuprofen    /    Acetaminophen / Dr. Carter |
| clinic | rooms/clinic.ts:193 | Harbor Family Clinic / Note for work / Date of visit / Please excuse my patient / from work for three days. / Signature / Dr. Carter |
| clinic | maple/in-art.ts:73 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| clinic | rooms/clinic.ts:125 | COAST |
| clinic | rooms/clinic.ts:225 | Check-in |
| clinic | rooms/clinic.ts:229 | Check-in • Hand gel |
| clinic | rooms/clinic.ts:232 | Flu shots • Colds • Earaches • Back pain • Allergies |
| clinic | rooms/clinic.ts:237 | Have your ID / ready |
| clinic | rooms/clinic.ts:239 | Appointments / RECEPTION / Today / Check-in / Waiting / Schedule / 8:30 / Office visit / 9:00 / Follow-up / 9:30 / Open / 10:00 / Office visit / 10:30 / Follow-up |
| clinic | rooms/clinic.ts:243 | Harbor Family Clinic / Patient information / Name / Date of birth / Reason for visit / Medications / Allergies / Preferred pharmacy / Dr. Carter |
| clinic | rooms/clinic.ts:127 | Hand sanitizer • Compost • Recycling • Trash |
| clinic | rooms/clinic.ts:132 | Exam Room 2 |
| clinic | rooms/clinic.ts:133 | How do you feel? / Sore throat / Cough or fever / Headache / Earache / Runny or stuffy nose / Stomachache / Back pain / Body aches / Dizzy or tired / Tell Dr. Carter |
| clinic | rooms/clinic.ts:136 | Take a deep / breath! |
| clinic | rooms/clinic.ts:139 | Exam Room 1 / Now serving 14 |
| clinic | rooms/clinic.ts:140 | Office hours / Mon–Fri / 8 a.m. – 5 p.m. / Sat / 9 a.m. – noon • Vaccines / Flu / Tetanus / Measles • Where does it hurt? / Head or ears / Throat or back / Stomach • Classes / First aid / Tuesday / 6 p.m. • Lost / Gray kitten / 555-0134 • Lab / Pick up |
| clinic | rooms/clinic.ts:214 | 0.0 lb |
| clinic | rooms/clinic.ts:142 | EXIT • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 • Feel better! |
| clinic | maple/r3-surfaces.ts:90 | tab / Q / W / E / R / T / Y / U / I / O / P / [ / ] / delete / caps / A / S / D / F / G / H / J / K / L / ; / ' / return / shift / Z / X / C / V / B / N / M / , / . / / / shift / ctrl / alt / alt / ← / ↑ / ↓ / → |
| clinic | maple/r3-surfaces.ts:91 | tab / Q / W / E / R / T / Y / U / I / O / P / [ / ] / delete / caps / A / S / D / F / G / H / J / K / L / ; / ' / return / shift / Z / X / C / V / B / N / M / , / . / / / shift / ctrl / alt / alt / ← / ↑ / ↓ / → |
| police | rooms/police.ts:177 | MAPLE HARBOR POLICE |
| police | rooms/police.ts:185 | Shift schedule / Pier / 6 a.m. / Front desk / 8 a.m. / Beach / 9 a.m. / Square / 2 p.m. / Station / 4 p.m. / Harbor / 8 p.m. • Found dog / On the town pier / Small, brown / Ask at the desk • Harbor patrol / Radio check / Dock gates / Pier lights / Fuel log • Car 2 / Friday at 9 / Oil change • Town Hall / Public meeting / Sep 23 · 7 p.m. • Call sheet / Town Hall / 201 / Records / 206 / Dispatch / 220 / Garage / 225 • 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S • Pier 4 / Night watch • Farmers’ Market / Saturdays · Town Square • Lost a wallet? / Call your bank / Check your cards / File a report • September / School opens / Sep 3 / Pier walk / Sep 8 / Fall fair / Sep 14 / Town Hall / Sep 23 / Staff day / Sep 26 • Permits / Apply at / Town Hall / Mon – Fri / 9 a.m. – 4 p.m. • Dock repairs / West Pier / Sep 9–12 / Use east gate • Found / Blue backpack / Town Square • Patrol / Car 1 / Pier / Car 2 / Main / Car 3 / Bank / Car 4 / Park |
| police | rooms/police.ts:202 | Community Notices |
| police | rooms/police.ts:51 | 01   Town Pier / 3:42 PM / 02   Town Square / 3:42 PM / 03   Main Street / 3:42 PM / 04   Waterfront / 3:42 PM |
| police | rooms/police.ts:52 | Dock patrol / 10 p.m. • Hours • Found dog / Pier 4 |
| police | rooms/police.ts:228 | 4262 • 4263 • 4264 |
| police | rooms/police.ts:54 | Lost & Found |
| police | rooms/police.ts:58 | A – F • G – M • N – Z |
| police | rooms/police.ts:64 | MAPLE HARBOR POLICE / Lost or stolen property / Case number  __________ / Full name / Phone number / Where and when / Item, color and material / Contents and cash ($) / Signature |
| police | rooms/police.ts:71 | Report forms |
| police | rooms/police.ts:74 | Lost property |
| police | rooms/police.ts:129 | MAPLE HARBOR POLICE / Case number / 4471 / Keep this copy for your records |
| police | rooms/police.ts:133 | Front Desk |
| police | rooms/police.ts:134 | Visitors |
| police | rooms/police.ts:135 | Fingerprints |
| police | rooms/police.ts:136 | MAPLE HARBOR POLICE / Lost or stolen property / Case number: 4471 / Full name / Phone number / Where and when / Item, color and material / Contents and cash ($) / Signature |
| police | rooms/police.ts:137 | Police reports |
| police | rooms/police.ts:153 | In • To sign • Out |
| police | rooms/police.ts:166 | Officer Reyes |
| police | rooms/police.ts:217 | Records • Records / 2019 – 21 • Records / 2022 – 24 • Unclaimed / property |
| police | rooms/police.ts:79 | Hand sanitizer |
| police | rooms/police.ts:82 | MISSING / Call 555-0134 / BIKE SAFETY / WANTED / for stealing fish / $500 REWARD / NEIGHBORHOOD WATCH / Lost & Found / Ask at the front desk / Open 24/7 • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER |
| police | rooms/police.ts:84 | T / O / W / N / O / F / M / A / P / L / E / H / A / R / B / O / R / M / A / I / N / E |
| police | rooms/police.ts:86 | EMERGENCY? CALL 911 |
| police | rooms/police.ts:87 | EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 |
| police | rooms/police.ts:91 | EXIT |
| police | rooms/police.ts:92 | Here to serve you |
| police | rooms/police.ts:214 | Found on / the pier |
| visitor-center | rooms/visitor.ts:58 | Old Courthouse / Police Station / Art Museum / Lucia’s Trattoria / Harborview Hotel / Harbor Pharmacy / Snip & Style / Harbor Bank / Town Square / Threads / Farmers’ Market · Sat / Harbor Park / The Pier / Bus 5 / Post Office / Sunny Cup Café / Union Station / Gym · Bus Stop / Lighthouse / Town Beach / Harbor Road / Oak Avenue / M A I N   S T R E E T / Visitor Center / Y O U   A R E   H E R E / Maple Harbor / W A L K I N G   M A P    •    M A I N E / N / B A Y |
| visitor-center | rooms/visitor.ts:64 | Welcome to Maple Harbor! |
| visitor-center | rooms/visitor.ts:70 | Old Courthouse / Police Station / Art Museum / Lucia’s Trattoria / Harborview Hotel / Harbor Pharmacy / Snip & Style / Harbor Bank / Town Square / Threads / Farmers’ Market · Sat / Harbor Park / The Pier / Bus 5 / Post Office / Sunny Cup Café / Union Station / Gym · Bus Stop / Lighthouse / Town Beach / Harbor Road / Oak Avenue / M A I N   S T R E E T / Visitor Center / Y O U   A R E   H E R E / Maple Harbor / W A L K I N G   M A P    •    M A I N E / N / B A Y |
| visitor-center | rooms/visitor.ts:74 | ← Lobster Buoys |
| visitor-center | rooms/visitor.ts:209 | Rain / Change / Fair |
| visitor-center | rooms/visitor.ts:148 | Photo Walk / M A P L E   H A R B O R / Lighthouse / 1 / Mailbox / 2 / Food truck / 3 / Fountain / 4 / Fire hydrant / 5 / Pumpkin / 6 / Fishing boat / 7 / Bus stop / 8 / Gazebo / 9 / Beach umbrella / 10 / Maple tree / 11 / Trash can / 12 |
| visitor-center | rooms/visitor.ts:152 | Harbor Tours / Maple Harbor • 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S / Whale Watching / Maple Harbor • Art Museum / Maple Harbor • The Lighthouse / Maple Harbor • Photo Walk / M A P L E   H A R B O R / Lighthouse / 1 / Mailbox / 2 / Food truck / 3 / Fountain / 4 / Fire hydrant / 5 / Pumpkin / 6 / Fishing boat / 7 / Bus stop / 8 / Gazebo / 9 / Beach umbrella / 10 / Maple tree / 11 / Trash can / 12 / Photo Walk / Maple Harbor |
| visitor-center | rooms/visitor.ts:158 | Old Courthouse / Police Station / Art Museum / Lucia’s Trattoria / Harborview Hotel / Harbor Pharmacy / Snip & Style / Harbor Bank / Town Square / Threads / Farmers’ Market · Sat / Harbor Park / The Pier / Bus 5 / Post Office / Sunny Cup Café / Union Station / Gym · Bus Stop / Lighthouse / Town Beach / Harbor Road / Oak Avenue / M A I N   S T R E E T / Visitor Center / Y O U   A R E   H E R E / Maple Harbor / W A L K I N G   M A P    •    M A I N E / N / B A Y |
| visitor-center | rooms/visitor.ts:164 | 5 / Union Station / MORNING BUSES / Stop across Main Street / 8:00   ·   8:30   ·   9:00 / 9:30   ·   10:00   ·   10:30 / 11:00   ·   11:30   ·   Noon / Every 30 minutes / Passes at the desk |
| visitor-center | rooms/visitor.ts:165 | Visitor Center / 2 × Postcard / $2 / 1 × Free Map / $0 / 1 × Day Pass / $5 / CHARGE |
| visitor-center | maple/r2-lettering.ts:61 | TAP OR INSERT / $7.00 |
| visitor-center | rooms/visitor.ts:169 | $5 / MAPLE HARBOR TRANSIT / Day Pass • $20 / MAPLE HARBOR TRANSIT / Week Pass |
| visitor-center | rooms/visitor.ts:171 | Free Maps |
| visitor-center | rooms/visitor.ts:177 | Free Wi-Fi / harborfun |
| visitor-center | rooms/visitor.ts:215 | Maple Harbor  ·  The Wharf |
| visitor-center | rooms/visitor.ts:289 | Free Maps |
| visitor-center | rooms/visitor.ts:219 | Town Beach / Maple Harbor • 5 / Union Station / MORNING BUSES / Stop across Main Street / 8:00   ·   8:30   ·   9:00 / 9:30   ·   10:00   ·   10:30 / 11:00   ·   11:30   ·   Noon / Every 30 minutes / Passes at the desk / Bus Schedule / Maple Harbor |
| visitor-center | rooms/visitor.ts:233 | To the Coast • Local Guides |
| visitor-center | rooms/visitor.ts:82 | EVACUATION ROUTE / You are here / Exit route / Extinguisher / Walk calmly / Emergency 911 • FIRE EXTINGUISHER / DRY CHEMICAL / 1 / 2 / 3 • FIRE EXTINGUISHER • Used / kayak • Invoice • Boat slip / for rent • Free Guides • 5 / Union Station / MORNING BUSES / Stop across Main Street / 8:00   ·   8:30   ·   9:00 / 9:30   ·   10:00   ·   10:30 / 11:00   ·   11:30   ·   Noon / Every 30 minutes / Passes at the desk |
| visitor-center | rooms/visitor.ts:264 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S • Maple Harbor • Old Courthouse / Police Station / Art Museum / Lucia’s Trattoria / Harborview Hotel / Harbor Pharmacy / Snip & Style / Harbor Bank / Town Square / Threads / Farmers’ Market · Sat / Harbor Park / The Pier / Bus 5 / Post Office / Sunny Cup Café / Union Station / Gym · Bus Stop / Lighthouse / Town Beach / Harbor Road / Oak Avenue / M A I N   S T R E E T / Visitor Center / Y O U   A R E   H E R E / Maple Harbor / W A L K I N G   M A P    •    M A I N E / N / B A Y |
| visitor-center | rooms/visitor.ts:280 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S • Maple Harbor • Old Courthouse / Police Station / Art Museum / Lucia’s Trattoria / Harborview Hotel / Harbor Pharmacy / Snip & Style / Harbor Bank / Town Square / Threads / Farmers’ Market · Sat / Harbor Park / The Pier / Bus 5 / Post Office / Sunny Cup Café / Union Station / Gym · Bus Stop / Lighthouse / Town Beach / Harbor Road / Oak Avenue / M A I N   S T R E E T / Visitor Center / Y O U   A R E   H E R E / Maple Harbor / W A L K I N G   M A P    •    M A I N E / N / B A Y |
| visitor-center | rooms/visitor.ts:84 | Souvenirs • Need help? / Could you repeat that? / More slowly, please. / How do you spell it? / Could you write it down? / Just ask at the desk. • Jazz Night / Friday  ·  7 p.m. / Free admission   ·   Bring a chair / T O W N   S Q U A R E |
| visitor-center | rooms/visitor.ts:284 | M / A / P / L / E / H / A / R / B / O / R |
| visitor-center | rooms/visitor.ts:85 | Art prints / $8 • Maple syrup / $12 • Sweaters / $32 • Mugs / $10 |
| visitor-center | rooms/visitor.ts:87 | EXIT |
| visitor-center | rooms/visitor.ts:90 | Visitor Center / Mon – Sat / 9 a.m. – 5 p.m. / Sunday / Closed / Free maps / Bus passes / Free Wi-Fi   •   harborfun |
| visitor-center | rooms/visitor.ts:92 | Local Hours / Art Museum / Tue – Sun   ·   10 a.m. – 5 p.m. / Farmers’ Market / Saturday   ·   8 a.m. – 1 p.m. / Sunny Cup Café / 7 a.m. – 6 p.m. / Harbor Bank / Mon – Fri   ·   9 a.m. – 5 p.m. / Friday jazz at 7 p.m. in Town Square |
| visitor-center | rooms/visitor.ts:93 | Enjoy your walk! |
| visitor-center | maple/r-visitor-center.ts:443 | Whale Watching / Harbor Tours / The Pier  ·  10 a.m. & 2 p.m. / High tide   7:38 p.m. / Free maps inside |
| visitor-center | maple/r-visitor-center.ts:444 | Photo Walk / 12 things to find / Pick up a list / at the desk |
| library | rooms/biblioteca.ts:53 | Port Watch / 910 • Cape Walks / 917 • North Point / 814 • The Tern / FIC • Island Light / 811 • The Rigger / FIC • At Low Tide / 741 • Soundings / FIC • Salt Marsh / 577 • Under Sail / BIO • Fog Signal / 811 |
| library | rooms/biblioteca.ts:159 | Fiction • Poetry • History • Travel • Nature • Children |
| library | rooms/biblioteca.ts:170 | New books |
| library | rooms/biblioteca.ts:49 | Island Light / POEMS • The Rigger / A NOVEL • At Low Tide / SKETCHES • Soundings / SEA STORIES • The Tern / A NOVEL • Salt Marsh / FIELD NOTES • Under Sail / A MEMOIR • Cape Walks / A FIELD GUIDE • Fog Signal / POEMS • Port Watch / JOURNALS |
| library | rooms/biblioteca.ts:172 | North Point / ESSAYS |
| library | rooms/biblioteca.ts:188 | Library catalog / North Point / Available / The Tern / New shelf / Island Light / Available / Soundings / Available |
| library | rooms/biblioteca.ts:190 | MAPLE HARBOR |
| library | rooms/biblioteca.ts:194 | Shore birds / FIELD NOTES    /    SEPTEMBER / Plover / Sandpiper / Tern |
| library | rooms/biblioteca.ts:200 | Check out  •  Returns |
| library | maple/r3-library.ts:193 | Maple Harbor / PUBLIC LIBRARY / DATE DUE / JUL  17 / AUG  07 / AUG  28 / SEP  18 |
| library | maple/in-art.ts:73 | 4 / 6 / 5 / 8 / 8 / 10 / 9 / 8 / 8 / 9 / 5 / 9 / 9 / 4 / 9 / 6 / 9 / 7 / 6 / 13 / 8 / 10 / 4 / 5 / 8 / 10 / 3 / 8 / 6 / 7 / 7 / 10 / 10 / 6 / 4 / 8 / 6 / 8 / 11 / 9 / 7 / 6 / 4 / 7 / 3 / 5 / 3 / 10 / 12 / 6 / 11 / 4 / 5 / 7 / 9 / 12 / 12 / 7 / 9 / 7 / 8 / 9 / 8 / 11 / 4 / 7 / 3 / 4 / 8 / 11 / 7 / 8 / 11 / 6 / 1 / 9 / 12 / 8 / 6 / 8 / 13 / 8 / 6 / 7 / 8 / 10 / 4 / 9 / 6 / 7 / 6 / 5 / 5 / 4 / 9 / 11 / 9 / 9 / 6 / 8 / 8 / 11 / 3 / 10 / 7 / 3 / 10 / 1 / 9 / 13 / 13 / 8 / 4 / 8 / 6 / 9 / 9 / 3 / 3 / 10 / 3 / 6 / 9 / 4 / 8 / 7 / 8 / 5 / 8 / 7 / 4 / 6 / 7 / 7 / 8 / 11 / 6 / 7 / 6 / 3 / 6 / 6 / 4 / 5 / 3 / 9 / 7 / 7 / 9 / 4 / 12 / 8 / 9 / 6 / 11 / 9 / 3 / 6 / 3 / 6 / 6 / 5 / 6 / 8 / 4 / 8 / 4 / 7 / 4 / 8 / 3 / 11 / 3 / 8 / 10 / 9 / 6 / 2 / 9 / 6 / 4 / 4 / 3 / 5 / 10 / 9 / 7 / 5 / 2 / 2 / 6 / 10 / 3 / 5 / 10 / 9 / 11 / FERRY LANDING / NORTH POINT / Old Light / Gull Isle / The Narrows / Maple Harbor / SOUNDINGS IN FATHOMS / W / N / E / S |
| library | rooms/biblioteca.ts:89 | White oak • Sugar maple |
| library | rooms/biblioteca.ts:214 | SUBJECTS / N – P • SUBJECTS / Q – S • SUBJECTS / T – U • SUBJECTS / V – W • SUBJECTS / X – Z • SUBJECTS / A – B • SUBJECTS / C – D • SUBJECTS / E – G • SUBJECTS / H – K • SUBJECTS / L – M • TITLES / N – P • TITLES / Q – S • TITLES / T – U • TITLES / V – W • TITLES / X – Z • TITLES / A – B • TITLES / C – D • TITLES / E – G • TITLES / H – K • TITLES / L – M • AUTHORS / N – P • AUTHORS / Q – S • AUTHORS / T – U • AUTHORS / V – W • AUTHORS / X – Z • AUTHORS / A – B • AUTHORS / C – D • AUTHORS / E – G • AUTHORS / H – K • AUTHORS / L – M |
| library | rooms/biblioteca.ts:116 | Returns |
| library | rooms/biblioteca.ts:142 | Story time / Whales of the North Atlantic / Humpback whale / Saturdays at 11 a.m. / Ages 4 to 9 / Free admission • Book club / Thursday, 6 p.m. / Sea stories / New readers welcome • Hours / Mon–Fri 9 a.m. to 7 p.m. / Sat 10 a.m. to 2 p.m. / Closed Sunday • Lost cat / Gray tabby / Maple Street • Fiddle lessons / Tuesdays at 5 • BOOK / SALE / Saturday / ON THE LAWN / Rain or shine • Harbor walk / Meet at the pier / Sunday at 10 a.m. • Local history / Bring old photos / of the shipyard / to the desk |
| library | rooms/biblioteca.ts:101 | Whales of the North Atlantic / Humpback whale |
| library | rooms/biblioteca.ts:103 | Maple Harbor Public Library |
| library | maple/r3-surfaces.ts:91 | tab / Q / W / E / R / T / Y / U / I / O / P / [ / ] / delete / caps / A / S / D / F / G / H / J / K / L / ; / ' / return / shift / Z / X / C / V / B / N / M / , / . / / / shift / ctrl / alt / alt / ← / ↑ / ↓ / → |
| library page 60 | shared/games/reading.ts:36 | No one expected news the • morning the boat came in. • Yet we all went down to • the pier, coffee in hand. • The water was still as glass. • We could hear the oars |
| library page 60 | shared/games/reading.ts:37 | from a long way off. |
| library page 60 | shared/games/reading.ts:38 | 60 |
| library page 61 | shared/games/reading.ts:36 | Grandma looked out at • the water. As a girl, she • told me, she used to sit on • this very spot and watch • the boats go by. “A voyage • starts long before the first |
| library page 61 | shared/games/reading.ts:37 | wave,” she said. |
| library page 61 | shared/games/reading.ts:38 | 61 |
| library page 62 | shared/games/reading.ts:34 | Chapter Five |
| library page 62 | shared/games/reading.ts:36 | That afternoon I took • Grandma’s map out of the • drawer. A blue line ran • from our town across the • sea to an island with no |
| library page 62 | shared/games/reading.ts:37 | name. |
| library page 62 | shared/games/reading.ts:38 | 62 |
| library page 63 | shared/games/reading.ts:36 | I traced the line with my • finger. On the far side of • the island, where the paper • had worn thin along a • fold, I found a red dot. |
| library page 63 | shared/games/reading.ts:37 | Beside it was a date. |
| library page 63 | shared/games/reading.ts:38 | 63 |
| boats | shared/sea/boats.ts:101 | Blue Heron • MH-0417 • First Light • MH-1130 • Sandpiper • MH-0082 • Gull Rock • MH-0951 • Fair Wind • MH-0733 • Sea Glass • MH-1206 • Red Maple • MH-0268 |
| desert road | shared/desert/things.ts:43 | ROUTE • 47 • NO LITTERING • keep the desert clean • MOTEL • The Moon • Open 24 hours · hot showers • SUBS • Route 47 Deli • COLD WATER • Mesquite Ranch • Open daily • Red Mesa   ↑ • Dry Creek   ↑ |
| video call | shared/phone.ts:42 | Kate • Paul • Sara • BRIGHTLINE · TEAM MEETING |
| cast chloe (Chloe) | shared/cast/people.ts:84 | Valeria |
| cast okafor (Mr. Okafor) | shared/cast/people.ts:88 | Héctor |
| cast aaron (Aaron) | shared/cast/people.ts:91 | Ricardo |
| cast gloria (Gloria) | shared/cast/people.ts:94 | Gloria |
| cast olivia (Olivia) | shared/cast/people.ts:97 | Fernanda |
| cast ben (Ben) | shared/cast/people.ts:103 | Iván |
| cast walter (Walter) | shared/cast/people.ts:106 | Raúl |
| cast priya (Priya) | shared/cast/people.ts:109 | Itzel |
| cast kevin (Kevin) | shared/cast/people.ts:112 | Emilio |
| cast nina (Nina) | shared/cast/people.ts:115 | Daniela |
| cast jake (Jake) | shared/cast/people.ts:118 | Andrés |
| cast tienda (extra) | shared/cast/people.ts:121 | Paco |
| cast reyes (Officer Reyes) | shared/cast/people.ts:124 | Reyes |
| cast emily (Emily) | shared/cast/people.ts:150 | Elena |
| cast denise (Denise) | shared/cast/people.ts:167 | Ana |
| cast diaz (Officer Diaz) | shared/cast/people.ts:171 | Ramírez |
| cast grant (Officer Grant) | shared/cast/people.ts:174 | Torres |
| cast maria (Maria) | shared/cast/people.ts:189 | María |
| cast vanessa (Vanessa) | shared/cast/people.ts:192 | Vanessa |
| cast carter (Dr. Carter) | shared/cast/people.ts:198 | Herrera |
| cast jordan (Jordan) | shared/cast/people.ts:201 | Mónica |
| cast aduana (extra) | shared/cast/people.ts:207 | Medina |
| keepsake passport_stamp | shared/gifts.ts:25 | U.S.A. • ADMITTED • MAPLE HARBOR • 90 • DAYS |
| keepsake boarding_pass | shared/gifts.ts:25 | HARBOR AIR • BOARDING PASS • MHB • → • BOS • GATE 8 · FLIGHT 223 • BOARDING 7:30 a.m. • GROUP 3 |
| keepsake baggage_tag | shared/gifts.ts:25 | MHB • BAGGAGE · 1 PIECE |
| keepsake ticket | shared/gifts.ts:25 | TICKET • ADMIT ONE • Maple Harbor • No. 0482 |
| keepsake room_key | shared/gifts.ts:25 | 412 |
| keepsake map | shared/gifts.ts:25 | MAPLE HARBOR |
| keepsake receipt | shared/gifts.ts:25 | MAPLE HARBOR • RECEIPT • PAYMENT • PAID • Thank you! Come again! |
| keepsake shopping_bag | shared/gifts.ts:25 | Maple • THANK YOU |
| keepsake business_card | shared/gifts.ts:25 | BRIGHTLINE • Let’s keep in touch • Main Street · Maple Harbor |
| keepsake badge | shared/gifts.ts:25 | BRIGHTLINE • STAFF |
| keepsake note | shared/gifts.ts:25 | Don’t forget: • Tomorrow, 10:30 a.m. • No rush! |
| keepsake prescription | shared/gifts.ts:25 | Dr. Carter • PRESCRIPTION • Directions • 1 pill twice a day, • after meals for five days • Rest and lots of water |
| pool balls | shared/games/billiards-things.ts:56 | 1 • 2 • 3 • 4 • 5 • 6 • 7 • 8 • 9 • 10 • 11 • 12 • 13 • 14 • 15 |
| coffee shift | shared/games/barista-things.ts:84 | Sunny Cup |
| coffee shift | shared/games/barista-things.ts:83 | whole milk • skim milk • oat milk • almond milk |
| coffee shift | shared/games/barista-things.ts:134 | $0 • $4.75 • $5.75 • $7.25 • $3.50 • $10.00 • $5.50 |
| arcade road | shared/games/arcade-things.ts:94 | START • 1st • 2nd |
| arcade road | shared/games/arcade-things.ts:112 | HOW TO PLAY • ROUTE |
| arcade road | shared/games/arcade-things.ts:93 | Arcade |
| arcade road | shared/games/arcade-things.ts:119 | The Spark Repair Shop • Arcade games & jukeboxes |
| arcade road | shared/games/arcade-things.ts:122 | QUARTERS ONLY |
| arcade road | shared/games/arcade-things.ts:127 | DESERT • Road |
| arcade road | shared/games/arcade-things.ts:197 | DESERT • ROAD • 1 PLAYER • LET’S DRIVE! • TOWN GAMES • Drive a taxi • Open Sea • Surf lesson • Photo walk • HIGH SCORE  1 • NEW HIGH SCORE! • 33 ft • 23 mph • GO! |
| arcade billiards | shared/games/arcade-things.ts:71 | 8 |
| arcade billiards | shared/games/arcade-things.ts:94 | SHOT • SPIN • 1 PLAYER |
| arcade billiards | shared/games/arcade-things.ts:112 | HOW TO PLAY • SHOT |
| arcade billiards | shared/games/arcade-things.ts:93 | Arcade |
| arcade billiards | shared/games/arcade-things.ts:119 | The Spark Repair Shop • Arcade games & jukeboxes |
| arcade billiards | shared/games/arcade-things.ts:122 | QUARTERS ONLY |
| arcade billiards | shared/games/arcade-things.ts:127 | POOL |
| arcade billiards | shared/games/arcade-things.ts:217 | 8 |
| arcade billiards | shared/games/arcade-things.ts:197 | POOL • 1 PLAYER • LET’S PLAY! • TOWN GAMES • Picture bingo • Work a café shift • Gym workout • Pool ball toss • GAMES  1 • NEW HIGH SCORE! |
| cars in fallback fleet | shared/taxi.ts:146 | MAPLE HARBOR • MH 4821 |
| cars in fallback fleet | shared/taxi.ts:147 | Harbor Cab • MAPLE HARBOR AIRPORT |
| cars in fallback fleet | shared/taxi.ts:148 | TAXI |
| cars | cars/pictures.ts:18 | 0 • 20 • 40 • 60 • 80 • 100 • 120 • 140 • 160 • E • ½ • F • 104 • 176 • 248 • 180 • 1 • 2 • 3 • 4 • 5 • 6 • 7 • C • H |
| cars | cars/pictures.ts:19 | MPH • FUEL • TEMP °F • x1000 |
| cars | cars/pictures.ts:25 | 87 412 |
| cars | cars/pictures.ts:28 | 54 • 60 • 70 • 80 • 100 • 130 • 160 |
| cars | cars/pictures.ts:33 | MAPLE HARBOR • Atlantic • Bay |
| cars | cars/pictures.ts:34 | Cape |
| cars | cars/pictures.ts:35 | Quay • Kite • Tideway • Dory • Wick • TERN |
| cars | cars/pictures.ts:41 | MAPLE HARBOR TRANSIT • Harbor Cab • MAPLE HARBOR POLICE • HARBOR SHUTTLE • AMBULANCE • FIRE DEPT. • PUBLIC WORKS |
| cars | cars/pictures.ts:54 | MAIL |
| cars | cars/pictures.ts:55 | MAPLE HARBOR |
| cars | cars/pictures.ts:59 | 185/65 R15 • 215/70 R16 • 245/70 R19 • RADIAL |
| cars | cars/pictures.ts:66 | TAXI |
| cars | cars/pictures.ts:71 | Downtown |
| cars | cars/pictures.ts:89 | MAINE |
| cars | cars/pictures.ts:90 | MH 4821 • MH 5014 • MH 5207 • MH 5400 • MH 5593 • MH 5786 • MH 5979 • MH 6172 • MH 6365 • MH 6558 • MH 6751 • MH 6944 • MH 7137 • MH 7330 • MH 7523 • MH 7716 • MH 7909 • MH 8102 • MH 8295 • MH 8488 • MH 8681 • MH 8874 • MH 9067 • MH 9260 • MH 9453 • MH 9646 • MH 9839 • MH 1032 • MH 1225 • MH 1418 • MH 1611 • MH 1804 |
| cars | cars/pictures.ts:91 | MAPLE HARBOR |
