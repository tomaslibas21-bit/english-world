no new light

# Approaching trees in Puerto Colibrí and Maple Harbor

I started from `origin/realistic-sample` at 799e83f93. I used the requested 70 minutes as the limit and the second round's rule to push each repair. No separate tomas.md was present. The two towns share the renderer. The sample server chooses its town with REAL_EDITION and the game uses VITE_EDITION.

## Findings

- **Shade can brighten and then darken even on a branch in constant shade.** In `light.ts` the fine shadow fades to white over 5 m. In `materials.ts` the coarse one fades to white in the other direction. The two are multiplied. With both maps black, at the middle this passes 0.50025 × 0.5 of the direct light instead of nearly zero. Even with steady maps the fine weight could change by 29.6 percentage points per metre in the sun's picture.
  - Repaired in `green/look.ts`, enabled for the town in `green/garden.ts` through the optional shadow chunk in `materials.ts`. On leaves and bark, interpolate the measured shade once over 18 m along either ground axis of the sun's picture. Account for the tilt of the sun and keep the existing offset between redraws. Both black now means only the sun's usual 0.0005 leakage. The atlas already uses the coarse map. Left rooms, people, grass and the desert alone.
  - Spanish phone, `--trees --shadows --wide --metres=20`. Both runs had 3,554 tree/metre comparisons. Along avenue, park and square respectively, cases over 2% fell from 19, 18 and 6 to zero each. Worst shares went from 13.88%, 11.01%, 6.85% to 0%, 0.05%, 0%. Spanish computer on the same three paths for 18 m each gave 3,264 comparisons, worst 0.09%, zero cases over 2%. English phone upright over 20 m gave 1,962 comparisons, just one changed pixel in the park, worst 0.01%. This isolates shadows. A shape change is a separate test.
  - The same two maps, now at most 3 fine + 2 coarse reads on phones, 8 + 4 on computers, previously 5 or 12 fine plus up to 4 coarse. Outside the fine picture only the coarse reads run. Generated leaf fragment text 22452 / 23180 → 20777 characters on both tiers and smooth bark 18314 / 19042 → 16666. Vertex text unchanged. `npx tsc --noEmit -p .` passed, as did all five `tests/real-graphics.test.ts` cases.
- **The shapes change quickly too.** `green/herd.ts` gives the change 0.55 s, or 2.75 m at 5 m/s. `green/pictures.ts` also changes the pattern of light on a distant crown at half a view, even between two blended views.

- **Distant trees lose light.** I added `--versions --size=210x210` to `pop.mjs` to force the three models of a tree from exactly the same two views 24 m away with and without direct sunlight. It samples the first town tree of each kind with a picture. Before changing the pictures, the eight Spanish kinds on the phone averaged 105.8 / 106.8 / 76.7 in the sun, 65.7 / 64.9 / 54.4 in sky light alone (display brightness out of 255, equal weight per kind and view). The same palm averaged 114.8 / 114.6 / 76.3.

  - In `green/pictures.ts` I kept the mottling fixed on each crown when the view changes. Before, rounding the view number in the noise seed repainted the whole tree in one frame. On phones I spread the change of side over 16% of a view, formerly 4%. I matched the leaf's openness, colour, and light coming through from behind and compensated for green leaf edges averaged away by the atlas. Same texture lookups and triangles. Generated picture fragment length fell by 230 characters on both tiers.
  - Rerunning the same sample on the Spanish phone gives 105.8 / 106.8 / 99.9 in the sun, 65.7 / 64.9 / 65.0 in sky light. Laurel and almond pictures are now within 2% of their middle version in sunlight. Palm and guayacán still differ by about 20 display values. This does not yet satisfy the per-kind colour test.
- **Palm fronds change position.** For all 95 fronds in the four Mexican palm shapes I compared the ends of the ribs in `green/trees.ts` to the centre line of each simplified strip. The worst miss was 1.66 m on the phone and 1.84 m on the computer. Even the best of the four trees averaged over half a metre. The extra nuts, bark and leaflets take random numbers from the same sequence as the lengths and angles of the fronds.

  - I gave the rib parameters their own sequence, matching the simplified strip. Detail still consumes the original numbers, keeping the same leaflet gaps. Testing `palm(seed, fine)` for seeds 0 to 3, centre of the last row of each strip against the last ring of the rib, the largest miss is now 0.003 m, the rib radius. The 12 leaf triangle counts are identical to the base. Hashes of the four `palm(seed, 0, .42)` shadow shapes match the originals. No rebake. The full game computer walk before the change showed two outlines on the palm above the white building in frames 5 and 6 on the wide avenue.

## Before counts

`heavy_places.mjs avenue-east,avenue-centre,park,square`, Spanish phone, 430 × 932. In the order east, centre, square, park the visible triangles / calls were 156183 / 252, 101078 / 187, 225989 / 211 and 104375 / 164. Shade counted separately by that tool.

The matching Spanish computer run at 960 × 540 gave 628012 / 432, 372092 / 262, 653378 / 376 and 447563 / 251.

## How I measured it

`CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/pop.mjs --wide --metres=18` on the sample server. Omit `--wide` for upright, add `--pc` for computer. The three ways start on the avenue (94, −4) going west, through the park (76, −28) and by the square (4, −23) going east. The tool redraws the previous state from the next camera, then advances detail by 0.2 s, moves the learner 1 m and draws again. This accounts for perspective, parallax and holes between leaves. Fixed exposure, stopped wind and traffic, no film. The phone's shadow update completes at the sample point (`stage.update(0)`). `--out=DIR` keeps the pairs. `--trees` removes the street from the view but keeps its shade. `--shadows` holds tree shapes fixed to separate the two causes.

For the normal walk the tool also holds the old atlas view for the first draw so the change of view counts. The fourth byte of each pixel identifies the plant in this test only. Area is the union of both silhouettes. I count a change greater than 6% of the full display range in Rec. 709 weighted RGB, with lost leaves counted too. The tool lists even one-pixel fragments. In a street view transparent surfaces may mix the labels. I cross-check in isolation.

On the base phone view at 480 × 270 the palm at (62.5, −2.3) changed 73 of 884 pixels (8.26%) in metre 1 and 46 of 915 in metre 2. At metre 6 the guayacán at (57.2, −2.3) changed 39 of 278 (14.03%). The normal Shift run in `steps.mjs` measured 7.4 m/s. Its 3 s title wait missed the form here, so I also used a scratch copy waiting on `button.ts-go`.
