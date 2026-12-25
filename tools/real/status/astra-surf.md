<!-- Astra's report of 25 December, 17:09 (its pictures are on the owner's Mac, `_light/astra2/shots`). -->
# Puerto Colibrí · the surf lesson

The turn on a computer · On the phone · With the controls · The shortboard

## What changed

The lesson keeps its folding wave. A flat grid cannot draw the underside of that lip. It now borrows the town's wind texture, small waves, glitter, light on the sand and swell. Ripples follow the distance along the curve over the top. Detail smaller than a pixel contributes to roughness. The thin edge lets green light through. I softened the light in the wave table so a single missed ray cannot light a triangle.

The curl comes closer and rises above the learner. Wind takes droplets off the lip. Broken water spreads on the face and trails down the back. The loaded rail cuts the water and launches a fan whose height follows the turn and the slope. The tail leaves foam on the moving surface. The board presses a hollow into the wave and casts a broken reflection in its actual colours, updated after the board moves. The reflection is an approximation using the board's outline and pose. There is no second scene render.

The learner paddles between answers, plants both hands for the push, shifts weight to the loaded edge and steps off one foot at a time. The camera rides lower. On the phone it leaves room for picture prompts above and controls below. Two points from the existing spray briefly catch light on the lens after the drop. Reduced motion disables those drops, the added speed streaks and camera shake. Animation uses game time. The lesson's words, controls, timing and rules are unchanged.

## Pictures to compare

Beginner times below start six seconds into the catch. The separate landing study starts 2.1 seconds into the ride.

| Moment | Before | After |
|---|---|---|
| Hands in the water | Paddle | Stroke |
| The drop | Three seconds | Three seconds · Lens on phone |
| Portrait framing | Four seconds | Four seconds |
| Rail and track | Four seconds | Four seconds |
| Light through the lip | Six seconds | Six seconds |
| Step into the shallows | Landing study | First foot · Second foot · Board drifts clear |

The desktop game and portrait game were played through the beginner prompts. The actual panels revealed two places where a picture hid the learner. Compare the old finish framing with the corrected finish. The advanced ride checks the turn spray and blue reflection. Earlier passes are in surfA, surfB, surfPhoneC, surfAdvD, surfE and landingF.

## Cost and checks

| Lesson sheet | Phone before | Phone after | PC before | PC after |
|---|---:|---:|---:|---:|
| Vertex characters | 8,200 | 7,958 | 8,200 | 7,958 |
| Fragment characters | 29,983 | 20,954 | 31,403 | 21,270 |
| Explicit fragment texture sites | 27 | 22 | 29 | 23 |
| Upper bound on reads per lesson fragment | 24 | 24 | 27 | 28 |
| Upper bound on reads per vertex | 14 | 12 | 14 | 12 |
| Sheet triangles | 86,500 | 86,500 | 279,196 | 279,196 |
| Sheet draws | 1 | 1 | 1 | 1 |

I counted generated source with whitespace and comments, before Three.js expands includes. Read bounds count repeated samples, the four shadow comparisons and white water, excluding paths for boats and diving. The extra PC read stretches fine ripples along the face. The existing foam simulation shares two texture reads across up to six splashes. The two spray pools still total 1,900 points on phone and 6,400 on PC. Shader names and cache keys live with their materials. The [separate close sheet counts](REPORT-close.md) cover wading and swimming. These are static budgets. The captures do not measure GPU time.

I checked the shader's scalar formulas for crest position, height and curl phase against the board queries at 10,000 points per tier. I also compared 9,983 phone and 9,989 PC samples on the unbroken face with the profile table. The formulas agreed to floating-point precision in JavaScript. The test excludes local rail displacement and foam. All 71 tests in the six sea and surf suites passed. The requested TypeScript check printed nothing after the audio filter.

Next I would measure GPU time on a physical phone during a long white-water turn and film several missed takeoffs with the panels open. Still frames let me check contact and framing, but they cannot rule out every temporal artifact.
