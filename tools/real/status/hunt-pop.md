no new light

# Approaching trees in Puerto Colibrí and Maple Harbor

Branch `hunt/pop` on `origin/realistic-sample` at 799e83f93. I used the requested 70-minute limit. The isolated shadow test passes on both tiers in both towns. The full 2% area and per-kind colour targets remain open.

## What changed

**A dark crown lit up between two shadow maps.** The 5 m fine transition in `light.ts` faded to white. The coarse transition in `materials.ts` faded from white. Multiplying them admitted 0.50025 × 0.5 of direct sunlight at the midpoint even when both were black. A metre could change the fine weight by 29.6 percentage points.

For town leaves and bark, `green/look.ts` now interpolates the two readings once across 18 m. It accounts for the sun's tilt and the offset since the last redraw. Both maps black now admits only the sun's usual 0.0005 leakage. Enabled by `green/garden.ts` and an optional shadow chunk in `materials.ts`. Pictures already use the coarse map.

I held plant shapes fixed over three routes with `--trees --shadows`. Counts are tree/metre pairs, including tiny fragments. The last column is the largest share of a tree changing by over 6% of full display brightness.

| Town, tier and view | Metres per route | Pairs | Over 2% | Worst |
| --- | ---: | ---: | ---: | ---: |
| Puerto Colibrí phone wide, before | 20 | 3,554 | 43 | 13.88% |
| Same after | 20 | 3,554 | 0 | 0.05% |
| Puerto Colibrí computer wide | 18 | 3,264 | 0 | 0.09% |
| Maple Harbor phone upright | 20 | 1,962 | 0 | 0.01% |
| Maple Harbor computer wide | 18 | 3,331 | 0 | 0% |

**The crown moved as well.** In the computer walk before the repair the palm above the white building had two outlines in frames 5 and 6 on the wide avenue.

- Bark, nuts and leaflet gaps consumed random numbers that set the angles and lengths of palm fronds. In `green/trees.ts` the ribs now use the simplified fronds' sequence. The detail stream advances as before. Comparing the ends of the ribs to the centre of each strip on all 95 fronds in four palms, worst miss fell from 1.66 m on phones and 1.84 m on computers to 3 mm, the tip radius. The 12 triangle counts and hashes of the four solid shadows match the originals.
- Larger twigs extended 88% of their added length out along the branch. In `green/shape.ts` and `green/trees.ts`, the shared twigs now expand about their near centres. Both editions' `plants.ts` and Maple Harbor's own `green/trees.ts` pass in the near scale. I left the separate almond sprays and the shadow shapes alone. For seed 0 of flame, mango, ceiba, guayacán, laurel and plumeria, I tested opposite-corner midpoints. Worst displacement fell from 18.6 cm to under 1 mm on 1,574 phone twigs and 12.2 to 3.1 cm on 3,690 bent computer twigs. Counts and solid shadow hashes match.
- `green/herd.ts` used 0.55 s, only 2.75 m at 5 m/s. Town plants now change in complementary points over a second. Turning back unwinds the same pattern instead of finishing the wrong change first. The extra overlap starts up to 1.5 m closer, capped at one eighth of each range. This trades a little distance at maximum detail for the longer transition. No image resolution changes.

**Distant crowns lost light and changed colour when the view changed.** In `green/pictures.ts` the noise seed rounded the view number. It repainted the whole crown halfway between views. The pattern now stays on the tree. Phone views blend over 16% of a view, formerly 4%. I matched the nearby leaves' saturation, openness, light from behind and pale palm blades. Simplified fronds in `green/look.ts` now retain sky light. Their shade brightness on the Spanish phone rose from 61.9 to 73.8 against 75.0 nearby.

## What remains

`--versions --size=210x210` draws three forced versions of the first tree of each kind with a picture, from two sides 24 m away with and without direct sunlight. The tool records mean red, green and blue. Equal weight per kind and view gives these brightnesses out of 255, near / middle / picture.

| Phone sample | Sun | Sky alone |
| --- | --- | --- |
| Puerto Colibrí, base | 105.8 / 106.8 / 76.7 | 65.7 / 64.9 / 54.4 |
| Puerto Colibrí, before the final twig adjustment | 107.0 / 108.6 / 102.1 | 66.1 / 66.5 / 66.1 |
| Maple Harbor, before the final twig adjustment | 67.6 / 68.1 / 69.7 | 35.3 / 35.2 / 35.0 |

Individual kinds still differ. The sunlit guayacán picture reads 89.9 against 113.9 near. The turning oak reads 71.0 against 62.9. A blanket increase would make that oak worse.

With model changes enabled, the 0.2 s difference includes the points changing model. The two silhouettes have different gaps. In the first Spanish phone pass after lengthening the fade the worst shares on trees of at least 500 pixels fell from 39.96% / 32.47% / 32.54% to 23.09% / 23.17% / 21.98% on avenue / park / square. The change lasts more frames. At metre 12 the palm at (40, −2.3) changed 108 of 515 pixels instead of 225 of 563. Its mean shift fell from 3.62 to 0.39 percentage points. Keeping two models much longer raises rendering cost.

## Cost and checks

- At most 3 fine + 2 coarse shadow reads per phone leaf or bark pixel and 8 + 4 per computer pixel. Originally 5 or 12 fine plus up to 4 coarse. Outside the fine picture only the coarse reads run. Picture map lookups unchanged. Generated leaf fragment text 22452 / 23180 → 20791 characters, smooth bark 18314 / 19042 → 16666, picture 20682 / 21475 → 20492 / 21285. Vertex lengths unchanged. The shared startup shader lists need the normal `shader_list.mjs --route` refresh after integration. I left them alone. A stale entry can cost warmup time.
- `heavy_places.mjs avenue-east,avenue-centre,park,square`, Spanish phone 430 × 932. In east, centre, square, park order, triangles / draws were 156183 / 252, 101078 / 187, 225989 / 211, 104375 / 164. Only the square changed, down to 225787 / 209. All shadow counts matched.
- Spanish computer 960 × 540 started at 628012 / 432, 372092 / 262, 653378 / 376 and 447563 / 251.
- I also replayed detail selection on recorded plant positions, mesh counts and building occlusion to 120 m for 0–24 m on all three ways and both orientations. Lengthening the fade alone raised estimated Spanish phone peak plant triangles from 56,734 to 58,844. With the inset, estimated peaks fell to 55,680 on phone and from 220,310 to 212,730 on computer. Maple Harbor peaks went from 26,462 to 25,360 and 126,736 to 123,512. Peak calls went 59 → 54, 79 → 77, 39 → 36 and 48 → 48 respectively. Some individual moving frames still had extra overlap. These are estimates, not a guarantee of identical cost on every frame.
- TypeScript passed. 24 tests passed across graphics, runtime, startup and frame scheduling, including new checks for the shadow shader, fade reversal and twig centre.

## Reproducing the walks

On the town sample server (`REAL_EDITION=es` or `en`) run `CHROME=/usr/bin/chromium REAL_PORT=5211 node tools/real/pop.mjs --wide --metres=18`. Omit `--wide` for upright, add `--pc` for computer, `--out=DIR` for pairs. Avenue (94, −4) goes west. Park (76, −28) and square (4, −23) go east.

Each metre redraws the old state at the new camera, then advances the plant change by 0.2 s and moves the learner 1 m. The first draw holds the old atlas angle. Exposure, traffic, clock and wind stay fixed. No film. The phone shadow update finishes at the sample point. `--trees` removes the street from the view but keeps its shade. `--shadows` holds the models still. Area is the union of silhouettes, lost leaves included. I use Rec. 709 weighted display RGB. The test reserves alpha for tree IDs, excluding grass coverage and transparent writes. Other counts only pixels outside plants in both frames. Bush includes outlying plants without labels. I traced a test-only sampler error to the eight close-up Rigo meshes. The tool now follows the sample's character cutoff and personal shadow setup. No character code changed.

I reviewed `steps.mjs` walks on the avenue and in the park, both games, both tiers, 270 × 480 and 480 × 270. A scratch copy waited for the title button, set the gait to 5 m/s (Shift gave 7.4), simulated at 20 Hz and kept pictures every 0.2 s. I skipped unsaved perspective draws. I used the first six samples at speed. The Spanish park run slowed against a trunk after that. The separate camera test keeps the exact speed through all 18 m.
