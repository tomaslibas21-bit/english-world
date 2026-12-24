# Trees, bushes and flowers

You are a senior environment artist and graphics programmer. The owner of the game, Tomas, wants several chats to work side by
side on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:30 Kaunas time. He is not online, so don't ask
questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md` and `tools/real/README.md` first; their
rules always hold.

## What the owner said this morning

"also when you're walking some bushes appear later as you walk, like bushes etc." and "is it just me or could trees and bushes
get more detail with how realistic and detailed the buildings are." He finds the visuals overall very impressive and likes the
"Tulum look". The camera walks behind the learner's shoulder, 1.6 to 2.2 m high, and one can run and jump, so plants are seen from
half a metre as well as from 150 m.

## The job

Code: `src/game/real/plants.ts` (every plant and where it stands), `foliage.ts` (the sheet of twigs, leaves and blossoms, drawn by
code), `town/litter.ts` (petals and leaves on the ground), `stage.ts` (when they are drawn, their shade), `town/town.ts` `Detail`.

1. **Nothing may appear, vanish or change its shape visibly while one walks or runs**: bushes, tufts, pots, trees, litter and the
   small parts of buildings (`Detail`, `fine`). Find every such distance for both tiers (plants have `reach`, bushes simply end at 60 m
   and 34 m), and film a walk and a run along the main street, round the square and along the promenade to see them. Ways: something
   for every plant to the end of the view (a picture of it from its nearest side for far off, made at the start as `makeForest` does),
   soft changes from one version to the next (a fine dither over a few metres, never both at full strength), changes only where they
   cover few pixels. Phones too.
2. **Trees that hold up next to the buildings**: trunks with real bark (ridges, scars, moss, roots that spread into the ground,
   buttresses on the ceiba, whitewash that has worn off), branches that fork down to twigs, crowns made of real leaf shapes with a midrib,
   gloss, colour changes from leaf to leaf, light through them, darker inside, gaps where the sky shows, a few dry leaves; each kind
   recognisable at once: coconut palms with fruit, dry fronds and fibre at the crown, flamboyán in bloom, ceiba, laurel de la India,
   almendro, sea grape, frangipani, plantain. No two of one kind look the same.
3. **Bushes and flowers**: hibiscus, bougainvillea, croton, heliconia, ferns, monstera, snake plant, agave, aloe, crown of thorns, ixora,
   lantana, grasses: with real leaves and blossoms up close, planted as gardeners and nature do it (groups, heights, gaps, soil and
   mulch under them, some leaning over the kerb), and pots with real soil and rims. Lawns with blades at the edges, small weeds, fallen
   leaves where they would lie.
4. **Movement**: the whole crown, branches, leaves and long fronds each move in their own way with the wind (`windAt`), never like jelly.
5. **Cost**: measure before and after (triangles, drawn meshes, texture memory, download) on both tiers at the places in
   `sample/page.ts` PLACES; the limits are in WORKING.md. On phones much of the look has to come from good pictures rather than triangles.

Trunks and limbs are part of the baked light (`buildTrunks` runs inside the town's kits). If you change their shapes, collect all changes, take
in the others' work (`git fetch`, rebase), run `node tools/real/check_light.mjs`, bake the parts it names (README, "Light"; 10 to 19
minutes each), and note them down with `--save`. Another helper may bake the centre at the same time (the bandstand's stairs): whoever comes
second bakes again with both changes in. If you can give the trees light of their own instead (they are not part of a wall), that is
even better: then nobody has to bake for a tree again.

Share finished steps as you go, keep `tools/real/status/plants.md` up to date. Before you stop: a short film (20 to 40 seconds, 1280x720)
of a walk and a run through the town before and after, and the best pictures, sent here with SendUserFile, and a short summary in simple
English for Tomas (a language teacher, not a programmer).
