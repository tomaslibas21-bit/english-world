# Order: the museum's box office and its little cinema

Read `live-README.md` first. Branch `hunt/live-museum`.

**Now**: in the live game Ben sells tickets at the museum's desk and lets people into a small cinema on the other side of a partition (`src/game/cinema/`, situation `x09-box-office`). The look has the museum
(`maple/r-museum.ts`, `r-museum-art.ts`, `r-museum-bronze.ts`, `r-museum-models.ts`) and a dark cinema hall that is shown while the film runs (`games/cinema.ts`), but not the cinema corner in the room itself.

**Wanted**
1. The corner: a screen 3.41 x 1.91 m in a dark frame on the west face of the partition (frame at x 5.79, y 1.88, z -3; 0.10 x 2.05 x 3.55 m), before it a row of three red velvet seats facing it, the learner's seat at (3.25, -3), a small
   lit marquee with the film's title over it (`CINEMA_TITLE` in `content/`), a rope at the side. One gets up at x 4.23. The bench the look has there (`plan_room.ts museum` and the guests at 3.2, -3.5) makes room.
2. The box office: at Ben's desk (x -9…-5, z 3…4) one reads at a glance that tickets are sold: "Tickets" and "Audio Guides", a card reader, a roll of tickets, his side cabinet at (-8.5, 2.78). Ben stands at (-7, 2.5) and looks to the room.
3. Watch the film once from the button to the end in the look: the hall opens, the film fills its screen, the calls one answers are on the picture and can be pressed, at the end one stands at x 4.23 in the museum again.
4. The museum's own pictures and sculptures stay. Two plinths of the live game, at (9.6, -6.3) and (11.2, -2.2), are drawn by the look elsewhere: that is fine.

**Your files**: the four `maple/r-museum*.ts`, `src/game/real/rooms/museum.ts`, `src/game/real/games/cinema.ts`, `cinema.css`, the line `museum` in `src/game/real/rooms/plans.json`.

**How to look**: `room.mjs OUT museum '{"name":"cinema","cam":[1.5,1.7,0.5],"look":[5.7,1.4,-3]}' '{"name":"desk","cam":[-7,1.6,6.5],"look":[-7,1.3,2.5]}' --guests --raw`; the game: `["in","museum",45]`, `["js","window.__ew.game.modes.start('cinema')",15]`.

**Done when**: the corner is understood as a cinema from the door, the film runs in the look on both shapes of screen, nobody sits where the learner is put, `reach.ts museum` says ok. First line of the report: `needs new light: museum`.
