no new light

# Maple Harbor rooms · rooms-en-1

I used the 50 minutes in the order and the English interiors at `origin/realistic-sample` (`edb71bce7`). The sample server needs `REAL_EDITION=en` as well as the game's `VITE_EDITION=en`. No `tomas.md` was present. I treated the round-one clinic and airport changes in `hunt-es-r6.md` as leads to check in the English copies. Paths below start at `src/editions/en/game/real/` unless noted.

## First checks

- **Clinic.** The two 62 cm curtains leave 5.04 m open across the front of the exam bay. The shared `wardCurtain` now puts its hook tops 42 cm above the cloth. English `rooms/clinic.ts` puts the rail only 2 cm above it. The tops stick 38 cm above the 22 mm rail. The blue strip finishes at (1.35, −1.60), 1.61 m from the learner's mark (1.50, −3.20) for Dr. Carter. The other route leads to Exam Room 2. `check_ways.ts clinic` passed before edits. The 3 cm support check found no disconnected pieces.
- **Airport.** I took the oval in the film to mean the round fork bed at (1.75, 7.55), seen at an angle. The slatted divider, two bench beds and the baggage carousel island use the same grass. `maple/r-airport.ts` can put the tip at 1.326 times the nominal height above the soil. The 1.16 m tufts at the divider can therefore reach 1.99 m.
- **Gas & Go.** Commit `852e2fbc8` already guards against reusing a label canvas after the game has shrunk it to one pixel. A single fresh room on the sample page cannot exercise this, since it runs with thrift off.
