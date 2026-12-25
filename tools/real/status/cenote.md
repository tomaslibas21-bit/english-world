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
  (`feet.parked`, `feet.people`). What one can jump onto (the platform, the kerb) says `where.ts` (`LEAPS`). Avenida del Puerto passes close by the ruins' south wall:
  Don Rigo stops at its kerb there, the desert road's sign stands before the wall (drive/exits.ts `STOPS`, lift.ts). Cars bend off before it (drive/exits.ts); nothing grows on those roads (`plant` in green.ts).

Numbers
- The ruins: 344,000 triangles in all, nothing thinner on phones; in view on phones 320,000 to 365,000 with jungle and grass, without the sun's own picture (which comes every 7 m).
- Made in about 70 steps; on this machine none over 0.2 s except painting its two stone surfaces (the graphics card's part).

- Downloads: the ruins' light 240 KB (phones 63 KB); everything else of them is code; the iguanas' shapes are the town's (life.bin).
- In the game on the phone tier: 15 to 20 s to come in on this machine, no hitch over 0.5 s that is not the painting of surfaces.

**`west-ruins.webp` belongs to exactly the ruins' shapes: only bake it again when they have changed, all other places can be baked without it.**

How to bake the ruins again (after any change of a piece's size or number): west-export.mjs's head; 2048 with 24 samples takes about 15 minutes.

- **The cenote outdoors** (24 Dec): its stone from one formula (cliff, cave mouth, El Salto, La Grieta, El Ojo, rim, the two ways down, the bed), the water,
  the deck, ticket hut and sign, glyph stones, the trail's stones, vines and ferns on the stone, tubes, buoys, fish, swallows, dragonflies, drips, beams, fireflies.
  - Stone: `tools/real/cenote/rock.c` (formula), `cen.py` (what lies and hangs), `python3 tools/real/cenote/shape.py .045 200000` makes `west-rock.bin` and
    `west-rock-s.bin` (phones: fewer faces between the same points). It has a light map of its own (part `rock`), so changing hut or deck never spoils it.
  - `rock.ts` its material (three sides; streaks, moss, wet line, algae) · `karst.ts` surfaces · `pool.ts` water · `alive.ts` what moves · `wild.ts` what grows ·
    `hut.ts` what people built · `swim.ts` the swimmer. All in `src/game/real/west/`.
  - Water: every point under it is moved in the vertex shader to where the bent ray comes from, its colour goes with the way through the water (`under()`, for any
    material: call it for whatever is put into this pool). The sheet on top only mirrors: one picture taken from the pool's middle (six sides, one a frame, from
    55 m and once more from 15 m), looked up where the mirrored ray meets rock or trees. No mirror pass: not worth it here.
  - The stone's material uses all 16 pictures a shader may have (`units.mjs`): put nothing more into it.
  - Decided: the cliff is lower in the south-west (3.8 m) and the southern ceiba smaller, so that the sun comes onto the north-east half of the water.
  - Numbers: download phones 0.82 MB, computers 1.72 MB (stone and light). Stone 84,000 / 198,000 triangles; in view on phones 250,000 to 310,000 (up to 610,000 in
    the one picture in which the sun's shade is drawn anew), computers 1.3 to 2.2 million with that shade. The ruins are left out while one stands low within 17 m of the pool.

- **Seen in the game** (24 Dec 22:15, phone size, `NOGROTTO=1` with `west-game.mjs`: this machine has no room for the grotto's shaders beside the cenote's): the path, the people at the
  hut, the deck, down the steps into the water, the change into swimwear, swimming to the cave. What the graphics card holds there (`weigh.mjs`): 405 to 425 MB of pictures and 160 to 175 MB of
  shapes, about as much as in town. A phone fetches the grotto only within 24 m of the water, and the hotel's pool not from out here.
- **Round by the photograph** (25 Dec, 23:05 to 0:25; camera of the photograph: pos -129.3,1.5,1.0 at -138.4,0.5,-5.8, 58 degrees): `karst.ts` paints the stone eaten into holes of four sizes
  (2048 on computers, 1024 on phones) and moss of short shoots; `rock.ts`: holes dark, large tone without relief (its relief looked like putty), the picture's side chosen from the face itself, too (no threads in the
  creases), wet only in hollows on flat stone, hard spots of sun on the south-east way down (`da`, worked out, no tree needed; under water they are nets). `pool.ts` `nets`: small meshes in shallow water, wide ones deep down.
  `wild.ts` `hang`: roots of every thickness that drift, cross, branch and sag; the curtain is twice as thick. `rock.c`: the way down is one worn sheet instead of slabs. `green.ts`: ceiba with half the leaf size, an almond tree
  south of the pool. Phones 383,000 (from El Salto 463,000) triangles without the sun's own picture.
- **The ruins, round 4** (25 Dec, 1:11 to 1:55, against photographs of overgrown Maya ruins in one's mind; no target picture): `creep.ts`: creepers flat on the walls (`creep0` to `creep2`, plants like all others, so no light and no
  walls to change) and the cenote's vines from the ledges; shrubs and a young fig on the terraces (`ruins.ts`). `stone.ts` WEATHER: `skin`, the grey-black skin of old limestone in whole stretches, earth in the joints of what one walks on.
  `surfaces.ts` `hewn`: holes of every size in nests (they were round dots). `ground.ts`: the grass picture a second time, finer (its blades looked like worms), straw, earth, fallen leaves at the walls (`yardLeaves`), taller grass wherever nobody walks (`foot`).
  `green.ts`: no two blades as high; trees' twigs smaller and twice as many. The stela's end is one worn block, rubble at the walls' feet, the kerb's stones uneven (shapes: new light). In view: phones 410,000 triangles, computers 0.92 to 1.0 million, without the sun's own picture.
- A film: `west-film.mjs` (scenes in a list, stepped by a clock).

Open
- **Phones, counted anew** (25 Dec, 4:30; the picture itself, without what is drawn only now and then): path 240,000, deck 360,000, from El Salto 468,000. The numbers `west.mjs` prints are higher: it draws all six sides of the pool's mirror and the sun's
  shade into every picture.
- **The ruins' walls** (25 Dec, 3:20 to 3:40): where a stone of a broken wall still stands beside one that is gone, the skin was stretched between the two like a torn sail and one looked into the stone. `laid` (`stone.ts`) cuts it there (`cut`) and gives
  the stone an end; the cap over a course ends with its stones. New light for the ruins (9 minutes on two free cores). The lawn has tufts where no blades stand (`ground.ts`).
- **The ruins, round 6** (25 Dec, 4:45 to 5:05, beside `cenote.jpg` and `town-church.jpg`): the point's rock and the loose blocks have the cenote's stone (`kaan`, a second time a third as large near by; `karst` is no longer painted), moss on walls, ledges, slabs and rock is the
  cenote's own cushions (`uMossC` in `stone.ts`), palms are deep green instead of yellow (`deep` in `green.ts`), ferns instead of round flower bushes on the rock, computers' trees have more and smaller leaves. No shapes, no new light. Phones at the gate 283,000 triangles.
- **El Salto, the jump and the dive** (25 Dec, 2:35): the game with town and west together does not fit into this machine (three tries, the graphics context is lost before the look is ready). Tested in two halves instead: the game's
  own rules without the look (`LOOK=plain` with `west-game.mjs`, positions in the log), and our stone along exactly that way (`cen.field`). Up the stair, off the ledge at x -142, down to -2.9 m, up, swimming at -1.16, out over the deck's steps:
  nowhere stuck, never in the stone. **Found: a crack 40 cm wide and up to 2.4 m deep across the way between stair and ledge** (x -143.95 to -143.55), one walked over it on air. Repaired in `rock.c` (`br`), new
  shape and light shared at 3:20. How the swimmer's body looks while it dives has still not been seen in the game.
- Not tried on a real phone or with a real graphics card. In the game not seen: Pepe's line, the way down into the grotto through the cave's mouth right after the cenote has come in.
- The drips' curtain over the cave is a little even.
