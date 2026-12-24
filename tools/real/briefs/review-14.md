# Review 14: 25 rooms from their door (24 Dec, 18:15)

An art director of open-world games looked at one picture of each room (`rooms_shots.mjs`, the view from the door). Marks: market 7.6, El Muelle 7.4, airport 7.3, hotel 7.2, billiard bar 7.1, museum 6.9, bus station 6.8, café 6.7, car rental 6.6,
Lucía 6.5, clothes 6.4, office 6.2, gas station shop 6.1, police 6.0, start-up 5.9, bank 5.8, friend's house 5.7, pharmacy 5.6, hairdresser 5.5, flat to let 5.2, clinic 5.1, post office 4.8, gym 4.7 (town hall and visitor centre: their light wasn't there yet).
"Practically every establishment looks as though it opened this morning, employed an interior designer, and instructed everyone inside to stand in position for a photograph." For this third round the measure is 8 for every room.

**How they should look:** `targets/room-sunny-cup.jpg`, `room-trattoria.jpg`, `room-the-pier.jpg`, `room-market.jpg`, `room-pool-hall.jpg`, and `room-` airport, station, hotel, museum, car-rental, clinic, pharmacy, salon, threads, gas-station, post-office, bank, town-hall, police, visitor-center: the very same pictures from the door, made into photographs by a picture generator (all invented). Put yours beside them after every step and work off the largest difference first.
What they have in common, and ours don't yet: wood that is darker, uneven, with grain, cracks and worn edges; plaster with stains, patches and scratches down to the bricks; paint that is chipped where people kick and lean; tiles that differ and reflect the windows; light that falls through windows in hard patches with frames' shadows and leaves the corners dim; ceilings darker than walls; goods that are all different, piled and half used; white that is white.
(White balance and crispness are done for all rooms at once: `white.json`, `stage.ts` `fine`.)

## What comes back in nearly all rooms

1. **Too much empty floor** between the door and what goes on there (worst: flat, friend's house, hotel, pharmacy, hairdresser, start-up, Lucía). Something to look at within the first 2 to 4 m; the main thing 0.75 to 1.5 m nearer to the door where the game's places allow it, else
   a second group of furniture, a rug, a rack, a plant stand, boxes, somebody's bags in between; ways of 1.2 to 1.6 m stay free (`reach.mjs`, `check_places.mjs`: everybody and everything the game needs must still be reached; places where people are talked to don't move).
2. **Everything is equally new.** Wear where people touch and walk, not evenly: door handles, the edge of counters (upper 4 to 8 cm), marks of chair legs, dark joints at the entrance, a repaired patch of wall, one replaced tile, a water stain under the air conditioner, faded cloth by the window,
   notices of several years over each other, things a little out of line (4 to 9°, 10 to 30 cm).
3. **Everybody is in the same house**: cream plaster, parallel beams, patterned floor, green lower wall, woven lamps, arch, large letters over a counter. Each room of your group gets two things no other room has: another ceiling (hung panels with stains, bare concrete with pipes, painted boards,
   corrugated sheet, a flat plaster ceiling with a crack), another floor, another height of the painted wall, another kind of lamp. Beams at uneven distances (±8 %). Hanging lamps 15 to 30 % smaller and a little higher: they often are the strongest thing in the upper half.
4. **Too many signs**: a fifth fewer and smaller; one should know a hairdresser by its mirrors and what is done there before one reads the name. Small Spanish labels where they'd really be stay: they teach.
5. **Goods are copies of each other**: sizes ±15 %, colours ±8 %, turned ±35° (fruit) or ±4° (packets), 8 to 15 % of the places empty, something half used, something fallen.
6. **What stands on something touches it**: contact shade of 2 to 8 cm under small things, 8 to 20 under furniture; legs, plates, feet.
7. **Light** (the lead does this for all rooms at once, don't build around it): more difference between sun and shade (3:1 to 5:1), the place where something is done 1.5 to 2.5 times brighter than round it, ceilings 20 to 35 % darker.

## Room by room (what lifts it most)

- **Flat to let**: half a wall or a wide arch 1.4 to 1.8 m out from one side; signs that somebody has just moved out: paler rectangles where pictures hung, two paint tins, a folded ladder, a rolled blind, a forgotten hanger. **Friend's house**: table 65 cm towards the door, turned 7 to 10°; seats or a rug of
  1.8 x 2.4 m on the right; fruit, an open school book, a shopping bag, a tea towel hanging crooked. **Start-up**: slide a quarter less red, games 70 cm to the left, two used desks 1 m nearer; cables, chargers, rucksacks, cups, 15 to 25 notes stuck unevenly. **Office**: desks that differ (screens turned 5 to 20°,
  chairs 15 to 45 cm off, personal things on six of ten), glass with fingerprints at handle height, frames of 15 to 25 mm. **Gym**: joints of the rubber floor every metre, chalk, pressed places, towels, bottles, gloves, weights put back carelessly.
- **Bank**: a third fewer queue posts, lanes of 1.1 to 1.25 m, queue begins 1.8 m behind the door; ceiling panels a quarter darker, floor 10 % darker; numbers to draw, trays, each window its own things. **Post office**: one queue post looks broken (dotted, a shade without a post): check;
  pink a third calmer (#B33469), wood or brushed metal at the counter's edge; parcels with tape, scales, a half-full trolley, notices; paper planes and pigeonholes stay. **Town hall**: no altar for a passport: a second desk at a right angle, plain chairs for visitors, shelves with files; emblem a fifth smaller, the
  passport towards the visitor. **Visitor centre**: blackboard 50 to 70 cm to the right and smaller, canoe 25 cm higher; canoe, tide board, maps and the small town stay. **Police**: writing table 60 cm to the right wall, trays with labels, radio chargers, a pinned map, a half-open drawer; red counter calmer, rougher.
- **Clinic**: partitions 1.2 to 1.6 m further, one curtain two thirds closed, the couch turned a quarter; gloves, a pedal bin, paper roll, trolley; stripe on the floor 6 to 8 cm and paler. **Pharmacy**: floor #D6D7CF instead of nearly white, another low shelf of 1.2 to 1.5 m between door and counter; 35 kinds of
  packets, 1 to 3 cm out of line. **Hairdresser**: chairs 80 to 120 cm nearer or a double stand of 1.8 m in the middle; mirrors that really mirror people and room; hair on the floor round the chair, cables, a used towel; tiles 15 % less contrast. **Clothes**: 8 to 12 cuts of garments
  with own folds, hangers 3 to 9 cm apart, a tenth of the rail empty; front table 65 cm to the right; hanging lamps a fifth smaller; light on the clothes. **Gas station shop**: 25 more shapes of goods, the middle shelf 45 cm to the right and 12 cm lower, a worn mat of 1 x 1.6 m; the lighthouse on the wall must be seen from the door.
- **Café**: nearest round table 70 to 90 cm to the right, its guest turned 25 to 35° with something to do; the two largest lamps a quarter smaller and higher; machine in use, piled cups, saucers, crumbs, rings of 6 to 9 cm on the tables. **Lucía**: tables in the middle in two loose groups, turned
  4 to 9°; plates at different stages, salsa, tortillas, used napkins; warm light over the tables, cooler in the kitchen. **El Muelle**: an opening in the counter (90 to 120 cm shorter on one side); ice of uneven pieces of 1 to 4 cm, fish half in it, melt water. **Market**: trays partly sold out, heaps that slid, loose
  leaves, two empty crates, damp floor at the juice stand. **Billiard bar**: green lamps 80 to 95 cm over the cloth, cloth 2.5 to 3 times brighter than the floor; chalk, bottle caps, rings of glasses, a used score board.
- **Airport**: the middle sign a quarter narrower and a fifth lower, 35 to 45 cm higher; boards 12 % smaller; worn ways 60 to 100 cm wide in the terrazzo, wheel marks at the queue. **Bus station**: benches turned 1 to 3°, worn front edges, 6 to 10 different pieces of luggage. **Hotel**: seats on a rug of 2.6 x 2 m to the
  left of the way, flowers, newspapers, a half-open case. **Museum**: narrow light (22 to 30°) on the large pieces, 3:1 against the wall behind; the stela turned 10 to 15° to the door; carving 1 to 3 mm deep, chipped edges. **Car rental**: brochure stand 75 cm to the right, a free way of 1.6 m to the
  counter; key tray, forms, a scratched model car. **Library**: not seen yet: take the same measure.

Must stay: the market's roof, flags and stalls; El Muelle's open roof, sea and turquoise counter; the hotel's tiled way, blue wall and arches; the airport's skylights, birds and planting; the bus station's vaults and bus; the museum's round skylights and stairs; the billiard bar's letters and wall;
car rental's brick ceiling; the café's window seats and wood.

## People in the rooms (for the owner's people chat, not for the rooms' chats)

Nobody waits for a photograph: weigh fruit, fill a bag, carry a crate, squeeze past; one reads a label, one photographs a piece; a customer passes a card through the window; the waiter carries a tray; at the hairdresser hair is really cut (comb 2 to 4 cm from the hair, a cape on the client). Gym: a woman in a
white dress and a barefoot man sit by the ring: sports clothes, one wraps his hands; two spar, one works the bag. Police and El Muelle: no sunglasses or hats indoors at a desk. No arms held away from the body for no reason. The orange blouse with green trousers comes back too often. Airport: three with rolling cases walking,
two looking up at the board. (Seen before the new townspeople of 18:08, which are far better already.)
