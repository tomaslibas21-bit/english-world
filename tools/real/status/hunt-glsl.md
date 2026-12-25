no new light

# Cinematic shaders, both towns

## Repaired

- **A whole material could fail to compile.** glslang 11.7 and 15.2 reject three.js's unused
  `float average(vec3)` as a redeclaration, even in a two-line GLSL ES 3.00 program. Chromium accepts it.
  `light.ts` drops just that declaration when installing the cinematic film. The same line was blanked
  in both startup dictionaries (`public/real/shaders{-s,}.bin`). Decoded and compared all 520 phone and
  523 computer entries, including the unchanged ones. 394 and 393 respectively lost the declaration,
  no caller exists and every other line is identical. The failing material now passes glslang.

## Scope and method

- Based on `realistic-sample` at `b36f432e5`. Maple Harbor uses the shared `src/game/real/` here.
  There is no `src/editions/en/game/real/` in this checkout. I used the hunt branch and handover
  instructions in place of the older shared-branch workflow in WORKING.md.
- Tools run on Linux, Chromium with software WebGL2 and the phone or computer settings, plus standalone
  glslang. These tests can show a portability error but cannot say which physical phones display it.
