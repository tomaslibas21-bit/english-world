# The first five minutes (taken 24 Dec 18:11)

- **Title page** (`ui/title.ts`, `ui/title.css`, put on in `src/main.tsx` before the page is first drawn, only where the look is chosen): the same page, words, fields and order on dark glass before drifting pictures of the town. With another look nothing of it is loaded (checked: no file of `game/real`). `?ui=old` shows the old page.
  A phone gets one picture until it starts (64 KB). "Start" is on the first screen down to 375 x 667.
- **No seam from there to the flight** (`ui/pictures.ts`, `veil.ts`): the page fades, its pictures stay, through the wait for the game's code and the building of the town (they are moved, not made again), in them the man or the woman as chosen (`avenue`, `avenue-w`). The last one is the flight's first moment, at the same place and size.
- **Pictures** made again (`veil.mjs`; `VEIL_K=1.25` for a computer without a graphics card). `sea` has to be taken from exactly `KEYS[0]` of `arrival.ts`: change both together.
- **Flight** (`arrival.ts`, 19.3 s): begins nearer to the town; over the square, then down into the avenue instead of over the police station's roof; no palm in the lens.
- **Flight into the hall** (`melt.ts`): the flight's last picture stays and melts into the hall's first one; the game's dark fade goes on underneath, unseen. The hall's first sight (seen at 1280 x 720 and 390 x 844): the sign "Migración", both desks, the officer between them, the queue to the right: nothing changed there.
- **First step into town**: Don Rigo stands facing the airport's doors when one comes out (`GREETS` in `cinematic.ts`; he has turned round while nobody could see it, and stands as in the game again once one is 48 m away or talks to him). On a phone held upright he is outside the picture, to the left.
