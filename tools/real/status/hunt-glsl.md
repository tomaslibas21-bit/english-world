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
  results. `node tools/real/check_glsl.mjs` now checks 2,147 literal intervals, zero bad.
  Updated the matching expressions in both startup lists. Compared with the base,
  none of their 1,043 program pairs has more text.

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

## Found, left to the people team

- In 20 distinct startup pairs glslang rejects an embedded `#` in the generated
  `#define SHADER_NAME person-casteye…` on both stages. `cast/face.ts` puts hex colours
  in the key and `person.ts` copies it to the material name. Keep the key and strip
  the hashes from the diagnostic name. Chromium accepts it. The shared hunt brief
  reserves those files. Also found 62 falling literal smoothsteps in the reserved
  townsperson files including Don Rigo. I audited these shaders and left them untouched.

## Scope and method

- Based on `realistic-sample` at `b36f432e5`. Maple Harbor uses the shared `src/game/real/` here.
  There is no `src/editions/en/game/real/` in this checkout. I used the hunt branch and handover
  instructions in place of the older shared-branch workflow in WORKING.md.
- Tools run on Linux, Chromium with software WebGL2 and the phone or computer settings, plus standalone
  glslang. These tests can show a portability error but cannot say which physical phones display it.
