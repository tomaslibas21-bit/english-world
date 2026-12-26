no new light

# Approaching trees in Puerto Colibrí and Maple Harbor

I started from `origin/realistic-sample` at 799e83f93. I used the requested 70 minutes as the limit and the second round's rule to push each repair. No separate tomas.md was present. The two towns share the renderer. The sample server chooses its town with REAL_EDITION and the game uses VITE_EDITION.

## Findings before repair

- **Shade can brighten and then darken even on a branch in constant shade.** In `light.ts` the fine shadow fades to white over 5 m. In `materials.ts` the coarse one fades to white in the other direction. The two are multiplied. With both maps black, at the middle this passes 0.50025 × 0.5 of the direct light instead of nearly zero. Even with steady maps the fine weight can change by 29.6 percentage points per metre in the sun's picture.
- **The shapes change quickly too.** `green/herd.ts` gives the change 0.55 s, or 2.75 m at 5 m/s. `green/pictures.ts` also changes the pattern of light on a distant crown at half a view, even between two blended views.

## Before counts

`heavy_places.mjs avenue-east,avenue-centre,park,square`, Spanish phone, 430 × 932. In the order east, centre, square, park the visible triangles / calls were 156183 / 252, 101078 / 187, 225989 / 211 and 104375 / 164. Shade counted separately by that tool.
