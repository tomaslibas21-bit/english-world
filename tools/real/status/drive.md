# Driving in the town, the taxi, the traffic

Files: `src/game/real/drive/` (each file says at its top what it does), hooks in `cinematic.ts`, one line and one getter in `Game.ts`.

- `fleet.ts` all of the game's cars (rides, parked ones one can take, taxi, traffic) at their places, drawn by the garage's models; `stance.ts` how they stand on
  this town's ground (kerbs, topes, sand); `chase.ts` the camera; `talk.ts` the taxi's talks as a film; `effects.ts`, `spray.ts`, `trace.ts` smoke, dust, sparks,
  glass, steam, foam, tyre marks; `walkers.ts` the game's passers-by as townspeople; `marks.ts` the game's marks; `exits.ts` the two streets that leave in the west.
- Pictures: `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5351`, then `CAR=park DO="n8 e30 w60 wa40 b20 e40" EVERY=10 node tools/real/drive.mjs OUT` (what else
  it can do is told at its top: `t` drives the taxi to its stop, `NEAR=parked` crashes into a car, `BY=` a camera beside the car, `LOSE=n` loses the graphics context).
  A picture takes 1 to 4 s here; the page and its graphics take some 4.5 GB, so only one at a time on this machine.
