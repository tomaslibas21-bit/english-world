# Rooms E: living and working (taken 24 Dec 12:21)

Order: hotel, office, apartments, dans-house, gym. Each: old room looked at, plan kept, shapes, quick light, checks, played in the game.

Done (shapes and quick light looked at; the last light comes by itself)
- **Hotel Mar Azul** (`hotel.ts`): arches to the beach behind the desk and to the pool in the west; behind reception the sea in glazed tiles, from foam to deep
  blue, with the name; keys 101 to 310 (207 and 305 are s68's), the lifts on the right, hammock, telescope, cart with luggage, hibiscus water, leaflets. 16 guests.
- **Línea Clara** (`linea.ts`; `office.ts` is the shared file of things): one line of light runs from the door over the desks to the back wall and becomes the line under the name;
  one line draws the town on the east wall. Glass rooms for Licenciada Salinas, Elena and the team (Sara on the screen), five desks, a telephone box, printer by the window, kitchen by the
  door with the big black machine and the microwave beside the fridge (s88). 9 guests besides the 7 one talks to.
- **Departamentos Las Palmas** (`palmas.ts`): on the left the landing, Doña Lupita's garden, with her door 1C, her cat on the bench, letter boxes and a bicycle; on the right 1B for rent
  (s81: a stove, a fridge, cupboards, no furniture): new kitchen behind three arches, a door to the balcony, the sofa under a sheet, contract and keys on a painter's table, boxes. 4 more people.
- **Diego and Natalia's house** (`casa.ts`): clay floor, one wall of old pink with their books, guitar and pictures, doors to the garden, the altar in its niche, the kitchen, and the table
  laid for s85: cochinita, tortillas, habanero, onions, limes, hibiscus water. Michi asleep on her stool, hammock in the corner, the match on television. 2 friends came early.
- **Gimnasio Colibrí** (`gimnasio.ts`): a hummingbird with gloves over the whole west wall, the ring in the middle, bags, bench (only the bar on it: twenty kilos, s35), dumbbells before the
  mirror, treadmills at the windows with two people really walking on them, "¡UNA MÁS!" in light, water beside the Vestidores, the desk with towels. The mat, the treadmills, the ring and the
  bench are where the workout has them (job Games D). 8 guests.

Numbers (triangles without people; in view with people)
| Room | computer | phone | in view, phone |
|---|---|---|---|
| hotel | 166,000 | 97,000 | 303,000 |
| office | 229,000 | 128,000 | 720,000: the 7 people of `cast.ts` are 460,000 of it |
| apartments | 99,000 | 62,000 | 229,000 |
| dans-house | 130,000 | 72,000 | 243,000 |
| gym | 106,000 | 74,000 | 159,000 |

Added for everybody
- `stay.ts`, things of hotels and homes: `caneSofa` (any width), `hammock`, `suitcase`, `backpack`, `luggageCart`, `lift`, `keyRack`, `bell`, `telescope`, `rug` (border, stripes,
  fringes), `vase`, `plumes` (dried grasses), `trap` (a lamp like a fish trap).
- `home.ts`: `fridge`, `microwave`, `cabinets` (doors, drawers, oven, open), `wallCabinets`, `hob`, `tv`, `bookcase`, `coatStand`, `planter`, `photo`, `arcade` (a wall with arches
  across a room), `louvred` (cupboard doors of slats), `draped` (a sofa under a sheet), `catAsleep`, `bicycle`, `carton`, `paintTin`, `ladder`, `rocker`, `guitar`.
- `work.ts`: `partition` (glass in a frame), `desk` (with somebody's things), `printer`, `whiteboard`, `booth`, `headset`.
- `sport.ts`: `treadmill`, `barbell`, `benchPress`, `dumbbell`, `dumbbellRack`, `kettlebell`, `plateTree`, `bagFrame`, `ring`, `steps`, `wallBars`, `ball`, `gymMat`, `gloves`, `towelRolls`.
- `mill` in a `Spot` (folk.ts): walks on the spot, so fast (m/s): `{ move: "walkA", mill: 1.35, y: 0.2 }`.

Open
- **For the people's chat (`cast.ts`)**: somebody far off is drawn as finely as close up: about 66,000 triangles each on phones, 190,000 on computers. In the office (7 of them) that is over the
  limit, and on a machine with 8 GB and no graphics card the page ran out of memory there during a talk (the game then shows its old look and goes on). A light figure beyond 5 m would mend it.
- All five are in the game and were opened there (computer) and as phone pictures; what is left is the second look with the last light.
- On a cloud machine with 8 GB the game itself runs out of memory now and then in any room (the bank, too): "Context Lost", old look for some seconds. Stop the second server first
  and take `--size=960x540`.
