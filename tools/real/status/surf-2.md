# Surfing, second round: the surfer, the ride

Finished 24 Dec, late afternoon.

Done
- **Who surfs**: the learner is the main character now: the same head as in town (`surf/head.ts` takes it from `hero-man.bin` / `hero-woman.bin`,
  which the game has loaded already), on the surfing body, under a proper ribbed collar. His hair is his own dry cut on the sand and pushed back in heavy
  wet strands once he has been in the water; hers is drawn back and tied, the tail hangs hair by hair on a swinging chain (`surf/wet-hair.ts`).
- **Nayeli** has a face of her own in the same quality, after her portrait (`tools/real/surf_head.py`: from the woman's packed head, pushed into another
  shape, her skin, 97 KB): cheekbones, broader nose, full lips, dark eyes, the braid over her shoulder that gets lighter towards its end, shells in her ears.
- **The ride** (`surf/ride.ts`, after review 8): while one still has to answer, one lies on flat water and the wave stands behind; "¡Ahora!" brings it: it lifts the tail, one drops down the face (nearly straight),
  turns at the bottom and goes along the wave, never quite still. The board lies on the water it really has under it (seven places), a rail 1 to 5 cm in the face, nose 3 to 10 degrees down in trim. Nayeli's
  own ride before the lesson goes the same way, on a wave that breaks behind her.
- **Standing**: seven ways to stand that take turns, arms a moment late, the body leans into a turn as far as speed and turn ask for, upright otherwise (however the board lies). Getting up takes 0.94 s: hands, back foot, front foot, up.
- **The wave** has its own life: hollow behind the learner, softer where one rides, a shoulder that runs out, a curl that comes nearer and falls back, a lip whose opening changes.
- **The end**: everything in the water is drawn 5.4 m further out than the rules have it (`OUT` in `scene.ts`; the rules don't know): one steps off in shallow water, not on dry sand; the last wave breaks and spends itself.
- **Cameras** lower and closer (riding: 36 cm over the water, 3.75 m ahead, 41 degrees), so the curl stands behind the learner.
- **Faces that take part**: she looks where she goes, bites her teeth together when she gets up, laughs when it works, startles when she falls. He too; Nayeli laughs with them.
- **Falling** is one movement now: off the board, under, up again beside it, the board pulls on the leash.
- **Camera that rides along**: from time to time in a long ride it stands on the wave's shoulder, never across the water's surface; on a phone held upright the learner stays in the picture.
- **Films**: `tools/real/surf-film.mjs` (picture by picture, 4 s a picture with the town, 1280 x 720).
- **Loading**: both people are built in small pieces (`breath()` in `surf/wet-hair.ts`), so the walk along the beach does not stop while the lesson loads. The longest piece that is left is compiling materials.
- **The board stays in the water** while the wave sinks away under it (`ahead` in `surf/ride.ts`: height, nose and roll look a little ahead; before, it hung up to 10 cm in the air at the end of a ride).

Numbers: phones 189,000 to 198,000 triangles without the town (limit 200,000); computers 600,000 in the ride, 1.4 million with the town. New to download: 97 KB (Nayeli's head).
Every lesson page (beginner, advanced, his and hers) and the whole lesson inside the game (phone quality) ran through without an error.

Open
- **Not measured on a real phone** (this machine has no graphics card): how smooth it runs there.
- Nayeli in the street (`town/people.ts`) and Nayeli in the lesson are two figures: same person, not the same head. The lesson's head (`surf-coach-head.*`) could be used for both.
- The first picture on the sand lies in the shade of the palms at that hour.
- On phones the wet hair is coarser than on a computer.
