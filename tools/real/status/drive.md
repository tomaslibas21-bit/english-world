# Driving in the town, the taxi, the traffic

Files: `src/game/real/drive/` (each file says at its top what it does), hooks in `cinematic.ts`, one line and one getter in `Game.ts`.

- `fleet.ts` all of the game's cars (rides, parked ones one can take, taxi, traffic) at their places, drawn by the garage's models; `stance.ts` how they stand on
  this town's ground (kerbs, topes, sand); `chase.ts` the camera; `talk.ts` the taxi's talks as a film; `effects.ts`, `spray.ts`, `trace.ts` smoke, dust, sparks,
  glass, steam, foam, tyre marks; `walkers.ts` the game's passers-by as townspeople; `marks.ts` the game's marks; `exits.ts` the two streets that leave in the west.
- Pictures: `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5351`, then `CAR=park DO="n8 e30 w60 wa40 b20 e40" EVERY=10 node tools/real/drive.mjs OUT` (what else
  it can do is told at its top: `t` drives the taxi to its stop, `NEAR=parked` crashes into a car, `BY=` a camera beside the car, `LOSE=n` loses the graphics context).
  A picture takes 1 to 4 s here; the page and its graphics take some 4.5 GB, so only one at a time on this machine.

Done and looked at (mostly as a phone draws it, `PHONE=1`): getting in from both sides (convertible, hatchback, pickup, ambulance, round old car), driving, bends, reversing,
braking, slide, kerbs and topes, crash into a wall, a parked car and a taxi of the traffic, sand, grass, into the sea and back by the game's fade, getting out, walking off, the car home at
its owners' again, out to the desert road and back into this look, a taxi route driven to its end (the talks, stop bay and result were looked at with a jump to the last stop), context
loss, style off. Traffic: no car jumped, appeared or vanished in view over 420 steps along avenida Juárez.

Numbers (phone picture, avenida Juárez): 466 calls and 704,000 triangles in all, of that 35 calls and 49,000 triangles for cars and people in them.
Tests: rides, taxi, traffic, crash, car, road: 479 pass; the three `road.test.ts` need the sound lists (`public/audio-*/manifest.json`), which are not in this copy.

Open
- Computers' larger models: seen in short drives, the taxi's talks and the first crash pictures only; long drives there broke off, because this machine has too little memory for them.
- Not looked at: the red lane after a wrong turn and the one after driving past; the woman in the taxi; speed on a real phone.
- A startled passer-by close up; two people of the town can come very near the camera when a car stands among them (it looks over them).
- The dogs some of the game's walkers lead are not drawn. The bus's doors do not open. No mirror picture while driving (left out on purpose: it would hide the road).
- When a van drives past right behind while one gets in, the camera comes very close to the car for a second.
