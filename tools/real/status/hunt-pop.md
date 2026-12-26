no new light

# Approaching trees in Puerto Colibrí and Maple Harbor

I started from `origin/realistic-sample` at 799e83f93. I used the requested 70 minutes as the limit and the second round's rule to push each repair. No separate tomas.md was present. The two towns share the renderer. The sample server chooses its town with REAL_EDITION and the game uses VITE_EDITION.

## Findings before repair

- **Shade can brighten and then darken even on a branch in constant shade.** In `light.ts` the fine shadow fades to white over 5 m. In `materials.ts` the coarse one fades to white in the other direction. The two are multiplied. With both maps black, at the middle this passes 0.50025 × 0.5 of the direct light instead of nearly zero. Even with steady maps the fine weight can change by 29.6 percentage points per metre in the sun's picture.
- **The shapes change quickly too.** `green/herd.ts` gives the change 0.55 s, or 2.75 m at 5 m/s. `green/pictures.ts` also changes the pattern of light on a distant crown at half a view, even between two blended views.

## Before counts

`heavy_places.mjs avenue-east,avenue-centre,park,square`, Spanish phone, 430 × 932. In the order east, centre, square, park the visible triangles / calls were 156183 / 252, 101078 / 187, 225989 / 211 and 104375 / 164. Shade counted separately by that tool.

The matching Spanish computer run at 960 × 540 gave 628012 / 432, 372092 / 262, 653378 / 376 and 447563 / 251.

## How I measured it

`CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/pop.mjs --wide --metres=18` on the sample server. Omit `--wide` for upright, add `--pc` for computer. The three ways start on the avenue (94, −4) going west, through the park (76, −28) and by the square (4, −23) going east. The tool redraws the previous state from the next camera, then advances detail by 0.2 s, moves the learner 1 m and draws again. This accounts for perspective, parallax and holes between leaves. Fixed exposure, stopped wind and traffic, no film. The phone's shadow update completes at the sample point (`stage.update(0)`). `--out=DIR` keeps the pairs. `--trees` removes the street from the view but keeps its shade. `--shadows` holds tree shapes fixed to separate the two causes.

The fourth byte of each pixel identifies the plant in this test only. Area is the union of both silhouettes. I count a change greater than 6% of the full display range in Rec. 709 weighted RGB, with lost leaves counted too. The tool lists even one-pixel fragments. In a street view transparent surfaces may mix the labels. I cross-check in isolation.

On the base phone view at 480 × 270 the palm at (62.5, −2.3) changed 73 of 884 pixels (8.26%) in metre 1 and 46 of 915 in metre 2. At metre 6 the guayacán at (57.2, −2.3) changed 39 of 278 (14.03%). The normal Shift run in `steps.mjs` measured 7.4 m/s. Its 3 s title wait missed the form here, so I also used a scratch copy waiting on `button.ts-go`.
