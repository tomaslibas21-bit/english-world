# Order: the new places on a phone

Read `live-README.md` first. Branch `hunt/live-phone`.

**Now**: many learners are over 40 and play on a phone, some on an old one. The look's streets and rooms were weighed again and again; what came with the live game was not: Slate Cove (126,000 triangles on computers, stones with larger faces on phones), the surf school, the island with the keeper's house, the exit streets with the cove beside them.

**Wanted**
1. Numbers: triangles, drawings and textures at eight new places on the phone's quality (`tools/real/heavy_places.mjs`; add the places to `PLACES` in `town_shots.mjs`): the hotel's corner looking at the cove, inside the ring, on top of the stair looking back at the town, before both mouths, at the surf school looking along the beach, on the jetty, before the keeper's house, on Harbor Road's bend. None over 515,000
   triangles or 420 drawings.
2. How long it takes until Slate Cove is there when one walks towards it from the pier, and whether the picture halts meanwhile (`tools/real/hitches.mjs`, `stall.mjs`): no single halt over 60 ms at six times slower than this machine; if one is longer, make the generator in `west/cove.ts` yield more often or the pieces smaller.
3. What is held: the cove goes back to the card when one is far away for a while (as `tidy` in `cinematic.ts` does it for others), and comes again unseen. `tools/real/heap.mjs` before and after three walks there and back: no growth over 3 MB.
4. Old phones: what the look leaves out at its lowest step (`pace.ts`, `thrift.ts`) also holds there; the way to the caves must be seen at any step.
5. Upright and sideways: buttons, the prompt at the cave's mouth, the words of a talk beside the learner, not over them.

**Your files**: `src/game/real/west/hook.ts`, `west/cove.ts` (only how finely things are made and in which steps, not how they look), `tools/real/town_shots.mjs`.

**Done when**: a table with before and after for all eight places, and the walk hotel - ring - stair - mouth - beach has no halt over 60 ms at that speed. First line of the report: `no new light`.
