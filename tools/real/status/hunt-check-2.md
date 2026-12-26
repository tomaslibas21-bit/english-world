no new light

# Second check of hunt-old-look and hunt-glsl

## Repairs

**A momentary error silently changed the game to Blocks.** The join at f21cfcfba
kept the savePlace guard and the special Retry for a broken script in App.tsx.
Game.startCinematic caught the veil import error before either could help. On
the joined game a first 500 or half a veil chunk with HTTP 200 left a working
flight but a Blocks airport, four times out of four (es phone woman and en
computer man). This is different from the first round's orphaned Skip button.

In src/game/Game.ts only the trial loader changed. It now repeats a failed
request once while still on the same visit. A SyntaxError needs a fresh document,
so it goes through the existing startup alert and Retry instead. Kept hunt-code's
abort, timeout and ordinary renderer fallback for continuing network trouble.
With a first 500 the es phone requested veil twice, had a live game.flight
behind Skip and reached a Cinematic airport without another click. With a cut
file it offered Retry, fetched the file again and started a live flight.
The first cut run hit my outer time limit during landing. On the rebuilt game
I repeated it without that limit. Skip took the learner to the Cinematic
airport. TypeScript passed.
Use tools/real/bad_line.mjs 500 /assets/veil- or replace 500 by cut, with
GAME_PORT and DIR pointing to the appropriate styles build. Added --man and
--require-cinematic to bad_line.mjs. A fallback is useful in general, but on a
probe for a specific fix it could give a false pass. The latter option checks
that a matched request was interrupted and the intended camera is present. It
failed as expected on the earlier English build with a 500. It passed on
the rebuilt English computer game. Go, first 500, second request, live flight
and airport with a working Cinematic camera. For these transfer
and settings probes I used scratch copies with draw calls suppressed and tiny
shaders, sometimes skipping shader prewarming, and selected Man for the second
learner. These are control and network checks, separate from the picture runs.

**A cached error could still cost the learner the whole look.** The join kept the early
shapes rejection handler in stage.ts. The newer loadPicture in src/game/real/thrift.ts
tries three times but lost 7b75b0c60's fresh address. This affects the sky needed at
startup, both sheets of each town light, rooms and people. I served HTTP 200 HTML with
max-age=600 before a good WebP. Chromium made only one network request per path and
all three loads failed, even though a good file was available. Playwright routing turns
off caching so the old bad_line run would miss this. Each retry now gets its own query
before any fragment. No change to a healthy request, the wait times or the retry limit.
All three pictures decoded at 2048 pixels wide (2, 3 and 2 actual requests). On the
game dev server run CHROME=/usr/bin/chromium GAME_PORT=5311 node tools/real/picture_retry.mjs
for the two consecutive bad responses with an existing query and fragment. Passed, as
did tools/real/heavy.sh npx tsc --noEmit -p .

**The other edition was packed with every build.** f21cfcfba kept the trial
switch but dropped the voice, sticker, sound and title filters from f686c54af and
de883e2a8, along with their checks. Both ordinary builds passed the shortened
check. The original check caught card-slide-1 in es and pool-call-left in en.
Both had all three audio directories. These are publication bytes, not a first visit.

Restored the filters in vite.config.ts with the current realFiles overlay and the
voice choice from content/voices.ts. Kept shared stickers, road skies, ball splashes
and the English worker overlay. In tools/real/page-editions.mjs removed the stale
English prefetch of the tropical birds (townSounds.ts is false, Game.ts passes it
to audio.ambience). The English market no longer calls the Spanish card table
(cinematic.ts, EDITION.id guard). Restored tools/real/check_dist.mjs and compared
both learners, field and both startup lists byte for byte with the right edition.

| Vite 8.3, bytes on disk | before, switch off | after, off | after, styles on |
| --- | ---: | ---: | ---: |
| es | 368772711 | 128597386 | 208535508 |
| en | 297053139 | 47302655 | 127873823 |

VITE_EDITION=es or en, npx vite build, with VITE_WORLD_STYLES unset or 1.
All four passed node tools/real/check_dist.mjs DIR es or en (add --styles for
the trial builds). 1526, 771, 2533 and 1789 files respectively. These numbers
are for the filter change alone, before the picture retry code was rebuilt.

**Speckles alongside a surfboard or boat.** In both surf/water.ts files 71be0a5df
cuts out the water after the foam reads but before sunlight (two implicit ripple
lookups) and flash (dFdx and dFdy of the normal in town/water.ts). A lost neighbour
makes those gradients undefined. In the shared file 74890a7e7 also cuts out the
same pixels at the end. The English overlay had only the earlier copy. The four
startup lists had the same fault. Kept one copy after the last gradient in both
sources. Only the six corresponding fragment sequences changed in the lists.
The masks depend solely on uniforms and the interpolated position. Comparing one
and two applications over 257 by 257 positions, five heights and both modes kept
486652 of 660490 in each, with zero changes.

EDITION=en node tools/real/check_glsl.mjs now checks both files. Two errors
before, zero after. Decoded all changed texts, checked the exact removal or
move, then linked all six with glslang 11.7 (zero warnings, at most 5 fragment
textures, 5 varying rows, 42 fragment uniform vectors). Each es fragment lost
1031 characters, en 95. Files gained 5 or 6 compressed bytes each. No vertex,
attribute, sampler or draw state changed. TypeScript passed.

**Room marks at the walking camera cut and the centre of a cup ring.**
The general gradient and polar fixes missed rooms/grime.ts. In the walking
view a quad can straddle the camera cut (e.g. distances .339 and .341 from
the sight line at st=.5 with uSeeA.w=.34). It discarded one side before
fwidth(q) on the other. The ring and painted compass rose also ask for
atan(0,0) at q=s/2. These are undefined on a conforming driver. I didn't
see a bad pixel on this machine.

Measured width before the cut and defined the central angle as zero. In
a 257² grid over [−1,1]² for two sizes all 132096 off-centre results matched.
Changed exactly one real-grime fragment per startup list, six characters
shorter. All four match the live source. Both distinct pairs linked cleanly
(4 varying rows, 3 fragment uniform vectors). Added the order check in
tools/real/check_glsl.mjs, one error before and zero after. TypeScript passed.

**The same zero angle on the cactus and the hand-polished floor.**
In rooms/greens.ts the little star of spines has no angle at its centre.
One float32 example is vMapUv=(10.5, 0.3933333456516266). The derived q is
(.5, 3.5), so both components of g are zero. In rooms/pulido.ts the trowel
arcs have the same problem. With q=(−1.3996739387512207, −1.0240124464035034)
the float32 fractional parts equal the two hash values, so fc is zero.
In both cases the angle influences the colour. Use zero only at the centre.
The 257² grid with both radial scales gives 132096 equal off-axis angles.

The floor has no entry in these startup lists. Updated the one affected
plant program in each. Four packed and three live programs (five distinct
pairs) linked with glslang 11.7, no warnings. At most ten fragment textures,
seven varying rows and 63 fragment uniform vectors. The plant lost two
characters, floor length held. Repeated the actual phone rendering from the
door of Tienda El Faro (gas-station, 43987 triangles) and the office (43668).
Checked the views and crops. No broken floor, leaf or shadow. Three shader
hashes in the live links exactly match the checked texts for real-leafy2,
real-cemento-faro and real-grime.

## Findings outside my repair area

- In the four packed lists I found no remaining float average declaration.
  The lists do have materials with # in the diagnostic name from person.ts
  and cast/face.ts. glslang 16.6 rejected 38 of the 1327 distinct packed
  pairs. Changing only SHADER_NAME in temporary copies got all 38 through.
  There are 10 such names across the lists. Chromium accepts them in the game.
  The live reserved sources still have 27 nonascending literal ramps (13 in
  folk/look.ts, seven each in person.ts and rigo.ts). All 279 captured fragments
  with a literal ramp issue were person-* materials. The hunt reserves those
  files and the townspeople's appearance for another team. Keep the colour
  cache keys, use a plain diagnostic label and refresh the lists together.
- The active spoken turn still closes on a settings reload. No live turn
  is in the save, and changes to lessons are outside this check.

## Other checks

- tools/real/old_look.mjs es 5411 5413 and en 5412 5414 on the ordinary
  builds of the starting tree and the filtered ones. All ten camera draw and
  triangle counts, 180 steps and hashes matched within each edition. The hashes
  start with 3e1e3a04 and aadda0b0, as in round one. Peak 343848 triangles.
  A second check with loads.mjs --off --skip --list from Go through 25 seconds
  after landing saw zero real/ or Cinematic requests. The es phone man saw
  68 URLs, 3583041 bytes by landing. The en desktop woman saw 54 URLs,
  2435121 bytes by landing. Both landed with the ordinary renderer. Timing
  varies, so the 54 URLs need not match the previous hunt's 61.
- tools/real/change_look.mjs on the Spanish phone (woman) and English computer
  (man) with the passport lesson open. Both switches saved airport at
  (−13.75, −7.4), heading 3.14 and text size 1.3, keeping café progress.
  Passport visits advanced from 1 to 2 on starting the lesson again. After
  Continue the right camera was present then absent, x still −13.75. The
  conversation itself still closes.
- Real drawings from near the entrance, 640×360. Checked the station (es,
  52322 triangles), Threads (en, 31016), post office (es, 28217), pharmacy
  (en, 40190) on phone and museum (en, 87949) on computer. Lit backgrounds,
  window light, cutouts, floor marks and exhibits present in the five views.
  No empty black materials or shader errors. These first views preceded the
  room fix.
- Imported the actual worldStyles.ts with the switch both ways. 84 choices
  (six saved values times seven query cases times two builds) gave the intended
  priority, including unknown values. startFleetTransfer with a local 3350 ms
  response timed out on the ordinary path and returned the whole body with
  bePatient(60000).
- Repeated the float32 grids. Over all 31744 unsigned finite half values
  permuted across RGB at four limits (.5, 1, 4, 24) no change in lens
  capping, glow clamping or desert samples. All 343 exceptional triples
  yielded finite filtered values. Found the same 5248 normal dots over
  one (maximum 1.000000238), 65921 unchanged angles between neighbours,
  128 seam crossings now at most π/4, 198146 finite smoke directions
  and 202752 unchanged live tyre ages out of 405702. At the two-hour
  boundary (7200 s), 3601 samples at 60 Hz and 40 rad/s
  gave zero repeated phases, max sine error .02084. The pavement hash
  still gives 6837, 1411, 395 and 135 distinct values on the four 128²
  grids. There is no evidence for reseeding all the street wear. The two grain
  checks still gave 2086 values each, means .497 and .499. With a positive
  footprint from 2⁻³⁰ up to 2³³ and three biases, 96000 log comparisons
  agreed. The zero case now has a defined lower bound.

- Checked six fresh titles at 430×932. The builds with trials off ignored
  ?style=cinematic, and the two Blocks titles in trial builds had the same
  counts (one old deck image and request in es, six in en). Both film titles
  had zero of those elements and zero requests. The title repair stands.
- Took the shaderSource strings before the offline substitutions. All 26
  Spanish rooms, the room games, both learners at the studio and surf model,
  then driving, surf water, desert and grotto for both editions at both tiers
  plus Spanish cinema. Each drive run yielded 11 pairs. The five neighbouring
  rooms also contributed real links. 896 distinct captured pairs overall.
  This is targeted coverage. A Vite restart interrupted a library game sample.
  The room itself loaded. I did not repeat the entire cast sweep.

- Comparing every expanded entry with edb71bce7, 1936 pairs across the
  four lists. Only 14 fragments changed, all shorter. No vertex or draw data
  changed. The lists together gained 68 compressed bytes. All six captured
  surf-water fragments have just the two final cuts. The sample and startup
  versions differ in shadow and rider defines. I kept the startup choices.
- GLSLANG pointing at glslangValidator 11.7, python3 tools/real/glsl_limits.py
  CAPTURES public/real/shaders*.bin public/real-en/shaders*.bin. 2088 distinct
  pairs in this run, one failing eye name (passed with just the temporary
  label change), no warnings or overruns. Peaks of 16 textures on real-w-kaanslab,
  14 varying rows on person-beast-moth and 120 fragment uniform vectors on
  real-glass. The last two centre guards were linked separately as above.
  The newer compiler is stricter about names. Both identify the same cause.
- Rebuilt both games on and off after the loader and grime edits, before the
  last two centre guards. All four passed check_dist. Same file counts as
  before. 208534688 and 127873917 bytes for the two trial directories.
  Both ordinary directory sizes held exactly.

## Scope

I took the assigned 50 minutes over the general 90. Starting tip edb71bce7 matches
origin/realistic-sample. I compared the two first round histories from b36f432e5
through 6acd320a3 and 94f05aad4, including git log --stat, against this join. I tested their repairs
on the join and left the lessons and other branches alone.
No tomas.md in the hunt folder. I treat both the shared code and Maple Harbor's
new overlay as live. Chromium uses software graphics here.
