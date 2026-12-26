New light needed — Maple Harbor visitor-center and museum interiors

# Maple Harbor indoor review · rooms-en-3

I started from `edb71bce7` on realistic-sample. I took the 50 minutes in the assignment as the limit and the four room IDs as the boundary. Paths below are in `src/editions/en/game/real/` unless given in full. There was no separate tomas.md in the hunt folder. I checked the first-round reports for overlapping work. The annotated signs and keys there are Puerto Colibrí's, and the walking fixes and shader fixes are shared.

## Findings and repairs

- In `src/content/situations/s62-visitor-center.ts` at line 1686 Chuck answers “Right down the hall, on the left.” Following the original arrow led to a headland print, a buoy rail, a fern and windows. I took this to call for a marked closed door on the left. `rooms/visitor.ts` now cuts a blind recess between the print and the cupboard for the 94 cm door with a brass-edged sign on the panel. Its trim spans 3.32–4.50 m along the wall between the picture ending at 3.18 and the cupboard starting at 4.68. No new gameplay transition. The same left-facing phone shot shows the label on a green paneled door with a lever, switch and threshold. No arrow points toward the windows.
- The three pendants in `rooms/visitor.ts` started at 2.50 m. From (0, 1.65, −0.54) the bowls covered letters in both Welcome and Harbor. Projecting the brass and glass triangle bounds onto the greeting from the doorway, walk, approach and counter gave 1,144 / 856 / 820 / 0 overlaps on the computer mesh. This conservative test includes blank space in the sign. Raising all three lamps and their light sources by 85 cm gave **0 / 0 / 0 / 0**. Run `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/check_welcome.ts` to repeat. The three repeat views from the entrance through the aisle show the entire greeting below all three lights. The ten mugs on the shelf are now sold singly, losing the row of nearly touching saucers to cover the cost of the new door.
- The west gallery rules in `rooms/museum.ts` occupied wall x 8.5445–9.6655. The frame of Along the Shoals starts at 11 − 2.705/2 − .132 = 9.5155. The last **15 cm** of the board ran into the oak backing, also visible on the close crop. With the board centered at 8.52 its right edge is now 9.0805, clear by **43.5 cm**. All lines end before the frame in the new west view. The old shadow to the right of the board is still visible until the rebake.
- The nine notes in the common donation box were unprinted colored linen. They started 10 mm above the brass and rose in 12 mm steps to 106 mm. `rooms/museum.ts` now keeps the shared box, coins, label and packed faces. Five lightly creased 156 × 66 mm singles borrow light from the brass under them. They share a green print with a large ONE, corner numerals and engraved rosettes. Lowest fold 3 mm above the brass, just above the 2.2 mm coins, highest 40 mm. On a 0.5 mm grid over the box the closest overlapping sheets differ by 1.01 mm in height. The repeat gift shot through the glass shows a green and cream stack with ONE legible on top.
- The eight roof lights had wells 55 cm deep but only 24 mm of pale trim. Each glowing top let the direct sun through. From the entrance and up close a white ellipse crossed the ship painting, and from the west aisle two more hit the wall and frame. On the literal back wall the long slotted opening over the collection gives a regular row of bars. I take the ovals to mean those on the west wall and the freestanding exhibit seen against the back wall.

  In `rooms/museum.ts` I widened the existing molding to 88 mm and gave it a darker bronze finish. All eight wells use one opal pane print with stepped rings and glazing bars. The panes cast live shadows. They keep the diffuse sky contribution in the bake, since the room exporter skips the `real-lit` material. In the phone entrance and upward views the inner ring and bars now sit well above the broad lower lip. The long slot and street windows still cast their own light.

  Use the museum sun vector (0.6161, 0.5592, 0.5547) from `src/game/real/rooms/sun.json`. From (−1.28, 2.10, −3.73) on the ship painting the ray crosses the opening at y = 6.30, then hits the pane at (3.94, 6.84, 0.97), 59 cm from its center with 95 cm radius. From the west wall (−13, 1.50, −3) it meets the next pane at (−7.12, 6.84, 2.30), 40 cm from center with 85 cm radius. Both passed straight through the old non-shadow-casting discs. In a 48 × 54 crop at (534, 110) on the right painting behind the ship, **514 → 0** pixels exceed 90% gray in the matched phone captures. In the west view, 134 × 80 at (411, 171) went from 1,703 to 0 and 100 × 60 at (700, 37) from 1,054 to 0. Harold’s hair and forehead in his talk view, 80 × 100 at (390, 96), went from 1,658 to 0. I used ImageMagick `-crop WxH+X+Y +repage -colorspace Gray -threshold 90% -format '%[fx:round(mean*w*h)]' info:` on the 844 × 390 JPEGs.
- In `rooms/hotel.ts` at the lobby entrance the gilded RECEPTION disappeared into a line of dots and HARBORVIEW HOTEL lost strokes. This continued in the walk view. The 27 cm panel projects to only 6.3 pixels in the phone doorway shot, with about three pixels left for the capitals. The cutout material rejects samples below 40% opacity. The desktop entry has the same broken strokes. The existing Oswald lettering fits the original cutouts, keeping all six layers and colors. I narrowed the second line’s letter spacing from 34% to 26% of panel height. Using the local fonts’ cap heights at the shot’s scale, the name gained 2.5 pixels (5.6 to 8.1) and the shorter line gained 0.7 (3.2 to 3.9).
- At the same hotel's street-side table, the full set of 21 tiles in `dominoes` was painted plain ivory. At eye level the line of eleven face-up dominoes was a chain of blank sticks. An extra computer close-up from (4.1, 1.35, 5.25) to (4.1, .75, 5.65), 36°, scored 5.4. In `rooms/hotel.ts` I printed pips and a dividing line on the original tile faces. The chain is 2–5–5–1–4–4–3–6–0–2–4–6, with the two doubles turned crosswise. All 21 pairs are distinct including the hands. After building, 11 printed faces point up, five face the player on the left and five face the player on the right.
## Walk and marks out of ten

I used `REAL_EDITION=en VITE_EDITION=en REAL_PORT=5212 npx vite --config tools/real/sample.config.ts` and `tools/real/room.mjs`. For the last two desktop passes I reused the same `browser.mjs` browser slots and `S.shot` settings directly. Phone at 844 × 390 with `--phone --guests --hero=woman`, computer at 1280 × 720 with the scenery alone to see what the foreground hides. First number is phone, second where shown is computer. The eye column gives x,z at height 1.65 m → target x,y,z / vertical field of view. Walk and talk give the learner’s x,z, looking down −z or using the named conversation camera. Before the new lighting, visitor-center follow-ups use `--raw` for sight lines and fit. The museum keeps its previous indirect light for the comparison with the live shadows. After marks are provisional for those rooms. A dash means I have no repeat score for that view. The library has no conversation NPC in `plans.json`, so I used its circulation desk.

### museum

| View | Eye to subject | Before | After | First impression |
|---|---|---|---|---|
| entry | 0,8.5 → -1.9,1.93,-3 / 60 | 6.4 / 6.5 | 8.4 | Pale roof wells and white marks on the west wall compete with the collection. |
| ship | -1.65,-0.16 → -2,1.61,-2.5 / 56 | 5.9 / 6.1 | 8.6 | A bright slice cuts right through Running Before the Wind behind the sails. |
| wall | -4.25,-4.42 → -2.2,2.46,-10 / 57 | 8.1 / 8.3 | 8.2 | The high slot breaks the light into a line of bars. Small case labels need a closer look. |
| sky | -1,1.1 → -2,6.3,-2 / 62 | 5.8 / 6.0 | 8.5 | Pale edges vanish, leaving flat blue-white discs instead of framed openings. |
| gift | 1.76,8.42 → 1.95,1.08,7.7 / 47 | 5.2 / 5.1 | 8.2 | Pink, blue and yellow strips hang in a loose column over the floor of the box. |
| walk | -3.45,3.98 walk | 6.2 | 8.3 | From behind the learner a diagonal white ellipse bisects the exhibit. |
| tickets | -7.05,4.84 → -7,1.25,3 / 48 | 7.5 / 7.3 | 8.2 | Rates read clearly. Without Ben the whole ellipse is visible on the ship wall. |
| ben | -7,4.6 ben | 7.6 | 8.1 | Ben’s face and hands read clearly. A white slash floats above the elevator to the left. |
| harold | -5.22,1.5 harold | 6.3 | 8.4 | The skylight blows out Harold’s hair and brow and the wall behind. |
| west | -7.47,-2.4 → -11.8,1.56,-2.5 / 57 | 5.6 / 5.3 | 8.1 | Two bare white slashes. The frame of Along the Shoals hides the right edge of the rules. |
| gallery | 2.7,-4.5 → 8.65,2,-5.7 / 63 | 7.9 | 7.9 | Crates and a ladder give the cinema corner a use. The curtain is stiff. |
| exit | 0.23,3.1 → 1.7,1.58,9 / 62 | 8.1 / 8.4 | 8.1 | Sun from the front glazing gives long shadows and leaves the way out clear. |

### visitor-center

| View | Eye to subject | Before | After | First impression |
|---|---|---|---|---|
| entry | 0,4.45 → 0,2,-4 / 57 | 6.5 / 6.6 | 8.0 | Two drops cross the greeting. The rest of the room leads to Chuck. |
| walk | 0,0.95 walk | 6.3 | 8.2 | Brass caps and cords cross words as the learner approaches. |
| welcome | 0,-0.54 → -1,2.74,-6 / 59 | 5.7 / 5.6 | 8.6 | The two bowls cut straight through Welcome and Harbor. |
| left | -2.77,-2.4 → -4.15,1.89,-6 / 60 | 5.1 / 5.1 | 8.4 | An arrow sends a visitor into the lighthouse print and hanging buoys. |
| around | -3.15,-3.44 → -6.65,1.55,-4.53 / 62 | 5.5 / 5.6 | 7.9 | Around the corner there is only glass and a fern. |
| chuck | 0,-2.2 chuck | 8.2 | 8.2 | Chuck’s face and hand are clear. The learner covers the left of the Wi-Fi card. |
| counter | 0.25,-1.92 → -0.2,1.24,-3.3 / 53 | 6.9 / 7.1 | 8.2 | Prices, password and map are handy, but the arrow behind the till is misleading. |
| model | -0.3,2.4 → -2,0.88,1.5 / 49 | 7.9 / 8.2 | 7.9 | Boat and little houses read as a miniature. Toy trees have angular crowns. |
| shelf | 5.18,1.24 → 7,1.36,1.3 / 60 | 7.6 / 7.7 | 7.8 | A browser hides some prices. Without him the near-touching line of saucers under the mugs stands out. |
| map | 3.03,-2.85 → 4.5,2.36,-6 / 55 | 8.2 / 8.5 | 8.2 | The star on the map is easy to find. Smaller roads need a closer view. |
| guides | -5.7,2.36 → -7,1.23,2.4 / 59 | 7.6 | 7.6 | Repeated covers and a nearby browser obscure some of the lowest row. |
| exit | 0,-1.28 → 0,1.7,5.75 / 65 | 8.0 | 8.0 | The boat and tour boards frame the exit well. Fine lettering over it is small. |

### hotel

| View | Eye to subject | Before | After | First impression |
|---|---|---|---|---|
| entry | 0,6.45 → 0,1.79,-5.7 / 60 | 6.0 / 7.1 | — | Gold name loses strokes and RECEPTION breaks into dots above the counter. |
| walk | -0.4,-1.23 walk | 6.8 | — | From behind the learner, holes are still visible in the name and the second line. |
| reception | 0.1,-2.62 → 0.1,1.76,-6 / 60 | 7.3 / 8.3 | — | At a few paces, thin verticals in the second line of lettering still disappear. |
| checkin | -0.35,-3.39 → -0.35,1.13,-4.58 / 49 | 8.4 / 8.6 | — | Room 412, the passport, key envelope and Wi-Fi sign read naturally together. |
| olivia | 0,-3.4 olivia | 7.3 | — | Hands are clear of the counter. Hair ends in a straight horizontal cut across Olivia’s right shoulder. |
| luggage | 2,-0.99 → 2.8,0.93,-3.34 / 56 | 8.0 / 8.2 | — | Space to wheel bags around the queue. The handles of the little cases are rather plain. |
| elevators | 7.7,-1.4 → 11,1.49,-1.5 / 62 | 7.8 / 8.2 | — | Both lift doors and call buttons read. The floor digits are very small. |
| dominoes | 4,4.35 → 4.1,0.95,5.6 / 61 | 6.2 / 5.9 | — | Both players have hands of white tiles. Every played domino is blank too. |
| lounge | -2.8,1.14 → -7,1.11,2 / 55 | 8.0 / 8.1 | — | Seats, cups and the people using them line up. Some leaf shadows look very bright. |
| window | -7.87,5.39 → -10,1.15,4.6 / 53 | 7.6 | — | The worktable faces the water. Glare wipes out the laptop screen from this side. |
| exit | -0.6,3 → 0,1.4,7.77 / 64 | 8.2 / 8.1 | — | The day board clears the exit and a strip of street is visible. The leaflet rack repeats the covers. |

### library

| View | Eye to subject | Before | After | First impression |
|---|---|---|---|---|
| entry | 0,3.54 → -0.56,1.43,-3.4 / 60 | 8.2 | — | Sun across the returns, warm timber and legible section boards. A lamp overlaps the chart from far away. |
| walk | 0,0.8 walk | 8.1 | — | The learner can see the book table ahead and the armchair on the right. Small cover type recedes. |
| display | -2.52,-2.5 → -2.58,1.05,-4.1 / 49 | 8.3 | — | Books sit squarely on easels and stacks. Repeated sail motifs look like one series. |
| cover | -0.17,-3.06 → -0.27,1.15,-4.14 / 48 | 8.1 | — | Soundings and The Rigger read at arm’s length. Sun grazes the upper cover. |
| shelves | -3.4,-0.78 → -6,1.63,0.37 / 62 | 8.0 | — | Leaning spines, a trailing pot and real gaps break up the shelves. At this angle the case hides part of the whale print. |
| study | -0.64,1.26 → -2.7,0.87,1.2 / 52 | 8.2 | — | Paper, phone, fingers and lamp bases stay distinct. The nearest empty chair crops the view. |
| chart | 2.8,-3.18 → 4,1.7,-4.77 / 64 | 8.0 | — | The ship and leaves are crisp under the matte chart. Globe continents are angular. |
| reading | 0.6,0.18 → 3.17,0.92,-0.88 / 61 | 8.2 | — | Both armchairs sit convincingly on the rug. Drawer pulls are tiny but catch light. |
| cup | 3.63,-3.09 → 3.92,0.56,-2.19 / 51 | 7.7 | — | Cup, handle and books rest on the little table. The lamp base looks faceted. |
| desk | 3.55,2.52 → 3.75,1,4.05 / 56 | 8.3 | — | Returns sign, stamp, slips and laptop are readable as a working desk. Slips need a closer look. |
| exit | 0,-0.82 → 0,1.55,4.89 / 65 | 8.4 | — | Returns cart is clear of the doorway and the whole library name reads above it. |

## Checks

`EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ID` found no disconnected pieces at 3 cm tolerance in any room. It also flags faces from the back at 67, 65, 25 and 131 pieces respectively in museum, visitor-center, hotel and library. These include the backs of frames, shelves, book jackets and cushions, so I checked the views around them. A ray from inside a prop is insufficient evidence of a hole.


I counted indexed triangles after building the English rooms, excluding hidden parts and applying `thinner` to phone geometry. The visitor center went from 143,582 to 142,014 on computer and 100,080 to 99,710 on phone, excluding the moving fan. The hashes of the tall objects, solids and occupants together match the original. The light sheet still packs at 0.7514. The door recess and raised light fittings require a fresh bake.

The museum went from 163,129 to 163,097 on computer and 100,725 to 100,693 on phone. Its light density stayed at 1.70. Lights, windows, occupants and collisions have identical hashes. The rules board and skylight rims need new lighting. Picture sheet heights remained 4,052 and 3,860 out of 4,096 for museum and visitor center respectively. Across the first 46 phone frames, the largest draw was 350,471 triangles in the hotel. All 24 repeat phone shots in the museum and visitor center stayed under 289,000 triangles, including people and the shadow pass. The hotel entrance was also the largest computer view so far at 447,462 triangles.

The hotel still has 243,706 triangles on computer and 152,944 on phone. Hashes of the packed lighting coordinates, geometry, lamps and windows, solids and occupants all match the baseline exactly. The picture sheet still uses 2,571 rows. Only the two lettering prints and 21 tile faces change. No new hotel bake. Added lines in all three game files total about 8.1 KB of source before compression, including diff headers. No new assets, new shaders or changes to resolution.

For the museum and visitor center, `bash tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio` printed nothing. The unfiltered diagnostic log was also empty. After the museum and visitor center edits `check_room.ts` still found zero unsupported pieces. The museum rear-face count stayed at 67. The three extra visitor-center flags are on the reverse of the new door handle, lintel and panel. The door fills a blind pocket with a solid back.

## Other findings

- In the hotel talk camera, Olivia’s hair ends across the blazer in an unnaturally straight cut. See the right shoulder on the viewer’s left around pixel (380, 252) in the 844 × 390 shot. Character sheets belong to the cast team. Neither the conversation nor the people changed.
- The window-side laptop catches glare. There is no instruction or clue on it that a learner needs to read. The miniature trees, the library globe and a lamp base are angular at close range. I kept their silhouettes within the existing phone budget.

## Sound on inspection

- Hotel key envelope 412, breakfast 6:30–10 in the Harbor Room, lowercase Wi-Fi password, 11 a.m. checkout and the late checkout options agree with `src/content/situations/s68-hotel.ts`, lines 431–464. The luggage, lift buttons and the front-door schedule leave clear paths.
- The library’s checkout sign, seated readers, reading chairs, new books and lamp bases look grounded. The west shelves obscure the whale print only from the oblique angle. Shelf end at z 2.62, frame edge near 2.72. No overlap. I kept the original library.
- Museum ticket prices are legible, with a clear path between the cases and doors. The visitor center’s miniature harbor, wall map and transit prices are easy to find.
