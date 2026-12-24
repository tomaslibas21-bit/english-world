# The cars (garage)

How to use them: the head of `src/game/real/cars/garage.ts`. How they are made: the head of `tools/real/cars.py` (`cars_kit.py`: surfaces, cuts, parts;
`cars_show.py`: quick pictures with Blender, `clay` shows in green what is seen from behind; `cars_pack.py`: light, levels, packing). Page: `real-cars.html`, pictures: `tools/real/cars.mjs`.

After a change: `python3 tools/real/cars.py pack public/real/cars NAME` (a minute a car).

Done: the convertible (64,000 triangles near, 12,000, 2,800, 700; phones 24,000, 7,000 …; 271 KB, phones 163 KB): wheels that turn and steer, doors, lamps
(front, brakes, blinkers), dents and scrapes, dust and age, number plates, its own shadow shape.

Next, in this order: taxi and sedan, pickup, hatchback, SUV, van, colectivo, beetle, bus, delivery van; then the town's many cars (`Cars` in `taxi.ts`).
Until a model is there `make` gives the nearest one that is.
