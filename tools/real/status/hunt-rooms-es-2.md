New light needed — the-pier, trattoria.

# Puerto Colibrí · rooms-es-2

| Room | Before / 10 | Repeat / 10 | What gave it away |
| --- | ---: | ---: | --- |
| the-pier | 5.9 | 8.0 | Lobster feelers crossed the labels, grass showed below the windows, bands of surf repeated and the straw ran sideways. |
| market | 7.0 | 8.1 | From spawn a green post hid the end of the market name, the spice sign led to bananas and the tile flowers split at the junctions. |
| trattoria | 7.2 | 7.7 | Plaster flecks hung in the doorway and against the pots in the host’s niche. |
| sunny-cup | 7.3 | 8.2 | The first phone picture was over budget. Upper dishes hung in space and the blender lids looked suspended. |

## Repairs, worst first

### El Muelle

1. **Reading the catch.** From (−0.65, 4.98) on computer and (−0.6, 5.43) on phone, feelers crossed Mero, Langosta and Camarón. Four tips passed 72, 202, 167 and 67 mm beyond the sloping front. In `rooms/marisco.ts` I bent them back along the sides of each lobster. The repeat crops show the cards clear. I re-rendered both close positions on the phone tier after simplifying the curve. The room opened at the original 147,734 triangles. The final five-point curve clears the glass by 37 mm and the backs of the cards by 19.8 mm. The first six-point trial kept 48 extra triangles on phones. The final curve saves 48 on computer and matches the original phone count.
2. **Sea.** From (−4, −4.5), the west bay (−7.9, 0.45) and behind Santiago, the beach extended beneath the restaurant. The shader included grass, sand and four repeating breakers. `rooms/room.ts` now selects the pier variant of `rooms/park.ts` at the existing near-sea distance (<4 m). All three sides share one water surface with shallow patches and waves that fade with distance. Water reaches the sill in the west bay. In two phone pictures about 2.5 seconds apart, the crests move while the boats stay at anchor. Shader source goes from 7,378 to 6,161 characters on both tiers. The hotel still gets the original source.
3. **Straw and tiles.** The roof close-up from (−2.8, 2) showed a sideways comb. `rooms/pier.ts` measures across the taper and runs the fibres downhill. The repeat shows overlapping ends. On the teal front the joints were almost black. One of the 198 tilted squares had a corner 0.18 mm into the bed. The maximum tilt is now 0.9 mm per axis, leaving at least 5 − 2.4 − 1.8 = 0.8 mm. Kept the bevels and 4 mm joints, lightened the mortar and sampled one patch of the kitchen glaze per square. Colour varies within the tiles in the repeat crop. The joints still look dark in shade.

### Mercado Municipal

1. **Sightlines.** Three of 93 rays to the name hit oak from spawn and three hit steel from behind the right shoulder. I fitted the lettering to 4.65 m at the same centre and pixel count in `rooms/market.ts`. Zero hits from centre, right and shoulder. The whole name reads on the phone walk. At x = −1 the oak post still hides part of it (9 of 93, down from 12). Kept the posts in place.
2. **Spices.** The hanging Chiles y Especias at (−4.08, 2.27) was over bananas at (−4.05, 2.12). The spices are 5.26 m away at (−9, 0.4). A trial down the aisle lost 33 of 93 rays to beam and bunting. I painted an arrow on each face in `market.ts`, reversed on the back. The approach from (−3.1, 5.3) shows the arrow pointing to the red spice stall. At the computer door view, all the words now fit. The tip of the arrow still clips at the edge of the frame.
3. **Floor.** Four rectangles restarted the 20 cm pattern at different corners. The close-up at (2.52, 4.65) showed chopped stars at the T. In `market.ts` all four pieces now have the same texture offset relative to the room, (u − x, v + z) = (0, 2.7 m). All three junctions agree and the repeated phone crop shows continuous flowers.

### La Cocina de Lucía

The 3 cm support check found 21 disconnected pieces, including five plaster chips in the entrance and one in the pot niche. A seventh chip, outside that count, overlapped its lower edge behind the host. In `rooms/trattoria.ts` the five are now under a front window and the others stay below the niche. No plaster vertex remains in either opening. Repeated the computer views from the door, across the niche and back out to the street. The lower shelf and threshold are clear in the crops. The same check now finds 15, all leaves in the yard beyond z = −11.

### Café La Ceiba

The phone walk drew 517,845 triangles against a limit of 515,000. The fridge had 5,352 in the back row. In `rooms/machines.ts` I added an option used only by `rooms/cafe.ts` to draw that row on computer only. The front row stays full. The phone also skipped the middle three bowls on the worktop and two plates in every three on the shelf, leaving the top bowls 92 mm above the lower ones. The bottom two now stay together. Compared with the base commit, 5,516 fewer triangles are in the phone model and the computer count is unchanged. With the learner and guests, the same first frame including its shadow pass draws **507,925**, down 9,920 and now 7,075 below the limit. In the barista crop a 14-pixel gap showed through each blender between drink and lid. The two blenders here and the two in `market.ts` now use the existing curved glass in place of window glass. The repeat shows the jug handles against the wall, though the rims are still faint at phone size. All four fridge shelves still have their full front row.

## Open for others

- **People.** Computer in La Cocina de Lucía, (3.3, 1.65, −2.1) towards (6, 1.58, −4). By the aguas frescas the phone, bag and shoe shadows show with no body. The phone-tier view from (2, 1.65, 3) shows the woman there. This is Sophie at (7, −5.72) with `do: "phone", also: "bag"`. Looking out from (−0.6, 1.65, −2), the waiter’s white shirt has a patchwork back. In conversation with Marco, the upper arm pokes through the sleeve. In La Ceiba the learner and a guest at the front right table have matching red floral tops. Left the people alone.
- **Light.** Please bake El Muelle for the curves and tile tilt, and La Cocina de Lucía for the plaster. All repeat pictures use the supplied light. The baker skips the `pic-lit` market name. La Ceiba retains the full computer geometry. I compared the packed positions and sizes of all 16,289 pier, 21,552 market, 17,378 restaurant and 14,436 café rectangles before and after. Zero changes.

## Sound on inspection

- Rechecked the film notes against the first round in `hunt-es-r6.md` and `hunt-signs-es.md` and the subsequent light maps. The green column already clears Jugos y Licuados from the door and (1.8, 5.6). Beam and garlic clear Chiles y Especias. The four smaller signs including El Muelle have no fixed obstruction from the four entrance positions. The green lamps are high enough.
- The pineapple crate has seven leaning and two lying down. The crowns already draw both sides. The bananas have dry tips, varying colour and a legible price and unit. The clay trim from `241421d33` is in place. The garlic still looks like beads close up.
- Lucía’s name and main menu read from the door. The cook, oven, waters, price board and bathroom are there. A shade hides part of the name close to the pass at (0, −2.4). The garden looks full from inside, so I left the 15 exterior leaves alone. La Ceiba’s register adds to $135. Pastry glass, QR stand, card terminal, stage, mural and the barista’s hand around the cup hold up close. The erased price on the easel is intentional.

## Reproduction and limits

I used the 50-minute assignment for these four Spanish rooms and the fetched `origin/realistic-sample` at `edb71bce7`. No `tomas.md` in this revision. I followed the hunt branch instructions for sharing. No changes to people, seats, counters, doors, paths or dialogue.

Spanish sample on 5211 with `room.mjs --guests --hero=woman`, 720 × 405 phone and 1120 × 630 computer. Walked at spawn, spoke to Licha, Santiago, the chef, barista, host and waiter, and used a 1.65 m eye elsewhere. Viewed full frames and details, 11 views each in the market and pier and 10 each in the café and restaurant. Repeats used the same camera positions and sizes, guests off for scenery and on with the learner for the café budget.

| Highest observed before | Phone | Computer |
| --- | ---: | ---: |
| the-pier | 455,850 | 1,093,605 |
| market | 427,396 | 1,267,026 |
| trattoria | 296,489 | 1,169,973 |
| sunny-cup | 517,845 | 1,130,503 |

- `npx tsx tools/real/room_signs.ts` is new. It casts three rows of rays to the sign faces and measures shell vertices against the glass. It checks obstructions within the scene, separate from camera framing.
- `npx tsx tools/real/check_ways.ts market the-pier sunny-cup trattoria` passed before and after. `npx tsx tools/real/check_room.ts trattoria 8` shows the remaining leaves. The three other rooms had zero disconnected fixed pieces.
- `bash tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio` printed nothing, TypeScript status 0. No new assets. About 0.7 KB more across the eight game modules, using esbuild minification at ES2022 and gzip -9 per module.

Repeat these in the Spanish worktree with the sample server on 5211. Keep the walking shot first when comparing the café counts, as the first frame also draws the shadow map.

```sh
export CHROME=/usr/bin/chromium BROWSERS=2 REAL_PORT=5211 VITE_EDITION=es
node tools/real/room.mjs /tmp/rooms-es-2/the-pier the-pier --hero=woman --guests --phone \
  '{"name":"tiles","cam":[-0.6,1.65,5.43],"look":[-0.5,0.75,4.1],"fov":55,"hero":false,"w":720,"h":405}' \
  '{"name":"sea","cam":[-4,1.65,-4.5],"look":[-4,1,-10],"fov":55,"hero":false,"w":720,"h":405}' \
  '{"name":"roof","cam":[-2.8,1.65,2],"look":[-0.8,4,-2],"fov":66,"hero":false,"w":720,"h":405}'
node tools/real/room.mjs /tmp/rooms-es-2/market market --hero=woman --guests --phone \
  '{"name":"walk","at":[0,6.4],"rot":3.141592653589793,"w":720,"h":405}' \
  '{"name":"chiles","cam":[-3.1,1.65,5.3],"look":[-4.5,2.38,1.86],"fov":55,"hero":false,"w":720,"h":405}' \
  '{"name":"trim","cam":[2.52,1.65,4.65],"look":[2.73,0,2.2],"fov":55,"hero":false,"w":720,"h":405}'
node tools/real/room.mjs /tmp/rooms-es-2/trattoria trattoria --hero=woman --guests \
  '{"name":"door","cam":[0,1.65,6],"look":[0,1.48,-5.5],"fov":62,"hero":false,"w":1120,"h":630}' \
  '{"name":"rear","cam":[3.3,1.65,-2.1],"look":[6,1.58,-4],"fov":55,"hero":false,"w":1120,"h":630}' \
  '{"name":"left","cam":[-1.7,1.65,-0.5],"look":[-5.8,1.33,-1.6],"fov":55,"hero":false,"w":1120,"h":630}' \
  '{"name":"out","cam":[-0.6,1.65,-2],"look":[0,1.12,5.6],"fov":55,"hero":false,"w":1120,"h":630}'
node tools/real/room.mjs /tmp/rooms-es-2/sunny-cup sunny-cup --hero=woman --guests --phone \
  '{"name":"walk","at":[0,4.4],"rot":3.141592653589793,"w":720,"h":405}' \
  '{"name":"menu","cam":[0,1.65,0.6],"look":[-0.5,2,-5],"fov":55,"hero":false,"w":720,"h":405}' \
  '{"name":"cake","cam":[2,1.65,-1.9],"look":[2,1.1,-3.32],"fov":55,"hero":false,"w":720,"h":405}' \
  '{"name":"mia","chat":"mia","at":[-0.15,-2.05],"rot":3.141592653589793,"talk":true,"w":720,"h":405}'
```
