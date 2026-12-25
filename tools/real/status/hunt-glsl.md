no new light

# Cinematic shaders, both towns

## Repaired

- **A whole material could fail to compile.** glslang 11.7 and 15.2 reject three.js's unused
  `float average(vec3)` as a redeclaration, even in a two-line GLSL ES 3.00 program. Chromium accepts it.
  `light.ts` drops just that declaration when installing the cinematic film. The same line was blanked
  in both startup dictionaries (`public/real/shaders{-s,}.bin`). Decoded and compared all 520 phone and
  523 computer entries, including the unchanged ones. 394 and 393 respectively lost the declaration,
  no caller exists and every other line is identical. The failing material now passes glslang.

- **One bad pixel could spoil a whole patch of the computer picture.** In `stage.ts`
  black gave the lens `top / 0`, positive infinity survived the sum test and produced
  infinity × 0, and a colour such as (4,−2,0) passed it but gave negative luminance
  to the glow logarithm. In `desert/film.ts` a NaN could enter 14 sun or 20 boost
  samples. Reject invalid inputs, divide by at least the positive highlight ceiling,
  bound the log input, and use level zero for single-level targets on diverging paths.
  Adjusted the matching desktop startup programs. Compared the old and new lens,
  glow, ray and boost equations for all 31,744 nonnegative finite half-floats in
  permuted RGB triples at four exposure limits, zero differences. All 343 triples
  drawn from NaN, ±infinity, −2, 0, 1, 65504 now gave finite filtered samples.
  glslang linked the changed passes, no warnings. No increase in their lengths.

- **Fades, edges and masks could invert or vanish on other drivers.** GLSL ES leaves
  `smoothstep(a,b,x)` undefined for `a >= b`. Found 518 falling literal calls (including
  the learner's `S` helper) and 114 computed ones in 80 files under `src/game/real/`,
  from `materials.ts` and `surfaces.ts` to the learner, trees, water and small games.
  Negating all three arguments keeps the same cubic with ascending limits. A strand's
  width stays positive past its end (`surfaces.ts`), a lamp's filter has a minimum
  width (`life/air-lamps.ts`), and an empty tree cell in a reflection cannot give two
  equal heights (`town/glass.ts`). For nonempty intervals 518 original pairs plus 256
  narrow intervals, 1,281 inputs across and beyond each, gave 991,494 identical float32
  results. On the base, `node tools/real/check_glsl.mjs` flags 518 falling literal
  intervals and 13 lines of suspect Gaussian powers. Now 2,147 literal intervals,
  2,750,307 matches, zero flags.
  Updated the matching expressions in both startup lists. Compared with the base,
  none of their 1,043 program pairs has more text.
  Some standalone shaders outside the startup lists cost one or two extra characters
  per falling ramp. Trimmed spaces alongside them in `surfaces.ts`, `drive/marks.ts`,
  `games/{billiards-things,cinema,karaoke}.ts` and `grotto/{beams,relics,water}.ts`.
  22 captured stages lost two characters each, identical tokens, all linked.
  The taxi arrow also saves two spaces against a one-character increase.

- **Dark seams or missing highlights on the learner, road, cars, water and in the cave.**
  Negative bases of `pow` are undefined even for exponent 2. In 19 squares the inputs
  include signed distances (e.g. `hero-folds.ts`, `hero-skin.ts`, `desert/land.ts`,
  `town/basin.ts`, `surfaces.ts`, `guide.ts`) or a rounded cosine. Used three's
  `pow2`, the existing Gaussian or multiplication. Also bounded the cosine in
  reflection powers in `materials.ts`, `cars/paint.ts`, `desert/car.ts`, `far/surface.ts`,
  `games/billiards-things.ts`, and `grotto/{alux,dress,rock}.ts`. Normalizing
  (i,j,73) for i,j from −100 to 100 and dotting with itself in float32 gave 5,248
  values above 1 (up to 1.000000238). The base now stops at zero. 262,400 signed
  squares matched |x|² including 131,072 negative inputs, and 114,702 reflection
  powers matched across valid cosines. Both startup lists still fit the original sizes
  per program. The only glslang errors there are the eye names below.

- **The surf could send infinity from one vertex to the next.** The wave mesh in
  `surf/water.ts` extends past 760 m. With crest at 0 and cap 1, the exponential
  in `phaseOf` exceeds float32 range in 32 of 251 phone columns and 52 of 447
  computer columns. Even the JS double overflows in the last column. For a gap
  above 12 return the linear phase, where the correction is below 10⁻³⁶, before
  calling exp. Changed both computations and the two startup dictionaries. Over
  106,509 phase/cap combinations 48,191 nonfinite results became finite, all
  other float32 results were identical and the greatest error against a stable
  double reference was 1.84 × 10⁻⁷. The grid is in `check_glsl.mjs`.

- **Cutout edges could choose an arbitrary level of texture detail.** In the startup
  texts alone, 197 distinct shaders could discard fine detail before their colour
  lookup, 20 plant shaders before their maps and six water shaders before computing
  slopes or foam. `materials.ts`, `sway.ts`, `town/glass.ts`, `rooms/greens.ts`,
  `west/{ends,ground,rock}.ts`, `green/{look,pictures}.ts`, `far/surface.ts`,
  `town/water.ts` and `surf/{spray,water}.ts` now keep neighbours until the gradients
  are available. Moved the road paint and wet rock reads before the branch. Passed
  explicit gradients for distant relief, billiard numbers and rock reflections.
  For the latter, unwrap both coordinates across the angle seam. Clamped the footprint
  before log2 on flat UVs (e.g. plain leaves), also in `life/zoo.ts`, `grotto/dress.ts`
  and `games/billiards-things.ts`. Updated the matched startup entries.
  A 257² grid gave identical mask/paint results in 264,196 combinations and identical
  atlas coordinates in 264,196. Of 66,049 angular differences, 65,921 were unchanged
  and 128 crossing the join took the short way around (largest old jump 40.16, now
  at most 5.03 on those pairs). 96,000 positive footprint and bias combinations gave
  the same levels, zero now has a defined level. Rechecked the lookup order in the
  expanded shaders, linked them, no new errors or longer startup pairs.

- **Undefined angles at centres and a vertical view of smoke.** At a hub centre
  `cars/paint.ts` had both `atan(0,0)` and a valve width divided by zero. The same
  angle singularity occurs on axes of round details in `pool/scene.ts`,
  `hero-skin.ts`, `grotto/alux.ts`, `life/air-water.ts`, `town/{basin,streets}.ts`
  and at the sky pole in `light.ts`. Defined the centre angle as zero, bounded
  the hub denominator and the ball cap's acos input. In `life/air-smoke.ts` reject
  fully faded particles before dividing by distance, and use an X axis when the
  view is vertical. In `desert/sky.ts` take cloud gradients before the altitude
  branch and use level 0 for the single-level sky map. Unwrapped the pool and
  desert cloud angle differences. Grid x,z = −128…128 divided by 128 gave 66,048
  identical off-axis angles and widths. The origin is finite. 65,921 differences
  stayed the same and 128 crossing the join are now ≤ π/4. Across three heights
  198,146 smoke directions were finite, the one at the camera faded out. Both
  startup lists passed the size and compiler checks above.

- **Unused tyre smoke particles divided by zero.** `drive/spray.ts` draws a full
  batch as soon as one puff is live. The other 79 phone or 199 computer slots
  initially have birth time −1,000,000 and lifetime zero. Compare elapsed time
  to lifetime before computing the fraction. Updated both worker lists. Across
  all six particle kinds, 33 lifetime factors and 2,049 times per factor (405,702
  cases), the same 202,752 live samples survived with identical ages. Every
  unused slot now exits before division. Surf spray uses a nonzero sentinel.

- **Aiming discs could flicker in billiards.** At the four UV pairs (½ ± 1/256,
  ½ ± 1/256) the radius is 0.011048543 in every lane, so `fwidth(r)` is zero.
  Both ring edges were −0.028000000864 in float32. In `games/billiards-things.ts`
  a width of at least 10⁻⁹ separates the edges. Across 512 widths and 1,025
  offsets, 131,200 undefined cases now have finite coverage and all 393,600
  defined results matched. All six captured ring variants linked and lost four
  characters each. Added the edge comparison to `check_glsl.mjs`.

- **Avoided startup misses after these edits.** The worker warms exact shader texts.
  Against the town and sample captures, 344/520 phone and 323/523 computer entries
  matched after the first edits. In each list I aligned whitespace in 51 entries
  (50 blank line or indentation differences and one learner garment), and kept
  seven entries for eyes and teeth identical to the reserved original materials
  apart from the shared unused helper. Their ramps had also matched learner or
  surf expressions. Now 398 and 377 entries match. All 1,043 vertex and fragment
  lengths separately stay within the originals. The attributes, sampler records and
  147/185 drawing modes are identical. Packed downloads grew by 720 and 814 bytes.

## Found, left to the people team

- **44 eye material names fail on glslang.** Across both games, 221 program pairs
  (20 of them in the startup dictionaries) have an embedded `#` in the generated
  `#define SHADER_NAME person-casteye…` on both stages. `cast/face.ts` puts hex colours
  in the key and `person.ts` copies it to the material name. Chromium accepts it.
  Keep the cache key and use a plain diagnostic name like `person_casteye`. Changing
  only that define in temporary copies got every pair through the same translator.
  `glsl_limits.py` repeats this test, measures the resources, reports the original
  failure and exits with status 1.
  The shared hunt brief reserves those files. There are also 62 falling literal
  smoothsteps in the reserved files including Don Rigo, and signed squares in the
  face oil mask (`cast/face.ts`, vQ.x and vQ.y−1.60). I left these to the people team.

## Precision and coverage

- `stage.ts` accumulates seconds as JS numbers. At two hours the highp float32
  spacing is 0.488 ms. For 3,601 frames at 60 Hz ending at 7,200 s, no repeated
  phases at 40 rad/s, maximum sine error 0.02084 versus double. The two grain
  counters cycle at 61 frames and desert heat time at 500 s. Float32 sine-hash
  grain over 128² pixels gave 2,086 distinct values at both (0,0) and (3000,2040),
  means 0.497 and 0.499. The one explicit mediump sampler in town glass is for
  colour. The other medium defaults I found were three's cube direction conversions
  (CubemapToCubeUV and PMREMGGXConvolution). Metres, time, depth, pixel and noise
  coordinates in the look use highp.
- The pavement hash `mh` in `materials.ts` at 43 cells per metre loses variety
  with distance. On 128² lattice samples, 6,837 distinct results at the origin,
  1,411 near (84,−14), 395 at (−44,−68), 135 at (−106,−30). Means remain between
  0.49 and 0.52 at these four points. I kept the original pattern. Reseeding would
  change wear marks throughout the streets and I found no failure of the picture.

## Sound on inspection

- Tested 3,503 distinct pairs with Chromium WebGL2 and glslang 15.2, including both
  startup lists and the texture encoders. Chromium linked all 3,503 with empty
  program and shader logs. glslang linked 3,282 unchanged. The only failures
  involved the 221 pairs with the eye names above. Zero warnings or budget overruns.
  The heaviest by resource were `real-w-kaanslab` with 16 fragment textures (at the
  limit), `person-beast-moth` with an estimated 14 of 15 varying
  rows and `real-glass` with at most 120 of 224 fragment uniform vectors. Longest
  vertex 34,610 characters (`person-wear-mbfh`), fragment 119,905 (`car-solid`).
  Counted active uniforms using fragment reflection, matrix columns and array sizes,
  charging even a scalar or sampler one vector. Packed flat and smooth inputs separately.
- Three unrolls the live shadow map accesses. No changing index into an active sampler
  array. `cars/garage.ts` caps the dent loops at six, `pace.ts` gives the lens
  20/30/44 samples and nearby shade 7/9/12. Checked the filled outputs of the surface
  generators, glass/tree and roof intersection functions and the underwater view.
  The texture encoders clear their packed words before OR-ing and assign both endpoints
  even for a constant block. Linked BC3, BC7, ASTC and the comparison pass both with
  and without PILE using the actual `program` function from `squeeze.ts` with a
  shaderSource recorder. All eight passed, including the variants the browser skipped.
- `tools/real/heavy.sh npx tsc --noEmit -p .` exited 0 with no diagnostics.
  No geometry, light maps, resolution or draw counts changed. As a size check,
  concatenating the changed game sources in path order gave 443 fewer bytes,
  or 2,394 more after gzip. This is an estimate before bundling.

## Scope and method

- Based on `realistic-sample` at `b36f432e5`. Maple Harbor uses the shared `src/game/real/` here.
  There is no `src/editions/en/game/real/` in this checkout. I used the hunt branch and handover
  instructions in place of the older shared-branch workflow in WORKING.md.
- Tools run on Linux, Chromium with software WebGL2 and the phone or computer settings, plus standalone
  glslang. These tests can show a portability error but cannot say which physical phones display it.
- The startup worker uses the packed lists, which I expanded separately. They were
  already behind the live source in places (e.g. the old damp-sand ramp). I updated
  matching shader text, kept the draw records, and avoided replacing the lists with
  a partial capture. Use the normal `shader_list.mjs --route` refresh before release
  after the other hunts land. An unmatched entry costs warmup time.
- Used each edition's Vite game server with world styles on. Captured the sources
  sent to WebGL2 on a town route, during preparation and rendering of all 26 rooms,
  and in the six room games, surf, cave, western shore, tour, desert, cars, street
  life, wheels, riders, pool and lotería. Added the Spanish surf lesson and cinema.
  The English lesson and cinema sample drivers request the Spanish `NPCS.surf.look`
  and cannot run as English pages. Kept the shared water in both. The initial
  town runs used Chromium's
  actual compiler. For broad sweeps `--offline` saves both original shaderSource
  arguments at link time and gives the software driver tiny stand-ins. The full
  texts go to glslang and, separately, to a fresh Chromium WebGL2 context
  for compilation and linking with LINK_STATUS and log checks. The capture hook
  suppresses draws. Numbers and source comparisons above are the picture checks.
  Totals count distinct vertex and fragment texts collected over the hunt, including
  earlier revisions, the final startup lists and the last whitespace and ring changes.
  A single playthrough uses a subset that varies by route and build.
- Extended the capture with `people` for both learners, their swim materials, Rigo,
  surfers, boards and everyone in the shared `cast/people.ts` list under room light
  and sun. For `drive`, used three's compile step on `drive/{marks,effects}.ts`
  to include the taxi lane, bay, tyre spray, traces and foam even when hidden.
  Each of the four driving checks emitted 11 pairs.

The browser captures alone contain 3,214 distinct pairs. Edition and tier sets
overlap. The rest of the 3,503 come from the startup dictionaries, encoders
and the late checks described above.

| Browser setting | Puerto Colibrí | Maple Harbor | Shared by both |
| --- | ---: | ---: | ---: |
| Phone | 1,274 | 1,194 | 878 |
| Computer | 1,400 | 1,312 | 920 |

To repeat, use the matching GAME_PORT and change es/phone for each edition and
tier. The second command should report the reserved eye names until fixed.

```sh
CHROME=/usr/bin/chromium GAME_PORT=5311 node tools/real/glsl.mjs /tmp/glsl es phone town inside games out tables extras people drive --offline
python3 tools/real/glsl_limits.py /tmp/glsl public/real/shaders*.bin
node tools/real/check_glsl.mjs
```
