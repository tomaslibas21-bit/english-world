# Rooms, second round S: what all rooms share (taken 24 Dec 14:50)

1. **Plants** (`rooms/greens.ts`), shared 24 Dec: all under their old names and sizes, so every room has them already.
   - Each leaf is a curved sheet that knows what it is (`KIND`); the material `leafy2` draws veins, edges, spots, dry tips, a paler underside, lets the sun
     through, and dissolves what comes within half a metre of the camera or stands between it and the learner.
   - `palm`: an areca (every third seed a `kentia`), `fig`: a fiddle-leaf fig (even seeds: a rubber tree; `kind` says which), `monstera` with real cuts, `snake`, `aloe`
     and `cactus` with thickness (odd seeds a ribbed column, even ones a nopal), `fern`, `trailing` (marbled pothos). New: `banana`, `kentia`, `herb` (basil, mint, coriander, rosemary).
   - Triangles, computer / phone: areca 11,400 / 2,700, kentia 4,700 / 1,700, fig 7,000 / 2,500, monstera 5,400 / 2,500, banana 4,400 / 2,000, small ones 1,200 to 4,000 / half.
     The sixth palm in a room has fewer leaflets by itself. A room got 5 to 45 % more triangles from it (the airport most: 268,000 -> 357,000 on computers, 151,000 -> 161,000 on phones).
   - Pots have finer earth, gravel or bark in them (`pot`).
2. **The last tenth of building** (`rooms/details.ts`), shared 24 Dec: read its head; one line above each function says what it is.
   - In every room by itself now (`parts.ts`, `furniture.ts`): a moulded skirting, corners of openings rubbed round, sockets along the walls (never in a window), a double switch by the way in, hinges, locks and
     a brass or stone threshold at doors, a second moulding and a switch at `door`, a handle on windows, pipes at `minisplit`, sockets with holes and rockers (`socket`: also "switch2", "switch3", "data"). `sockets: false` in a wall's look leaves them out.
   - For a wall (in its frame): `duct`, `pipe`, `fuseBox`, `meter`, `extinguisher`, `exitSign`, `evacuation` (draws the room itself), `camera`, `splitPipes`, `wallFan`, `rollerBlind`, `slatBlind`, `bracket`, `vent`, `papers`, `calendar`, `handCard`, `clipboard`, `broom`.
   - On a counter: `cardReader`, `register`, `receipts`, `codeStand`, `deskThings` (pens, stapler, tape, stamp, keys), `cloth`, `spray`, `tipJar`, `handCard`, `clipboard`.
   - On the floor: `counter` (whole, with plinth and fields), `plinth`, `basePlate`, `bolts`, `floorDrain`, `bin` (pedal, basket, swing, sorted), `mopBucket`, `wetSign`, `powerStrip`, `cable`, `crates`, `rubberMat`, `sandMat`.
   - They cost little: 1,000 to 3,000 triangles a room for what comes by itself.
3. **Floors and walls** (`materials.ts` `insideGlsl`, `surfaces.ts`, `rooms/wear.ts`), shared 24 Dec: each tile its own tone by its place; a picture of the room's own wear, drawn while it opens (the shortest ways from the door
   to everybody one talks to and to the seats, where they stand, dirt at walls, counters and under stools, scuffs); it changes colour and roughness, waxed floors get smoother where one walks, polished stone duller. The foot of walls is dirty and scuffed the same way.
   New floors `losa`, `porcelana`, `terrazo`, `concreto`, `alfombra`, `mosaico`; new walls `cal`, `pintura`; glazed tiles lean a little, each its own way. No download, 2 to 4 more shaders a room.
4. **Edges** (`kit.ts` `rims`, `materials.ts` `rimGlsl`), shared 24 Dec: every box and board without a cut edge is rounded off by 1.5 to 10 mm by its material (wood 3.5, stone 4, metal 1.4, plaster 10): the light catches it, no triangles, phones too.
5. **The café** (`cafe.ts`), shared 24 Dec 16:20: the pattern with all of it: a long table for everybody with six chairs, a folding board by the door with a wiped-out line, the till, card reader, printer, tips and menu codes on the counter,
   jugs, cloth and knock-out bin at the coffee machine, rubber mats, crates and a broom behind it, papers and orders on the wall, extinguisher, exit sign, camera; terrazzo with brass lines; the big lamp no longer hangs before the menu.
   366,000 triangles on computers (without people), 168,000 on phones (182,000 before; cups and phones' small round things are lighter). Everybody can be reached (`reach.mjs`).
- Also mended on the way: lamp cords that ended above their lamps, floor lamps whose shade hung on nothing, rails of spotlights that ended below the ceiling (café), fridge and back bar one could walk into (café).

Open: the café is still a little above 150,000 on phones (chairs and plants); market (254,000) and airport (161,000) are too: groups A and D. Small things in the quick light (512) look blotchy; judge them by the last light only.
