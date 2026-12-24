# Trees, bushes and flowers

Done
- Everything that grows is made anew in `src/game/real/green/` (what stands where is still `plants.ts`):
  `leaves.ts` 32 twigs, blossoms and big leaves, modelled leaf by leaf and photographed once at the start (colour and relief);
  `trees.ts` trees that grow towards points of light, so every one has its own branches: flamboyán, almendro, laurel, guayacán,
  mango, ceiba, sea grape, frangipani, coconut palms with fruit and dry fronds; `shrubs.ts` hibiscus, ixora, croton, lantana,
  heliconia, plantain, monstera, ferns, agave, aloe, snake plant, grasses, sprays of bougainvillea and geraniums;
  `grass.ts` lawns with blades round the camera, mulch in the beds, kerbs round beds in the paving.
- Nothing appears or vanishes: near = leaves, farther = fewer and bigger twigs, then to the end of the view a picture of the plant
  from its nearest side (`pictures.ts`), lit where it stands. The change takes half a second through a fine pattern (`herd.ts`).
  Small parts of buildings go out point by point (`materials.ts` FINE: 46 to 62 m, phones 23 to 33), petals and leaves on the ground too.
- Trees have light of their own (the light over the ground near it, the sky above, the sun with its shade): nobody has to bake for a tree.
- Beds, groups and grass ask the ground itself where the lawn is (`findLawns`), so nothing grows in a path or a wall.

For others
- A place of your own: `grow("mango", 1)`, `leaves(...)`, `wood(...)`, `bush(BUSHES.ixora, ...)`, `clump("fern", ...)`, then
  `new Plants(light, sheet, barks).kind(name, { lods, reach, places, picture })` and `photograph(...)`: see `plants.ts`. The first
  shapes (`GROW`, `leafMaterial`, `foliage.ts`) still work.

- Running through bushes (the owner's wish of 24 Dec 9:35): twigs, leaves and blades within an arm's reach bend aside and down, swing back,
  a few leaves and petals fall, a soft rustle (`green/brush.ts`; `Sounds.rustle`). Beside the wood of a big shrub one is drawn up to
  33 cm to the side (`aside`), the game's own place stays as it is.
- The town's light was worked out again without the trees (24 Dec, 10:30). Road markings take the light over the ground: they had none of
  their own in the maps and came out in odd colours.

Numbers (all places of `sample/page.ts`, a still picture, before -> after, thousand triangles)
- phone 157-612 -> 226-614, computer 174-797 -> 335-858; drawings about as many as before. Nothing more to download.
- graphics memory: leaves 90 MB (phone 22), pictures of plants about 65 MB (phone 40), barks 32 MB (phone 8).

Open
- `denoiser`: `oidn` looks for `libtbb.so.12`; link its `libtbb.so.12.5` under that name and put that folder on `LD_LIBRARY_PATH` too.
