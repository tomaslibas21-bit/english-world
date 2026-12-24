# The cenote, the grotto under it, and the ruins

You are a senior environment artist and graphics programmer. The owner of the game, Tomas, wants several chats to work side by
side on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:30 Kaunas time. He is not online, so don't ask
questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md` and `tools/real/README.md` first; their
rules always hold.

## Where things stand

The town itself is done outdoors in the realistic look (`src/game/real/`). West of it the look ends: past x = -112 the game falls back
to its old, simple look (`AREA` in `cinematic.ts`). There are the places people will want to see most:

- the meadow and the white path (sacbé) from the west end of avenida Juárez to **Cenote Ka'an** at (-136, -6), with its palapa, deck and steps,
  where one walks down into the water and swims (`src/game/world/mexican.ts`, `theme.ts` `cenote`, `meadow`, `mirador`,
  `src/game/cave/grounds.ts`, `groundsPlan.ts`);
- **the grotto** of the aluxes under it (`src/game/cave/`): a place of its own (`wild` in `interiors.ts`): glowing water, light through the
  cenote's eye, roots, mushrooms, crystals, two great trees, stones with glyphs, its small guardians;
- **the Maya ruins** on the rocky point at (-124, -74) (`mexican.ts` `RUINS`, `ruinsWalk`, `theme.ts` `ruins`): the castillo with its stairs
  up to the temple's doorways, the walled lawn, platforms, stelae, the sea below. One walks up the stairs.

## The job

Bring all three into the realistic look, as places one would travel for: a cenote as in Yucatán (vertical limestone walls streaked by
water, hanging roots and vines, swallows, clear turquoise water over pale stone with the light going down into it, ferns, a wooden stair and
platform); a grotto with wet rock, stalactites, beams of light with dust in them, still water that mirrors the roof, plants that glow softly
(keep the magic, make it believable); ruins of weathered limestone with moss, grass in the joints, carved friezes of our own design (no
copies of real monuments), sea wind in the grass, iguanas in the sun.

Everything stays where the game has it (paths, steps, heights, stones to find, people, exits): the game's own plan decides, the new look
only draws it. Build it with the same means (`kit.ts`, `materials.ts`, `surfaces.ts`, `plants.ts`, `water.ts`, light baked by `bake.py`), each
place as a part of its own that loads only when one comes near, with its own light map, light over the ground for people, and its own
hook in `cinematic.ts` (the grotto is a zone of its own: `this.zone.id`, see `wild` in `Game.ts`). Order: the ruins and the cenote outdoors
together with the way there, so one can walk from the town to both without a break; then the water and the swimming place; then the grotto.
Give each a small page of its own first (`real-west.html`, `real-grotto.html`) that opens quickly.

Others work on the same branch at the same time: plants (`plants.ts`, `foliage.ts`), walking (`play.ts`, `town/solid.ts`), characters
(`hero.ts`, `folk.ts`, `cast.ts`), surfing (`town/water.ts`), rooms (`rooms/`). Put your own things into new files (`src/game/real/west/`,
`src/game/real/grotto/`) and change shared files only by adding.

Share finished steps as you go, keep `tools/real/status/cenote.md` up to date. Before you stop: a short film (20 to 40 seconds, 1280x720) before
and after, and the best pictures, sent here with SendUserFile, and a short summary in simple English for Tomas (a language teacher, not a
programmer).
