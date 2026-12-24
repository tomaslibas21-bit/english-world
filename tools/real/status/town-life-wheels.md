# Small life: on wheels and on the water (24 Dec)

Code: `src/game/real/life/wheels.ts` (who goes where, waiting, going round), `wheel-shapes.ts` (bicycle, scooter, tricycle), `wheel-rider.ts` (how somebody sits on
them), `wheel-ways.ts` (the ways), `wheel-boat.ts` (rowing boat and rower), `wheel-names.ts` (painted names, number plate), `wheel-kit.ts` (building, material). Nothing to download.

Done
- **The bread man** (tricycle "El Girasol": basket, sweet bread, cloth, brass bell): clockwise round the square, 1.9 m/s, a round takes about three minutes with four stops
  (stalls by the sea x 32, east side z -31, avenida Juárez x 27, west side z -30). He rings, looks about, greets who comes near.
- **A cyclist**: round the blocks of museum and cafés (avenida Hidalgo side x -3.5, southern street, x -67, promenade), 4.2 m/s, 75 s a round. Waits before avenida Juárez until nobody comes.
- **A scooter** (computers only; "Tortas La Güera"): from the airport's road along Juárez out to the west, some seconds later back. Comes and goes far outside.
- **A rowing boat** ("Doña Lolita"): x -9 to 87, z -92 to -101, clear of the surf lesson and the lanchas. Blades go in, pull, come out and are turned flat; rings, drops, the boat goes in pulses and
  rides the sea's swell (also the finer one near the learner: `LifeKit.sea`).
- They stop for people and cars or go round what stands there (on the left, if it is free); the learner cannot walk through them (`traffic.light` is in what stands in the way), the sample's cars wait for them, too.
- Riders are townspeople (`Folk.add`, `act`), hands closed round the grips, feet on the pedals, one foot on the ground when they wait.

How to look: `node tools/real/wheels.mjs OUT '{"of":0,"from":60,"dist":2.6}'` (an empty street, seconds) and `node tools/real/wheels_town.mjs` (in the town; needs 3 GB, so it takes both browser places).

Numbers (triangles near / far, without the rider): tricycle 42,000 / 9,400, bicycle 21,300 / 5,800, scooter 18,100 / 6,000, boat 19,800 / 4,000; phones take the far ones. One drawing each, one for the name, one for the rider. 0.05 ms a frame for all of them.
Checked: 15 minutes with the sample's eight cars: nobody stuck, longest wait at a crossing 10 s, one touch far outside of the town. In the game itself on a phone's size: he comes, greets, stops before the learner (`window.__wheels.all` there says where each is).

Open
- The game's own cars don't know them: they pass on the left (1.3 m between them); a car the learner drives can go through them (they stop, but nothing happens to them).
- No sound yet (bell, freewheel, scooter's engine): `Goer.at` says where they are, for the sound job.
