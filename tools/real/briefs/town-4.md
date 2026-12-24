# The town, fourth round: place by place towards a photograph

You are a senior environment artist who writes three.js. The owner, Tomas, isn't online for questions: decide, go on, write down what you decided. Read `../WORKING.md` and `../README.md` first; their rules always hold. Until Friday 25 December, 7:00 Kaunas time.

A picture generator has made photographs out of nine frames of our game: same camera, same houses, same people. They are the measure now, not a list: `targets/town-taxi.jpg`, `town-avenue.jpg`, `town-square.jpg`, `town-loteria.jpg`, `town-church.jpg`, `town-letters.jpg`, `town-pier.jpg`, `town-car.jpg`, `surf-turn.jpg`. New at 20:05: `town-gas.jpg`, `town-police.jpg`, `town-park.jpg`, `town-sophie.jpg`, `town-station.jpg` (cameras: the places of the same name in `town_shots.mjs`), `cenote.jpg`, `grotto.jpg` and the two main characters, `hero-man-walking.jpg`, `hero-woman-cafe.jpg`, `gym-jump.jpg`.
**How to work:** take your place's frame (cameras below; `game_shots.mjs --list` on a computer with a graphics card, `town_shots.mjs --list` or `at` in the sample page here), put it beside the target, write down the ten largest differences in the order of how much picture they cover, work them off one after the other, look again. Three rounds at least. Stop when a stranger would have to look twice.
A small tool worth having: both pictures in one, half and half, and the difference in brightness and colour per block (the generator moves things by a few pixels; that doesn't matter).
What isn't ours in the targets: brand marks on cars, small wrong letters, somebody's pose. Our signs and names stay.

## What all nine have and we don't yet

1. **Trees and palms with real crowns**: hundreds of narrow leaflets, glossy, dark inside, yellow-green where the sun comes through; twigs one can see; trunks with bark, scars, moss. Ours: few large leaves, evenly light.
2. **Shade of leaves on everything**: hard, broken patches of sun on paving, walls, cars, people; round spots where the gaps are small. Ours: soft or none.
3. **Surfaces with a history**: plaster with rain streaks, flaked paint at the foot, a patched hole; wood that is grey, split, with nail heads; thatch of thousands of straws with a frayed edge and a thick shadow under it; bricks and slabs each a little different, joints with sand, a few leaves.
4. **Reflections**: sky and trees in car paint, chrome, shop windows, wet stone.
5. **A clear, deep sky**: dark blue above, light at the horizon, white clouds of many sizes with crisp edges and blue-grey bellies. The film's tones are done (light.ts, measured on these pictures): don't change them.
6. **The sea**: turquoise to deep blue, clear at the edge so that one sees the sand through it, small soft waves, a wet dark line on posts.
7. **Hills behind the town** covered with forest, dark green, near enough to have form.

## The places (each a job of its own)

- **1 Taxi stand and airport front** (`town-taxi`): camera [116.5, 2.2, -7.4] to [125, 1.7, -1], 42°. Thatch, plaster, dark asphalt with worn lines, bougainvillea with petals on the ground, planters, a cab one would get into: dirt along the sills, things inside.
- **2 The avenue** (`town-avenue`): [-47, 1.35, -8] to [-52, 1.2, -9.2], 38°; and the same street eastwards. Brick road, hotel with stained plaster and air conditioners, green houses with flaked paint, the visitor centre's porch, trees and a hill at the street's end.
- **3 The square** (`town-square`, `town-loteria`, `town-church`): [13, 2.5, -19] to [30, 3, -36], 50°; [18.5, 2.6, -26] to [31, 2.8, -38], 46°; from the air in the flight. Ficus trees first; slabs, the pavilion's metal roof with worn paint, awnings of real canvas (they sag, have folds and stains, let light through), full stalls, the sea behind the palms, benches, pigeons.
- **4 Promenade, letters, pier, beach** (`town-letters`, `town-pier`): [16, 1.5, -57.5] to [9, 1.2, -63], 50°; [-17.5, 2.3, -65.5] to [-31.5, 2.6, -81], 48°. Weathered wood, thatch, clear shallow water with the sand under it, coconut palms, thick paint on the letters with chips at the foot, umbrellas of cloth.
- **5 The street with the pink car** (`town-car`) and all side streets south and east of the square: grey stones with spots of sun, red foot of the wall with scuffs, grilles that throw shadows on panes, a flame tree in bloom, hedges.
- **6 Sky, clouds, sea, hills** (all of them; `sky`, `clouds.py`, `water.ts`, `shore.ts`, `far/`): points 5, 6 and 7 above, from the ground, from the pier and from the air.
- **7 Trees, palms, hedges** (all of them; `green/`): points 1 and 2 above, near, middle and far, without more triangles for phones (better pictures of leaves, not more of them; `pictures.ts` for the distance).
- **8 Materials one sees everywhere** (`surfaces.ts`, `materials.ts`, `street.ts`): wood, thatch, plaster, paint, brick, slabs, metal, canvas: at 1 m, 5 m and 30 m. Their pictures are painted by program; look at real ones in the targets, enlarged. Same names, better pictures, so that every place gains at once; no more memory on phones than now.
- **9 The look of cars** (`taxi.ts`, `drive/garage`, `riders`): paint that mirrors sky, trees and houses, chrome, clear glass with a seat, a wheel and somebody's things behind it, tyres with a side wall, dust below, dents; the shade under them.

Rules as before: at most 515000 triangles in a picture on phones and no larger downloads there (`weigh.mjs`), ways stay free (`check_places.mjs`, `reach.ts`), nothing floats or goes through anything. Shapes in the town get their new light by themselves some minutes after you share them (patchy until then): share finished pieces, not every step.
Before you stop: `status/town-4-N.md`, before and after beside the target sent here with SendUserFile, and three sentences in simple English for Tomas (a language teacher, not a programmer).
