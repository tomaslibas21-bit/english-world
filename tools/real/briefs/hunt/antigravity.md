# The hunt in Antigravity: both towns, repairs only

Read this first, then `README.md` beside it (its rules hold, except its part "Your machine"). Two people and four robots went round both towns on
30 December. What they found is below: not single mistakes to tick off but **kinds of mistakes**. Each kind has one or more proven
cases and a way for a program to find all the others. Your work: go through the kinds from A to K, find every case in both towns, repair what is
proven, prove the repair.

**You don't make anything prettier.** No new light, colours, materials, camera feel, movement, words or people. If a place is only plain or poor, write it down.
An earlier night of "optimising" made the game look worse and had to be thrown away.

## What was cured on the evening of 30 December, and what is still open

Fifteen helpers went through this list between 20:10 and 21:05. Cured in both towns, joined and played through (title, flight, airport, two talks; computer and phone): the inside of one's own head and the person standing twice when a talk ends (B), talks that began before the room or the person was there
and rooms that opened in the old look (D), all flickering pairs (E: 0 and 0), the bubble, microphone help, typing box, cards and hints of F, Back (G), the walking maps of both towns, the violet road, plates that hid the learner (H, I, J), and some forty mistakes found by reading (microphone, sound, radio, saved progress, small games, street scenes, files that failed once).

**Still open, begin here:**
- A: after the graphics card dropped the page **rooms** come back slowly (measured on a full Mac: market 10 s, billiards 28, airport 34, hotel 46, gym 83; the museum not within 90 s, then in the old look). Not tried: on a phone, during surfing, most rooms of Maple Harbor. After each drop the console repeats "object does not belong to this context".
- B: getting out of the car (only legs in the picture), beginning and end of the small games, boat and phone call.
- F: phone held sideways, a talk shows 104 of 816 px of its answers; at 360 px "Take me there" touches its card's edge.
- H: on an upright phone the learner hides whoever he walks up to (the camera would need about 45 cm sideways).
- J: the straight join of two lawns. Maple Harbor's `exposure.json`, `white.json`, `sun.json`, `peeks.json` and `folk/places.json` are Puerto Colibrí's: does it show?
- K: not measured.
- Checks nobody has run since 26 December: `check_back`, `check_ends`, `check_room`, `check_camera`, `check_folk`, `check_hang`, `pockets.ts` and `flood.ts rooms` for Maple Harbor, all movement checks. Known complaints: Maple Harbor `plan_room` (22 rooms differ from the live game's), `check_door_seats` (Pili at the station), `check_seat` (Paul's chair).
- By reading only, doubts with their places: `game/session.ts` (a finished task is saved only after the last lines: closing the tab loses the star), `state/progress.ts` (a full store isn't told), `game/sea/entry.ts` (a boat trip that failed to load is never asked for again), `Game.ts` "take me there" gives up silently after 0.8 s when somebody stands in the way,
  `KaraokeStage.tsx` (space claps and pauses), `s73-restaurant.ts` in Maple Harbor ("Have a nice day!" during the meal ends the dinner before the bill).

## Where

Both folders are ready, with branches of their own; the tools they need are linked in:

    ~/hunt-puerto   branch hunt/ag-puerto   Puerto Colibrí, VITE_EDITION=es   (from realistic-sample)
    ~/hunt-maple    branch hunt/ag-maple    Maple Harbor,   VITE_EDITION=en   (from mh/live)
    export CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" BROWSERS=1 TALK=film; unset NODE_ENV

Built game (for playing): `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite build --outDir /tmp/hunt-es` and `npx vite preview --outDir /tmp/hunt-es --port 5601`; Maple Harbor on 5602.
Development servers: 5611 (es), 5612 (en). Open the look with `?style=cinematic&talk=film`. The tools in `tools/real/` of `hunt-puerto` work for both towns: `GAME_PORT` and, for Maple Harbor, `EDITION=en`.

- Work only in these two folders. Never change `main`, `spanish-edition`, `realistic-sample`, `mh/live` or any other folder in `~/claude-work` (`maple-now` and `people-now` belong to others). No pull request, nothing goes live.
- Never touch sign-in, payments, the server, the recordings, or the townspeople (`cast*`, `folk*`, `person.ts`, their faces, hair, clothes, films).
- The tools open their own Chrome. Don't use Antigravity's browser: it stops and waits for somebody to press Allow.

## This Mac is small

It is somebody's own computer with 16 GB, and another job works on it at the same time with a browser of its own. **You use one browser at a time**, started through `~/claude-work/_light/slot.sh COMMAND` (it waits for a free place). Look at `sysctl vm.swapusage`: with more than 12 GB in use
rooms don't get ready, the old look shows and games "don't start", and none of it is true. Seconds measured then mean nothing: look only at what stays wrong. When somebody uses the Mac (`sh ~/claude-work/_light/idle.sh` prints less than 300), no browser at all: read code, compare the two towns' files, run `flicker.ts`, or `sleep 120` and ask again.
Stop only what you started yourself.

## Not a mistake

No voices on localhost (401, "The recording couldn't play"); a road or boat trip that says "first talk to the people in town" to somebody new; `THREE.Clock`, `Automatic fallback`, `texSubImage2D` in the console; the same talk beginning again from its first card;
in a copy built like this no library in Maple Harbor and no karaoke (they need the settings of the live site).
In a talk the first `.close-x` means "start over", the way out is `.head-actions [data-pad-back]`. On a phone the title page starts with "Light mode": choose "3D town".

## The kinds, worst first

**A. The picture stops or is lost.** One error in drawing repeats in every picture and the town stands still while the game runs on.
Two cases were cured on 30 December: the boy with the kite (`town/belongings.ts`), and Maple Harbor coming back in the old cartoon look after the graphics card had dropped the page (a room's checked cloth had the
same name as the town's: `more.ts`, `OUT`). *Find:* `scenes.mjs` (all street moments, both towns: must end with "0 with a mistake"); `lose.mjs` in town **and in each of the 26 rooms**, computer and `--phone`; look in
`src/game/real` for `!.` behind things that are made later (`life!`, `now!`; one is left in `town/cocos.ts`). *Right when:* no error comes twice, the new look is back within ten seconds everywhere.

**B. The moment between two states.** Everybody sees these. *Known:* when a talk ends or starts over, the camera is inside the learner's own head for one to three pictures (two loose eyeballs, the inside of the face, then the neck), both towns, computer and phone;
at the same moment the other person stands there twice, film and figure side by side (Maple Harbor, phone: Mr. Okafor, Mia); getting out of the car only the learner's legs are in the picture (Maple Harbor, phone);
once a talk was open and the picture black (Puerto Colibrí, pool hall). *Find:* make the clock give 1/60 s (`game.clock.getDelta`) and call `game.runFrame()` one picture at a time through the first and last second of: every talk (left after the first line, after one answer,
at its end, started over), every door, every small game, car, boat. Wrong when the camera is less than 0.35 m from the learner's head and he is drawn, when film and figure of one person are both drawn, or when more than half of the picture is black. *Files:* `cinematic.ts`, `rooms/inside.ts`, `talkcam.ts`, `talkfilm.ts`.

**C. Mended in one town, not in the other.** 687 of the 1195 files that both towns have are different, many of them on purpose. *Known:* the kite; the hint "Kalbėkis" in Maple Harbor's airport is a broken egg-shaped bubble without its text (phone; `ui/Guide.tsx` is older there than the new
`real/ui/look.css`); a passer-by's card lies over the learner and over the door button in Maple Harbor (in Puerto Colibrí it stands top left). *Find:* `git diff --stat origin/realistic-sample origin/mh/live -- src/game src/ui`, file by file: what is a **repair** in one goes to the other. What is
different on purpose (words, places, New England things) stays. Same picture of the same screen in both towns, side by side.

**D. The old cartoon look or a blur shows through.** *Known:* one can press Talk while the room behind the door is still blurred; the person stays a cartoon for a while and changes into the film in mid-talk (café in both towns), pool and boat began in the old look (Puerto Colibrí). Seen on an overloaded Mac, so it will
happen on slow phones. *Find:* slow the processor and the line down (Chrome's own switches: processor 4x and 6x, line 4 Mbit/s), go through each door and press Talk or start each game at once; `through.mjs` counts pictures not drawn by the new look. *Right when:* nothing begins before its place is
ready, and the waiting picture stays until then (`Game.ts` goes in after 9 s, `rooms/inside.ts` gives a game up after 30 s).

**E. Two surfaces in one place: they flicker while one walks.** *Find:* `npx tsx tools/real/flicker.ts es --check` in Puerto Colibrí's folder, `npx tsx tools/real/flicker.ts en --check` in Maple Harbor's; no browser, about a minute each. Both were at 0 on 26 December. Now Puerto Colibrí has 10 pairs (a wall at 28, 54 to 56; the car
at 132, −4) and Maple Harbor 92 (the house at 140, −55; a front at −110, −75; the cars at 135, −5 and −90, −15; driftwood at −20, −85; small ones at 95, −70 and 85, −85; and in the town hall a square metre of oak on plaster at 0, 5). *Right when:* 0 again in both, nothing moved by more than 8 mm.
After that `flicker-views.mjs` for what only shows from a distance.

**F. Words that are cut, covered or below the edge.** *Known:* the help for a refused microphone is cut off after its first line (every talk, phone upright, both languages); half of the typing box and "Send" lie below the edge (phone held sideways, 844 x 390); a hint lies on the very button it speaks about; "You are far. Come closer." lies half under "0/12" (photo walk);
map pins lie on one another. *Find:* `GAME_PORT=5601 node tools/real/look/look.mjs es words+odd OUT --phone`, sizes 390x844, 360x740, 844x390, and 1440x810 for the computer; also with the microphone refused, the typing box open, the help sheet open, a passer-by's card and a hint at the same time. The check misses what is cut inside a scrolling box: compare visible and whole height there too.
Learners are mostly over 40: letters never get smaller to make things fit.

**G. The way out.** *Known:* the phone's Back button leaves the whole game without asking, and one comes back to the title page. *Find:* press Back in every state: walking, talk, sheet, map, car, each small game, phone call. *Right when:* Back closes what is open, and only from the street does it leave, after asking once.

**H. Something stands between the camera and what counts.** *Known:* a pillar over a third of the picture when leaving Puerto Colibrí's town hall (90, 45); the learner hidden behind the board of the surf hut (−108, −62) and in a bush (−60, 70); walls and trunks within 20 cm of the camera at (−15.6, 1.3), (129.4, 47.2), (−45.9, −16.7), (85.1, 47.9), (19.4, −42.3); in the first
turn of a talk the learner's own blurred back covers whoever speaks (Doña Carmen, Doña Toña, Rosa). *Find:* `blocked.mjs` for streets and doors; for talks project the speaker's face and the learner's outline and measure how much is covered, for everybody.

**I. Places one can't get out of or into.** *Known:* the corner by Puerto Colibrí's market (x −10.5 to −9, z −0.4 to 1.1); in the café (5.8, 2.6); the porch of the visitor centre (−55.9, −14.8); in Maple Harbor also (−111.9, 13.6). *Find:* `pockets.ts`, `reach.ts`, `walk_town.ts`; then jump in and walk out.

**J. The edges of the town.** *Known:* a violet road with bright blue shadows at the west end of Puerto Colibrí's avenue (−104, 1); two greens of lawn that meet in a straight line (both towns); blank white backs of boards at the market's door and at (−108, −62); a bare wall with a seam in the paving behind the police (62, −41). *Find:* photograph downwards every ten metres along the edge of the map and turn once round at
each of these places. Repair only what is plainly a mistake (wrong colour, hard line, missing back).

**K. Standstills.** *Known:* pauses up to many seconds when leaving rooms, but measured on a full Mac: **measure first** (one browser, nothing else, all 26 doors twice, `hitches.mjs`). The same for how long small games take to begin (the road trip 25 s, the cenote trip 36 s, billiards 17 s on that full Mac). Only what is over half a second twice counts.

**For reading only (no repairs): do words and picture agree?** For every situation take the scene card, the first lines and a picture of the place, and compare the time of day, things, colours, who sits and who stands. *Known:* Doña Toña says "¡Buenas noches!" and the card speaks of a Friday night with strings of lights, in bright noon sun. Write a list.
The lines are recorded and stay as they are.

## How to hand over

- One mistake, one commit, a title of one line that a learner would understand. Push after each: `git push origin HEAD:refs/heads/hunt/ag-puerto` (`hunt/ag-maple`), to no other branch.
- The same mistake in the other town: both, before you go on.
- For each repair a picture before and after, same place, same size: `~/claude-work/_light/hunt/KIND-NUMBER-before.jpg` and `-after.jpg` (not into the project).
- After every ten repairs, and at the end: `npx tsc --noEmit -p . | grep -v audio` prints nothing, `scenes.mjs`, `flicker.ts --check` and the small games (`page-play.mjs URL OUT --steps=title,flight,modes`) are not worse than before you began. If they are, take back what did it.
- Your report: `tools/real/status/hunt-ag-puerto.md` and `hunt-ag-maple.md`: per kind how you searched, what you found, what is cured (commit), what isn't and why, what was sound. Numbers, no praise.
