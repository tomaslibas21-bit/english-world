<!-- Astra's report of 25 December, 17:15 (its pictures are on the owner's Mac, `_light/astra/shots`; compare.html there shows 40 views before and after). -->
# Puerto Colibrí on foot

Compare 40 views · Triangle counts and draw calls for every view · First walk and priorities

Start at the museum almond. Drag the line to the left to see more of the finished picture. Then try the Hilos window, La Ceiba doorway, palm at the kerb, pickup bay and El Muelle rail. The viewer runs from this folder. Both full-size pictures are linked under each view.

## What changed on the walk

**Museo de la Costa Maya and the street by No. 12.** At the beige wall, the tree looked like four tiers of sticks with identical dark fans at their tips. The almond now carries smaller leaves in groups on forked shoots, with varied angles, a few ageing leaves and more light at the tips. The trunk and branches stayed in place. There is a darker hollow at the foot, broken bark, folded leaves and fine earth in the bed. The whitewash on the palms now covers most of the growth rings.

**Boutique Hilos, Café La Ceiba, the market and hotel.** The glass reflected an invented tower of square windows. The game now draws a small sheet of the actual façades from the town plan, window openings and signs. Look for the museum arches across the street in Hilos. The glass lets more of the shop through. On computer, nearby furnishings shift against the back wall within a small range. Smoothing the depth used for this movement kept holes from opening round the clothes and plants. The colour pictures retain their original resolution. At the café the existing words under “Hoy” now fit on two readable lines.

**Eastern avenue, pharmacy corner, square and south road.** The asphalt has finer aggregate and darker binder. Tyre paths, repairs, parked-car drips and worn bay lines break up the surface. The brick crossing has less contrast in the joints and more variation along the wheel paths. Small pockets of grit, damp dirt, sand and leaves collect at gutters and palms. Their positions stay fixed as the camera moves. The wear on the crossing and stop paint came down after the first pass made patches too large.

**Museum wall, service lane and laundry.** The plaster has warmer changes of tone, small pores and traces of the float. Long uniform brown runs down the upper floor gave way to shorter marks under sills and clay spouts. The ground darkens around the rainwater outlets. The two meters by the museum now share a visible feed. The round face has four complete dials and the digital one has a reading. Compare the first close look with the finished pair and detail.

**El Muelle and promenade.** Sunlight washed out the timber, making the planks hard to read. The deck now has deeper grain, knots and splits, with darker contact at the piles. There is a twist to the rope up close and the existing metal eyes show on phones too. The water, sky and lighting were left alone.

## Light and movement

**No new light is needed in east, centre, west, south or beach.** The original houses, walls, ground and trunks stayed in place. The meter faces use the existing surfaces. The small metal sleeve and branch are loose fittings that take light from the conduit. The eyes at the rail already had space in the light map. Leaf sprays, glass, dirt and wear are drawn at run time.

I rebuilt both versions in memory and compared all 192,864 fixed pieces in order. Positions, normals, indices, light coordinates, packed rectangles and the visibility and shadow flags checked by the script matched in all five districts. Before and after fingerprints · Repeat the check

`npx tsx tools/real/walkmap.ts --check` reported 1,332,316 triangles and “the map fits the shapes”. No walk map, locations, words, interactions or controls changed.

## Cost

These are the renderer's triangle counts for 40 matched cameras per tier, taken from the four final walk logs. Every matched view went down on both tiers. Moving traffic, daylight and passers-by can vary between takes.

| Measure | Before | After | Change |
|---|---:|---:|---:|
| Computer peak, eastern avenue | 1,648,264 | 1,550,885 | −97,379 |
| Computer median | 909,805 | 801,765 | −108,040 |
| Phone peak, square | 420,841 | 410,489 | −10,352 |
| Phone median | 180,558 | 172,095 | −8,463 |
| Computer median draw calls | 393.5 | 396 | +2.5 |
| Phone median draw calls | 370.5 | 371.5 | +1 |

The original eastern avenue exceeded the computer limit. Distant landscape and buildings are now drawn in visible squares on computer. On both tiers the lawn skips groups of grass blades that would have been hidden under roads or buildings. The spacing, range and detail of visible grass stay the same. A separate last-round avenue take reached 1,564,062, still below 1.6 million. The 40-view phone peak leaves 104,511 triangles below 515,000. These are sampled views. Frame times on a physical handset remain unmeasured.

### Download in bytes

| Measured files | Before | After | Change |
|---|---:|---:|---:|
| Computer, all gzip JS plus computer sky, field and five light maps | 9,111,913 | 9,116,792 | +4,879 |
| Phone, all gzip JS plus phone sky, field and five light maps | 7,397,657 | 7,402,536 | +4,879 |
| All JS and workers, gzip | 6,799,105 | 6,803,984 | +4,879 |
| All JS and workers, uncompressed | 20,913,927 | 20,924,481 | +10,554 |

The two tier totals are a repeatable build comparison. They include all 361 JavaScript outputs of the Spanish production build, even optional ones, and the tier's clouds, field and light files. An individual play session loads a different subset and streams other files. The seven chunks whose raw size changed totalled 1,303,603 → 1,308,485 bytes gzip. All public assets and room downloads stayed the same size. There are no added packages or external assets.

The new pictures cost texture memory at run time. The 1280 × 1120 façade sheet alone takes about 7.3 MiB including mipmaps at four bytes per pixel. The computer version also stops decoding and storing a second picture of each room's bare walls.

Build measurement · Before inventory · After inventory · Phone shader comparison

The phone check compared generated fragment source with the same Three.js inputs. After stripping whitespace and comments, glass went from 19,282 to 18,998 characters, plaster from 19,137 to 19,063 and the street from 24,602 to 24,589. None of the checked sources grew. This measures source length. GPU instruction counts and frame time depend on the driver. Window colour stays at 2048 × 768 on computer and 768 × 288 on phone.

## Pictures and checks

The 24 town cameras from the tour and 16 extra stops are in walk.mjs. All 160 paired pictures were checked at 1920 × 1080 with the eye at 1.7 m. The window stop is about 1.5 m from the frontage.

| Tier | Before | After |
|---|---|---|
| Computer | out/before/ | out/after/ |
| Phone | out/beforePhone/ | out/afterPhone/ |

The filenames below are the same in all four folders. Each has the extension `.jpg`.

- `airport`, `taxi`, `gas`, `avenue-east`, `bank`, `avenue-centre`, `cafe`, `pharmacy`
- `square`, `bandstand`, `museum`, `market`, `hotel`, `police`, `park`, `beach`, `sea`, `lighthouse`
- `south`, `station`, `sophie`, `las-palmas`, `side-street`, `clinic`
- `almond`, `crown`, `roots`, `glass`, `door`, `kerb`, `corner`, `rail`, `parked`, `asphalt`, `stones`, `wall`, `lane`, `southRoad`, `back`, `promenade`

I kept the eleven rounds in `out/round1/` through `out/round11/` with corresponding `Phone` folders. Rounds 1–2 covered foliage and visibility, 3–4 reflections and interiors, 5–6 traffic wear and tree beds, 7–8 walls, drainage and the pier, 9–10 debris and meter connections, and 11 the dial and display corrections. Steps and phone steps include three positions each at the window, almond, gutter and eastern avenue. The portrait game run includes the avenue, café, museum approach, under the tree and deck.

- TypeScript printed nothing after `grep -v audio`. The unfiltered check reports the existing missing `public/audio-v2/manifest.json` in the barista test.
- Vitest passed 316 tests with eight skipped. One test exceeded the default five seconds on the first run. The complete selection passed with a 20-second timeout. These regression tests cover the underlying game's layout, street world, movement, café rendering, town atlases, buffers, collision cache, town and map packing. The rendered walks and geometry checks exercise the realistic look directly.
- All four matched walks, eleven pairs of review runs, both step sequences and the portrait game run exited successfully. I checked the viewer's navigation, slider and all 160 image destinations with a script.

## What I would do next

1. Break up the dense bougainvillea at Las Palmas and the clinic into stems with daylight between them. The roots under the almond still have angular ends at very close range.
2. Look along the shopfronts at grazing angles. The reflected elevations simplify details, and the phone room pictures are still soft up close. The bounded movement on computer trades some depth for steadier silhouettes.
3. Follow the museum wire over the red moulding from both ends, then check the eastern avenue and kerb in continuous motion on a physical phone. The stills can reveal large jumps but cannot rule out every shimmer. Refresh the unchanged prewarm files in the release build so the new shaders can compile ahead of use.

People — the reflected figures at Hilos are simple silhouettes and a passer-by can step onto a palm bed. Left for the cast team.
