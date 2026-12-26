no new light

# Maple Harbor doors, second round

I used the 50 minutes and the English edition in the assignment. Base `origin/realistic-sample` at `edb71bce7`. I counted all 26 plans, including the library and town hall. I treated “everybody” as every listed speaker, including alternatives for the same chair. The test tools use `VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/…`. The room server needs `REAL_EDITION=en` as well. There was no tomas.md in the hunt folder.

## Walking to the door could fail in 17 rooms

Walking by hand gets past the corners of round chairs. The 20 cm route grid marks their whole squares, including every cell they just touch. At Sunny Cup, walk to (1.25, 4.35) and ask for the exit. `NavGrid.path` returned null, so `Game.startWalk` stopped the walk. The same happened at office (−5.65, 5.05), apartments (6.65, 3.45), Dan's (3.05, 4.45) and elsewhere. The direct exit action is separate and still works.

I sampled every 10 cm with `Colliders.resolve` at the walking radius of 38 cm. I flooded the free floor from each entrance, then compared each point's nearest route cell with the component containing the exit (z − 0.6). I used the cinematic boxes, round furniture, standing guests, speaker circles and the game's own extras, once ready on arrival and once with the early extra list retained. Of 383,946 reachable samples, 8,750 missed the exit component, including 2,448 in Sunny Cup. With early extras it was 8,748 of 383,527. A first missed point in each affected room also failed a direct route request.

`rooms/paths.ts` retries a failed destination on a finer grid with round corners and circles. It keeps the result for further queries. The single change in `Game.startCinematic` selects that grid via `real/cinematic.ts` only when Maple Harbor supplies its replacement plan. This is where the game builds the grid. The ordinary look and successful walks keep their old paths. After, both sweeps had **zero** missed exit connections. The first failing routes now return paths, and `door_people.ts` checks six of them together with the 42 speaker destinations. This measures connectivity and route generation, without timing an animated walk from every cell.

## A long wait on a slow phone

The 20 second loading picture limit in `real/cinematic.ts` was restarted after any frame taking over 600 ms. I stepped the actual waiting function with a controlled clock. At 700 and 1,100 ms per frame it was still covering the game at 45 seconds. Two fast visits could also share an expired wait. It now tracks consecutive draws for the same place. At 50, 500, 700 and 1,100 ms per frame it gave way at 20.05, 20.5, 20.3 and 20.9 s. The next visit started its own wait in every case. While only the loading picture is up, the previous room's camera is no longer reported as the current indoor lens. This concerns the draw phase after the separate door fade.

## A room stayed in the old look after the connection returned

`Inside.prepare` remembered a failed door and both indoor draw paths returned immediately, even when back online. In Chromium I substituted a builder that fails once and stepped the clock. After reconnecting, and separately after 21 seconds online, it still had one attempt and no room. In `rooms/inside.ts` and `cinematic.ts`, the current door can now retry in the background. The playable original view stays up through the retry. A detected offline spell permits a retry as soon as the connection returns. Otherwise the delay is 10 seconds, then one minute between further failures. Leaving cancels it.

Both simulations now make two attempts, retain fallback while pending and then use the room. Leaving during retry left no room or failure flag. An immediate revisit needed no third build. A persistent failure made only two attempts in the first 25 seconds. The six English `real-rooms` tests passed, including out-of-order doors, a late result after timeout, failed people and ten circuits of all rooms. I used controlled loads in Chromium.

## A broken picture could spoil the next visit

The English builder rejected a missing light map but accepted a null people field or a null street view. The window shader sampled the null texture and the room stayed cached. The three image attempts also reused the identical URL even when its bytes were corrupt. All 226 requested room assets exist in the English or shared files, including the seven shared town-hall files. The raw sample can still omit lighting.

In Maple Harbor's `rooms/room.ts`, a lit room now releases the other pictures on failure and falls back to the original view until the background retry succeeds. Only a URL that failed all three attempts gets a fresh query on the next build. Using Chromium with a corrupt HTTP 200 response for the light map, the field and the front window in turn, the original code failed only the light and retried the same broken URL. Now each failed explicitly. With good bytes on request four, all three rebuilt with a light and field. That standalone WebGL probe logged a graphics warning, so I checked the returned resources separately from picture quality.

I also ran `tools/real/maple/door_loading.mjs` on the sample server with all three files broken together. The real `Inside` builder failed the first visit, kept the game view while retrying, recovered a lit town hall, and retained that very same room on immediate return. Each bad file got four requests including the successful one. No additional image request on return.

## Two empty places where the game offered a talk

The pool hall had Memo instead of Tina and the gas station had tienda instead of Dot in the cinematic plans. `Game.spawnNpcs` uses the English speakers. `Inside.draw` and `Talkers.update` hide anyone without a corresponding actor. Neither actual speaker had a body in the room. In Maple Harbor's `rooms/room.ts` I corrected both keys, dropped the unused airport customs actor and put Marco and Nora in their actual places before computing desks and camera obstacles. The shared floor plan stays untouched.

`tools/real/maple/door_people.ts` compared both lists. Before, two missing, three extra, two in the wrong place. After, all 42 speaker entries matched across the 26 rooms. The library used its recorded plan because its optional shelf was disabled. The original `reach.ts` count below includes the extra airport actor.

Tina and Dot use the existing female stand-in. Neither has a dedicated portrait file on this branch. `rooms/talkers.ts` and `rooms/inside.ts` now wait only for portraits actually in progress, so adding Tina to the plan cannot make the billiards scene wait 15 seconds for a nonexistent file. Her cue-playing model during a match still belongs to the cast and billiards work. I did not edit either.

## Two arrivals started in furniture

The 38 cm walking collision moved the new arrival by 5.8 cm beside Sunny Cup's chair at (0.4, 3.95) and 18 cm at Gas & Go's first shelf. On an upright phone the latter filled the foreground and Dot was off screen. In the English `rooms/room.ts` I put both arrivals in the left aisle and turned the gas-station arrival 0.38 rad towards the counter. `cinematic.ts` passes the plan to the existing follow hook in `Game.startCinematic`, the point where camera and heading are switched together. That hook only shifts someone still within 20 cm of the ordinary spawn, with no route or conversation active. An arrival elsewhere stays there. The room's walls, furniture and the original style are untouched.

`door_people.ts` now tests the actual collision response at the new arrivals. All 26 passed, all 42 speaker destinations still had routes. Gas station speaker projection went from 4 of 6 frames to 6 of 6. Sunny Cup stayed at 6 of 6. The lit pool hall shots also show Tina at the table in both orientations. Dot was visible behind the counter in the landscape shot even before I changed the heading.

## The learner sank into the office and pier chairs

The chair plans described the frame under the cane-chair cushion. `maple/door_seats.ts` casts nine vertical probes across 18 cm of each seat. Office seats had a 528 mm median and a 533 mm centre, with a plan height of 480. At the pier I measured 533 and 537–538 mm against 480 for the speakers and 485 for the learner. All eleven conversation entries failed the 15 mm check.

I raised the contact heights to 530 and 535 mm in Maple Harbor's `linea.ts`, `pier.ts` and `rooms/room.ts`. On these high cushions `rooms/inside.ts` compensates for the 35 mm extra bend of the shorter learner. In a Chromium pose test, I let each learner settle and measured the bottom of the trousers under the hips, the knees and the lowest point on each shoe.

| Chair | Learner | Before → after, mm | Knee top after, mm | Both soles, mm |
| --- | --- | ---: | ---: | ---: |
| Office | man | 487 → 525 | 675 | 0 |
| Office | woman | 461 → 522 | 622 | 0 |
| Pier | man | 490 → 529 | 677 | 0 |
| Pier | woman | 465 → 527 | 622 | 0 |

The office tabletop starts at 722 mm, the pier top at 736 mm. The probe leaves 3–6 mm for the cushions to give. All eleven plan heights now pass. In a separate pose test of Sam, Emma, Brooks, Greg, Kate, Paul and Emily at 535 mm, knees stayed under 670 mm and shoe minima within 1 mm of zero. I still saw speaker clothes below cushion level, especially Emma's hem. Clothing alone does not measure pelvis contact. I left their rigs and clothing to the cast team.

## Losing the learner at Dan's house

Stand by the short partition at (-3.17, -0.43), look west and tilt the rig to 0.12 on a 390 by 844 phone. The wall forces the lens upwards. Even as it looks down (vertical direction −0.558), Follow kept the full shoulder offset whenever centring the camera gained no extra distance. For the woman the head was beyond the left edge and both lower points below the frame. The robot's three points stayed out. I reproduced this position independently. I did not have the original robot trace.

In `src/game/real/play.ts`, on a narrow phone indoors the lens also eases behind the learner when both positions are tight. At the same spot the head is now at (−0.15, −0.59) in the frame (edges ±1) and the learner fully opaque after 60 frames. At Dan's, 223 floor points × 20 headings × 4 tilts with the woman gave 2 persistent misses before and 0 after in portrait, 0 before in either wide shape. The intentional fade of the learner closer than 0.74 m still occurs in some tight spots. `tools/real/maple/door_camera.ts` holds the partition case and checks the door with both heights.

## A lurch when turning beside tall furniture

In the original `check_camera.ts`, four sweeps crossed the 1.2 m warning. In `play.ts` the arm was pulled in twice in the same frame when a cupboard could not be hidden. The first ease already applies rate 15. I reduced the extra rate to 10, bringing the two together to 25. The immediate wall cut is unchanged. Repeating those three rooms gave 1.24 → 1.08 m at the airport (phone), 1.28 → 1.08 and 1.21 → 0.86 m at the station (phone and computer), and 1.24 → 0.89 m at the office (computer). All zero past the room. Smaller rapid moves and close approaches remain, especially turning against furniture.

## Guest seating for the people team

I checked 152 seated guest entries in addition to the seven speakers and four learner positions. I took the stored seat height used for the pose where present, then the plan. I sampled support at the centre and 9 cm on each side, knee clearance at 42 cm forward and the floor at 48 cm forward, both 11 cm each side. These are geometry probes. They cannot establish where every moving leg or shoe is throughout an animation. I left `folk/`, `cast/`, the saved pose data and clothing alone under the hunt rules.

- At car rental the stored heights for Pili and Chema are 460 mm over wood at 425, and Ana has 769 over 700. Hotel Ana has 427 over 383, clinic Lucy and Frank 471 over 443. These are possible gaps. Changing the room's seat value alone would leave the stored placement in use.
- Sproutly, at (3.4, 1.3), (5.8, 3.1) and (4.6, 3.1), has only 95 mm between the 625 mm stools and the 720 mm underside of the table. Both knee probes hit the underside for all three typists. This is the first place I would check for a thigh clipping through the table.
- Sunny Cup's Dot and the pool hall's Beto read 466 stored versus a 360 median, although the centre at Sunny Cup hits linen at 458. The station's Pili and gym's Lucy have support at only 2 and 4 of the 9 sample points respectively. Partial, open and edge seats need a pose check before altering a chair. The shoe probes all found a surface. Pool-hall Luis had 126 mm under the right probe, the other at floor level.
- I verified the listed conversation chairs and measured settled poses. I did not verify every moving guest foot by eye or edit a townsperson.

## Findings left open in the room geometry

I ran `check_room.ts ROOM` for every room. These are counts of pieces and groups flagged by the two tests. The last column gives the highest ranked back-facing example in each room, in metres (x, y, z). The tool lists further examples in descending order. These warnings cover the whole room, including places invisible from the door.

| Room | Unsupported pieces/groups | Back-facing pieces/groups | First back-facing example |
| --- | ---: | ---: | --- |
| airport | 617/166 | 24/20 | oak at -6.10, 1.05, -10.98 |
| apartments | 304/36 | 97/39 | plaster at 6.57, 1.80, 3.40 |
| bank | 0/0 | 37/18 | lacquer at -1.01, 0.92, -5.76 |
| car-rental | 0/0 | 24/23 | gloss at -6.20, 0.81, -4.20 |
| clinic | 0/0 | 23/13 | weave at -5.72, 0.56, 2.22 |
| dans-house | 0/0 | 32/21 | gingham at 4.12, 0.51, -5.17 |
| gas-station | 0/0 | 69/43 | lacquer at 2.75, 1.18, -4.50 |
| gym | 0/0 | 36/26 | leather at 0.83, 1.49, -2.20 |
| hotel | 0/0 | 25/22 | woolRug at -9.03, 0.73, -7.06 |
| library | 0/0 | 131/36 | lacquer at -0.30, 0.38, -3.93 |
| market | 0/0 | 23/11 | oak at 5.00, 1.62, -3.34 |
| museum | 0/0 | 67/48 | oak at -2.67, 1.70, -4.15 |
| office | 0/0 | 73/42 | weave at -2.04, 1.24, 7.05 |
| pharmacy | 0/0 | 27/21 | lacquer at 4.20, 0.65, 5.15 |
| police | 0/0 | 90/40 | weave at -5.54, 1.70, 4.24 |
| pool-hall | 0/0 | 23/17 | gloss at -5.22, 3.43, 0.09 |
| post-office | 0/0 | 74/41 | lacquer at 6.96, 0.47, -1.20 |
| salon | 0/0 | 16/16 | lacquer at -0.40, 3.78, -3.23 |
| sproutly | 0/0 | 28/19 | lacquer at 5.61, 1.55, -4.11 |
| station | 0/0 | 57/44 | gloss at 11.45, 1.79, -3.50 |
| sunny-cup | 0/0 | 45/19 | paper at 5.79, 1.18, -1.98 |
| the-pier | 0/0 | 21/15 | weave at 3.10, 2.10, 2.45 |
| threads | 0/0 | 55/37 | wool at 6.96, 1.12, 0.59 |
| town-hall | 0/0 | 75/27 | painted at -2.98, 0.77, 0.71 |
| trattoria | 0/0 | 42/33 | lacquer at 8.62, 0.13, -3.94 |
| visitor-center | 0/0 | 65/24 | gloss at 6.68, 3.22, -0.77 |

- 921 pieces in 202 groups missed the support test. At the airport the leading hits are apron equipment outside the hall, e.g. (−11.56, 0.42, −24.64), beyond its 13 m half-depth. At the apartments the leading cluster is below floor level around (−8.75, −1.31, 5.35), where `maple/r-apartments-hall.ts` deliberately descends 2.34 m to the lower door. The test starts its grid at −0.2 m. The other 24 rooms returned zero in this category.
- The 1,279 pieces in 715 groups seen from behind include thin sheets, chair backs, shelves and fittings. A ray hitting a triangle from behind is a warning of a possible hole. I could not confirm a visible hole at the entrances or establish which of the other rays warrant flipping a baked face. I left these open. No static geometry changed.

## What I checked at the doors

I looked at local sheets of all 26 entrances in desktop, portrait and landscape proportions. The diagnostic renderer uses the room shapes, light maps, follow camera and learner mesh, simpler materials, and only some of the guests. I used the full phone sample for closer checks, including Dan's, the library, Sunny Cup, the pool hall, the gas station and the pier. The sheets stay off the branch as requested.

- `door_camera.ts` checks both 1.70 and 1.82 m learners in all three shapes, 156 first frames in all. Both learner points in frame at full opacity. The smallest near plane was 1.07 m at town hall, well beyond 40 cm. The lens can stand outside the front wall and clip it away. The gas-station angle moved its minimum to 1.83 m. The other 24 minima were 1.53 m. These are lower bounds on visible depth.
- At least one speaker projected into all six pictures at 18 doors. At market, station, museum, office, gym and Threads it was four of six. In portrait one can follow the aisle or go around the nearest display. Projection alone cannot rule out furniture in the way. The library and town hall have no listed speakers.
- The complete `check_camera.ts` repeat returned “all right” with no views past the room in 675,600 frames. It still counted 907 quick frames, down from 916. The nearest point while sweeping the whole floor was 0.34 m in the post office, computer, (−4.7, −4.9), yaw 81°. This was away from the door.
- For immediate exits I took “during a talk” to mean closing the conversation (X, back control or Escape) and leaving. The conversation owns input while open. The normal exit uses the room door, the airport departure point, or the town default. The first exterior can still require the game's own loading and retry prompt. The 9 s race in `Game.enterZone` is separate from the 20 s cinematic wait. `Inside.leave` cancels a pending build, clears the talk, chair and shot on an entered room, and keeps a completed room for the return. Walking beyond 24 m, opening another room or losing the graphics context may legitimately require rebuilding. I checked this by code path and controlled tests, without a complete lesson playthrough.

- `reach.ts` found a way from the spawn to every listed approach (43 in 26 plans) and to every exit. This is the game's route finder with the plan and the look's extra boxes.
- `check_camera.ts` stopped before the first room with “Cannot read properties of undefined (reading 'DEV')”. In `src/game/real/six.ts` I put the existing test for a browser location first so that Node never needs Vite's settings. The camera check now gets to the rooms. The browser setting and lighting are unchanged.

## Final verification before handoff

- All 32 English tests in `real-rooms`, `real-runtime`, `real-start`, `real-turning`, `real-turns` and `camera-recovery` passed. The project type check (`npx tsc --noEmit -p .` with incremental output outside the checkout) exited zero with no diagnostics. I tested the shared camera and loading changes only in Maple Harbor.
- I repeated `check_camera.ts` at both changed entrances. Sunny Cup and Gas & Go passed on computer and phone. In the revised lit phone pictures of Gas & Go I could see Dot behind the counter and the aisle ahead of the learner in both orientations. I inspected the first complete set of diagnostic sheets with alternating learners. I stopped partway through the additional set with the learners swapped at the early cutoff. The numerical entrance checks cover both learners throughout.
- I also tested the low tilt from Dan's partition across all rooms at 1.83 m spacing, 12 headings, both heights and three screen shapes. Of 97,488 samples, 23 still put all three learner markers outside the frame after 32 more updates. All were the taller learner on an upright phone, ten at the airport, one at the apartments, three at the bank and nine at the post office. In each, opacity had reached zero and the lens faced slightly up (vertical component +0.135). I left the deliberate close-range fade in place. I found no repeat of the downward view at Dan's in this sweep.
