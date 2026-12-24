# The two main characters

Done
- A studio for people (`real-studio.html`, `src/game/real/sample/studio.ts`, pictures from the shell with
  `tools/real/studio.mjs`): opens in 1 to 2 seconds, shows anybody of ours (main characters, Don Rigo, townspeople) still,
  walking, steered as in the game, on stairs, in the sun or the shade, as single pictures or rows over time.
- New bodies and clothes, made from the start by `tools/real/hero_body.py`, `hero_wear.py`, `hero_pack.py`, `hero_skin.py`:
  he is fit and moderately muscular, in a washed blue linen shirt (open collar with a stand, sleeves rolled up, its front
  tucked in behind a leather belt), light chinos, clean leather sneakers, a watch, sunglasses hung in the open neck; she
  wears a ribbed top, an open flowered shirt, denim shorts with a belt, leather sandals, a fine chain, bangles, small hoops,
  her sunglasses pushed up. The clothes are cut from pattern pieces, sewn and draped by a cloth simulation, so folds, seams
  and stitches are where they belong. Code: `hero-wear.ts`, `hero-pack.ts`.
- Her hair (`hero-hair.ts`): long, loose, a simple parting; 36 strands of 9 points hang and swing (weight, air, head,
  shoulders and back in their way), all locks and single hairs go with them. His: a short cut brushed to one side
  (`hero-face.ts`, with brows and lashes for both).
- Movement (`hero-move.ts`, made from the recordings by `tools/real/hero_moves.py`): a runner's run (`RUN` there: knee and
  hip as measured in people who run at 5 to 6 m/s; 179 steps a minute at 4.4 m/s, 189 at 6, 198 at 7.4: faster is longer
  strides and more flight, a foot stands on 0.9 to 1 m of ground), feet that stay where they stand, on kerbs and stairs too, steps on the spot
  when turning, a crouch, push, leap and landing for a jump; arms that swing past their own clothes. Measured with `S.check`
  (`sample/check.ts`): hands and forearms stay 1 cm and more clear of the body, a standing foot slides under 1 cm, soles are at
  most 0.5 cm in the ground.
- Faces (24 December, noon): lids of a real person's size that lie on the eyeball, eyes with a brown iris behind clear water, a
  dark lash line and shade under the lids, lips with an edge of their own that close at rest, brows, lashes and hairlines of
  hairs as thin as real ones (drawn see-through, `fineMaterial` in `hero-hair.ts`), pores, stubble or freckles, dull and oily
  places drawn when they are made (`hero-skin.ts`: nothing to download), hairlines lower, his ridge of the brow over the eyes.
  The shape comes from `tools/real/hero_face.py`: all measures are in one table there. Both are true to life in the sun and in
  the shade, on phones too.
- His hair falls into strands on top and fades out in the neck; hers lies closer, behind one shoulder and in front of the other.
  His collar is folded down round the neck, his shirt spans the seat behind, his sunglasses rest on the shirt.
- Standing: weight on one leg (hips to that side, the other knee soft), feet turned out 10 to 12 degrees, knees over the feet:
  thigh and calf share one hinge that follows the foot (before, the knee bent 13 degrees inwards of where the leg pointed). A foot
  that points the wrong way after a turn takes a small step. Measured still, just stopped and turned on the spot.
- The flicker at the back of his sneakers (and the spark at her toe in the owner's picture): not two layers, but the one point
  in which the shoe's upper ended at heel and toe. It had no direction, so its light was no number: a black pixel that the
  film's glow turned into a dot with a white ring, now there, now gone. `sheet` in `person.ts` gives such points their
  neighbours' direction, all people's materials and the film's glow refuse numbers that are none.

For whoever moves the learner (`play.ts`, `cinematic.ts`)
- `makeHero(renderer, tier, who, heroFiles(folder, who), field)`; the files are `hero-man.bin` and so on.
- `hero.ground = (x, z) => height`: once, after `makeHero` (page and game do it with `townGround(...).height`). Feet and
  hips find their own way over steps; `root.position.y` may be the eased height as before.
- A jump: before `update`, set `hero.air = { up, vy }` (metres over the ground there, metres a second up or down) and put
  `root.position.y` at the ground's height + `up`; `hero.air = null` when they are down again. For a crouch first, set
  `{ up: 0, vy: 0 }` for 0.1 seconds, then let `vy` begin at about 3 (that is 0.47 m high). Everything else (arms, legs,
  landing, leaping from a run) follows from it. The studio does it: `[0.02, 0, 0, false, true]` in its `keys`.
- On stairs walk at about 0.8 to 0.9 m/s and run at about 1.7: then every foot finds a step (17 cm high, 34 cm deep).
- `hero.chat = true` in a conversation: whoever is not speaking listens (small nods, a smile, looks). `hero.look` as before.
- `hero.pose = "sit" | "stool" | "cup" | "phone" | "call" | "wave" | "give" | "cross" | "pocket" | "hip" | "hair" | "watch" | "hold"`
  (null: nothing). They go into it and back by themselves. To sit they stand with their back to the seat, its middle 0.4 m
  behind them (a bar stool's 0.3 m), `hero.seat` its height. Left alone they do a few of these by themselves.
- `hero.over`, `hero.wind`: for driving (`cars/riders.ts`), her hair streams in it.

Pictures: `/home/claude/wt/shots/hero/`

- Stopping: whoever slows down hard is about to stop: the foot in the air comes down ahead, heel first, where it will stand, the
  hips sink 6 cm and lean back, the other foot follows, the arms swing out. Setting off: 5 to 9 degrees of leaning, short quick steps.
- `tools/real/film-people.mjs` films anybody in the studio at real speed from any side (its head says how).

Next (review 3): the last of stopping, the jump, hips against chest, standing alive, fingertips in
the shade, hair and hem that follow late, a look at the taxi. Then the rest of review 2, phones, things to hold, talking close up.
