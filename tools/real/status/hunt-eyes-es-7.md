New light needed — Puerto Colibrí town south (Ruta 7 shelter by the gym, terminal, No. 24, Las Palmas, bikes at Nos. 12, 31 and 53, playground, taquería beside the Palacio) and town west (La Buchaca half doors).

# Puerto Colibrí · southern streets · eyes-es-7

I took the fifty minutes in the order over the longer round sheet. Start `edb71bce7`, Spanish cinematic exteriors. The rooms have their own rounds. I counted the playground by No. 31 and the domino tables across from the terminal as the southern park. The named PARK in `world/layout.ts` is at z −50 to −14. I included its pond and paths for comparison and kept changes within z 14 to 85. There was no tomas.md in the branch.

## Findings and repairs

I sent rays to the words from eye height, over 11 columns and three rows of each sign. These counts are blocked samples, not a percentage of the letters.

- **Ruta 7 by the gym.** The text faces +z, away from the road at z 38. Even looking towards it from behind at eye height, the roof masks 33/33. Its wooden seat also ends 30 cm short of either rear post and 6 cm in front of the glass, with nothing under it. `town/props.ts` now faces the board toward the street and rests it on the roof. Two steel feet reach from pavement to seat at 44 cm. Square uprights pay for them. From (−10, 1.65, 40) all 33 rays now reach the printed face.
- **Station.** The post crosses both directions of both Andén signs. 3/33 blocked on each street side and 9/33 at each exit. The two wooden backs also share 2.584 m × 3.4 cm on the underside. `check_back.ts 400000 20` caught the underside of a platform beam at (50, 3.2, 46.6). Its normal points up. `town/south.ts` now hangs one two-sided board per platform between the posts, with straps reaching the crossbar at local z 3.1. All six beam undersides face down. Five separate rays from street and exit at 1.65 m reached each destination without hitting any fixed part of the terminal.
- **Bicycles.** At No. 12, the gym and Las Palmas, the rims turn around unsupported hubs. I built the phone meshes with `Kit.build` and measured the indexed faces of the spoke material with `THREE.Triangle.getArea()`. 56/56, 112/112 and 228/228 were below 10⁻⁸ m². Simplification retains only the coincident seam of the little cylinders. In `town/lived.ts` I unwrapped each three-sided rod and ran it across the hub. `town/south.ts` opts the southern bikes and the repairman's spare wheels into this pattern. The same test now gives 0/48, 0/96 and 0/192. Same tyres, hubs and positions. The remaining carts and distant streets have separate owners.
- **No. 24.** The blue awning's arms were at ±1.07 m from the door centre. The left went through the lantern at −1.05 and the right bracket crossed the blue number plate starting at +0.89. The two outer air cylinders were embedded in the flower box at x 9.78–11.28 in house coordinates. In `town/south.ts` I narrowed the awning and tucked the rack against the plinth. The brackets now span 0.8025–0.8775 on either side, with 1.25 cm to the frame and plaque. The last tank ends at x 9.518 at planter height, leaving 26.2 cm of air. All four cylinders, the number, planter, light and door remain.
- **La Buchaca.** On approach both leaves of the swinging doors float in the opening. The outside of each is 75 cm from centre and the jamb is at 80 cm. In `town/buildings.ts` I exchanged the top and bottom louvre on each for a brass strap. All four run from 51.5 cm out to 81.5 cm. They bridge the 5 cm gap without moving the leaves, changing the opening or adding triangles.
- **Las Palmas.** Six blocked points on Recargas, three on Tortillas and nine each on Pan dulce and Copias. The pipe and raised trim stand in front. Above the shop and beside the washing, I counted 11 steel unit fronts on seven mountings. In `town/south.ts`, the balcony loop calls `acUnit`, then calls `drip` on odd floors. That function calls `cooler`, itself another `acUnit`, just 3 cm lower. This happens at (floor, bay from zero) (1,1), (1,4), (3,0) and (3,3). Measuring outward facing rectangles in `buildTown().south` gives 91 × 59 cm of steel lying exactly on steel at (−80.09, 5.675, 45.58) and 77.2 × 50.2 cm at (−96.31, 5.625, 45.61). In `town/south.ts`, odd floors now request only the stain. I lowered the double fan below the next balcony, ended the top shop step at the face of the plinth and grouped the four notices on clear plaster. Rerunning the same build gave seven fronts on seven mountings with no duplicate pair, 107,296 triangles from 110,760. The two left papers now end at or before x 4.27, short of the drain at 4.4. The right pair start at or beyond x 9.0.
- **Taquería.** A canopy pole crosses TACOS and each of the four prices, three samples each. The counter sign and chrome lip share a 2.384 m × 3 cm strip at (80.8, 1.055, 49.66). The menu in `town/south.ts` is now fixed to the front of the same steel post. The redundant wood pole is gone. The top of the frame on the counter now ends at 0.885 m below the lip at 0.89 m. I kept all prices and words. New `npx tsx tools/real/check_south.ts` reports 14 clear faces, 462 unobstructed rays covering the four shop notices, all five lines of the menu, the bus stop and both sides of both platforms.
- **Wall signs.** Seen from the swings, a window grille slices Doña Mari's small print. The same thing happens on Dan's east wall, under the La Buchaca cooler and beside the Palacio carport. The broad scan lost 4, 3, 3 and 13 of 33 points respectively. In `town/props.ts` I fit each advert to clear plaster. Rerunning the scan from eye height normal to the signs, distance 1.25 × width limited to 1.1–5 m with some extra distance for height, none of those 132 rays was blocked. I also moved the tournament sheet in `town/west.ts` onto plaster, 13 cm short of the green jamb, instead of bridging across the first 7 cm of it.
- **Playground.** The post at z 54.9 stops 5.3 cm below the slide. Both handles end at ±14 cm across a beam of radius 5.5 cm. The roof corners at the posts' outer edges are about 7.5 cm above the post tops. These gaps are smaller than `check_hang.ts` can see. It found no groups in the southern streets. In `town/south.ts`, the foot now reaches 35.2 cm where the slide underside runs from 33.55 to 37.04 cm over its diameter. The four posts reach 2.434 m where the roof starts at 2.425 m. I replaced the unsupported loops with T handles anchored at the beam axis y = 0.52 ± 0.16. Same seats, top bars and footprint, 20 fewer triangles.

## First walk

`town_at.mjs`, eye y 1.65 m, 55°, townspeople on. The first five planned views per row are phone (768 × 432), the rest computer (960 × 540). The computer run timed out during startup after 400 s. I retried on the same Spanish sample page with a longer wait, small ambient life off and one rendered frame per stop. Marks out of ten give extra weight to the way in, the words a learner reads and anything within reach.

| Place | Before | What gives it away |
| --- | ---: | --- |
| Las Palmas | 6.7 | Clear house name and convincing laundry. Bare wooden entrance without a pull, rows of blocky packets, cropped signs and doubled grilles above. |
| No. 12 | 6.7 | The yellow bike has no visible spokes. The wall, shutters, number and tree shade read well. At arm's length the wood panels have no means of opening the door. |
| No. 24 | 5.9 | The blue awning bracket goes through a lit lantern at the door. Two dive tanks run into the window box. The barbecue corner works. |
| Gym and bus stop | 5.3 | Solid view through the glass. Blank stop on approach, floating seat, four unsupported hubs and Jale on doors with nothing to pull. |
| La Buchaca | 6.4 | Grilles, flowers and the painted base sit well. The tournament paper bridges the jamb, the soft drink ad runs under the AC brackets and the half doors hang in midair. |
| Terminal | 5.6 | Strong arch and clock at street scale, then pillars through the destination boards, bare Jale doors and sky through steelwork underneath. |
| Palacio and Tacos El Güero | 6.6 | The flag, arch, plaque, steam and sauces work. All three wooden doors lack pulls. The price list hides behind a pole and the chrome counter cuts the sign. |
| Southern play area and green | 6.3 | The shadows under the swings read well. Air under the roof, at the end of the chute and below the grips. The cake advert goes over a window. |

## Checks

Before edits, `walkmap.ts --check` counted 1,379,324 triangles and the map matched. `check_hang.ts 150` and `check_back.ts 400000 20` ran against this same build. The glass behind the bus bench is intentionally transparent.

## Repeat the views

For each stop, x z → look x y z. Use `[[x,1.65,z],[lookX,lookY,lookZ],55]` in `town_at.mjs`.

```
Las Palmas  -86 34 → -86 5 46 / -86 44.1 → -86 1.8 46 / -81.9 44 → -81.9 1.4 46 / -94 42.9 → -94 1.45 46 / -89.8 69.5 → -90 1.3 66 / -76.8 42 → -86 3 46 / -86.8 44.9 → -87.5 1.65 46 / -73 54 → -75 2 58
No. 12  -54 38 → -54 2.7 47.5 / -54 45.5 → -54 1.6 47.5 / -50.5 45.9 → -51.2 1.2 47.5 / -58 46 → -58 1.55 47.5 / -44 44.6 → -44 1.1 50 / -61.8 42.7 → -54 2.3 47.5 / -54.9 46.6 → -55.15 1.9 47.5 / -45.6 55 → -47.5 1.65 54
No. 24  -30 38 → -30 3 47.5 / -30 45 → -30 1.7 47.5 / -25 45 → -26 1.4 47.5 / -34.4 45.4 → -34.2 1.5 47.5 / -40 50 → -39.5 1 53 / -36.5 43 → -30 1.8 47.5 / -31 46.4 → -31.1 1.9 47.5 / -38.8 53.8 → -38 0.93 55.4
Gym  -15 38 → -15.5 3 49 / -18.5 46.8 → -18.5 1.5 49 / -14.4 45.7 → -14.5 1 48 / -10.6 46.5 → -11 1.7 49 / -6 53 → -9 3.8 56 / -7 43 → -15 2.5 49 / -13.3 46.5 → -14 1.2 48.5 / -17 70.6 → -16 1.5 68.7
La Buchaca  -14 37 → -14 2.5 28.5 / -12.5 31 → -12.5 1.6 28.5 / -17 30.7 → -16.5 1.55 28.5 / -10 30.45 → -10 1.6 28.5 / -5.7 24 → -8.5 2.5 23 / -22 32 → -14 2.2 28.5 / -12.9 29.45 → -12.6 1.55 28.2 / -21.45 23 → -19.5 1.35 23
Station  45 34 → 45 4.6 49 / 45 46.1 → 45 1.8 49 / 40.6 46.7 → 41.6 1.8 49 / 53 44.8 → 52.4 1.3 47.65 / 35.6 43.5 → 35.6 2.2 48 / 55.2 41 → 54 1.9 48 / 36.3 46.1 → 37.7 1.35 47.65 / 48.1 47.15 → 48.1 1.3 48.7 / 41 69 → 41 1.8 65
Palacio  90 38 → 90 3.7 49 / 90 47 → 90 1.7 51.4 / 92.3 50.2 → 92 1.7 51.4 / 86.6 49.5 → 88 1.5 51.4 / 80.6 47 → 80.5 1.4 50 / 84.3 43.6 → 90 2.1 49 / 90 49.8 → 90 1.55 51.35 / 79.6 48.5 → 80 1.25 50.1
South greens  11.5 44 → 11.6 1.2 53.5 / 10.5 50 → 10.8 1.15 52.6 / 14.5 56.9 → 12.6 1.1 54 / 46.9 27.5 → 46.5 1.1 25.6 / 51.2 32.4 → 50.9 1.15 30.6 / 6.8 56 → 12 1.5 53.5 / 47.6 26.45 → 46.6 1 25.6 / 12.1 50.1 → 11.55 0.8 48.9
Pond  80 -46 → 97 1.4 -37 / 89 -26 → 102 1 -35 / 98.6 -35 → 106 0.3 -36 / 110 -31.5 → 107 0.6 -36 / 115.7 -42.4 → 108 0.7 -37 / 95 -39 → 105 1 -38 / 106 -41.45 → 106 0.35 -38 / 112.6 -38.7 → 106 0.9 -36
```
