# Rooms, third round 3: hairdresser, Hilos, Tienda El Faro; clinic and pharmacy (24 Dec, from 18:45)

## Estética Tijeras (`salon.ts`; new: `coiffeur.ts`, `mirrors.ts`)
- From the door one now sees hair being cut, 3 m away: a double stand of 1.8 m in the middle of the floor (mirror, bulbs, marble shelf and drawers on both sides, its cable down a chrome pole, towels and magazines on the end towards
  the door), a client in the chair, the stylist behind her. Paty, the chairs, the basin, the nail table, the counter and the sofa stand where the game has them. The low green shelf went to the wall under the waves of hair.
- **The mirrors mirror** the room and everybody in it, the learner too (`mirrors.ts`; computers only, phones keep the picture of the room all shiny things have). Any room can have it: `mirrors(R)` at the start of its `build`, `glassIn(k, "name", …)` instead of
  `k.poly("mirror", …)`; mirrors in one plane share a name. Cost: the room as phones have it once more, with whoever is seen in the mirror (from 3.4 m on in their far shape), at half size; every frame only when the mirror fills a quarter of the picture, else every 2nd, 3rd or 8th.
- Only here: the floor of two colours, cream tiles up to 2.56 m, rose paint up to 1.94 m with a line by hand, a lamp of enamel cones; the ceiling is pressed tin (rust and a ring of water over the split, a few sheets loose), which the pharmacy has now as well, with another pattern. Floor tiles 15 % less contrast, five of them changed or cracked. One board of
  words fewer, the letters a quarter smaller. Hair under three chairs, a cape and a towel thrown over two, this morning's cartons, a coat stand, brown runs under the split.
- 192,000 triangles on computers, 106,000 on phones, without people. For others: `tinCeiling`, `doubleStand`, `coneLamp`, `watered` (a wall's drawing with water stains), `thrown` (cloth over a chair's back), `otherTile`.

## Boutique Hilos (`threads.ts`; new: `garments.ts`, `hilos.ts`)
- 13 more cuts (`garments.ts`): shirt with rolled sleeves, tunic, shift, wrap dress, kimono, quexquémitl, wide trousers over the bar, pleated skirt, dungarees, strappy top, waistcoat, denim jacket, jumper. Each has folds of its own, one shoulder lower, a hem that
  isn't level, on wood, wire or padded hangers. With the six of `clothes.ts` that is 19. Hangers 3 to 9 cm apart, 12 % of each rail empty, one piece at the gap turned to the door.
- Only here: a ceiling of round poles under lime on two hewn beams, slabs of shell stone (`losa`), añil blue above 3 m. Lamps a fifth to a quarter smaller and higher, one fewer; short tracks before the rails, the light on the cloth.
- The game keeps the front table's place shut from x = -0.3 to 2.3: so it is 1.8 m instead of 2.5 m now and stands to the right; on the left of that place only a low basket with rolled shawls, over which one sees counter and Valeria. A shirt lies unfolded over its edge.
  The tall mirror mirrors. The side of the fitting rooms had a hole above: closed.
- 214,000 triangles on computers, 118,000 on phones, without people. For others: `poleCeiling`, `filled` (hangers along a rail), `spilled`, `rolled`.

## Tienda El Faro (`tienda.ts`; new: `abarrotes.ts`)
- 30 more shapes of goods (`GOODS`: jars, squeeze bottles, milk, juice, tubes, cup soup, tuna, sardines, oil, sacks, bread, tortillas, eggs, biscuits, chocolate, honey, limes, hot sauce, six-packs, canisters, sprays, paper rolls, soap, sponges, candles, dog food,
  batteries, chargers, matches). `shelfOf` stands them in groups: ±7 % in size, ±8 % in tone, turned a little, 10 to 18 % sold; two tins have fallen over.
- Both shelves 23 cm further right, 46 cm shorter on the side towards the till and 12 cm lower; the front one has no board of words any more but big things and two small cards on top. The lighthouse stands free from the door, with a light of its own. On the game's place left
  of them: a wire basket of bargains and a carton that is being unpacked.
- A worn mat of 1.6 by 1 m, a strip of floor that was opened, oil by the oil cans, glaze gone from the counter's edge and the lower wall, brown runs under the split, "¡Buen viaje!" a third smaller. Only here: the sheet-metal roof on open joists, the tube lamps.
- 197,000 triangles on computers, 115,000 on phones, without people. For others: `wornMat`, `patch`, `drips`, `bargains`, `rolledOver`.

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
## Clinic and pharmacy: numbers

The people are worked out from pictures with and without them. Clinic: 181,000 triangles on computers, 87,000 on phones, with its eleven people about 377,000 and 152,000; pharmacy 181,000 and 101,000, with its eight people about 322,000 and 150,000.
The light that lies there is a quick one (1024, 40 samples) and fits these shapes. On phones every third pack is missing on the shelves (`pc`).
Still weak: the glass bricks look like glazed tiles from close by (nothing shines through them); the pharmacy's floor to the right of the low shelf is still empty; the woman at the round stand holds her head (`wait`).

