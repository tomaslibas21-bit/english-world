no new light

# Puerto Colibrí · the loudspeaker truck

Round two, `hunt/es-truck` from `origin/realistic-sample` at 44a57e0fd. I used the position and heading of the live game mesh on every step. The 2.1 m offset applies to West and Center. In `ads/truck.ts` Oak runs at z = 40.9 and Main at −11.4.

## Repairs

1. **Learners heard and read an advertisement from an empty street.** `ads/world.ts` adds its mesh to the original scene. The cinematic fleet knew only about rides, the taxi and through traffic. One read-only entry in `Game.ts` and `real/cinematic.ts` now tells the look when the mesh is visible, where it is and whether the driver is calling. I used the active call, including its timed fallback, since a caption can outlast the voice. Only the Spanish game starts TownAds.

   `real/drive/{game,fleet,truck}.ts` put the garage pickup in the fleet on demand. Crowd seats the driver. Stance sets the wheels and springs, and the fleet submits the shadow and the car’s position and speed to the usual engine and tyre channels. It fades in over 0.65 s and out over 0.55 s. In both game runs the view followed the game exactly and the car went away at the end.

   **Coming back outside.** The street skips frames indoors. After ten seconds away, the first return frame could still draw the departed truck at 97% opacity. `drive/truck.ts` now counts time away on the game clock. The same test returns no pose and zero opacity. `truck.ts` checks that case and an uninterrupted visible fade.

2. **Someone in its path could be run through.** The game’s truck follows its fixed course. On Center a standing learner could be 87 cm inside the pickup and a game-led walker could jump 1.63 m in one step. Using only its current heading still left a learner on Main at (−1.92, −12) 81 cm inside as it turned. `cinematic.ts` adds it to the street, camera and automatic walking checks. `feet.ts` and `drive/{index,walkers}.ts` let people step aside early using the nearest segment of the game’s curve. The learner also checks for an obstruction on the pavement side. In `truck_walk.ts`, 2,355 open starting places at five offsets around the lap gave **36 cm or more** to the pickup for both people at 20 and 60 Hz. Largest steps were 16 and 5.3 cm.

3. **The green hatchback on Oak overlapped by 1.173 m.** `drive/fleet.ts` parks just this car up on the kerb. My first spot gave only 19 cm at the map and taxi arrival for Ximena’s house, nudging a standing learner 5 cm. At the final (−42, 43.24) all four tyre centres are on the pavement at y = 0.152, the arrival has 32 cm and no nudge, and the truck clears by **61 cm**. The drawn car rejoins its game position over the first eight metres of pulling away.

4. **All six through vehicles could cross the truck’s body.** On Oak even the parallel colectivo lane was only 1.8 m away. `drive/{passing,fleet}.ts` give the mirrors room, let drivers clear a crossing or brake before a bend, then ease back. Starting with somebody already past the stop line on Main could send them 5.4 m backwards. At (−1.4, −6.5) the first step is now 24 cm forward. With traffic starting every 2 m across the crossing range at 0, 5 and 9.5 m/s, `truck.ts` measured **27 cm minimum** between body boxes at 20 Hz. A separate run screened all 160 start offsets for approaches to the crossings and simulated the next four seconds nearby with traffic at 0, 2, 5 and 9.5 m/s. The same minimum held. In the desktop view a taxi passed alongside on Main.

5. **The pickup needed its own paint, equipment and wear.** `cars/{garage,types}.ts` reuse the car’s paint band and fade uniforms. The pickup has teal below cream, a repaired door, dust, fruit crates, rusty welds, grey horns pointing both ways and a cable through the passenger window. `drive/rack.ts` paints “La Voz del Sol” and “Puerto Colibrí” on the bed boards. The first rear views showed plain brown backs. The same canvas now carries three planks with grain and nail heads. Rays through the rack feet found a 2.46 cm gap over the sloping cab. The adjusted pads seat 8–16 mm into both roofs. Checked the final equipment from front and rear on each garage model.

## Remaining limits

- Fixed rental bicycles at the visitor centre in `town/west.ts` extend into Main. Sweeping the truck box past the built street vertices found a tyre at (−60.10, 0.48, −11.76) about 54 cm inside the lane envelope. The steel stand reaches in about 3 cm. Moving this fixed group needs the west light maps and walking map redone. I kept the requested route and no-new-light boundary. The bikes can be seen behind the truck at step 278.
- The kerb and passing corrections are visual. The game still uses its own boarding, driving and crash positions. The hatchback is easiest to approach from the road side. A vehicle already in the crossing when the round starts can be placed at the edge of the gap as the pickup fades in. This adds no crash rules for a learner deliberately driving into the truck.
- The live pages loaded while work continued. The phone run predates parking and passing, and both predate the final rack and pedestrian tweaks. I checked the later changes separately, including the indoor interruption. The game runs were muted. I verified the mixer and call state. The recordings were unavailable.

## Checks and things already sound

- In the Spanish development game I triggered `window.__ads.truckNow()` and stepped one round on each screen. Inspected 13 phone and 8 computer views at full size and in crops, from the pavement, ahead and behind. At 20 Hz both runs had 950 live poses, zero x/z or heading error, 943 with driver. The horns moved during the call, up to 0.014 rad, and returned to rest. At steps 944, 955 and 967 the truck was solid, fading and gone.
- The game’s curve measures 246.97 m in 47.50 s. Both garage models rolled 246.735 m between first and last visible samples, leaned up to 0.054 rad, had no wheel lift and submitted shadows on 943 steps in a close numerical run. I corrected the browser check to read both rear tyre rotations. Multiplying speed by a fixed interval overcounts when changing camera positions. Tree sizes from `green/trunks.ts` and the lamp posts clear by at least 1.122 m. No trees moved.
- `sound/hearing.ts` already includes the live pickup in the moving list. With a stand-in mixer desk on each tier, `sound/town.ts` assigned engine and tyre loops at the pickup’s coordinates at 5.2 m/s and released both after removal.
- Fittings cost 1,652 / 2,472 triangles. The near pickup including them measured 21,205 / 53,931. No shader additions or external files. Comparing the changed game sources with the base gave about 8,806 more minified bytes, 4,027 gzipped. The largest desktop perspective view was 1,249,500 triangles. The separate orthographic map peaked at 2,444,083. The original phone counter mixed these passes and peaked at 1,308,449. I separated them in the script. The extra phone run was still loading when I stopped it for handover, so the 515,000 phone view limit remains unverified.
- Both numerical tests and the full type check passed. Run from the worktree with the Spanish development game on port 5311 for the last two commands. The browser check steps the game and fleet between saved views, skipping the rest of the town drawing on those steps.

```sh
VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck.ts
VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/truck_walk.ts
bash tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio
CHROME=/usr/bin/chromium GAME=http://127.0.0.1:5311/ PHONE=1 node tools/real/truck.mjs OUT_PHONE
CHROME=/usr/bin/chromium GAME=http://127.0.0.1:5311/ node tools/real/truck.mjs OUT_PC
```
