# The rider and the boards (surfing)

Done
- Whole bodies for surfing, apart from the town's: `tools/real/surfers.py OUT WORK` (bodies), then
  `skin_surfers.py WORK OUT` (skin). `surf.bin` is shared, `surf-man/woman/coach` are each their own.
- `src/game/real/surf/body.ts` (figure, rash vest and shorts cut from a suit at run time, wet skin, cloth and hair,
  braid and wet ponytail that swing), `rider.ts` (every pose of the lesson, worked out in the board's own space),
  `boards.ts` (long, short, paddleboard, Nayeli's; leash; rack; the rider's shade on the board).
- A page of its own: `real-surfer.html`; pictures and rows from the shell with `tools/real/surfer.mjs`.

How to use it
- `makeSurfer(renderer, tier, id, "<base>real/", field)`; every frame `update(...)`, then `shadow(renderer)`, then
  `boards.cast(surfer.own)`. Give the state `pose` (the rules' own) and `water` (its height there): both make it better.
- `own.uniforms` (ownMap, ownM) is the rider's shade as the sun sees it, for the water too.
- Whoever changes board while up must keep `userData.deck` on the board's group.

Decided
- One rides with the right foot forward: so the chest is to the wave and to the camera, and it is how the game steps
  off (right foot first).
- The trick is a jump with a full turn of the body, not a somersault. A fall goes off to the side away from the wave,
  under for a moment, and up where the rules have the learner (about 1.5 s); the game's own full tumble is not used.
- Paddling follows `stroke` a little behind, so a quick tap still gives a whole pull.

Numbers
- To download: a man 224 KB, a woman 217 KB, each with Nayeli (boards: none, drawn here).
- Triangles, one person: computer 203,000 (man), 235,000 (Nayeli); phone 47,000 to 53,000. A board: 11,000 / 2,000.

Open
- The phone's figures are twice the 25,000 asked for (half of it skin): next would be a lighter body for Nayeli when
  she sits far off.
- Nobody shows teeth: the smile keeps the mouth closed.
