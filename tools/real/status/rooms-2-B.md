# Rooms, second round B: bank, pharmacy, clinic, post office, police, town hall, visitor centre (taken 24 Dec 15:50)

New: `rooms/service.ts`, what public counters and businesslike houses share: a hung ceiling of metal panels with lamps and air in it (`panels`), long cool lamps (`strip`), a wall of large stones (`ashlar`), a screen of glass in steel
(`screen`, with `speaker` and `dipTray`), the machine that counts notes, notes, coins, `keypad`, `sensor` (smoke, water), `gel`, `taskLamp`; `COOL` and `COOLGLOW`: light of about 4000 K. New material `pane-clean`: clean glass, for large panes one looks through.
New tool: `npx tsx tools/real/reach.ts [ROOMS]` asks the same as `reach.mjs` (can one reach everybody and get out again), without a browser and the game's server: one second for all 25 rooms.

**Bank: done** (6 in the review). New and businesslike now: white walls, large porcelain tiles, cool light. Of 1912 are left the coffered ceiling over the hall, the vault and the rose in the floor; over the tellers hangs a new ceiling of metal panels. The vault's round door
sits in a plate of steel in a wall of dark stone; beside it boxes for valuables, on the left the staff's door. Three windows of glass in steel (window 2 keeps a gap, so that Ricardo's face is free), two lanes with a sign, machines that count, card readers, printers, notes and coins, cameras,
exit sign, extinguisher, plan, the guard's stand. 123,000 triangles (computer), 73,000 (phone), without people.

**Pharmacy: done** (5.5). Don Héctor's grandfather's botica of 1912 is the green cabinet with its drawers and jars; round it the chemist's of today: steel shelves, white walls, porcelain tiles, a ceiling of panels. New: `rooms/farmacia.ts`, 44 packs of invented names in nine shapes (boxes, tubes, flat bottles,
pumps, jars, drops, cards on hooks, rolls, soft packs; `packRow` puts them on a shelf by sections), trays with prescriptions, paper bags with a name, a fridge for medicines with its temperature. No cross on the floor. Till, card reader, turn 48, this week's offer on a pallet, a chest with ice lollies, the morning's delivery half put away.
181,000 triangles (computer), 113,000 (phone).

For everybody: `pintura` (plain new paint) is smooth now; it looked like rough concrete close up.

**Clinic: done.** A practice in a house of the seventies: old terrazzo and the tiled wall, a new ceiling of panels over the examining place, long cool lamps. Lines on the floor lead there, green to consulting room 1, blue to 2. New: light with two X-rays, stand for a drip, vaccines in their fridge, bin for what is infectious, model of the lungs, diplomas,
the trolley with the patients' folders, towels, notes; card reader and folders at the reception. The curtains are light now, the paper on the couch white (both were lit from the wrong side). 140,000 triangles (computer), 76,000 (phone).

**Post office: done.** A state building of the fifties: lime walls with mended patches, a dado in oil paint, chipped, cement tiles with a border round the hall, white beams, fans. Later came the pink counter (glazed tiles now), the stamp machine, cables and a fuse box. New: bags for the post on frames with wheels, the postman's
bicycle with its leather bags, till, card reader, notes, water, bins. 82,000 triangles (computer), 48,000 (phone).

**Police: done.** The municipal house of 1930: old lime over dark panelling, cement tiles from wall to wall (no carpet of tiles any more, the town's shield hangs on the wall). Later things on it: a screen with four of the town's cameras, radios in their charger, cables in ducts, fuse box, wall fan, cones, keys on hooks, the pad for
fingerprints, notes. 67,000 triangles (computer).

**Town hall (passport office): done.** The oldest house on the plaza: mended lime, terracotta; a woven rug with the bird instead of the tiled rectangle; the corner where one's picture is taken (cloth, stool, camera, ring of light), the ladder at the registers, old photographs, a book for visitors, a green lamp on the desk. 55,000 triangles.

In all of these rooms: what hangs on the front wall now keeps clear of the open door's leaves (they stand against the wall from 1.1 to 2.2 m beside the middle; what hung there was seen through their panes).

**Visitor centre: done.** The fishermen's old boathouse: walls and roof of painted boards, sea green to the shoulder, driftwood beams, wide planks; the old canoe hangs under the roof with its paddles, green glass floats, vests, masks and fins on their pegs, a barometer, a slate with what the sea does today. Lamps of enamel instead of woven discs.
140,000 triangles (computer), 80,000 (phone).

Everybody in the seven rooms can be reached (`reach.ts`). `clock(…, { face })` may have a face of its own now. Curtains: thin cloth against a window gets little light in the baked picture; a tint of 1.8 times the cloth's colour looks right.
