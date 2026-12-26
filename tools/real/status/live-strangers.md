no new light

# Street encounters in Maple Harbor

Based on the requested `mh/live` fetch (818e6b94). I used the 50-minute window and
`hunt/live-strangers` for handover. All additions are moving objects.

## Dogs

Jess's dog joins the town herd, with the right coat and a lead from the closer
hand to the collar. The lost dog sits at the game's search point without a lead.
When the learner helps, it follows the game's return path. The town reuses the
dog and lead slots after departure. The game exposes the dog and search point
read-only. Its own drawing and movement are unchanged with the look off.

The type check printed nothing. Pictures and the other encounters are in progress.
Maple Harbor's `pool/scene.ts` is a stub with no walking children. I am using
the existing younger stand-ins, as the order allows.

## Small things

The game keeps testing its own objects. Separate meshes follow its fall,
pickup, wind and bounce movements, and share one material. The glint is a
small soft star. I counted the indices of each merged shape divided by three
and checked its bounding box in metres. The wool glove has 680 triangles,
wallet 604, keys 516, felt hat 496, scarf 560, newspaper 456, apples 294,
torn bag 264. A glove is about 22 cm long and a wallet about 14 cm wide.
