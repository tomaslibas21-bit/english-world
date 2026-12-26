New light needed — Puerto Colibrí town south (Las Palmas, Nos. 12, 24, 31 and 53, gym, Ruta 7 shelter, playground, terminal, Palacio, taquería and Vivero street sign) and town west (La Buchaca half doors).

# Puerto Colibrí · southern streets · eyes-es-7

I used the 50 minutes in the order. I worked from `edb71bce7`, Spanish cinematic exteriors only. I took z 14–85 to mean the southern playground and the domino green opposite the terminal for “park”. The named PARK in `world/layout.ts` is at z −50 to −14. I also looked at its pond and paths and kept all changes in the southern strip. The only part of the nursery I touched was the street sign inside that strip. There was no tomas.md.

## Findings and repairs

The sign counts below are blocked rays in an 11 × 3 grid across each printed face, sent from y 1.65 m. Source files are under `src/game/real/town/`.

- **Ruta 7.** From the gym road, the learner saw an unmarked board. Even from behind, its roof blocked 33/33. The bench had nothing below it, with a 30 cm gap to the uprights at either end. In `props.ts` I turned the sign to the road and rested it on the roof. Two steel feet reach the seat at 44 cm. Square uprights save more triangles than the feet use. Now 0/33 blocked from (−10, 1.65, 40).
- **Terminal.** Columns cut both names, 3/33 on the street and 9/33 at the exit for each. The two overlapping backs shared a 2.584 m × 3.4 cm strip. `check_back.ts` caught the upturned underside of a steel beam at (50, 3.2, 46.6). In `south.ts` I hung one two-sided board per platform between the posts, with straps reaching the crossbar at local z 3.1. All six beam undersides face down. All four faces now have clear sight lines.
- **Bicycles.** At No. 12, the gym and Las Palmas, the rims surrounded unsupported hubs. With the phone settings from `shapes.ts`, `THREE.Triangle.getArea()` found 56/56, 112/112 and 228/228 indexed spoke faces below 10⁻⁸ m². Simplifying a tiny three-sided tube kept only the coincident seam. In `lived.ts` I unwrapped the three faces and ran each rod across the hub. `south.ts` selects this option for the southern bikes and the repairman's spare wheels. Remeasured 0/48, 0/96 and 0/192. Same tyres, hubs and positions.
- **Dan's No. 24.** The awning arms at ±1.07 m crossed the lantern at −1.05 and the number plate starting at +0.89. Two dive tanks ran through the planter. In `south.ts` I narrowed the awning and tucked the rack against the plinth. The brackets now span 0.8025–0.8775 on either side, with 1.25 cm to the frame and plaque. The last tank ends at x 9.518 at planter height, 26.2 cm short of the box.
- **Playground.** The slide foot stopped 5.3 cm short. The roof floated about 7.5 cm above its posts. Each grip ended 14 cm either side of a beam of radius 5.5 cm. In `south.ts` the foot reaches 35.2 cm where the underside runs from 33.55 to 37.04 cm over its diameter. The posts reach 2.434 m where the roof starts at 2.425 m. T handles now join the seesaw beam at local y = 0.52 ± 0.16. Same seats, heights of grips and footprint, 20 fewer triangles.
- **La Buchaca.** The swinging doors floated 5 cm from their jambs. In `buildings.ts` I exchanged the top and bottom louvre on each for a brass strap. All four run from 51.5 cm out to 81.5 cm. They bridge the gap at 75–80 cm without moving either leaf or adding triangles.
- **Taquería.** A canopy pole crossed TACOS and all four prices, three hits each. The counter sign and chrome lip shared a 2.384 m × 3 cm strip at (80.8, 1.055, 49.66). In `south.ts` I fixed the menu to the front of the same steel post and removed the redundant wood pole. Now 0/165 blocked. The frame ends at 0.885 m, 5 mm below the lip.
- **Las Palmas.** The drain and trim obscured Recargas, Tortillas, Pan dulce and Copias, with 6, 3, 9 and 9 hits. In `south.ts` I grouped the four notices on clear plaster, now 0/132 blocked. I also ended the upper step at the face of the plinth.
- **Las Palmas balconies.** Eleven condensers occupied seven mounts. On odd floors `drip` called `cooler` just 3 cm below `acUnit`. I found steel rectangles sharing 91 × 59 cm at (−80.09, 5.675, 45.58) and 77.2 × 50.2 cm at (−96.31, 5.625, 45.61). In `south.ts` I kept the stain alone at (floor, bay from zero) (1,1), (1,4), (3,0) and (3,3), and lowered the double fan below the next balcony. Rebuilding gave seven fronts on seven mountings and no duplicate pair.
- **Ads and tournament paper.** A grille sliced Doña Mari's small print above the swings. I also found problems on Dan's east wall, under La Buchaca's cooler and beside the Palacio carport. Resizing and shifting the ads to clear plaster in `props.ts` cut 4, 3, 3 and 13 blocked samples to zero from eye height, facing each wall from 1.25 × sign width limited to 1.1–5 m. In `west.ts` the tournament sheet now ends 13 cm short of the green jamb. It used to bridge the first 7 cm of it.
- **Entrance hardware.** Jale on glass at the gym and station with nothing to pull. Bare wood panels at the homes, Las Palmas and all three municipal entrances. In `south.ts` I fitted steel pulls on the glass and brass-coloured ones between the wooden panels. They start 3 mm inside each leaf at local z −0.18 (glass), −0.13 (panel door) or −2.315 (arcade), clear the decals and centre bars, and stop within the recess.
- **Nursery sign.** At z 84.538 the Vivero name was 8 mm behind the front of the posts. Six rays hit the wood. I brought only this board forward by 9.9 cm in `edge.ts`. All 33 rays now reach the name at z 84.439.

## Walk and marks out of ten

I set the cameras for both tiers on the original scene before repairs. Both batches kept that scene loaded while I worked. Eye height 1.65 m, townspeople on. The first five views in each route are phone at 768 × 432 with `town_at.mjs --phone`. The computer opener timed out after 400 seconds. I retried on the same Spanish sample page, with a longer wait, small ambient life off and one 960 × 540 frame per stop. That gave 40 phone and 33 computer views within the strip, eight to eleven per place. The pond was five extra phone views and one on computer. I looked at approaches, conversation positions and close details, weighting entrances and readable words most.

I checked the rebuilt scene on phone at the same camera positions, plus direct views of displaced signs. I switched off the old light maps with `light=0`. The second marks rate the visible shapes and lettering. Contact shadows and final colour need another look after baking.

| Place | Before | After | First impression | Second look |
| --- | ---: | ---: | --- | --- |
| Gym and bus stop | 5.3 | 8.0 | Solid view through the glass. Blank stop on approach, floating seat, four unsupported hubs and Jale on doors with nothing to pull. | PARADA · Ruta 7 reads from the road above the supported seat. Eight slim spokes per wheel show in the same phone crop at the rack. |
| Terminal | 5.6 | 8.1 | Strong arch and clock at street scale, then pillars through the destination boards, bare Jale doors and missing beam undersides. | From the original westward approach the entire Cancún board sits between the posts. The roof ribs read as solid overhead. |
| Dan, No. 24 | 5.9 | 8.0 | The blue awning bracket goes through a lit lantern at the door. Two dive tanks run into the window box. The barbecue corner works. | Each bracket fits between the jamb and its fitting. The pulls show against the blue doors. All four cylinders are clear of the planter. |
| Southern play area and green | 6.3 | 7.7 | The shadows under the swings read well. Air under the roof, at the end of the chute and below the grips. The cake advert goes over a window. | From beside the slide, the T grips now meet the red bar and the roof sits on the uprights. The seats and swing shadows have stayed in place. |
| La Buchaca | 6.4 | 7.5 | Grilles, flowers and the painted base sit well. The tournament paper bridges the jamb, the soft drink ad runs under the AC brackets and the half doors hang in midair. | I can see the jamb attachments and read the complete notice on plaster. The brass straps still look flat this close. |
| Palacio and Tacos El Güero | 6.6 | 7.6 | The flag, arch, plaque, steam and sauces work. All three wooden doors lack pulls. The price list hides behind a pole and the chrome counter cuts the sign. | At the menu I can read all four dishes and their prices. At a metre the small lettering still looks soft. |
| Las Palmas | 6.7 | 7.8 | Clear house name and convincing laundry. Bare wooden entrance without a pull, rows of blocky packets, cropped signs and doubled grilles above. | Tortillas and Recargas read from the side of the shop as well as straight on. The blocky sweets still show at close range. |
| Sophie, No. 12 | 6.7 | 8.0 | The yellow bike has no visible spokes. The wall, shutters, number and tree shade read well. At arm's length the wood panels have no means of opening the door. | At the gate the yellow bike has complete wheels and the pulls are visible beside the potted palm. |
| Pond and paths, comparison only | 8.1 | — | From the west the pale paths, tree shade and benches lead to the fountain. The bright reflected highlights look speckled at the rim. | Outside the edit area. |

## Left open

- The fair poster behind the Palacio lost three samples to the lamp at (100, 69.4). The hits are about 62 cm in front of the wall. A sidestep clears the text. Another lamp stands in the middle of the opening at (−44, 45.1) between the two homes. There is room either side. I left the lights and routes where they were.
- At the rear of the gym, foliage and a tree mask part of the dance advert from the closest angle. At Las Palmas, several packets share a silhouette. The intercom has ten buttons for twenty letter boxes. I could not establish that each flat has a bell. I left planting, stock and wiring alone.
- I limited the spoke option to southern bicycles and spares. Other districts using the same builder, and the cargo tricycles, are worth checking with the same area test.

## Sound on inspection

The station clock, waiting passenger, luggage, vending machine and parcel shutters read well. At the Palacio the six notices and 1927 plaque are legible, with a flag above the arcade. The barbecue corner, the shutters and planters, the diagonal grilles at La Buchaca, the swings, and the conversation around the shaded domino table all worked in the views below. I saw no blocked entrance. People, seating, counters, door positions, conversations and prices are unchanged.

## Checks

- `npx tsx tools/real/check_south.ts` passed on the final shapes. Fifteen signs, 495 clear sight lines including the front and back of both platform boards, four notices, Ruta 7, all five menu lines and the Vivero name.
- `buildTown()` fixed faces excluding `gone`, south 391,403 → 387,329 triangles, west 382,498 → 382,498. All three other districts unchanged. Six main buildings alone on phone, 328,089 → 324,359 indexed triangles including alternate distances. No shader or asset changes. The six runtime sources together grew by 1,992 bytes, 675 bytes after gzip on the joined sources.
- I compared same-facing axis-aligned rectangles sharing a plane within z 14–85 and y 0.14–10 m. With overlap above 0.003 m² and both spans over 6 mm, 1,777 → 1,738 pairs. All 39 differences were removals, including 0.196 m² of shop step, the two platform boards, counter and condensers. This also sees buried surfaces such as the backs of units against the wall.
- Peak before edits on the assigned street route was 207,301 triangles on phone by the slide and 994,430 on computer at the domino table.
- `npx tsc --noEmit -p .` passed twice, including after the door pulls and Vivero fix. On the original scene, `walkmap.ts --check` matched 1,379,324 triangles. `check_hang.ts 150` found six groups, none in these streets. `check_back.ts 400000 20` found the beam and transparent shelter pane. I kept the glass. Rerunning the same walk, 432 → 427 back hits across town. The post material at (50, 3.2, 46.6) dropped out of the list.
- After edits, `npx tsx tools/real/walkmap.ts --check` reports CHANGED at 1,378,754 triangles. Rebuild the shared map with `npx tsx tools/real/walkmap.ts` along with both light sheets for south and west after combining the street changes. I left these shared files for that pass, following `status/astra-streets-s5.md`.
- On the shipped map I sampled straight in at the seven main door centres, 2 m to 0.4 m out, every 5 cm. All 231 samples had a floor. Maximum adjacent step 12 cm, minimum `Ways.room` 38.3 cm at the Palacio, against 30 cm for each limit in `play.ts`. This checks approach clearance on the current map. It does not replace checking the regenerated map.

## Repeat the views

For each main stop, x z → look x y z. Use `[[x,1.65,z],[lookX,lookY,lookZ],55]` in `town_at.mjs`.

```
Las Palmas  -86 34 → -86 5 46 / -86 44.1 → -86 1.8 46 / -81.9 44 → -81.9 1.4 46 / -94 42.9 → -94 1.45 46 / -89.8 69.5 → -90 1.3 66 / -76.8 42 → -86 3 46 / -86.8 44.9 → -87.5 1.65 46 / -73 54 → -75 2 58
No. 12  -54 38 → -54 2.7 47.5 / -54 45.5 → -54 1.6 47.5 / -50.5 45.9 → -51.2 1.2 47.5 / -58 46 → -58 1.55 47.5 / -44 44.6 → -44 1.1 50 / -61.8 42.7 → -54 2.3 47.5 / -54.9 46.6 → -55.15 1.9 47.5 / -45.6 55 → -47.5 1.65 54
No. 24  -30 38 → -30 3 47.5 / -30 45 → -30 1.7 47.5 / -25 45 → -26 1.4 47.5 / -34.4 45.4 → -34.2 1.5 47.5 / -40 50 → -39.5 1 53 / -36.5 43 → -30 1.8 47.5 / -31 46.4 → -31.1 1.9 47.5 / -38.8 53.8 → -38 0.93 55.4
Gym  -15 38 → -15.5 3 49 / -18.5 46.8 → -18.5 1.5 49 / -14.4 45.7 → -14.5 1 48 / -10.6 46.5 → -11 1.7 49 / -6 53 → -9 3.8 56 / -7 43 → -15 2.5 49 / -13.3 46.5 → -14 1.2 48.5 / -17 70.6 → -16 1.5 68.7
La Buchaca  -14 37 → -14 2.5 28.5 / -12.5 31 → -12.5 1.6 28.5 / -17 30.7 → -16.5 1.55 28.5 / -10 30.45 → -10 1.6 28.5 / -5.7 24 → -8.5 2.5 23 / -22 32 → -14 2.2 28.5 / -12.9 29.45 → -12.6 1.55 28.2 / -21.45 23 → -19.5 1.35 23
Station  45 34 → 45 4.6 49 / 45 46.1 → 45 1.8 49 / 40.6 46.7 → 41.6 1.8 49 / 53 44.8 → 52.4 1.3 47.65 / 35.6 43.5 → 35.6 2.2 48 / 55.2 41 → 54 1.9 48 / 36.3 46.1 → 37.7 1.35 47.65 / 48.1 47.15 → 48.1 1.3 48.7 / 41 69 → 41 1.8 65
Palacio  90 38 → 90 3.7 49 / 90 47 → 90 1.7 51.4 / 92.3 50.2 → 92 1.7 51.4 / 86.6 49.5 → 88 1.5 51.4 / 80.6 47 → 80.5 1.4 50 / 84.3 43.6 → 90 2.1 49 / 90 49.8 → 90 1.55 51.35 / 79.6 48.5 → 80 1.25 50.1
South greens  11.5 44 → 11.6 1.2 53.5 / 10.5 50 → 10.8 1.15 52.6 / 14.5 56.9 → 12.6 1.1 54 / 46.9 27.5 → 46.5 1.1 25.6 / 51.2 32.4 → 50.9 1.15 30.6 / 6.8 56 → 12 1.5 53.5 / 47.6 26.45 → 46.6 1 25.6 / 12.1 50.1 → 11.55 0.8 48.9
Pond  80 -46 → 97 1.4 -37 / 89 -26 → 102 1 -35 / 98.6 -35 → 106 0.3 -36 / 110 -31.5 → 107 0.6 -36 / 115.7 -42.4 → 108 0.7 -37 / 95 -39 → 105 1 -38
```

Extra close cameras, x z → look x y z at the given field of view, same eye height.

```
Las Palmas  -80 38.5 → -80.09 5.6 45.58 (40°) / -95 38 → -96.31 5.7 45.61 (40°)
Station  54.6 42 → 54.6 2.4 45.4 (50°) / 35.4 42 → 35.4 2.4 45.4 (50°)
Palacio  80.95 48.55 → 80.81 1.09 49.66 (52°)
Playground  12.7 54.3 → 14 0.53 54.3 (51°) / 12 53.8 → 11 0.76 55.55 (50°) / 12.55 51.9 → 14 2.55 52 (50°)
```
