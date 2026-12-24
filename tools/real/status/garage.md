# The cars (garage)

How to use them: the head of `src/game/real/cars/garage.ts`. How they are made: the head of `tools/real/cars.py` (`cars_kit.py`: surfaces, cuts, parts;
`cars_show.py`: quick pictures with Blender, `clay` shows in green what is seen from behind; `cars_pack.py`: light, levels, packing). Page: `real-cars.html`, pictures: `tools/real/cars.mjs`.

After a change: `python3 tools/real/cars.py pack public/real/cars NAME` (a minute a car).

Done: fifteen models (`MODELS` in `garage.ts`): convertible, sedan, taxi, police, hatchback, suv, pickup, van, colectivo, beetle (a round old car of our own), delivery, firetruck,
garbage, ambulance, bus. Each has wheels that turn and steer, front doors that open (not on the bus), lamps (front, brakes, blinkers), dents and scrapes, dust and age by position, plates with
numbers of their own, places for people (`cockpit`; the bus and the colectivo with all their seats in `cockpit.back`). The town's `Cars` (`taxi.ts`) draws them all at once
(`cars/fleet.ts`); near and far shapes melt into each other. How large they are, for walls and paths: `SIZES` in `taxi.ts`.

Second round (24 Dec, evening). What is new, and where to turn it:

- **Pressed sides, faces, stance** (`cars.py`): a body's section is `sec` (from the shoulder's edge down: how far in, how soft: `crisp`), its lines are told to the mesh by `seams`/`score`, so creases run clean; round the wheels `arched` (swelling and lip).
  The bonnet's front edge is one line drawn from ahead (`bonnet`: sides, back, front, corner), fog lamps or blanks (`fogs`), tow-eye cover (`eye`), black lip (`spoiler`), black post between the doors (`pillar`), mouldings `mould` (even, cut at the gaps), `cabin` and `visors` (what hangs under the roof).
- **Gaps** are 4 mm, their sides keep the paint and are marked in `uv.x`; the shader makes them dark (`gGap` in `paint.ts`) and lets them fade with the size of a pixel. Chrome, clear coat (F0 .062), flakes that darken away from the eye, splashes behind the wheels, wiped fields on the windscreen (`wipe`), lit dials (with the lamps on), felt roof with seams and holes: all `paint.ts`.
- **Fewer triangles** (`cars_less.py`, needs `numba`): over the whole car at once always the edge goes that one would miss least (place, normal, light and gap together; `DEAR`: what counts how much; `BUDGET`: triangles of each level). Level 1 to 3 come from the same car built without gaps (`WHOLE`).
- **File**: a normal is told as the step from what its faces say (`cars_pack.py`, `pack.ts`): files and code belong together, all cars have to be packed again after a change there. 16 files: about 20 minutes.
- **Single cars melt** from level to level too (`garage.ts`, `uFade`). **The bus's doors** fold in with `car.door(-1, open)` (pieces `leaf0` to `leaf3`); nobody calls it yet (the traffic's bus is drawn by `fleet.ts`, which has them shut).

To look: `cars.mjs` (page), `QUICK=1` before `cars.py pack` for a first look in 20 s (near level, rough light; pack in full afterwards), `cars_street.mjs`: the parked cars where they stand in town (needs some 4 GB; `--phone` less).

Levels: 0 near (to 13 m, phones 7.5 m), 1 (to 38 / 24 m), 2, 3. Look at all of them after a change: `cars.mjs` with `lod` 0, 20, 60, 200. `ONLY=pc` or `ONLY=-s` packs one of the two tiers.
Triangles: 54,400 / 11,000 / 2,450 / 880, phones 18,750 / 4,800 / 1,900 / 640 ; SUV, pickup, colectivo and bus 7 to 18 % less (`SHARE`) (before: 53,000 to 86,000 / 11,000 / 6,000 / 4,300, phones 24,000 to 36,000).
Files (KB, computer / phone): ambulance 9 / 8, beetle 188 / 85, bus 189 / 92, colectivo 199 / 90, convertible 186 / 85, delivery 1 / 1, firetruck 13 / 9, garbage 13 / 9, hatchback 192 / 89, lorry 172 / 80, pickup 186 / 91, police 11 / 10, sedan 199 / 89, suv 195 / 90, taxi 7 / 5, van 191 / 89. The whole fleet: 1.91 MB, phones 0.90 MB (before: 2.6 and 1.6).

Open: the bus's doors at its stops; not measured on a real phone; the levels 1 to 3 seen close up show torn mouldings and lamps (made for 7.5 m and more); a thin gap of daylight over the side windows of some cars seen from inside; the lettering of the colectivo on phones.

Third round (`drive-3.md`): glass, gaps, chrome, lamps, tyres that give, the shade under a car, seats, visors. `PC` (`cars_parts.py`) as `dear`: a part only computers get (threads, seams).
