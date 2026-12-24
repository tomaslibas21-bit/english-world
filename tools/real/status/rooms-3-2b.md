# Rooms, third round 2b: town hall, police, visitor centre (24 Dec)

New for everybody:
- `rooms/grime.ts`: what use does to single things, as thin sheets that only make what is there darker or lighter (like `town/patina.ts`): `stain`, `rub`, `hands`, `ring`, `run`, `crack`, `shade`, `scuff`, `pale`, `chips`, `dust`, `rose`. `grime` on what stands upright,
  `grimeOn` on what lies, `grimeUnder` under a ceiling, `stands` the soft shade under a foot. Two triangles each, one drawing a room, no light map. **Use it instead of patches of their own** (`mend`, a second rectangle 2 mm above the first): those get dark rims in the baked light.
  One line in `rooms/room.ts` draws it.
- `rooms/oficina.ts`: files with labels (`folders`), boxes of old papers (`archive`), `filesCart`, an open drawer (`drawer`), `shelves`, `printer`, `rolls`, `passports`, `stampRound`, `oakChair`, a railing (`barandilla`), beams at uneven distances (`vigas`), a hung ceiling of fibre boards (`fibre`), a `lantern`.
- Very thin tubes and laths get dark in the light map: `lm` 15 and more, or `flat: { at: […], w: 0.3 }`, helps; threads and pins: `glow` with a dark tint.

**Town hall: done.** No altar any more: the passport a third smaller, turned to the visitor; a second desk at a right angle where Inés helps René; plain chairs, one with a bag; a table to write at; open shelves with files, boxes on the floor, a cart half unloaded. The seal a fifth smaller. The ceiling is painted canvas with a
stencilled border, cracks and a stain (no other room has one), a lantern instead of the ring. 74,000 triangles (computer), 47,000 (phone).

**Police: done.** Over counter and desks a hung ceiling of fibre boards with tubes, stained, one board missing; its front carries the name, so there is one sign less and the others are smaller. A turned railing before the desks. Writing table 60 cm further right with labelled trays; pins and a thread in the plan;
an open drawer; a bicycle that was found; a bench with somebody waiting and a suitcase; a small dog in its box. The counter's red is calmer, matt and chipped; the tiles' colours are quieter. 89,000 / 52,000.

**Visitor centre: done.** Slate smaller and 55 cm to the right, canoe 22 cm higher (more doesn't fit under the beams). The model has houses with windows and flags with names (Café, Museo, Aeropuerto …). Lobster traps with the free maps between door and counter, a wind rose painted on the planks, a net, a life ring. 155,000 / 90,000.

Not in these rooms on purpose: another lower wall in the town hall (its green belongs to the flag and the seal).
Not checked: in the game itself (it crashed for lack of memory on this machine): somebody walk in once. Checked: `check_room.ts` (nothing hangs in the air), `reach.ts` (everybody reached), `check_folk.ts`, type check, pictures on both tiers with quick light.
Open: police: the dog in its box is hardly seen (dark in there); the floor's pattern is still lively from the door; Ana's hair goes 27 mm into her clothes at the counter (as before). Visitor centre: the two bookcases are alike; the shells on the traps are simple. Look once more when the last light is there.

**Town hall beside its photograph (24 Dec, 21:10 to 21:25).** Walls lime white instead of peach, desk, window frames and shelves dark oak (the desk with frames round its panels, a moulded foot and edge), grey linen curtains, a clock with numbers, the seal no longer mirrors the window as a black blot, the rug nearer to the desk and calmer. The view behind the windows taken anew.
For all rooms: `views.mjs` takes pictures a third finer and sharper and finds house and sides by itself (`node tools/real/views.mjs ROOM`); the dark under legs and feet (`touch.ts`) is smaller and softer: black rings of 10 cm round a leg of 7 cm were seen before the leg was.
