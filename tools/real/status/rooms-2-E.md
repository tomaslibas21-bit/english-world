# Rooms, second round E: Hilos, salon, Tienda El Faro, car rental (taken 24 Dec 16:10)

Order: threads, salon, gas-station, car-rental. What all rooms share: `rooms-2-S.md`.

- **Boutique Hilos** (`threads.ts`), shared: an old house Valeria has half done up: mended lime walls, dark beams set close, worn clay tiles. She works here: her grandmother's sewing machine before the wall of threads, orders on notes, a till,
  tape, scissors, this morning's cartons, the ladder for the high boards. The one dress everybody wants stands on a round step in its own light. Lamps of cloth she has dyed instead of woven palm; five shapes on the rails (skirts and trousers
  too), uneven hems, price cards by hand. 186,000 triangles on computers, 106,000 on phones, without people.
  For others: `clothes.ts` `sewing`, `clothLamp`, "falda" and "pantalon" for `hung`, `tag`, `hem`; folded cloths lie a little askew.
- **Estética Tijeras** (`salon.ts`), shared: Paty's mother's place from the fifties: one floor of rose and cream cement tiles, a moulding and a plaster rose instead of beams, green glazed tiles, oxblood leather and chrome. New
  are the bulbs beside the mirrors (4000 K), the split, the card reader. One sees the work: irons with their cables, combs in blue water, capes on hooks, a colour chart, two basins, towels to wash, the broom and hair on the floor,
  the book of appointments. A low shelf parts those who wait from the chairs; the round table stands with them now, and Canela sleeps on the sofa. 163,000 triangles on computers, 90,000 on phones, without people.
  For others: a new floor `ajedrez` (20 x 20, two colours from a room's `palettes`); `soft(..., { cap: true })` and `sofa(..., { cap: true })`: cloth lies straight on a seat, no star in the middle; `beauty.ts` `bulbs`, `cape`,
  `diary`, `clippings`, `shades`.
- **Tienda El Faro** (`tienda.ts`), shared: a light steel building now: sheet metal on open white joists, long tubes (4000 K, one of them dead), polished cement, plain white paint over brick red tiles with a sea-green band; steel shelves instead of
  pale wood. For people who drive on: oil and coolant, petrol cans, "Aire y agua gratis", ice, hats for the sun, water in packs. Someone works there: this morning's boxes on the hand truck, crates of bottles, lighters and little pine trees by
  the till, cameras on a screen, a radio, notes, mop and yellow stand. The painted lighthouse stays. 171,000 / 106,000 triangles without people.
  For others: `forecourt.ts` `steelRoof`, `tubeLamp`, `oilCan`, `waterPacks`, `handTruck`.
- **Renta de Autos Colibrí** (`rental.ts`), shared: his uncle's workshop, kept: shallow brick vaults between green steel beams, garage gloss up to the shoulder, plain sage tiles; the tool board, tyres, a jack, a red tool chest, old number
  plates (made up). The slats and the shining letters behind the counter are gone: a painted sheet-metal sign with three gooseneck lamps, the board with keys, a white board with who comes and goes. The counter is old crates between angle irons. The car stands
  in its painted bay with cones instead of on a stage. 130,000 / 69,000 triangles without people. For others: `garage.ts` `vaults` (and `vaultAt`: where lamps hang from), `tyres`, `cone`, `jack`, `toolChest`, `toolBoard`, `plates`, `guideBox`.
- `reach.mjs`: chloe, jessie, tienda and jake can all be reached.
- Seen on the way, not from the rooms: the game's console says "computeBoundingSphere: Computed radius is NaN" some times when one goes from the town into a room (no room has a broken shape, all checked). Perhaps shapes whose points were
  already let go (`thrift.ts`) are measured again.
