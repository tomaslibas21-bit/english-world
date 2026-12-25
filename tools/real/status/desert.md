# The desert road (the game's drive, `src/game/road/`)

`src/game/real/desert/`: drawn instead of the old scene when the "Cinematic" style is on. Rules, speeds, words and camera stay the game's.
Own page: `real-desert.html`. Pictures: `tools/real/desert.mjs`; picture after picture, for flicker and films: `tools/real/desert-motion.mjs`; a
script that plays it in the game: `tools/real/desert-game.mjs` (the head of each says how).

Done
- Sky and light by the time of the run (late afternoon to the sun on the hills), clouds, haze, hot air over the road, sun rays, film look.
- The road (cracks, patches, tar, worn paint, blown sand), the land, dry streams, a canyon in two parts, mesas, mountains, 15 kinds of plants.
- Gates: steel gantry, ranch gate, painted arch, neon; right, wrong, arrows, boosts, cones, ramps, checkpoint, finish, the ghost, confetti, dust.
- Poles and wires, fences, signs, rails, culverts, a motel, taco stand, wind pump, chapel, wreck, house, cart, birds, rolling bushes.
- In the game: words and phrases, right and wrong, finish, a second run, back to town, a lost graphics context, computer and phone size.
  After the drive the desert is kept 15 s for another run, then nothing of it is left in memory.

Hook in the game: `RoadView.film` in `road/view.ts` (constructor, `render`, `dispose`), one word in `mode.ts` (the loading card waits for it).

Open
- **The real car.** `desert/car.ts` uses the town's car until there is a garage. The line to change is `carFor`:
  `export const carFor = (tier: Tier) => loadGarage(tier, …);` then put `airy()` (sky.ts) on its materials for the haze.
- **The people in it.** `Desert.car` is a `RealCar`: seat them after `car.go(…)` in `Desert.step`. Only useful with the real car's seats.
- Not measured on a real phone or graphics chip (only drawn by software here). If a phone is slow: `sorts(tier)` in `plants.ts` first.
- Driving over a ramp, a boost or a cone, and the ghost, were only looked at on the own page, not played in the game.
- All mesas are drawn even behind the camera; birds are very small; plants near the road do not give way to the car.

Rounds, 24 Dec, 21:44: the driver's hair threw black dots over the picture (root of a colour below zero, hero-hair.ts); the canyon's rock has
thick and thin beds and joints that come and go (surfaces.ts `dRock`), fallen blocks and grass at its foot; fewer mended places in the road.
On computers the driver is the phone's figure (one sees him through the rear window) and stones throw a rough shape's shade: 1,950,000 -> 780,000 triangles.

Numbers
- Triangles with all shadows: 570,000 to 780,000 on computers (175 to 220 drawings), 320,000 to 420,000 on phones (140 to 190).
- Download: 770 KB on computers, 265 KB on phones, only when the drive starts in this style.

Round, 25 Dec, 3:58 to 4:03. **For Tomas:** the road in the shade is dark grey now instead of navy blue, and in the canyon the red walls throw a little warm light on it.
`land.ts`, `bounced` (road and land; `WALLS`: how far the car is into the canyon). Colours only. Looked at on the own page, both tiers, three places; not in the game. Open: looking back (never in the game) the plain ends in a white band.
