# Puerto Colibrí · Playable characters, second pass

25 December 2026

[At portrait scale](compare2/identity.jpg) · [Her hair from the front](compare2/fall.jpg) · [Side and back](compare2/silhouette.jpg) · [Individual hairs](compare2/fibres.jpg) · [Temples and part](compare2/temples.jpg) · [His collar and placket](compare2/linen.jpg)

[At the counter](compare2/cafe.jpg) · [Ordering coffee](compare2/order.jpg) · [Her close-ups](compare2/woman.jpg) · [His close-ups](compare2/man.jpg) · [All three versions](compare2/three.jpg)

The change is easiest to see from across the counter. One broad wave comes past her right cheek, opens out over her right shoulder and separates into uneven tips. Her left ear and the line of her blouse show through a few fine hairs. Most of the length falls down her back. His collar turns under at the top of the placket, with the same blue weave showing in the fold.

I rate the revised computer views **8.0 for her and 8.1 for him**. My phone scores are **7.5 and 7.6**. These are my visual judgments against the supplied portraits, with Mariana at 7.8. The phone crop still gives itself away in the angular bends near her crown, across the shoulder at 0.7 m and along the outline of his short hair. The original lighting and skin work on the central faces is intact.

## Art and rig

- Her visible locks start higher around her fuller temple and cover parts of the upper ear. Their routes across the shoulder, widths, lengths, curl and tip density vary. The finer surface hairs catch less copper light. Inner lengths darken the spaces between them. The chest limits inward movement where they rest on the blouse. The ends can lift in the wind.
- The skin baker hands the two oblique views over to the profiles earlier at the temples. It matches their exposures outside the brow tail. A band of short, oblique hairs crosses this join. He also has staggered fine hairs around the ear and into the nape.
- The part shows a thin, low-saturation trace of scalp. The roots lie low for about two centimetres. The phone has a continuous layer following both sides of the actual part. Its fine streaks follow the arc of the scalp independently of the wider groups over the shoulder.
- The collar facing used to turn in by 10 mm and poke through the outside. Its return is now 1.35 mm wide. The top of each facing extends under the stand. Light can pass through the folded linen and the seam stays visible.
- In the computer shader, shallow folds by the outer corners of the eyes follow the existing smile weight. A grazing reflection on her forearms suggests fine down. It adds no hair geometry.
- I verified the guide construction, swing solver and per-frame hair update byte for byte against the handover. This rig contains 19 main guides on each side and two fine guides at the face, all with nine points. I kept all 40 as shipped. The original brief counted 36. Only the visible hair uses the new routes. The bones, morph shapes, movement, camera and townspeople are untouched.

## How long it takes

“Original” means the build from before the first portrait pass. “Handover” is the accepted state at the start of this request. “Revised” is the finished version. Triangle totals use the game’s own `hero.tris` counter, which sums all index buffers when the player is built. That includes multiple distance lists for hair. The last column measures the reduction in median construction time since handover.

| Player | Original tris | Handover tris | Revised tris | Original s | Handover s | Revised s | Time saved |
|---|---:|---:|---:|---:|---:|---:|---:|
| Woman · computer | 730,330 | 728,924 | 720,938 | 2.3025 | 2.5955 | 1.569 | 39.5% |
| Man · computer | 598,272 | 595,724 | 595,724 | 1.5535 | 1.8325 | 0.960 | 47.6% |
| Woman · phone | 100,888 | 87,126 | 83,490 | 0.5705 | 0.6495 | 0.456 | 29.8% |
| Man · phone | 51,157 | 48,923 | 48,923 | 0.4625 | 0.3445 | 0.276 | 19.9% |

The timer starts immediately before calling `makeHero` and stops when the player is built and attached. It includes local asset loading and preparation. The background worker can finish its distance meshes later. I measured that separately before taking the triangle readings. Shader compilation, the rest of the town and the first visible frame have their own costs. A studio picture's elapsed milliseconds include other work. These measurements do not predict the entire time to open the game on a particular handset.

I used four consecutive studio sessions. They alternate the two players so the studio has to make each one again. Together the sessions cover all six orders of the three versions on each tier. Each version uses its own code, rig and face sheet. The body maps are identical. The player loaded first switches between sessions. All 72 timed builds are in the [raw table](compare2/timing.csv), including the picture times. The final column below is the median elapsed time from the same start through worker completion.

| Player | Version | All six builds, s | Median s | Through worker, s |
|---|---|---|---:|---:|
| Woman · computer | Original | 2.270, 1.980, 1.929, 2.681, 2.933, 2.335 | 2.3025 | 3.569 |
| Woman · computer | Handover | 3.472, 2.048, 1.996, 2.783, 2.716, 2.475 | 2.5955 | 3.5865 |
| Woman · computer | Revised | 1.875, 1.509, 1.446, 1.718, 1.533, 1.605 | 1.569 | 2.532 |
| Man · computer | Original | 1.417, 1.514, 1.515, 1.592, 2.704, 2.030 | 1.5535 | 2.873 |
| Man · computer | Handover | 2.127, 1.607, 1.441, 1.772, 1.953, 1.893 | 1.8325 | 3.382 |
| Man · computer | Revised | 0.951, 0.810, 0.760, 0.980, 0.969, 1.067 | 0.960 | 2.256 |
| Woman · phone | Original | 0.879, 0.548, 0.496, 0.578, 0.760, 0.563 | 0.5705 | 0.6785 |
| Woman · phone | Handover | 0.726, 0.542, 0.477, 0.649, 0.740, 0.650 | 0.6495 | 0.7895 |
| Woman · phone | Revised | 0.519, 0.379, 0.385, 0.625, 1.010, 0.393 | 0.456 | 0.576 |
| Man · phone | Original | 0.428, 0.383, 0.352, 0.513, 0.497, 0.623 | 0.4625 | 0.5805 |
| Man · phone | Handover | 0.330, 0.283, 0.294, 0.496, 0.402, 0.359 | 0.3445 | 0.4615 |
| Man · phone | Revised | 0.296, 0.206, 0.206, 0.357, 0.572, 0.256 | 0.276 | 0.3935 |

For a first construction in a new studio session, the revised woman took 1.718 s on computer and 0.625 s on phone. The revised man took 0.980 s and 0.357 s. These were the first builds of each player in the B sessions, with the man first. The corresponding original builds in the A sessions took 2.270 s and 0.879 s for her and 1.417 s and 0.428 s for him, with the woman first. These single readings are more sensitive to load and order than the medians.

The machine is shared, and later runs can benefit from warm caches. The phone setting selects the game's phone geometry, textures and shaders in the capture browser. I did not use physical phones. The old trial30 pilot sometimes reused the previous player and one build took 9.305 seconds under load. I replaced that entire pilot with the alternating runs above.

[Computer A](out/cost36a/log.txt) · [Computer B](out/cost36b/log.txt) · [Phone A](out/cost36ap/log.txt) · [Phone B](out/cost36bp/log.txt)

### First room frames

I recorded two very long first draws in the airport portrait test. [Her phone frame](out/hall37wp/log.txt) took 87.085 s and [his computer frame](out/hall37m/log.txt) took 75.571 s. The room sampler finishes `S.hero` and loads the guests before the clock for `S.shot` starts. The reported delays are in drawing and updating that scene after the player exists. I repeated [the same phone camera](out/hall38wp/log.txt) in a new room session. It took 11.962 s for the first picture and 0.048 s when the camera returned to it. The first picture drew 423,058 triangles in 88 calls and the return drew 249,658 in 60 calls. The cause of the stalls is unresolved. The faster player builds alone do not guarantee a shorter wait for a rendered room.

### Geometry on screen

The columns are counts for visible player geometry only in a 512 × 720 frame after the worker finishes, excluding the floor, studio and shadow redraws. Both measurement orders gave the same counts.

| Player | Version | 0.9 m | 2.2 m | 3.8 m | 7 m |
|---|---|---:|---:|---:|---:|
| Woman · computer | Original | 727,770 | 584,190 | 468,148 | 242,643 |
| Woman · computer | Handover | 726,364 | 579,881 | 460,761 | 233,441 |
| Woman · computer | Revised | 718,378 | 575,250 | 459,010 | 233,389 |
| Man · computer | Original | 565,613 | 431,897 | 355,985 | 142,469 |
| Man · computer | Handover | 563,369 | 430,892 | 355,327 | 142,028 |
| Man · computer | Revised | 563,369 | 430,892 | 355,327 | 141,995 |
| Woman · phone | Original | 50,793 | 42,681 | 25,954 | 24,964 |
| Woman · phone | Handover | 46,531 | 39,722 | 24,316 | 23,240 |
| Woman · phone | Revised | 46,269 | 39,535 | 24,021 | 22,703 |
| Man · phone | Original | 40,087 | 36,566 | 22,169 | 20,297 |
| Man · phone | Handover | 38,571 | 35,456 | 21,458 | 19,764 |
| Man · phone | Revised | 38,403 | 35,288 | 21,208 | 19,514 |

I also ran the phone geometry builders locally without a GPU. I swept the hair detail selector through pixel sizes of 0.001 to 15 mm in both directions. Her moving hair saves at least 1,768 triangles against the [original](compare2/geometry.txt) and 122 against the [handover](compare2/since-takeover.txt). His saves at least 409 against the original and matches the handover. The worker's final skin lists can differ by a few triangles. The full player counts remain under the original limits at all measured distances.

### Download for one player

Decimal KB. The first three columns include the selected face WebP, both body maps and the compressed rig. The last two increases also count the estimated shared code difference in full for either player. I used the local esbuild to minify the hero modules and surf head, then compressed their combined output with gzip at level 9. The shared difference is 12.532 KB since the first job and 3.707 KB since handover. Production bundle splitting and server compression can change the code portion.

| Player | Original assets | Handover assets | Revised assets | Added since handover, with code | Added since original, with code | Limit |
|---|---:|---:|---:|---:|---:|---:|
| Woman · computer | 458.1 | 826.0 | 861.6 | 39.4 | 416.1 | 900 |
| Man · computer | 451.2 | 934.6 | 966.4 | 35.5 | 527.7 | 900 |
| Woman · phone | 404.1 | 481.3 | 512.9 | 35.3 | 121.3 | 200 |
| Man · phone | 429.4 | 515.4 | 546.9 | 35.2 | 130.0 | 200 |

[Byte counts from the original](compare2/size.txt) · [Byte counts since handover](compare2/size-since-takeover.txt)

### Construction changes and rebuilds

The hot paths now fill hair vertex buffers directly. A spatial grid narrows the search for nearby shirt, collar and skin vertices. Before and after this speed change I compared the attribute checksums for both people on both tiers. The recorded values matched.

The phone now reads the surviving triangles and UV corner changes from a small table inside each existing character pack. This saves repeating the simplification on every load. There is no new file request. The table costs 30,700 bytes for her and 31,179 for him in the compressed packs, including on computer. If the table is absent or the input length or target share differs, the phone runs the live simplifier. The full-resolution meshes remain in both files.

Run `node tools/real/hero_phone.cjs` after rebuilding the rigs with `hero_pack.py` or changing the rest shapes, simplification choices or importance weights. To check the shipped data without writing, run `node tools/real/hero_phone.cjs --check`. The six tables for her and seven for him passed. The tool invokes the game's own simplifier and garment preparation. I checked the original pack arrays byte for byte, rebuilt both packs a second time and compared the live and packed geometry, including indices and detail masks.

To regenerate the portraits, run `python3 tools/real/face/portrait.py shots/targets/skin public/real`. A clean rebuild reproduced the four compressed face sheets. The [registration measurements](compare2/registration.txt) cover 66 anchors, 30 withheld lid points and 43 lip samples per sheet. They cannot establish submillimetre accuracy everywhere on a moving head.

The game changes for this round are under `src/game/real/` in `hero.ts`, `hero-hair-way.ts`, `hero-hair.ts`, `hero-fibre.ts`, `hero-crop.ts`, `hero-skin.ts`, `hero-wear.ts`, `hero-folds.ts`, `hero-near.ts` and `hero-thin.ts`. The portrait baker and the new phone tool live in `tools/real/`. The two rig packs and four face sheets are under `public/real/`. The changes use the supplied portraits, local code and existing dependencies. I downloaded no outside assets or packages.

`git diff --check` passed. The requested `npx tsc --noEmit -p . | grep -v audio` printed nothing. With the filter removed, TypeScript reported only the missing `public/audio-v2/manifest.json` in `tests/barista.test.ts` at line 14. The character changes do not touch audio.

The [capture inventory](compare2/captures.csv) covers 38 final verification sessions and 536 JPEG files, including timing frames. I checked the image files and logs and used the selected rows and close-ups for visual review.

## Picture log

The folders below are under [out](out). A suffix `p` selects the phone tier and `w` or `m` selects a player in room and lesson captures. Each proof sheet puts the reference in a cell of the same size as the game frames. The original, uncropped game frames are in the named folders. The side portrait faces the opposite direction in a few comparisons.

| What to inspect | Earlier view | Revised view |
|---|---|---|
| Sun, shade, the part, both half profiles and a view from behind | `r13`, `r13p` and the matched handover cameras in `b20`, `b20p` | `r31` for both on computer, `r31p` for him and `r36p` for her on phone. Look for `woman-front.jpg`, `woman-bust.jpg`, `woman-across.jpg`, `woman-part.jpg`, `woman-near.jpg`, `woman-side.jpg` and `woman-nape.jpg` |
| The shirt | `b20/man-sun.jpg`, `b20/man-neck.jpg` | The same names in `r31` and `r31p`. The top of the placket is in the lower right of the sun picture |
| Counter and reverse angles | `counter14w`, `counter14m`, `counter14wp`, `counter14mp` | `cafe36w`, `cafe36m`, `cafe36wp`, `cafe36mp`. See `near.jpg`, `listen.jpg`, `ask.jpg` and `reply.jpg` |
| [Blink, smile and speech](compare2/expressions.jpg) and [low backlight](compare2/edge.jpg) | `cost13`, `cost13p` | `features36`, `features36p`. Each has `*-blink.jpg`, `*-smile.jpg`, `*-say.jpg` and `*-after.jpg`. The ten speech frames are 66.7 ms apart. Computer `edge0.jpg` through `edge2.jpg` test grazing light on her arms |
| 25 poses per player with speech | `poses12`, `poses12p`, `cost13`, `cost13p` | [Computer](compare2/poses.jpg) and [phone](compare2/posesp.jpg) in `pose36w`, `pose36m`, `pose36wp`, `pose36mp`. The hand near her hair is easiest to see in `woman-call.jpg`, `woman-chin.jpg` and `woman-hair.jpg` |
| [Her stride](compare2/steps-woman.jpg), [his stride](compare2/steps-man.jpg), [her side and back](compare2/angles-woman.jpg), [his side and back](compare2/angles-man.jpg) | `r14`, `r14p` | `moves31` and `moves36p`. Six frames per row at 55–84 ms intervals. See `*-idle.jpg`, `*-walk.jpg`, `*-run.jpg`, `*-turn.jpg`, `*-stop.jpg`, `*-profile.jpg`, `*-other.jpg`, `*-behind.jpg` and `*-slow.jpg`. The last two are at 3.8 m |
| [In the car](compare2/road.jpg) and [wind](compare2/wind.jpg) | `car09`, `car09p` | `road31` and `road36p`. Both players, seven still cameras plus `*-road-side.jpg`, `*-road-face.jpg` and `*-road-back.jpg` at 9, 12 and 8 m/s respectively |
| [Pool](compare2/swimming.jpg) and [surf](compare2/surf.jpg) | `r11body`, `r11bodyp` and `r09surf*` | `moves31`, `moves36p` with `*-wet.jpg`, `*-crawl.jpg`, `*-water.jpg`. Each of `coast34surfw`, `coast34surfm`, `coast34surfwp`, `coast34surfmp` has six views from `t0.jpg` to `t1.jpg` after three seconds on the beginner wave |
| [Arrival](compare2/arrival.jpg) and [follow camera](compare2/town.jpg) | `hall09*`, `play14m`, `play17w`, `play17wp`, `play17mp` | `hall36w`, `hall36m`, `hall36wp` and `hall36mp` for `arrival.jpg` and `walking.jpg`. The fixed [terminal portraits](compare2/terminal.jpg) are `portrait.jpg`, `across.jpg` and `plane.jpg` in the four `hall37` folders. The game runs in `play34w`, `play34m`, `play34wp`, `play34mp` show the walk in `p-1.jpg` and the terminal in `p-5.jpg` |

The reverse angle temporarily used the room sampler with the game's camera, meter and gaze target. I timed “Un café con leche, por favor” to the player. The studio used the riders sampler for the car, a lower sun for the forearm test and temporary timers for the cost logs. Both sample files have been restored. The game runner skips the flyover and exits the airport. I used the room sampler and returned to the arrival position in the game to inspect the first playable view. I did not capture an uninterrupted flight-to-terminal transition.

All four live-game sessions reached the immigration desk. In [his desktop run](out/play34m/log.txt) the character advanced only 0.4 m during the key press. Use that image to judge framing and the studio rows to judge the full stride. The game logs also include the existing Three.js clock deprecation message.

The pool and board keep their own wet hairstyles. I looked for sudden changes of direction, exposed scalp and obvious intersections with the face, neck, shoulder or blouse in the rows. I saw none in the selected final views. A wrist can disappear into a few locks when she raises her hand to her cheek. The samples cannot exclude contact between frames or under every combination of gesture and wind. On the phone there is a sliver of daylight between the lengths below the hoop from straight ahead. The crown stays covered.

After walking forward in the first airport test the man left part of the extra portrait camera’s frame. The fixed portrait cameras in `hall37` start again from the arrival coordinates. A short-lived shader error in `r27` was corrected and the pictures repeated in `r27a` and `r27ap`. A land camera in `motion30` still had the swimmer below it. I repeated the sequence with dry poses first, in `moves31` and `moves36p`.

## Review notebook

Each row captures the first thing that gave away a rendered person at that pass. The main scores are for computer views unless marked phone. A score carried forward for the other player means that player did not change in that pass.

| Pass | Woman / man | First giveaway | Response |
|---|---|---|---|
| 20 · b20, b20p and r13 | 7.5 / 7.9 | From the front two heavy falls begin just below the ears. They leave the neck bare, converge over the collarbones and end together. The highlights follow the edges. | Keep most of her left side behind her shoulder. Open the sweep on her right and vary its length. |
| 21 · r21, r21p | 7.0 / 7.9 | Her shoulders now read differently but the right wave starts too low. A patch of sky shows at the cheek. The broad strands look like short spikes, especially on the phone. | Keep the fine hairs when the path skirts the ear, lower the opening around the helix, fill in at the cheek and carry more hair below the collar. |
| 22 · r22, r22p | 7.6 / 7.9 | A straight stretch of hair strings across the left side of her neck in profile. The phone cuts off most of both ends. Parallel shiny strokes remain under her right ear. | Let the small group roll past the ear, cross nearer the collar, vary the crossing heights at the cheek and carry the tips farther down on the phone. |
| 23 · r23, r23p | 7.7 / 7.9 | Her profile still has a little taut strand. The front looks softer. In motion, wind catches all the right-hand ends together. Both heads have a change of exposure above the tail of the brow. | Match the exposure at the temple. Let a sparse fringe precede the dense hairline. Return to the wind and the left side in the motion pass. |
| 24 · r24, r24p | 7.8 / 7.9 | The bright patch has receded. Her close view still shows a short reddish line in the part. His collar has a dark edge several millimetres wide ending in a sharp point. | Shorten the turned edge of his collar and placket. Tuck the facing under the collar and give inside folds light through the linen. |
| 25 · r25, r25p | 7.8 / 8.1 | The facing now meets the stand in the sun angle, with a continuous turned edge, on both tiers. Her part still draws the eye. A strip of sky shows through on the phone above the temple. | Lower the hair within two centimetres of the part, neutralise the exposed skin and add coverage under the crown on phones. |
| 26 · r26, r26p | 7.7 / 8.1 | The paler part reaches onto the forehead. The phone still shows sky under its outer strands. In profile the left tips are thin enough but pull across the neck from far behind the ear. | Keep the tint inside the hair and replace the extra strips with a continuous lower layer. Bring the small fall forward higher up and keep the motion of the ends above the blouse. |
| 27 · r27a, r27ap | 7.9 / 8.1 | The ends now lift and settle without disappearing over her shoulder. Her phone crown is closed at the temple but too solid up close. The few hairs across the free ear look like two taut strings in profile. | Move this group closer to her neck, reduce its width, introduce more variation inside the phone strips and lower the base layer. |
| 28 · r28, r28p | 7.9 / 8.1 | The turn holds up but the light catches the whole left group in profile. The phone close-up shows angular ends and broad highlights. | Split the small group into singles, break up the phone reflections and use savings in the base layers for soft tips. Check that the construction work leaves the geometry intact. |
| 29 · r29, r29p | 8.0 / 8.1 | From the side the soft lengths on the desktop nearly vanish. On a phone, three thin but very dark strips still cross behind the earring. His folded collar stays light as he walks. | Give the desktop a few denser groups among the singles and use fine individual strands for the phone on this side too. Inspect in the car, pool, surf and conversational poses. |
| 30 · motion30, motion30p | 8.0 / 8.1 | The run to stop holds in the 55 ms sequences. The studio kept the pool character below the land camera on returning from a dive. The arms read very evenly at a grazing angle and the eye corners barely crease in a smile. | Separate wet and dry sessions. Add grazing light on arm down and shallow folds driven by the existing smile. Save the phone reduction in the player pack. |
| 31 · r31, moves31 and road31, both tiers | 8.0 / 8.1 | In the car and while running, the dominant sweep holds its shape. On the phone, ridges of bright hair above her shoulder have a few abrupt corners. From the front at conversation distance the strokes are too uniform. | Keep shorter segments on the front curves, put fewer segments inside the back and break up the reflection and coverage within a lock. |
| 32 · r32p | Phone 7.2 / 7.6 | The tips are softer, but a broad zigzag of light above the right shoulder still follows the bend of a single strip. | Resolve smaller groups along each curve. Break up both the reflection and the silhouette at close range. |
| 33 · r33p | Phone 7.3 / 7.6 | The fine grooves show up at 0.9 m. The outer contour still has a few sharp angles and the longer curves use 602 extra triangles at close range relative to the handover. | Put that geometry into loose hairs catching light separately and reuse a segment from each short hair at the scalp. |
| 34 · r34p | Phone 7.4 / 7.6 | The shoulder looks better, and the moving hair is now below both budgets. Seen from above the phone part has a large patch of brown scalp on the left. The light can also shine through a small slit below the earring. | Fit each side of the crown to the curved part. Give the shortest roots a flatter start and feather the denser hair behind the earring. |
| 35 · r35p | Phone 7.3 / 7.6 | The open patch is gone. The newly exposed underlayer uses the spacing of the groups over the shoulder and reads as broad stripes beside the part. | Give the roots their own fine spacing measured over the scalp, following the sweep out from the part. |
| 36 · r36p | Phone 7.5 / 7.6 | The central line is thin, pale and closed on both sides. The broad bands are gone. The last visible compromise is resolution at the top and the taper over the shoulder, especially in the 0.7 m crop. | Kept this version after checking the café and the rows in motion. The fine detail fits the phone budget. |
