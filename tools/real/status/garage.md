# The cars (garage)

How to use them: the head of `src/game/real/cars/garage.ts`. How they are made: the head of `tools/real/cars.py` (`cars_kit.py`: surfaces, cuts, parts;
`cars_show.py`: quick pictures with Blender, `clay` shows in green what is seen from behind; `cars_pack.py`: light, levels, packing). Page: `real-cars.html`, pictures: `tools/real/cars.mjs`.

After a change: `python3 tools/real/cars.py pack public/real/cars NAME` (a minute a car).

Done: fifteen models (`MODELS` in `garage.ts`): convertible, sedan, taxi, police, hatchback, suv, pickup, van, colectivo, beetle (a round old car of our own), delivery, firetruck,
garbage, ambulance, bus. Each has wheels that turn and steer, front doors that open (not on the bus), lamps (front, brakes, blinkers), dents and scrapes, dust and age by position, plates with
numbers of their own, places for people (`cockpit`; the bus and the colectivo with all their seats in `cockpit.back`). The town's `Cars` (`taxi.ts`) draws them all at once
(`cars/fleet.ts`); near and far shapes melt into each other. How large they are, for walls and paths: `SIZES` in `taxi.ts`.

Numbers: near 53,000 to 85,000 triangles, then 11,000, 2,800, 700; phones 17,000 to 24,000, then 6,000, 2,800, 700. Files 195 to 305 KB (taxi, police: the saloon with a few things more, 7 KB; ambulance:
the van, delivery, firetruck, garbage: the file `lorry`, 1 to 14 KB more), phones 124 to 180 KB; only the models one needs are fetched.
