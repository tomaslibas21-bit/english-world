# Keeping the pictures coming on a computer (26 and 27 December)

- **A Mac's graphics chip is held back by a controller of its own.** With something to draw all the time and no gap of about
  0.12 s, it is held at 444 MHz (a third) after 23 seconds: 60 pictures a second become 37, then the look goes down to 30.
  Coarser or slower pictures don't help, an extra load doesn't either. A gap of 120 ms or more between two pictures does;
  once it is held, only half a second or more. So `pace.ts` leaves out the pictures of 140 ms once in 20.5 seconds, from 14
  seconds on as soon as the view stands still or nobody speaks in a talk (`BEAT.still`). Apple cards on a Mac only.
- **One long single step is a standstill.** Rooms are made ahead in slices of 3 ms while one moves (`turns.ts` `bits`), but a
  slice can't stop inside a drawing. Whatever draws for longer than a few ms is a generator (`Draw` in `rooms/set.ts`) and
  yields. The museum's carved stones took 0.74 s in one piece on the M2 Pro.
- **Open:** a standstill of half a second at about (-12, -17) before the museum, while the page's own thread has nothing to
  do. Something in the browser's graphics process; to be seen in a trace of all threads.
- **The private page:** one version of it may hold 256 MiB (also halfway through an update) and 512 files. Puerto Colibrí's
  packed pictures therefore travel as one animated WebP each (`strips` in `page-editions.mjs`), taken apart byte for byte by
  `page-shim.js`; the talk films are left out.
- **Hands:** `CLASP` and the finger angles `round` in `hero-move.ts` were found by a search over the two hands' shapes: every
  joint bends until the finger lies on the other hand. If the hands' shapes change, look at `back`, `hold` and `clasp` again.
