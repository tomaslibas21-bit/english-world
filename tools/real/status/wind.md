# Wind, flags, the sea from the air, pigeons (24 Dec; review 15 H)

**One wind** (`src/game/real/wind.ts`): gusts that travel over the town at 7 m/s, from the sea inland; a gust comes quickly and goes slowly, then a lull. The same sum on the graphics card (`GUST_GLSL`,
`gustAt(where, when)`) and on the page (`gust`, `windAt`). Its clock is the town's (`WIND_TIME`, set by `stage.ts`). Whatever moves in the air asks here: palms and trees near and far, washing, awnings,
stall roofs, flags, kite, paper, bulbs, smoke, her hair (only outdoors: indoors the clock stands and the hair does as before), the dark patches on the sea, and what one hears of the wind.

- **Paper over the square** (`town/papel.ts`, was in `water.ts`): the strings swing, each sheet hangs in a lull, stands out in a gust, flutters at its own pace.
- **Bulbs** over El Muelle's terraces and the juice trailer swing with their cables (`life/air-ropes.ts`, `STRINGS` in `parts.ts`; the still ones are `gone`, so no new light is needed).
- **Awnings and parasols**: the cloth itself billows, not only the edge; each has a beat of its own (`beatOf`); edges that hang round something all go to the lee (`leeOf`), so they stay together at the ribs.
- **Smoke** is carried by what blew while it was on its way, so a gust runs through the plume; it spreads and drifts.
- **The sea** (`town/water.ts`): the waves run TO the beach (they ran away from it, and slowly). Two seas that cross (swell 14 and 8 m, wind waves 6 to 2.4 m), in groups; dark gust patches, long streaks,
  a few white caps (computers); waves break here and there with a narrow roller, the foam behind it stays, tears and fades; the froth at the edge comes and goes. What gets too fine for the picture makes the water
  duller instead of leaving white specks far out. The same waves in numbers: `seaY` in `standing.ts`, `drive/index.ts`, `wheel-boat.ts`, `swellAt` in `surf/water.ts`: change all of them together.
- **Black dots on the horizon** (an old note of the small life's): points of the sea without a colour, spread to a cross by the lens. Gone, at both ends (`water.ts`, `stage.ts` `good`): 30 pictures, none left.
- **Pigeons**: 24 instead of 16 (phones 12 instead of 9), they notice a runner from 4 m; the nearest goes first; they trot aside for people who walk through them; they climb steeper, over the stalls.

How to look: `REAL_PORT=5211 node tools/real/wind.mjs OUT '{"name":"a","cam":[13,2.5,-19],"look":[30,3,-36],"n":6,"every":0.7}'` (rows of pictures over time from a still place; says how much moved).

Numbers: phone, square 483,000 triangles without people on the sample page (tall picture); all the cloth that moves in the whole town 67,000 (before 35,000), bulbs at most 5,000 near by. Nothing new to download. The sea reads 4 pictures more a point on
computers, 2 on phones; not measured on a real phone.
Checked in the game at a phone's size: square (picture), beach (no errors, 284,000 triangles; no picture, this machine was too slow).

Open
- Paper, bulbs and cloth throw the shade of the cloth at rest.
- The finer sea near the beach (`surf/water.ts`) has the new direction and pace but no gust patches yet: `gustAt` is there for it.
- Ropes between El Muelle's posts are still (thick and short: they'd move 2 cm). Overhead cables too.
- Clothes of the townspeople don't know the wind.
