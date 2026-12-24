# Town, third round V: what one sees through the windows

Done, 24 Dec 18:15. Code: `town/glass.ts` (the glass), `town/peek.ts` (loads the rooms' pictures), `town/decals.ts` (words and stickers on it), `tools/real/peek.mjs` with `peek_pack.py` (makes the pictures).

- **Rooms behind the glass.** Each room's picture is taken from the pavement straight through its front wall (`sample/room.ts` `pano`), so a point of the picture is a point of the front wall. Computers also get how far away everything is: the look goes through the room step by step until it meets something, so tables, plants and counters shift against the walls as one walks by.
  Table and chair are made one piece down to the floor (else they fall to bits from the side); the bare walls behind them are a small third picture. Phones lay the one picture on the walls of a box. About half as bright as before, dimmer further in.
- **Mirror.** Sky and clouds, the houses across in their own colours with windows, trees, palms, the lit street, the awning or roof over the pavement, the four nearest cars (phones two), the learner and three people near by. It runs over a small map of the town from above, drawn from `plan.ts`, `PALMS` and `TREES`: a new house or colour is mirrored by itself. Each pane sits a little differently in its frame.
- **Upstairs and homes.** Window by window: drapes, net curtains, a blind, slats, a shutter, a dim room with a door, a picture, sometimes a fan. No shelves, no lamps.
- **On the glass.** Painted words, "Abierto" on its string, "Rebajas", "Jale", bands and dots on glass doors, dust low down, a black seal along bars and frames. Words are in `DECALS`, one line each; nothing goes over a bar.

Numbers: one drawing and about 250 triangles more; getting the panes ready takes 90 ms in Node here. Files: phones 425 kB for all 25 rooms (before 420), computers 3.1 MB (before 1.2), each room only when one comes within 62 m. On the card: phones 7 MB, computers about 60 MB (before 33).
Not measured: how fast it is on a real graphics card (none here). If an old computer is slow in front of a shop: `44` (steps in `look`) and `24` (steps of the mirror) in `glass.ts`.

Watch out: never a point without a colour in this shader (0 / 0, `pow` of something below 0): one of them gets into the picture that everything shiny mirrors, and the whole town turns black. The last lines catch it.

Open: people behind the windows stand still; mirrored people and cars are plain shapes (seen at a tenth to a third of their strength); side windows show the room from its front; a sill for the few windows without a surround belongs to the walls (W).
