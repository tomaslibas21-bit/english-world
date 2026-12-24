# The cars (garage)

How to use them: the head of `src/game/real/cars/garage.ts`. How they are made: the head of `tools/real/cars.py` (`cars_kit.py`: surfaces, cuts, parts;
`cars_show.py`: quick pictures with Blender, `clay` shows in green what is seen from behind; `cars_pack.py`: light, levels, packing). Page: `real-cars.html`, pictures: `tools/real/cars.mjs`.

After a change: `python3 tools/real/cars.py pack public/real/cars NAME` (a minute a car).

Done: fifteen models (`MODELS` in `garage.ts`): convertible, sedan, taxi, police, hatchback, suv, pickup, van, colectivo, beetle (a round old car of our own), delivery, firetruck,
garbage, ambulance, bus. Each has wheels that turn and steer, front doors that open (not on the bus), lamps (front, brakes, blinkers), dents and scrapes, dust and age by position, plates with
numbers of their own, places for people (`cockpit`; the bus and the colectivo with all their seats in `cockpit.back`). The town's `Cars` (`taxi.ts`) draws them all at once
(`cars/fleet.ts`); near and far shapes melt into each other. How large they are, for walls and paths: `SIZES` in `taxi.ts`.

Levels: 0 near (to 13 m, phones 7.5 m), 1 thinned from it (to 38 / 24 m), 2 and 3 laid anew on the master surfaces with fewer lines and without gaps (`FAR` in `cars_kit.py`).
Look at all of them after a change: `cars.mjs` with `lod` 0, 20, 60, 200. `ONLY=pc` or `ONLY=-s` packs one of the two tiers.
A panel in a wrong, flat colour means a spoiled normal in the file (each is told as a step from the one before); the packer now stops at one that is no number.
The coloured patches that the paint shows on `real-cars.html` are the simple houses which only that page mirrors.

Numbers: triangles near 53,000 to 86,000 (phones 24,000 to 36,000), then 11,000 (phones 6,000), 3,500 to 6,000, 2,200 to 4,300. Files 195 to 306 KB (taxi, police: the saloon
with a few things more, 8 KB; ambulance: the van; delivery, firetruck, garbage: the file `lorry`, 1 to 15 KB more), phones 121 to 186 KB; only the models one needs are fetched.
The whole fleet: 2.6 MB, phones 1.6 MB: more than planned (1.5 and 0.5), most of it the near level.

Open: the bus's doors don't move; the far shapes' windows are simple; not measured on a real phone.
