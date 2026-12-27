# Keeping the pictures coming on a computer (26 and 27 December)

- **A Mac's graphics chip is held back by a controller of its own.** With something to draw all the time and no gap of about
  0.12 s, it is held at 444 MHz (a third) after 23 seconds: 60 pictures a second become 37 to 45, then the look goes down to
  30. Coarser or slower pictures don't help, an extra load doesn't either. A gap in which the chip has nothing at all to do
  for 0.12 s does; once it is held, only more than half a second. So `pace.ts` (`Beat`, Apple cards on a Mac only) leaves the
  pictures out for that long once in 20.5 seconds, from 10 seconds on as soon as the view stands still or nobody speaks in a
  talk. It counts from when the chip is through with what it had (a fence), and what is being made beside the game waits
  (`turns.ts`, `quiet`): three breaks out of fourteen that fell into such work didn't count. A break in such a moment is
  followed by another after half the time. And if the chip is held all the same (forty-odd pictures a second for two seconds,
  and it isn't through with a picture when the next one is drawn), it gets one long break of 0.65 s, at most twice a minute.
- **One long single step is a standstill.** Rooms are made ahead in slices of 3 ms while one moves (`turns.ts` `bits`), but a
  slice can't stop inside a drawing. Whatever draws for longer than a few ms is a generator (`Draw` in `rooms/set.ts`) and
  yields. The museum's carved stones took 0.74 s in one piece on the M2 Pro.
- **The card makes its own code for a program when that first draws**, some milliseconds to a third of a second, and for each
  kind of picture anew (how many looks at a point, how many bits). So every thing gets a stroke nobody sees
  (`shaders/stroke.ts`), and that has to go into the same kind of picture as the film's: since the film looks once at each point
  (26 December) the strokes had been made for four, and the ruins held up the picture for 0.2 to 0.4 seconds each time they
  first came into it, at about (-12, -17). And one new program a picture (`heavy` in `turns.ts`): thirty strokes sent off within
  3 ms of the page's time took the card 180 ms.
- **When measuring:** nothing else may work on the Mac (`_light/lag/alone2.sh` waits for that). With another chat's films being
  cut beside it the game goes down to 30 pictures a second, rightly.
- **The private page:** one version of it may hold 256 MiB (also halfway through an update) and 512 files. Puerto Colibrí's
  packed pictures therefore travel as one animated WebP each (`strips` in `page-editions.mjs`), taken apart byte for byte by
  `page-shim.js`; the talk films are left out.
- **Hands:** `CLASP` and the finger angles `round` in `hero-move.ts` were found by a search over the two hands' shapes: every
  joint bends until the finger lies on the other hand. If the hands' shapes change, look at `back`, `hold` and `clasp` again.
- **What was seen before of people goes along with them** (27 December, `shaders/movers.ts`, used by `shaders/steady.ts`): up to six people within 9 m, up to 28 pieces on their bones; a point asks for the person first and only then for the pieces, and only
  in the part of the picture where somebody is. Before, everybody who breathed was smeared as with a brush. 0.4 ms a picture on the M2 Pro with somebody's face filling it, less in the street.

## 27 Dec, 6:10: the finished pages once more, and other programs beside them

- **Undisturbed, a minute of running each:** sixty a second in both games, 95 of 100 pictures under 18.3 to 19.6 ms, the chip never held; what one can see are its short breaks (0.15 s every ten to twenty seconds).
- **With another test browser on the same Mac** (another chat's `people_shots.mjs`): 20 to 45 a second, stops of up to 0.75 s, and the chip is held, because its breaks are no breaks when somebody else draws in them; the long break sets it free again.
  Nothing in the game can help while it lasts. What it did wrong was to stay at thirty for up to half a minute afterwards: now it tries sixty again after four seconds (`again`), and more and more seldom only if that fails; a hitch among the few pictures at half the beat no longer sends it back, nor does what is being made; and the points come back two steps at a time.
