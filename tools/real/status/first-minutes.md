# The first five minutes (taken 24 Dec 18:11)

- **Title page** (`ui/title.ts`, `ui/title.css`, put on in `src/main.tsx` before the page is first drawn, only where the look is chosen): the same page, words, fields and order on dark glass before drifting pictures of the town. With another look nothing of it is loaded (checked: no file of `game/real`). `?ui=old` shows the old page.
  A phone gets one picture until it starts (64 KB). "Start" is on the first screen down to 375 x 667.
- **No seam from there to the flight** (`ui/pictures.ts`, `veil.ts`): the page fades, its pictures stay, through the wait for the game's code and the building of the town (they are moved, not made again), in them the man or the woman as chosen (`avenue`, `avenue-w`). The last one is the flight's first moment, at the same place and size.
- **Pictures** made again (`veil.mjs`; `VEIL_K=1.25` for a computer without a graphics card). `sea` has to be taken from exactly `KEYS[0]` of `arrival.ts`: change both together.
- **Flight** (`arrival.ts`, 19.3 s): begins nearer to the town; over the square, then down into the avenue instead of over the police station's roof; no palm in the lens.
- **Flight into the hall** (`melt.ts`): the flight's last picture stays and melts into the hall's first one; the game's dark fade goes on underneath, unseen. The hall's first sight (seen at 1280 x 720 and 390 x 844): the sign "Migración", both desks, the officer between them, the queue to the right: nothing changed there.
- **First step into town**: Don Rigo stands facing the airport's doors when one comes out (`GREETS` in `cinematic.ts`; he has turned round while nobody could see it, and stands as in the game again once one is 48 m away or talks to him). On a phone held upright he is outside the picture, to the left.
- **While somebody writes their name** (`ui/ahead.ts`): the game's code, the town's light and the airport already come down, from the first key or touch on (or 1.5 s after the page is there for whoever has been here before), only if "3D town" is chosen and the browser doesn't ask to save data.
- **The guide's beam** (`guide.ts`) lay across the whole picture when one came out of a door that is the next task's own: it is thin and faint within 10 m of the camera now and gone beside it.
- **After a lost graphics card** (a phone that takes its memory back while the game waits in the background): the jungle mural by the pier came back black and the drawn sheets for brows, lashes and hair empty. Whoever keeps a drawn sheet in a variable now says how to forget it (`anew` in `thrift.ts`); tried by killing the browser's graphics process in the middle of the flight.
- **Films** (25 Dec, 0:50, sent to Tomas): phone upright, as the woman, from the title page to Don Rigo; computer, as the man, from the title page to the airport.

Done, 25 Dec 0:55. Open:
- `veil.mjs` once more (all pictures) whenever sky, light or town have changed: the first of them has to look like the flight's first moment, or one sees a jump. Last taken 24 Dec 22:20.
- Not tried on a real phone or on a computer with a graphics card; how long a slow line (20 Mbit/s) takes is worked out, not measured.
- On a phone held upright Don Rigo stands left of the picture when one comes out of the airport.
- 25 Dec 3:00: the phone's start tried once more in the built game at 1:35 (title, waiting, flight up to the square: no errors); the waiting pictures are made by the chat that has the town's light. Rounds done from here: flight, title page, letters, thatch and round roofs, shade on the sea, mirrored trees, open shade where a light map is empty.
