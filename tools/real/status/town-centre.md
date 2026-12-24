# Town: centre

The square with kiosk, stalls, lotería and church, the bank, the post office, the tower "Línea Clara", the police: everything the kits call "centre" (x 0 to 70, z -59.5 to 33.5).
The café street and the market building lie in the part "west" by the kits, so by the rule of the light maps they belong to the job "Town: west".

Done
- `town/things.ts` (new, for every part of town, places nothing by itself): bicycle, scooter, cargo tricycle, gas bottles, water jug, crate, carton, cooler box, stool, cone,
  electricity meter, clay waterspout, iron rods on a roof, aerial and dish, plaster that was mended, a sheet of paper, price card, lantern.
- `town/centre.ts` (new): what hangs on and stands by the centre's houses (rain pipes, coolers, meters, cables on hooks, vents, doors for deliveries, gas, jugs, boxes, bins),
  the bank's cash machine, lanterns and ramp, the post office's hours and the postman's bicycle, the police's board, the tower's painted advertisement and stand for bicycles; on the square a
  rack of bicycles, a stand with papers and magazines, the ice man's tricycle, prices, scales and boxes at the stalls, lamps and baskets of flowers round the kiosk, the church's door in paper flowers.
- `buildings.ts`: the side windows of bank, post, tower and police have frames, sills and some of them bars or shutters. `props.ts`: the atrium wall and the cross that stood inside the church are gone.
- Roofs (the first flight goes over them): `flatRoof` in `things.ts` gives any flat roof a low wall with a coping, seams, mended places, a drain with its stain; with it `hut` (stairs), `run`
  (pipes on blocks), `heater`, `turbine`, `garden` (chair). The police's roof has a table under a tarpaulin, washing, tanks; bank, post office and tower have theirs. The church has a dome of glazed tiles.

Checked: walked in the game on the phone's size (square, elote cart, post office); `walkmap.ts` fits, `walk_town.ts` finds nothing one gets stuck in; type check clean.
Numbers: the part has 178,000 triangles (109,000 before), 69,000 of them small things drawn only when near; pictures of the square computer 1.25 to 1.4 million, phone 0.42 (0.9 to 1.1 with new shadows). Light map 320 kB, phone 84 kB.

Open
- Behind the windows of the post office, the tower and the police the made-up shops show until those rooms' pictures (`ROOM-in.webp`) are there.
- The undersides of the police's awning are dark (cloth that lets light through: a question for the material).
