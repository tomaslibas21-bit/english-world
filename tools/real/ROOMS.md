# Rooms of the realistic look

`src/game/real/rooms/cafe.ts` (Café La Ceiba) is the finished pattern: read it first, with its pictures (below, "Look"). A room is one
file that only gives the game's room its looks. Where walls, counters, tables and people are is the game's own (`rooms/plans.json`,
made from the game by `old_rooms.mjs`) and must stay to the centimetre: people walk by those numbers.

## What a room is made of

    export const pharmacy: RoomSpec = { id: "pharmacy", face: "n", h: 4.2, views: { front: 15 }, build(R) { … } };

- `id`: the game's name (`plans.json`). `face`: which way its house looks (`town/plan.ts` LOTS); it decides where the sun comes from.
  `views`: the sides with windows, and how far off the houses there are (m). `size`: 1024; 2048 for the airport, station and museum.
  `palettes`: four colours (three, and the ground) for `pasta`, `pastaflor`, `talavera`. Then add the room to `rooms/index.ts`.
- **Places**: the floor's middle is 0, 0; back wall at z = -d/2, the door in the front wall at +d/2; x to the right as one looks at the
  back wall. `R.wall("left", (k, len) => …)` goes to a wall: x along it from its left end as seen from inside, y up, z out into the room.
- **Shell** (`parts.ts`): `entrance` (always; the door is where `exit` in the plan is), `wall` with its openings, `windowIn`, `floor`, `ceiling`,
  `door`, `curtain`, `pendant`, `fan`. Walls, floor and ceiling have to close; `wall` and `ceiling` add the outside that keeps light out.
- **Things** (`furniture.ts`, `machines.ts`, `food.ts`, `goods.ts`, `greens.ts`, `shapes.ts`, `shapes2.ts`): take what is there, colour it, and add what
  is missing to the file it belongs to if another room may want it too (several people do that at once: add at the end, change nothing
  others use, share often).
  For whoever cooks, eats or sells: `eat.ts` (dishes, laid tables, cookers, hoods, a wood oven, a grill, pans on a rail, fish on ice), `produce.ts` (fruit and
  vegetables in crates with their price cards, chillies, spices, flowers, piñatas, the hanging scale). `letters.ts` `painted` with `inner`: letters painted on a wall.
- **Materials** (`materials.ts`): plaster, barro, pasta, pastaflor, granito, ceramic, planks, speckle (floors); azulejo, zellige (upright glazed tiles, any colour), talavera, marble, oak (grain),
  boards (joints), lacquer (painted), gloss (glazed), clay, weave, linen, leather, tule, petate, wool, acoustic, steel, brushed, brass, chrome, leafy,
  mirror, pane (glass), glow (shines by itself; its tint is its light), pic / pic-gloss (from the room's own sheet of pictures), goods / goods-gloss.
  Floors since the second round: losa (stone slabs 60 x 90), porcelana (60 x 60, plain), terrazo (in one piece, brass lines every 3.6 m; `granito` is the one with joints), concreto (polished, saw cuts, hairline cracks),
  alfombra (carpet tiles, tint it well), mosaico (plain cement tiles 20 x 20), ajedrez (the same in two colours, a room's `palettes`). Ceilings that are neither beams nor plaster: `steelRoof` (`forecourt.ts`), `vaults` of brick (`garage.ts`), a moulding with `line`. Walls (`mat` in a wall's look): plaster, cal (old lime plaster, mended and flaking), pintura (plain new paint), zellige / azulejo (each tile its own tone and tilt).
  **What years leave** (`years.ts`): stains, runs, cracks, hands, wheels, rings of glasses, the shade under small things, laid over anything; they only darken, so they need no new light.
  Every floor and the foot of every wall is worn by itself where people walk, stand and don't sweep (`rooms/wear.ts`, from the plan and `R.solids`): so don't paint wear by hand. Boxes and boards without `bevel` have soft edges by the material (`rims` in kit.ts), without
  more triangles; a real `bevel` is for what one comes very close to.
- **The last tenth** (`details.ts`): skirting, sockets, switches, hinges, thresholds come by themselves; tills, card readers, papers, bins, pipes, cables, blinds, extinguisher, exit sign and much more are one call each: read its head. Whole counters: `counter`. By trade: `beauty.ts` (salon), `clothes.ts` (sewing), `forecourt.ts` (petrol station), `garage.ts` (workshop).
- **Words and pictures** (`letters.ts`, `art.ts`): `R.pic(w, h, draw, pixels a metre)` puts a drawing on the room's sheet. Signs and boards
  take the game's own words (`sign("…")`, `boardText("…")`: see `src/editions/es/game/world/theme.ts`), in correct Spanish; pictures are made up.
- **Light**: `R.lamp(place, power, colour)` for every lamp one sees (a pendant brings its own); daylight comes through the openings by
  itself. Aim: bright and friendly by day, sun on the floor where the sun can reach, warm lamps as accents, dark only where it is dark.
- **What stands in the way** besides the plan: `R.solids.push([x0, z0, x1, z1])`; inner walls that keep the camera out: `R.tall`. Cupboards, machines and stalls keep it out by themselves (`rooms/tall.json`: `tools/real/tall_things.ts`, anew after every change of a room, 20 s), what is narrower is cut open for it (`view.ts` `loose`).
- **Guests**: `people` (like `town/people.ts`), else the game's own guests get townspeople by themselves. Those one talks to: `guests.ts` STAND, until
  `cast.ts` has them.

## Chic and full of life

The owner about the first café: "I assume the cafe will have more tables and people, right? and maybe it could look more chic." So, for every room:

- **Chic** is the look of a good small hotel in Tulum or Mérida, not of a souvenir shop. Walls of lime plaster in warm white or sand, one
  strong idea a room (a painted wall, a green tiled counter, an arch with light in it), three calm colours (clay, sage, sand; or the
  room's own) and one accent. Real materials that show themselves: oiled wood, cane, rattan, linen, stone with a fine edge of brass, glazed tiles.
  Slim dark or brass frames, thin letters with room around them, lamps of woven palm, big and few. Paper flags, bunting, flower-painted
  chairs and bright borders belong to the market and the cantina only, and there too in good order.
- **What helps**: `caneChair`, `rattanChair`, `banquette`, `drumTable`, `floorLamp`, `sconce`, `laptop` (furniture.ts); `pendant` "bell", "disc", "drum" (parts.ts);
  an alcove: an opening for `wall` with `blind: 0.24` (with `arch` for a round top) and a thin `glow` under its boards; `menu`, `neon` (letters.ts; the
  material `pic-lit` shines by itself); `grove`, `print(n, { calm: true })` (art.ts); curtains of linen from ceiling to floor.
- **Services** (bank, post office, clinic, police, town hall) are plain and modern, but designed: wood slats, terrazzo, a plant, a good lamp, one
  colour of their own. A place one would like to be in, still at once what it is.
- **Full of life**: more places to sit than the game has and more people than the game has, 8 to 16 in the large rooms, 3 to 6 in the small ones,
  in different clothes and doing different things (`people` in your RoomSpec: walking up, queueing, reading, talking in pairs; the café shows how).
  What you add goes into `R.solids`: the learner and the camera then keep out of it by themselves. Leave the way from the door to
  everybody one talks to at least 1 m wide, and nothing within 0.6 m of where the learner stands to talk.
- **Bright**: a sunny day in the Caribbean. If a picture looks dim, more lamps and lighter walls, not only more exposure.

## Steps for a room

1. See the old one: `VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5201`, then `node tools/real/old_rooms.mjs OUT_DIR ID` (from the door, from above,
   from inside, back out). Read what the game puts there: `src/game/world/interiors.ts` (search the id) and what the learner does there
   (`src/editions/es/content/scenarios`, search the location). Everything the learner is sent to, reads or talks about has to be there and readable.
2. Decide its character in two sentences (who runs it, what they are proud of, which three colours) and build the shell; look at it
   with `--raw` (no light yet, 20 seconds).
3. `node tools/real/views.mjs ID BUILDING front,right` for the street behind the windows (needs the look's server).
4. Furniture and things, from large to small. `npx tsx tools/real/check_room.ts ID` (10 seconds, no browser) lists what hangs in the air and what one sees from behind. `npx tsx tools/real/check_ways.ts ID` (seconds): whether everybody can still be reached. Look again from the door, from where one talks, from behind the counter, close up.
5. Quick light: `node tools/real/room.mjs /tmp/rooms ID --shapes`, then `tools/real/heavy.sh python3 -W ignore tools/real/room_bake.py /tmp/rooms ID 512 24`.
6. Fix what is wrong, the worst first; again 4 and 5. The last light comes by itself a few minutes after you share the shapes (`lights.mjs` on a computer with a
   graphics card; what it found: `status/lights.md`). A light belongs to exactly its shapes: every change needs a new one, so share when a room is right.
7. In the game: `play.mjs` (its head says how): walk in through the door, round everything, talk to somebody, walk out; computer and phone.
8. Its picture for the street's windows comes with the last light, too: look in from the pavement once.
9. Share: the room's file, `index.ts`, what you added elsewhere, `public/real/rooms/ID*`; a line in your status file with the numbers.

## Look

    REAL_PORT=5202 node tools/real/room.mjs OUT_DIR ID [--raw] [--phone] [--hero=woman] [--guests] '{"name":"door","cam":[0,1.75,5.4],"look":[-0.9,1.5,-4],"fov":62}' '{"name":"walk","at":[0,3],"yaw":3.14}'

`cam`/`look`: from any place; `at`/`yaw`: the learner stands there and the walking camera looks that way (yaw 3.14 = to the back wall).

## What makes the difference

- Rooms with a story: slightly worn edges, things in use (a half-full cup, a jacket over a chair, a note on the till), groups of things of different
  height, a few leaning; nothing in perfect rows except where a shop does it. Big plain walls get life: pictures, shelves, plants, a mural, light.
- Mexican Caribbean, today, not a museum of it: natural wood, cement tiles, rattan and palm, terrazzo, linen, good lamps, plants; the state and the
  chains have plain modern rooms (bank, clinic, airport) with one warm accent.
- Edges have a bevel, thin things have a thickness, everything stands on something or hangs from something. No two faces in one plane.
- Measures of life: seats 0.45 to 0.5, tables 0.74 to 0.78, counters 0.95 to 1.1, doors 2.1, switches 1.2, pictures at eye height.
- Limits: 250,000 triangles a room on computers and 120,000 on phones without people (mark small things `pc: true`); 600 KB of
  pictures a room on computers and 250 KB on phones (`public/real/rooms/ID*`).
