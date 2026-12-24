# West of the town: the cenote, the ruins, the way there (and the grotto: grotto.md)

`src/game/real/west/`: `plan.ts` where everything is and how high the ground lies · `ground.ts` · `green.ts` what grows, the grass ·
`cenote.ts`, `ruins.ts` · `surfaces.ts` · `west.ts` puts it together. A page of its own: `real-west.html` (`?walk`, `&tier=phone`, `&light=0`);
pictures: `tools/real/west.mjs`; the light: `tools/real/west-export.mjs` (its head says how to go on).

Done
- The meadow, the white path, the low jungle round the cenote and the ruins, grass.

- The hook in the game: `west/hook.ts` (`Out`; `cinematic.ts` holds it as `outing`; in the browser `__west`): fetched from x < -20 on (or at once
  when one is put down there or is in the grotto), made in steps, put into the stage's group, the far country's floor cut out under it
  (`FAR_CUT`), the far shade drawn once more. Out there: feet on the treads (`treads` in plan.ts), the camera asks `west.view` too, people take
  `west.field`'s light, the eyes `west.bright`, the castillo's summit camera (the game's own `RuinsSummitView`). Dark until it is there if
  somebody is put down out there before; the game's own look if it can't be made.
- In the game: `tools/real/west-game.mjs` (its head).

- **The ruins** (`ruins.ts` puts them together; everything is code, only the light is a picture): `stone.ts` lays walls, floors, steps, columns stone by stone (`laid`, `wall`,
  `paving`, `lump`): each has its own size, tone and tilt, worn edges, deep joints; `top` breaks a wall off along its courses. Its materials: `w-stone` (laid), `w-block` (loose), `w-carved`,
  `w-rock` (the point: hollows and crests, wet and green where the sea reaches it); moss in the shade and the joints, black streaks, lichen, flaked red and blue plaster are worked out where
  they stand. `carving.ts`: what is carved (a hummingbird at its flower, a lord with a bar, waves that become stairs, signs that mean nothing): all invented. `castillo.ts`: tiers, stairs
  (24 treads whose middles follow the game's slope), balustrades, temple with an altar inside and a little window to the sea, frieze, roof crest, shrine. `site.ts`: walls as high as the game's
  (its own random numbers: one can stand on them), corbelled gateway, platform, stela, table with the visitors' book, easel, bench, a fig whose roots run down the west wall. `point.ts`: the
  rock, its tide pools, the foam. `iguana.ts`: the town's own iguana (life/), five of them, Pepe on his stone where the game looks for him. `people.ts`: Don Efraín, Citlali, Doña Rosario and
  Inés as townspeople in their own colours (`nacho`, `itzel`, `rosa`, `surf` with `wear`), visitors with a camera and a map. `lie.ts`: how high something lies.
- **The town's end** (`ends.ts`, `where.ts`): avenida Juárez ends at the mirador and four stone posts, the white path's stone lies over the last asphalt. One goes round both
  (`feet.parked`, `feet.people`). Cars bend off before it (drive/exits.ts); nothing grows on those roads (`plant` in green.ts).

Numbers
- The ruins: 344,000 triangles in all, nothing thinner on phones; in view on phones 320,000 to 365,000 with jungle and grass, without the sun's own picture (which comes every 7 m).
- Made in about 70 steps; on this machine none over 0.2 s except painting its two stone surfaces (the graphics card's part).

How to bake the ruins again (after any change of a piece's size or number): west-export.mjs's head; 2048 with 24 samples takes about 15 minutes.

Open
- The cenote itself, its light; the light over the ground (`west-field.webp`).
