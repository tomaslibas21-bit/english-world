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

Both simulations now make two attempts, retain fallback while pending and then use the room. Leaving during retry left no room or failure flag. An immediate revisit needed no third build. A persistent failure made only two attempts in the first 25 seconds. The six English `real-rooms` tests passed, including out-of-order doors, a late result after timeout, failed people and ten circuits of all rooms. These are controlled loads, not a radio test on a physical phone.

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

## Checks

- `reach.ts` found a way from the spawn to every listed approach (43 in 26 plans) and to every exit. This is the game's route finder with the plan and the look's extra boxes.
- `check_camera.ts` stopped before the first room with “Cannot read properties of undefined (reading 'DEV')”. In `src/game/real/six.ts` I put the existing test for a browser location first so that Node never needs Vite's settings. The camera check now gets to the rooms. The browser setting and lighting are unchanged.

## Losing the learner at Dan's house

Stand by the short partition at (-3.17, -0.43), look west and tilt the rig to 0.12 on a 390 by 844 phone. The wall forces the lens upwards. Even as it looks down (vertical direction −0.558), Follow kept the full shoulder offset whenever centring the camera gained no extra distance. For the woman the head was beyond the left edge and both lower points below the frame. The robot's three points stayed out. This is a reproduction, not a claim to have the original robot's trace.

In `src/game/real/play.ts`, on a narrow phone indoors the lens also eases behind the learner when both positions are tight. At the same spot the head is now at (−0.15, −0.59) in the frame (edges ±1) and the learner fully opaque after 60 frames. At Dan's, 223 floor points × 20 headings × 4 tilts with the woman gave 2 persistent misses before and 0 after in portrait, 0 before in either wide shape. The intentional fade of the learner closer than 0.74 m still occurs in some tight spots. `tools/real/maple/door_camera.ts` holds the partition case and checks the door with both heights.

## A lurch when turning beside tall furniture

In the original `check_camera.ts`, four sweeps crossed the 1.2 m warning. In `play.ts` the arm was pulled in twice in the same frame when a cupboard could not be hidden. The first ease already applies rate 15. I reduced the extra rate to 10, bringing the two together to 25. The immediate wall cut is unchanged. Repeating those three rooms gave 1.24 → 1.08 m at the airport (phone), 1.28 → 1.08 and 1.21 → 0.86 m at the station (phone and computer), and 1.24 → 0.89 m at the office (computer). All zero past the room. Smaller rapid moves and close approaches remain, especially turning against furniture.
