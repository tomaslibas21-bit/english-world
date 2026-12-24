# Games C: boat and open sea, pool, hammock, lighthouse

**The hotel's pool** (24 Dec 15:40): the ball game in the realistic look, computer and phone, played through in the game itself.
- `town/basin.ts`: a real basin instead of the painted sheet: floor, slope, bench, steps, small tiles, a band of tiles with stars along the
  water's line, dark edges where one could stumble. The water is clear: it mirrors sky and hotel, bends the tiles below, takes out the red
  with depth, throws the sun's net on the floor. `RINGS.add(x, z, strength)` makes a ring run over it; `RINGS.body` is who stands in it (they
  throw a shade on the floor). Everything lies `UP` = 15 cm higher than in the game, as all pavements.
- `town/props.ts` `pool()`: coping stones, steel rails at the steps, a ladder, a lifebuoy, wooden loungers, two parasols.
- `pool/scene.ts`: Vale, Diego and Santi (new children in the cast: `cast_people.py`, swim shirts and long shorts) with their beach ball. They play
  among themselves when one only walks past; in the game they scull, look at the ball, reach up for it, laugh, hold their heads when it falls in;
  Santi floats in his swim ring. The learner wades, reaches for the ball with both hands, swims at the deep end. Ring of light where the ball comes
  down (the game's own numbers, `mark`), drops (`pool/drops.ts`).
- `Game.ts`: this look now also draws the mode "pool" (`outside`, `pool()` in `startCinematic`).
- To look at it without the game: `real-sample.html?pool=1` and `S.pool(seconds, cam, look, fov, w, h, {aim, drop, laugh, oh})` (`sample/dev.ts`).

**Boat, open sea, swimming**: done before by the sea's own chat (`sea.md`). **Hammock, lighthouse**: no games of their own (photo spots).

Open
- The learner goes into the water in their street clothes (they get wet); swimwear for the two main characters would be a job for their own chat.
