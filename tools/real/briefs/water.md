# In the water: what the two wear, how they swim

You are a senior character artist and animator who writes three.js. The owner of the game, Tomas, wants several chats to work side by side on 24 December 2026, each on a machine of its own, until
Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md`,
`tools/real/status/sea.md`, `surf-2.md`, `surf-rider.md`, `games-C.md` and `hero.md` first; their rules always hold.

The town lies by the sea, and one can go into the sea, the hotel's pool, the cenote and the grotto's lake. Today both main characters do that in their street clothes. Make it right:

1. **What they wear.** In the water, and on the way out until they are dry: he in swim shorts to the middle of the thigh, she in a sporty swimsuit in one piece with short surf shorts over it, both in the
   colours of their street clothes; decent, elegant, as in a good travel catalogue. The surfer's clothes (`src/game/real/surf/`, `hero-wear.ts`) are there already: use what fits. The change is made where
   nobody sees it: while the camera goes to the water's edge and their feet are under water, or by the game's own fade; never a pop in view. Out again: the street clothes come back after some 20 s away from
   the water, unseen. A bag or shoes don't stay in the hand.
2. **Wet.** Skin and cloth darker and shinier, hair in strands (`surf/wet-hair.ts`), drops that run off, wet footprints on stone and wood for a minute, dry again after a while.
3. **How they move.** Wading (the deeper, the slower, arms up at hip height), letting themselves in, treading water, crawl with a proper body line, slow breast stroke, diving from the surface with a kick, coming
   up and wiping the face once. Her way and his way. No hand through a thigh, no feet through the floor of pool or sea, the water's line round the body with rings and a little foam (`RINGS` in `town/basin.ts`).
4. **The camera** in the water: low, a hand above the surface, never half in; under water its own light, colour and bubbles (see `sea.md`).
5. The pool's ball game, the boat's ladder, the cenote's steps, the surf lesson: all of them once from start to end, computer and phone, with a row of pictures.

The heads, hair and street clothes of the two are being worked on by the hero helper at this moment (`hero-skin.ts`, `hero-hair*.ts`, `hero-wear.ts`, the packs `public/real/hero-*`): don't change those, put what is yours
into files of its own (`hero-swim.ts`, `hero-swim-move.ts`) and hook it in with a line or two. Phones: at most 0.15 MB more to fetch.

Share each finished step (`tools/real/share.sh`), keep `tools/real/status/water.md` up to date. Before you stop: a film of 30 s (into the sea, swimming, out again; the pool), sent here with SendUserFile, and a short
summary in simple English for Tomas (a language teacher, not a programmer).
