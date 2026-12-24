# Rooms, third round 3: hairdresser, Hilos, Tienda El Faro; clinic and pharmacy (24 Dec, from 18:45)

## Estética Tijeras (`salon.ts`; new: `coiffeur.ts`, `mirrors.ts`)
- From the door one now sees hair being cut, 3 m away: a double stand of 1.8 m in the middle of the floor (mirror, bulbs, marble shelf and drawers on both sides, its cable down a chrome pole, towels and magazines on the end towards
  the door), a client in the chair, the stylist behind her. Paty, the chairs, the basin, the nail table, the counter and the sofa stand where the game has them. The low green shelf went to the wall under the waves of hair.
- **The mirrors mirror** the room and everybody in it, the learner too (`mirrors.ts`; computers only, phones keep the picture of the room all shiny things have). Any room can have it: `mirrors(R)` at the start of its `build`, `glassIn(k, "name", …)` instead of
  `k.poly("mirror", …)`; mirrors in one plane share a name. Cost: the room as phones have it once more, with whoever is seen in the mirror (from 3.4 m on in their far shape), at half size; every frame only when the mirror fills a quarter of the picture, else every 2nd, 3rd or 8th.
- Only here: the floor of two colours, cream tiles up to 2.56 m, rose paint up to 1.94 m with a line by hand, a lamp of enamel cones; the ceiling is pressed tin (rust and a ring of water over the split, a few sheets loose), which the pharmacy has now as well, with another pattern. Floor tiles 15 % less contrast, five of them changed or cracked. One board of
  words fewer, the letters a quarter smaller. Hair under three chairs, a cape and a towel thrown over two, this morning's cartons, a coat stand, brown runs under the split.
- 192,000 triangles on computers, 106,000 on phones, without people. For others: `tinCeiling`, `doubleStand`, `coneLamp`, `watered` (a wall's drawing with water stains), `thrown` (cloth over a chair's back), `otherTile`.

**Rounds by the photograph** (24 Dec, 21:15 to 22:30, `targets/room-salon.jpg`). (Another chat did the same room at the same time and came nearer to the photograph: its room is the one in the tree. From this one only the prints on the packs and the cheaper mirrors were kept.) From the door 5.8 before, 8.0 now (three rounds).
- White painted walls over a foot of hand-glazed mint tiles (own material `menta`), the pressed tin of the ceiling painted white: a relief now (`prensada`), in one piece, so its light has no more patches; the painted hair on white with the brush's strokes (`muralOn`), letters painted on the wall, not lit.
- Floor darker and dustier, `polish: 0.5`; `deep: -0.3`, `day: 12`; its line in `exposure.json` (1.3) and `white.json` (0) is set by the photograph: `expose.mjs` would make it too dark again.
- `dapple(R, side, holes, n, seed)` (`coiffeur.ts`): leaves nobody sees outside a window (material `hood`), so the sun lies on the floor in patches, as under a street tree. For any room with a line in `sun.json`.
- `ware`, `wares`: 12 things of their own shape and printed label (pump, jar, tube, spray, dropper); `rolled` towels, `blackCart`; red leather with grain and piping (`piel`); the double stand in mint and oak, its pole from the ceiling gone (a brass socket in the floor); the counter of oak rods.
- The mirrors draw the room in squares of 3 m now, so only what is in them, and new every 2nd to 10th picture (`mirrors.ts`, Hilos gains as well).
- 238,000 triangles on computers, 112,000 on phones; with everybody from the door 645,000 (1,342,000 in the one frame after a jump, when both mirrors are new) and 284,000: seven townspeople and Paty are more than half of it.
- Views of the street from its windows taken again (new sky). Largest difference left: the people (plain cloth, hands beside the hair they cut).

## Boutique Hilos (`threads.ts`; new: `garments.ts`, `hilos.ts`)
- 13 more cuts (`garments.ts`): shirt with rolled sleeves, tunic, shift, wrap dress, kimono, quexquémitl, wide trousers over the bar, pleated skirt, dungarees, strappy top, waistcoat, denim jacket, jumper. Each has folds of its own, one shoulder lower, a hem that
  isn't level, on wood, wire or padded hangers. With the six of `clothes.ts` that is 19. Hangers 3 to 9 cm apart, 12 % of each rail empty, one piece at the gap turned to the door.
- Only here: a ceiling of round poles under lime on two hewn beams, slabs of shell stone (`losa`), añil blue above 3 m. Lamps a fifth to a quarter smaller and higher, one fewer; short tracks before the rails, the light on the cloth.
- The game keeps the front table's place shut from x = -0.3 to 2.3: so it is 1.8 m instead of 2.5 m now and stands to the right; on the left of that place only a low basket with rolled shawls, over which one sees counter and Valeria. A shirt lies unfolded over its edge.
  The tall mirror mirrors. The side of the fitting rooms had a hole above: closed.
- 214,000 triangles on computers, 118,000 on phones, without people. For others: `poleCeiling`, `filled` (hangers along a rail), `spilled`, `rolled`.

### Round by the photograph, 24 Dec 21:15 to 23:15 (Hilos: 6.4 → 8.0 against `room-threads.jpg`)
- First look, largest first: pale stone floor where the photograph has red waxed clay; blue above 3 m where it is white; limed poles where the wood is brown; pastel clothes; grey blotches on the walls; shirts on the front table with a bow for a collar; prices too small to read; straw and wood too yellow.
- **Floor**: clay tiles, waxed (`pulido.ts`, `polished("encerado", …)`): each tile mirrors a little differently, the windows and walls lie in it, and the rails, tables, shelf and counter hang in it as blurred shades (a few lines in the shader, no triangles, on phones too). The slabs of shell stone and the añil band are gone: they were the two things only this room had; now it has the wall of threads, the bare poles and this floor.
- Walls white lime up to the ceiling, soft lamps along them (large, weak: they are what took the blotches away); poles bare brown wood, farther apart; oak browner. The dyed lamps are stronger in colour.
- `bordados.ts`: four guayaberas on the front table with standing collars, pleats, buttons and needlework stitch by stitch, piles of woven shawls with fringes, the rug's fringe, the price board painted on old boards (same prices as before). Rails: white, linen, olive and blue for men; embroidered white, dark green and rust for women.
- 223,000 triangles on computers, 119,000 on phones, without people. From the door with everybody and all shades 964,000 (before 1,044,000) and 281,000 on phones: still over the brief; most of it is people and the tall mirror.
- Largest difference left: the clothes on the rails hang a little stiff and grey in their folds, and the garden behind the left window is a brown blur (its picture, `threads-back.webp`, is from 12:50).

## Tienda El Faro (`tienda.ts`; new: `abarrotes.ts`)
- 30 more shapes of goods (`GOODS`: jars, squeeze bottles, milk, juice, tubes, cup soup, tuna, sardines, oil, sacks, bread, tortillas, eggs, biscuits, chocolate, honey, limes, hot sauce, six-packs, canisters, sprays, paper rolls, soap, sponges, candles, dog food,
  batteries, chargers, matches). `shelfOf` stands them in groups: ±7 % in size, ±8 % in tone, turned a little, 10 to 18 % sold; two tins have fallen over.
- Both shelves 23 cm further right, 46 cm shorter on the side towards the till and 12 cm lower; the front one has no board of words any more but big things and two small cards on top. The lighthouse stands free from the door, with a light of its own. On the game's place left
  of them: a wire basket of bargains and a carton that is being unpacked.
- A worn mat of 1.6 by 1 m, a strip of floor that was opened, oil by the oil cans, glaze gone from the counter's edge and the lower wall, brown runs under the split, "¡Buen viaje!" a third smaller. Only here: the sheet-metal roof on open joists, the tube lamps.
- 197,000 triangles on computers, 115,000 on phones, without people. For others: `wornMat`, `patch`, `drips`, `bargains`, `rolledOver`.

### Round by the photograph, 24 Dec 21:15 to 23:15 (Tienda: 6.1 → 8.1 against `room-gas-station.jpg`)
- First look, largest first: a pale, even floor that mirrors nothing; shelves of cardboard boxes where the photograph has crisps, nuts and jars; a white board with giant paper rolls right before the camera; grey clouds over the fridges; a flat lighthouse; brown-red tiles; pale fridges; washed-out letters.
- **Floor**: old polished cement (`pulido.ts`, `polished("cemento", …)`): warm clouds, the trowel's arcs, scratches; the counter, shelves, racks and cartons hang in it as blurred shades. For any room; its head says how.
- `botanas.ts`: 12 bags of crisps, 6 of nuts, 6 papers of coffee and cocoa, 8 jars, 6 cartons of bars, sweets tied in clear bags, each with a print of its own on the room's sheet (half of it still free); bags are real pillows with dents. Dark fridges with coloured bottles (`nevera`), frosted lids on the ice.
- `faro.ts`: the painted wall anew: swell in five bands with foam, a rock with planes, the tower round and with its gallery, a hairline crack. Counter and lower wall in small salmon tiles; signs in a clearer yellow with darker letters.
- Soft lamps along the plain walls, before the counter and before the shelves: walls even and white. Its line in `exposure.json` is 0.45, set by the photograph.
- 220,000 triangles on computers, 123,000 on phones, without people. From the door with everybody and all shades 721,000 (before 673,000) and 277,000 on phones: over the brief.
- Largest difference left: the ceiling's sheets are striped harder than in the photograph, and the jars and cartons on the low shelf before the camera are busier than its plain red board.

For everybody: `envMapIntensity` (`env` in `materials.ts`) does nothing in rooms (`WebGLRenderer.js` 2738: it takes `scene.environmentIntensity`): I changed it for the floors from 1.55 to 3.3 and the picture stayed the same to the point. `polished` therefore has its own `shine`.
Light of both rooms: 1024, 48 samples, made after the last change of shapes; a few colours were changed after it.

Ways from the door (measured as the widest circle that gets through): to everybody one talks to 1.55 m. The light in the tree for these three is a quick one (1024, 24 samples).

## Clinic (review 14: 5.1)

The house of the seventies one sees now, with what the nineties put into it. New in `rooms/clinic-things.ts` (only the clinic's, but anybody may call it):
- **Only here**: a wall of glass bricks, bent back at its end, before the washbasin (`glassBricks`); a dome of daylight over the plants (`domeCeiling`); a lower ceiling of mineral tiles over the place for examining, two tiles that got wet, two new ones, one lifted (`mineral`); three painted stripes along the
  wall and over the second door (`stripes`); round lamps of milk glass (`milk`) instead of the long ones; speckled vinyl where she examines, terrazzo where one waits.
- The place for examining begins 1.35 m nearer to the door. Its curtain is two thirds closed (`wardCurtain`: net on top), the couch stands with its foot to the room (its box in the plan stays, 0.9 m more in `R.solids`). New: trolley for dressings with an open drawer, three sizes of gloves, instruments for ears and eyes,
  stethoscope, folding screen before the desk, step, clock on the edge of the ceiling.
- Way in: a bench in the middle with a rucksack and a folded jacket, a pushchair, a second row of seats by the window, a shopping bag. Nothing nearer than 1.2 m to where one talks to the doctor; `reach.ts` says all is reached.
- Years: dried drips under both air conditioners, the right wall in old mended lime (`cal`), a crack from the dome, notices of three years over each other on cork, thinner and paler lines on the floor that thin out where one walks. Four signs in a row are one small list now, the name a third smaller.

`veil` lays a piece of a ceiling over it once more with a stain in the colours of its points (`waterStain`), so that no edge shows; on walls and floors it does show (the light under it is dark), so there drips are thin strips and changed tiles sit in holes of the floor. `restShade` puts soft shade on a counter under what stands there.

## Pharmacy (review 14: 5.6)

Don Héctor's grandfather's house of 1912, `rooms/pharmacy-things.ts`:
- **Only here**: the ceiling of pressed tin, painted many times, rusty in places, three fields of plain sheet (`tinCeiling`); two bare tubes on a batten as lamps, one of them dark (`tubes`); walls painted to 2.3 m with a dark line on top (`paintLine`).
- Floor #D6D7CF with four tiles that were changed; the band "Espere aquí su turno" half as wide and scratched. Between door and counter a low shelf of 1.36 m, lit from inside, with a bin of sweets half sold (`lowShelf`): ways of 1.2 m and more on both sides.
- Goods (`farmacia.ts`): 54 kinds; every group a little larger or smaller, every pack its own tone, up to 3 cm out of line and 4° askew, one place in ten empty, some on their backs; flags "Oferta", "2 × 1" on the shelves' edges, an open tray on the counter.
- "Farmacia", "Recetas", "Caja" and the cross a fifth to a quarter smaller, the large hanging "Genéricos" is a card in the glass case now. Three drawers of the old cabinet stand open; steps, boxes pressed flat, shade under what stands on the counter.
- Each shelf's name has three words of what one finds there beside it, its paint is chipped; the counter's front is scuffed, most where one pays.

Drawn from the door with everybody in the room, on computers (before / now): salon 712,000 / 1,343,000 (both mirrors new in one frame, as after a jump of the camera; about 900,000 as one goes on looking), Hilos 722,000 / 1,043,000 (the tall mirror), Tienda 622,000 / 673,000.
That is over the 420,000 of the brief, and was before: a townsperson near is 22,000, Paty alone 270,000 (half of it hair). Not tried in the game itself: only on the rooms' own page, with the learner and the walking camera. If the mirrors cost too much there: leave `mirrors(R)` out of `salon.ts` and `threads.ts`, nothing else depends on it.

**Rounds by the photograph** (24 Dec, 21:30 to 23:20, `targets/room-pharmacy.jpg`). (Another chat did the same room at the same time and came nearer to the photograph: its room is the one in the tree. From this one only the prints on the packs and the cheaper mirrors were kept.) From the door 5.8 before, 7.9 now (two rounds with light, one with colours only).
- White walls with one thin green line (the painted lower part is gone); the pressed tin white, a relief in one piece (`hojalata`, another pattern than the salon's); floor of polished tiles 60 by 60 with brown joints, each its own tone (`baldosa`); `polish: 0.45`, `deep: -0.3`, `day: 11`.
  Its lines in `exposure.json` (1.32) and `white.json` (0) are set by the photograph, not by `expose.mjs`. Leaves outside the front (`dapple`) break the sun into patches.
- Packs: six ways to lay out a print, small pictures, small print, seals (`farmacia.ts` `print`, sharper: the clinic's fridge shows them too, its shapes are the same). Shelves nearly full (`gone: 0.05`), the round stand has 60 to 70 packs instead of 30.
- `nappies`: soft bags in four colours with a bear, size and number, pressed and creased, on the pallet. Woman at the round stand reads her phone now. The names over the shelves stand further right, so one reads them from the door. Views of the street taken again.
- 203,000 triangles on computers, 116,000 on phones; with its eight people from the door 678,000 (632,000 before) and 265,000: more than the brief allows, two thirds of it people.
- Largest difference left: the shelves with goods are half empty above the packs (the photograph has them full to the next board), and the ceiling's pattern is busier than its plain white panels.
- `check_room.ts` says the stack of baskets by the door (`baskets`, not touched) hangs in the air.

## Clinic and pharmacy: numbers

The people are worked out from pictures with and without them. Clinic: 181,000 triangles on computers, 87,000 on phones, with its eleven people about 377,000 and 152,000; pharmacy 181,000 and 101,000, with its eight people about 322,000 and 150,000.
(Pharmacy: newer numbers above.) The light that lies there is a quick one (1024, 40 samples) and fits these shapes. On phones every third pack is missing on the shelves (`pc`).
Still weak: the glass bricks look like glazed tiles from close by (nothing shines through them); the pharmacy's floor to the right of the low shelf is still empty.

