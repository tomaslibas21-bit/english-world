# Town, third round D: distance, sky, sea (24 Dec)

- **The town's southern edge** (`town/edge.ts`, new, in `K.south`): across calle Uxmal there was an empty meadow with three painted walls. Now a garage (El Tuercas), a nursery for plants, a
  builder's yard, two halls behind the painted walls, a court for basketball and football. 32,000 triangles. One can walk into all of it (`ways.json` is new).
- **The lighthouse** (`town/faro.ts`, new; it was in `buildings.ts`): 22 blocks of limestone, wet and green at the foot, instead of a smooth mound; door, windows, gallery on brackets, lens,
  landing with steps and ladder. The sea breaks white round the blocks (`water.ts`, `ROCKS` come from `BLOCKS`).
- **The town's letters** (`thick`, `footWorn` in `faro.ts`): edges cut off by 16 mm that catch the light, chips and scratches at the foot.
- **Haze** (`light.ts` `hazeOf`, one formula for the town, the country beyond and the pelicans): 4 % at 50 m, 13 % at 120, 40 % at 300, never more than 64. The review asked for 30 % at 120 m;
  tried, and from a roof the whole town looked like fog. The fog's colour is a little less blue (`stage.ts`).
- **Sea**: the waves' slope grows weaker with distance (`water.ts`): less white noise far out, one sees the turquoise and the blue.
- **Pelicans** (`shore.ts`): seven in a line, low over the water along the beach, a few beats and a long glide. One drawing.
- Not changed, because it was there already: three rows of hills, hotels, sails, the ferry, clouds whose shade wanders over roofs and streets.

Checked: `walkmap.ts --check`, `walk_town.ts` (44 stairs, 300 places, 379 runs at walls: nobody gets stuck), types. Not checked on a real phone.

Open: the ferry is a plain shape from close by; a car on the garage's ramp would help (`PARKED` belongs to the game's own cars).
