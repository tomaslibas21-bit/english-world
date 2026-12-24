# Town, third round G: the ground

Taken 24 Dec 16:50. The whole town, not one street.

- **What lies in the streets** (`town/streets.ts`, new): gutters of concrete along every kerb, drains with their mouth in the kerb, iron covers with words (agua, drenaje, luz ...), lids in the pavements, a band of stone where
  brick meets asphalt, trenches that were filled again, a stone ring round the palms, a slab before each door, bays for parked cars, ALTO before crossings, yellow bumpy tiles, puddles. All flat, one material
  (`MORE.street`), one mesh for each 40 m square, light from the light over the ground: **new things need no new light**. One more: `plate(KIND, x, z, w, d, { rot, y, seed, n, k, tint })`.
- `ground.ts`: 27 corners at the crossings come down to the road (`RAMPS`; `groundY` knows them; nine stay as they were, `STAY`: a post stands there), wedges at the kerb where cars go up (pumps, car hire's yard), iron posts
  where three streets end at the sea, the pumps' ground is poured concrete, the brick wedge at the corners is gone, `kerbLines()` gives every kerb as a line.
- `wear.ts`: tyres' ways and oil at each pump, dirt round the foot of every lamp. `litter.ts`: leaves and paper in the gutters and in the corners of the houses.
- `materials.ts`, `surfaces.ts`: asphalt with stones half as large as before; paving stones closer to each other in tone; stones' relief goes far away, so the brick road is calm; kerbs dirty at their foot, bright and chipped at
  their edge; smooth ways on asphalt no longer shine as white stripes at the crossings.
- Pictures: `tools/real/ground_shots.mjs OUT [names] [--phone] [--light=0]` (16 places). `check_places.mjs` opens its own browser now.
- Checked: `walkmap`, `walk_town`, `check_hang`, `check_places`, type check.
Numbers: about 1,500 triangles more in a picture, nothing to download, one more shader.

Open
- On phones the town weighs 645,000 to 700,000 triangles in a picture now (`weigh.mjs`, 24 Dec 17:45), more than the 515,000 agreed; of this only some 1,500 are the ground's. Largest: shade of palms, steel, wood, gloss.
