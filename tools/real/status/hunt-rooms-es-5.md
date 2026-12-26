office

# Puerto Colibrí · rooms-es-5 · round two

I used the 50 minutes in my order, starting at 08:48 UTC. Base edb71bce7 is the fetched tip of origin/realistic-sample. This clone only tracks main by default, so I checked the worktree against the fetch in the original checkout. No tomas.md in this revision. I treated the film as leads and checked them against the first round, especially hunt-es-r6 and hunt-signs-es. Room filenames below are in src/game/real/rooms/.

## Findings in the first views

- **Station, phone.** From (2.5, 1.65, 2.78) towards the steel seats, a black spot sits in the aisle on the right, ahead of the green bin. At (4.85, 1.75) station.ts only draws the navy case on computers. Its baked shadow stays on the phone.
- **Station, benches.** At the aisle the broad shadow survives, but the wood benches have little definition where the thin hoops meet the floor. The tiled island stands 4 mm high. The marks under the rucksack and the red case are at 1.2 mm and even the shoe scuffs are at 2.4 mm, under the tiles.
- **Station, board.** From (2, 1.65, −2.6) on phone the first round's fix holds. Departures is beside SALIDAS on the left. Andén and Estado are over their own columns. The vault nib clears the text.

## Checks

- Before any edits, `npx tsx tools/real/check_ways.ts station town-hall sproutly office police` returned ok for all five. No blocked route found.
- Render setup uses the Spanish sample page, with baked light, guests and the woman learner. Phone frames are 720 × 405, computer frames 1120 × 630. Fixed eye height is 1.65 m. I used the game's follow and conversation cameras as well. Town hall has no conversation NPC in plans.json, so I used its passport interaction and a side view of Inés.

## First scores out of ten

- **Office · 6.5.** Phone shows footprints in shadow where the central chairs should be. I can put the learner's centre at (2.54, −3.5) with 60 cm to spare to the nearest solid. At the coffee bar the top shelf has pairs of tiny cups that appear to hang over it.
- **Town hall · 6.5.** Flags read as almost black from the public side. The three coloured panels and the municipal cloth each have two identical double-sided linen surfaces with different light. Inés sits at a writing desk behind a separate public counter. Her torso is visible from the side. The previous changes to the archive boxes and file positions hold.
- **Station · 7.** Missing case above. The bench feet themselves are shaded in the close computer view. The sorting bins have no footprint at all, with 1.476 m from their centre to the nearest obstacle.
- **Brotecito (sproutly) · 7.** Even on computer the sign has angular, evenly bright leaves with flat dark gaps between them. The work table has little contrast under the domes. Irregular raised bricks, patches, old lettering and a filled doorway already break up the bond. The stool at (3.6, −0.45) is 49 cm from any solid.
- **Police · 7.** At the entrance the raised POLICÍA MUNICIPAL letters break into dots on phone. The lost property cabinet and the boxes by the seated officer admit the learner at (3.4, −4.62) and (−5.55, −3.95). Their clearances of 38 and 45 cm exceed the 33 cm player radius.

## Repairs and proof

- **Office monitors · linea.ts.** The steel bar came through the inner edges of the screens. See the right monitor from (1.76, 1.65, −0.07) on phone and the pair on the left from (1.81, 1.65, 1.53) on computer. I sampled each 516 mm face every millimetre at bar height against the 13 steel bars. Before, 18 of 26 faces crossed a bar. After narrowing the swivel range and bringing the mounting plates up to the arm, all 26 clear it by at least 8 mm. No desk or seat moved. The light atlas layout is identical, but the fixed screen orientations changed. Please bake **office**. Type check clean.
- **Office chairs and crockery · linea.ts, curves.ts.** The four centre swivel chairs were computer-only even though their shadows remained on phone. The eight unattended chairs were also missing from the walk bounds, as were the sorting bins and rolled plans. I now draw the same seats on both tiers and use their transformed centres for the footprints. I checked ten points inside these props. All ten are covered and `check_ways.ts office` still says ok. The top shelf was drawing dishes 1 and 4 of each stack on phone, leaving a 46 mm gap. It now draws 1 and 2, which nest. I used fewer segments on the 8 cm cups and handles on the coffee machine in the office phone pass. The room total falls from 141,806 to 141,562 on phone and stays 213,438 on computer. Type check clean.
- **Town hall flags · townhall.ts.** The first round put real folds into the cloth. Both sides still drew twice. The reverse, shaded much darker, often won the depth test from the passport side. I left the reverse in the light atlas but stopped drawing it over the double-sided linen. The eight patches have exactly four unique position arrays. All four draw once now. Same folds, embroidery, light coordinates and lamp list. Room triangles before grime drop from 48,504 to 47,928 on phone and 73,148 to 72,092 on computer.
- **Station suitcase · station.ts.** The 99 pieces of the navy case all had the computer-only switch, leaving just the black baked shape on phone. All 99 are now offered to the phone pass. The existing curves pass removes triangles with coincident points. This brings the whole room down from 102,621 to 100,987 triangles on phone and 196,043 to 190,996 on computer with the case visible. Fixed surfaces, lights and packed rectangles are unchanged.
- **Station floor · station.ts.** The two soft contact marks and four strips of scuffs were under the 4 mm tile island. Now they are at 5.2 and 5.8 mm respectively. I kept the extra shade soft to avoid doubling the baked shadow. Only six surface marks changed height. The fixed surface fingerprint, packed rectangles and triangle totals match the case repair.
- **Town hall and police headings · townhall.ts, police.ts.** The serif hairlines disappear when the lettering is only ten pixels tall. I used the existing heavy sans face with less tracking on both, preserving the text, positions and picture resolution. In the 164 × 19 crop of PALACIO MUNICIPAL from the phone entrance, pixels with red below 110 rise from 262 to 427. The letters read separately again. At the passport counter the flag now has distinct green, white and red panels. At the right window the municipal cloth has teal folds around the gold bird.
