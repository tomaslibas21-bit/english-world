no new light

# Puerto Colibrí street encounters, round two

Started at origin/realistic-sample 44a57e0fd. Only moving things in the Cinematic town. I kept its named people and the checks for sight, room and passing cars. The street game, characters, lessons and recordings are read-only here.

## Lupita and the missing dog

The old lay() drew the game's box dog. In life/pets.ts the original meet() stopped taking dogs once a passer-by had joined, so later visitors would be missed. I brought life/part.ts and life/pets.ts across from hunt/live-strangers e3f2b6321. Four reusable places cover the two passers-by, an arrival and a departure. Empty places clear their dog and lead. The one change to real/cinematic.ts feeds the visitors into the same list.

The shared branch also added accessors to street/world.ts. Here town/strangers.ts reads the existing dog root and lead from TownActor.things in the order set in its constructor. This keeps the actual path and coat. The lost dog sniffs off the lead at the game's search point and can come back when helped. Lupita's lead goes to the nearer hand.

## Reading the order

- I count the 24 IDs in the Spanish street content. The scheduler skips r_cocos even in development because it moved to x16-cocos. Exercise that drawing separately in the test page and keep the shipped schedule.
- The pool children are stationary cast figures at POOL_CIRCLE (pool/scene.ts), standing or seated in a ring. They have no street walk. Keep the walking youngsters for Mateo, the little girl and the cyclist.

Checked the two-child order against TownActor and the heading and lead against Dog.update. The project type check printed nothing. Pictures in progress.
