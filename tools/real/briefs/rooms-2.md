# Rooms, second round

You are a senior environment artist and interior designer who writes three.js. The owner of the game, Tomas, wants several chats to work side by side on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:00
Kaunas time. He isn't online for questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md`, `tools/real/ROOMS.md` first; their rules always hold. Then `review-9.md`: it is your list.

All 25 rooms are built, lit and full of people. He likes them ("the locales looking great", the café "looks much better now"), and wants the look of the biggest open-world games. The second round makes real places of them: somebody works there, each house
has its own age and character, the first look from the door is a picture, everything one comes close to holds up at 200 %. He notices what floats, what goes through something else, and whatever is weaker than its neighbour.

Your group (JOBS.md says which):

- **S, what all share** (comes first; share after each point, the other groups wait for it and build on it):
  1. `rooms/greens.ts`: the indoor plants anew, under the same names and sizes, so that every room gets them at once: areca, kentia, monstera, fiddle-leaf fig, rubber plant, snake plant, banana, pothos that hangs, ferns, cactus, herbs in pots. Curved leaves (4 to 8 segments
     along), folds, a lighter vein, thickness at the edge, light that shines through, old yellow leaves below, stems that carry them, earth or pebbles in the pot. `green/` (the plants outdoors) shows how: use its leaves and shader where they fit. At most 2,500 triangles for a big one on phones,
     12,000 on computers. What comes within 50 cm of the camera dissolves (as `uSeeA` does between camera and learner).
  2. `rooms/details.ts`: the last tenth of building, small functions anybody can call: skirting, door frames, hinges, handles, thresholds, sockets, switches, cable ducts, lamp plates and cables, plinths, base plates and bolts, brackets, blinds, air conditioning with its pipe and drain, wall fans, extinguisher, exit signs,
     evacuation plan, camera, meter cupboard, water bottle with stand, bins, mops and buckets, card readers, tills, receipt printers, power strips, clipboards, papers with tape, price cards by hand, calendars. Put skirting, thresholds, sockets, switches and lamp plates into `parts.ts`' own walls, doors and lamps, so that all rooms have them.
  3. Floors and walls (`materials.ts`): what the outdoors got today (`town/wear.ts`): each stone its own tone by its place, joints that catch light, a picture of the room's own wear drawn while it opens (ways from the door to the counters and seats worn or polished, dirt at the foot of walls and under stools, scuffs at counters), roughness that
     follows it. Four kinds of wall. Two or three new floors from the review (stone slabs, porcelain, carpet tiles).
  4. Edges: table tops, counters, shelves, posts, doors get a small bevel that catches light where one comes close (in the kit's shapes, so that all rooms have it; watch the triangles).
  5. Then the café (`sunny-cup`) with all of it, as the pattern: he likes it, so richer, not different.
- **A**: La Cocina de Lucía, El Muelle, the market, the billiard bar. - **B**: bank, pharmacy, clinic, post office, police, town hall, visitor centre. - **C**: the flat, Dan's house, Línea Clara, Brotecito, gym.
- **D**: airport (the first room every learner sees), museum, hotel, bus station. - **E**: Hilos, salon, Tienda El Faro, car rental.

One room finished before the next, the weakest marks first. For each: five pictures before (from the door, from two corners, from the talking distance at the counter, one of the floor by the wall), the list from the review, the work, the same five pictures after, then name the three weakest things that are left and fix those too.
Where the learner walks, talks and uses things is the game's: people and their counters stay where they are; what you add or move may not close a way (`GAME_PORT=… node tools/real/reach.mjs ROOM`). Triangles: at most 420,000 for a room with its people on computers, 150,000 on phones; downloads nothing beyond the light pictures.
Light: quick ones for yourself (512 / 24); the last ones come by themselves some minutes after you share (`status/lights.md`). A room's middle is set for you (`room_level.py`), so lamps only make pools and colour: to lighten a whole room is not possible with lamps, use `exposure` (4.4 is usual).

Share each room when it is finished, keep `tools/real/status/rooms-2-LETTER.md`. Before you stop: the best picture of each room sent here with SendUserFile, and three sentences in simple English for Tomas (a language teacher, not a programmer).
