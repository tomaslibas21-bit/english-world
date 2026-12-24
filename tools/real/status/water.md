# In the water

What the two main characters wear in the water, how wet they get, how they move in it, and where the camera is.
All code; the shapes of their swimwear and the skin that street clothes hide: `public/real/swim-*` (man 141 KB, woman 108 KB on a phone,
fetched only near water).

Files
- `src/game/real/hero-swim.ts`: `makeSwimmer`: swimwear, the skin under it, wet hair (his pushed back, hers a tied tail that swings), wet skin
  (`soak`: how wet, up to what height, how fresh). Street clothes are only out of sight (layer 31); `hero.ts` knows nothing of all this.
- `src/game/real/hero-swim-change.ts`: `Bather`: when they change, the close look at their feet that hides it, drops, wet footprints (`Prints`),
  the pool's camera. `cinematic.ts` gives it a `Moment` a picture: how deep the water is, whether they swim, dive, are in the air.
- `src/game/real/hero-swim-move.ts`: `Strokes`: treading, breaststroke, crawl with a breath, under water (he pulls and kicks like a frog, she like a
  dolphin), the dive from the surface, letting oneself in, wiping face or hair on coming up. `sea/crew.ts` uses them, so sea, pool and cenote share them.
- Hooks: `sea/shore.ts`, `sea/wet.ts` (materials under water), `pool/scene.ts`, `west/swim.ts` + `west/hook.ts` (`depth`: the cenote).

Rules
- In: deeper than 17 cm, or swimming. The picture goes down to the bare feet for 1.15 s; in a jump from a ledge to the splash, from low over the water.
- Out: 20 s after the last water, again behind a look at the feet; it waits until nothing stands in the way. A door, a ride, a jump to another
  place, a game or the surf lesson changes them unseen. (The surf lesson has suits of its own.)
- Wet for about 23 s, what is higher dries first; footprints on stone and wood for up to a minute, none on sand and grass.
- Under feet in bright water the soft shade is only a quarter as dark (`userData.shade`, `soles.ts`).

- On phones the main characters' skin has several lists of triangles in one index, chosen by distance (`cast/coarse.ts`). In swimwear `undress` in
  `hero-swim.ts` cuts them (always the full one). Whoever changes how that skin is drawn: look at both once in the water with `PHONE=1`, from near
  (on 24 Dec from 22:41 to midnight they had neither head nor hands there).
- Cloth lies 13 mm (computers 5 mm) nearer to the eye in depth only, so that no skin comes through a strap when an arm goes far back.

Looked at in the game (24 Dec): sea, on foot, swimming, diving, out again; hotel pool; its ball game; off a boat and on again; the cenote by its
steps and from the ledge; the surf lesson. Man and woman, computer and phone. No shader errors. Both figures together stay under 50 000 triangles on a phone.

How to make the packs again: `tools/real/swim_wear.py` (drapes the cloth on MPFB's CC0 body, `MPFB_DATA`), `swim_pack.py`, `swim_skin.py`.
How to look: in the studio (`sample.html`) the options `"swim":0..1`, `"under":true`, `"sea":{v,turn,dive,wade,bed}`; in the game
`tools/real/sea-game.mjs` (`BATHER` in the browser is the `Bather`; `BATHER.look={kind:'in',t:-100,at,from}` puts the camera anywhere).

Open
- The boats have no ladder in the game: one goes over the side, and stands in the boat again at once.
- On the computer up to 2.4 million triangles are in view at the promenade and at the cenote's east side; not from these figures.
- Nobody else (townspeople, children) gets wet.
