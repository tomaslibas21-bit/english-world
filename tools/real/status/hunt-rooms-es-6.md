New light needed — gym, pool-hall, dans-house, apartments, sunny-cup.

# Puerto Colibrí • rooms-es-6 • round two

I used the 50 minutes in the assignment and the rooms at `edb71bce7` (origin/realistic-sample). The stage named in the order is in Café La Ceiba (`rooms/cafe.ts` calls `karaokeCorner`). La Buchaca has a jukebox and two arcade cabinets. I included just the stage and its approach at the café. I kept the first round's work in `hunt-es-r6.md` and `hunt-signs-es.md` as the starting point.

## Repairs

**Gym, both tiers, by the weights and on the walk in.** In `rooms/gimnasio.ts` the tyre was inside out. Its signed volume was −0.120751 m³ and `check_room.ts gym` caught 239 views of the back. At x = 9.756 its upper edge missed the mirror by 22.6 cm. Reversed the faces and set the tilted shoulder on the floor, sidewall at x = 9.9825. Wrapped the computer tread around the same curve using the old blocks' triangle allowance. The barbell also cut 22 mm into its platform, so its axle is now at 0.024 + 0.225 m.

- Both heavy bags had four stays ending 10 mm **above** the leather. On the phone probe from (0.63, 2.1, −1.62) the wall showed through at both ends. In `rooms/sport.ts` joined those stays to the leather and last link. This frame is used only here.
- The three consoles showed one copied workout. Matched the speeds to the 1.2 and 1.35 m/s walkers, gave them distinct times and zeroed the idle belt. Still images as before.
- Repeats on both tiers with `room.mjs --raw`, ev 1.18, show continuous stays, a convex tyre, plates on top of the plinth and 4.3 / 0.0 / 4.9 km/h. Room still 109202 / 169076 triangles. `check_room.ts` no longer flags the tyre and finds no unsupported pieces. New `tools/real/check_closed.ts` tests signed volume of grids with closed seams or capped ends. Zero inverted in all five rooms on both tiers now.

**La Buchaca, along the right wall.** From (2.55, 1.65, −0.25), the 69 cm dartboard loomed above the woman holding the cue. Bull at 2.05 m. Seven cues went through the upper rail, tips up at 2.936 m in line with a score wire. In `rooms/billiards.ts` moved the bull to 1.73 m and reduced the diameter to 45.1 cm with the painted rings, backing and missed throws to match. Kept the original picture resolution. Lowered the butt rest to 0.91 m. A shorter back clears the trim and the wire. The top rail now ends 81 mm off the wall behind the shaft, the brass stirrups go around it. Tips at 2.356 m. The extinguisher was hidden immediately behind a bin. Moved it and its sign 67 cm along the tiles and 12 cm up.

- Confirmed in repeat views at (3.76, 1.65, −1.56) and (3.84, 1.65, 0.92). No shaft hidden by the rail, space above the rack, clear tank and hose, sign aligned. The board sits below the player's head height at its bottom and clears the timber by 35 mm. No unsupported pieces. 126815 / 187114 room triangles, down 73 each.

**Casa de Diego, doorway, stove and market bag.** In `rooms/casa.ts` moved the broom and calendar onto the adjacent clear wall. Looking in from (3.2, 1.65, 4.42) the handle used to disappear through the open leaf, the dustpan behind it. The entry and shoe mat stayed put.

- From (4.46, 0.86, −4.4) the oven pull came out through the middle of the towel. The cloth was folded 9.5 cm above the steel. Wrapped it round the actual 8 mm radius pull at y = 0.685, z = −5.175 and turned the outside towards the kitchen. The handle is visible only to either side now.
- From (−0.75, 0.55, −0.82), two black corners showed through on phone. The top stripe was a cylinder wider than the narrowing bag. Inset the dark insert, tied the handles into the sides and followed the taper and wave in each stripe. Kept the first round's position, fruit and bread. No new triangles.

**Las Palmas, in the kitchen and on the landing.** In `rooms/palmas.ts` the basket had 2 cm of air underneath and the last 7 cm of it disappeared into the next set of drawers. From (5.97, 0.41, −5.51) the whole rim now fits, with 8 cm of space either side. Its base is at shelf height 0.11 m, centre x = 6.05. Moved the sink 6 cm forward within the counter to get the tap out of the sill and brought the spray bottle 9 cm forward for the same reason. Both stems clear the front at z = −6.83.

- Across from the rental notice, a bank of eight blank doors on phone. The computer version had numbers and locks but nowhere to put the mail. The whole unit stood 3 cm off the wall. In `rooms/office.ts` added a letterbox option used only by Las Palmas. In `rooms/palmas.ts` took the back to the wall and used the number plates for slots and locks too. Traded the frame bevel for the plates on phone. From (−5.3, 1.65, −4.65) PB through 3A read on both, including 1B as on the door and rental sign. Room down 10 / 42 triangles.

**Café La Ceiba, songbook and stage.** In `rooms/karaoke.ts` the mic cable ran through the stand base, dipped below the boards and stopped 9.85 cm short of the painted wall. Gave it a clear loop outside the base, kept the curve on top of the boards and took the end into the backing. In both sets of vertices its lowest point is now y = 0.0802 and the nearest low sample is 20.3 cm from the axis of the 13.5 cm foot. Confirmed looking back from (5.09, 0.65, 1.21).

- From (7.69, 0.42, 1.19) daylight under both braces. They ended at x = 7.41, y = 0.092, beyond the boards which end at 7.03. Brought them to the tile. The new low vertices are 0.3 mm into the tile. Brought the speaker feet inside the edge and down to the deck. All nine tripod feet now within 1 mm of the boards or mat.
- The book was 12 mm off its tray with thick black bars for words. Extended the stem to meet the tray and set the page on the lip. In the same picture space, an index of musical styles with a printed fold. From (4.28, 1.65, 3.75) and closer, a continuous stand, the two halves read Cancionero and La Ceiba. A decoration only. No change to the singing position, prompts, lights or game. 198850 / 423638 room triangles, down 10 on phone.

## Film checks and ways

- With the light from the branch, both tiers show three green shades between the signs at the door, directly over the table from the side. The three sources and the ball reflections agree at x = −0.43, 0, 0.43, y = 2.445, z = −0.12. The cloth is brighter in the middle, darkest at the sides, with strong daylight across the near end. Billar, Mezcal and Danzón are on the back wall. Dominó and Regata are visible together from (−2.27, 1.65, 3.8).
- The gym's lowest rope bows about 15 cm inwards at the pair. `check_folk.ts gym --moments=24` reports zero counted penetration for seated guests 2 and 3. Lucy compresses the seat by 0.4 mm.
- The striped bag is at (0.35, −1.23) under the left end of the dining table. The two onions are inside the table footprint too. The nearest trestle foot starts at x = 0.52.
- `check_ways.ts pool-hall gym dans-house apartments sunny-cup` passed. `check_room.ts` found no disconnected fixed pieces at 3 cm in any of the five rooms.

## Picture log

First marks out of ten for each pair, taking the weaker view where they differ. Main passes with guests, phone 608 × 342, computer 800 × 450. Extra close probes without people to isolate contacts.

### Gimnasio Colibrí

| View | First | Again | What shows |
|---|---:|---:|---|
| Mirror and tyre | 5.5 | 7.7 | Grey disc with the inside facing out, tread blocks sticking out at odd angles on computer. |
| Bags and chain | 6.1 | 8 | At the red bag, daylight between the four stays and the leather. Thin gap below the last link too. |
| Treadmills | 6.6 | 8 | Even the empty one reads 5.0 km/h and 24:10. |
| Seats | 7.5 | 7.5 | Correct contact at the apron, spare boots look like two posts on phone. |
| Mat | 7.6 | 7.6 | Slight facets on the balls, convincing floor shade. |
| Rope end on | 7.7 | 7.7 | Binding hides one elbow, gentle bend visible past both backs. |
| Walk in | 8 | 8 | Good shafts of light, frame cuts the painted motto from here. |
| Desk | 8 | 8 | Squared off reader, convincing towels with visible spirals. |
| Inside ring | 8.1 | 8.1 | Space at both backs, rope continuous across the repair tape. |
| Mónica | 8.5 | 8.5 | Badge, braid and eyes clear, good separation from the wall. |

### La Buchaca

| View | First | Again | What shows |
|---|---:|---:|---|
| Darts and cues | 5.6 | 8 | Oversize target high overhead, seven shafts through the top rail. |
| Machines | 6 | 7.8 | Bin hides the red tank and blocks access, plain sides on the cabinets. |
| Lamps from side | 7.6 | 7.6 | Bright daylight at near end, arcade crops the lettering from this angle. |
| Looking out | 7.8 | 7.8 | Hard to see glass, convincing view through to the street. |
| Bar | 7.8 | 7.8 | Repeated bottle rows, small dishes and painted tiles break it up. |
| Lounge | 7.9 | 7.9 | Crowded calendar corner, distinct Dominó print and tiles in play. |
| Memo | 8.1 | 8.1 | Face clear of the plant and board, soft background. |
| Walk in | 8.1 | 8.1 | Learner hides far rail, approach to Memo clear. |
| Felt | 8.1 | 8.1 | Grain and oval of light legible, chalk both sides. |
| Door | 8.3 | 8.3 | All three shades in line with table, between lettering and bar. |

### Casa de Diego

| View | First | Again | What shows |
|---|---:|---:|---|
| Stove | 5.7 | 8 | Oven pull slices the cloth. Transparent spice jars make lids look unsupported. |
| Entry | 5.9 | 7.8 | Broom vanishes through door, pan buried. Good sightline to the street. |
| Bag | 6.3 | 8 | Black pricks through red cloth, yellow band too wide. |
| Aisle | 7.4 | 8 | Band stands away from rim, shoes clear of onions. |
| Sofa | 7.5 | 7.5 | Dark patch on the woven arm, good seated contact and family pictures. |
| TV wall | 7.8 | 7.8 | Football pitch clear, leaves a little thin edge on. |
| Diego | 7.9 | 7.9 | Door mullion just above hair, cup and expression clear. |
| Walk in | 8.1 | 8.1 | Wide bare tile foreground, arch, beam rhythm and table lead the eye. |
| Table | 8.3 | 8.3 | Tiny flowers a little stiff, distinct settings and drinks. |
| Natalia | 8.4 | 8.4 | Light shade close above hair on phone, eyes and face read well. |

### Las Palmas

| View | First | Again | What shows |
|---|---:|---:|---|
| Kitchen and shelf | 5.4 | 8 | Basket cut off at right, tap and cleaner inside sill. |
| Landing and mail | 6 | 7.9 | Eight small blank panels on phone, slot missing on computer. |
| Ladder | 7.5 | 7.5 | Directly behind it the wood blocks the kitchen, one step aside clears it. |
| Wall | 7.7 | 7.7 | Edge of the cactus a thin line, good variation in the pots. |
| Front | 7.7 | 7.7 | Bare corner beside a convincing view of the street. |
| Ernesto | 7.8 | 7.8 | Hanger just above hair, rolled rug and wall readable. Collar defect separate below. |
| Door | 8 | 8 | Fine hanging wire almost gone at phone size, clear exit. |
| Sofa | 8.2 | 8.2 | Small jaggies on the folds, ghost rectangles on the freshly stripped wall. |
| Walk in | 8.2 | 8.2 | Plain bulb, convincing boxes marked Libros and Cocina. |
| Lupita | 8.3 | 8.3 | Little space between pots and bike in projection, yellow mug reads clearly. |

### Karaoke at La Ceiba

| View | First | Again | What shows |
|---|---:|---:|---|
| Behind the panel | 4.5 | 7.8 | Both braces stop in the air behind the step. |
| Feet and lead | 5.5 | 7.9 | Cable disappears through the foot. Tripods perched at the edge. |
| Book and page | 5.9 | 8.2 | Rows of identical bars, visible gap to the tray. |
| Right | 6.8 | 8 | Blank bars especially obvious on approach, mural still legible. |
| Left | 7.2 | 7.8 | Edge of the page stands off the black metal. |
| Mic | 7.5 | 7.5 | The silver head lines up with a black speaker in this view. |
| Stage | 7.6 | 7.8 | Seated patron clips the lower corner of the frame, palms and sunset distinct. |
| Walk from tables | 7.7 | 7.8 | Book looks like a blank card. Foreground obstructed at this forced position. |
| Arch | 8.5 | 8.5 | Bright row of bulbs, sun and script clear on phone. |
