# Things that appear as one comes nearer

Both towns, streets. Your branch `hunt/pop`, your report `tools/real/status/hunt-pop.md`.

The owner: "the shadows on the trees are appearing as you're nearing them. That gives off that cheap vibe when it loads as you approach. Is it absolutely necessary?" It isn't. A tree has to look the same from afar as from near; if a finer version comes in, nobody may notice when.

1. **See it as he does**: run down avenida Juárez and through the park at 5 m/s (`steps.mjs`, a picture every 0.2 s, both shapes of screen, tiers `pc` and `phone`), and compare each picture with the next, moved to where the camera is now: whatever changes by itself (a crown gets dark, a shade comes, a bush changes shape, people, grass, small things on the ground, fine normals, reflections) is a place where something is switched. Write a small tool that measures it (`tools/real/pop.mjs`: how much changes per tree and per metre of way, beyond what the way explains).
2. **Trees first** (`green/herd.ts`, `green/look.ts`, `green/pictures.ts`, `plants.ts`; the sun's shade: `sunshade.ts`, `stage.ts`): the shade inside a crown and on the trunk belongs to the tree at any distance. Where the fine shade map ends, the coarse one, or what was worked out beforehand (how deep a point lies in the crown, seen from the sun), must give the same darkness, and the two go over into each other across 15 to 20 m, not at a line.
   Three versions of a plant must have the same mean colour and brightness to within 2 % in sun and shade, and change in fine points over a second or 6 m of way (`arrive.ts` has such a pattern).
3. Then everything else the tool names, the most visible first.

It may cost nothing: triangles, draw calls and texture reads per picture stay where they are or go down (`heavy_places.mjs`), on phones as well.
**Done** when the tool finds no jump above what the eye sees (2 % of a tree's area by more than 6 % brightness between two pictures) on three ways through each town. First line of the report: `no new light`.
