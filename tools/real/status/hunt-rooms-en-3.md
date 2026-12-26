New light needed — Maple Harbor visitor-center and museum interiors

# Maple Harbor indoor review · rooms-en-3

I started from `edb71bce7` on realistic-sample. I took the 50 minutes in the assignment as the limit and the four room IDs as the boundary. Paths below are in `src/editions/en/game/real/` unless given in full. There was no separate tomas.md in the hunt folder. I checked the first-round reports for overlapping work. The annotated signs and keys there are Puerto Colibrí's, and the walking fixes and shader fixes are shared.

## Findings and repairs

- In `src/content/situations/s62-visitor-center.ts` at line 1686 Chuck answers “Right down the hall, on the left.” Look left of the information desk and follow the arrow. There is only a headland print, a buoy rail, a fern and windows. In `rooms/visitor.ts` there is no door there. I take this to call for a marked closed door to the left of the counter. `rooms/visitor.ts` now cuts a blind recess between the print and the cupboard for the 94 cm door with a brass-edged sign on the panel. Its trim spans 3.32–4.50 m along the wall between the picture ending at 3.18 and the cupboard starting at 4.68. No new gameplay transition.
- The three pendants in `rooms/visitor.ts` start at 2.50 m. From (0, 1.65, −0.54) the bowls cover letters in both Welcome and Harbor. Projecting the brass and glass triangle bounds onto the greeting from the doorway, walk, approach and counter gave 1,144 / 856 / 820 / 0 overlaps on the computer mesh. This conservative test includes blank space in the sign. Raising all three lamps and their light sources by 85 cm gave **0 / 0 / 0 / 0**. Run `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/check_welcome.ts` to repeat. The ten mugs on the shelf are now sold singly, losing the row of nearly touching saucers to cover the cost of the new door.
- The west gallery rules in `rooms/museum.ts` occupy wall x 8.5445–9.6655. The frame of Along the Shoals starts at 11 − 2.705/2 − .132 = 9.5155. The last **15 cm** of the board run into the oak backing, also visible on the close crop. With the board centered at 8.52 its right edge is now 9.0805, clear by **43.5 cm**.
- The nine notes in the common donation box are unprinted colored linen. They start 10 mm above the brass and rise in 12 mm steps to 106 mm. `rooms/museum.ts` now keeps the shared box, coins, label and packed faces. Five lightly creased 156 × 66 mm singles borrow light from the brass under them. They share a green print with a large ONE, corner numerals and engraved rosettes. Lowest fold 3 mm above the brass, just above the 2.2 mm coins, highest 40 mm. On a 0.5 mm grid over the box the closest overlapping sheets differ by 1.01 mm in height.
- The eight roof lights have wells 55 cm deep but only 24 mm of pale trim. Each glowing top lets the direct sun through. From the entrance and up close a white ellipse crosses the ship painting, and from the west aisle two more hit the wall and frame. On the literal back wall the long slotted opening over the collection gives a regular row of bars. I take the ovals to mean those on the west wall and the freestanding exhibit seen against the back wall.


  In `rooms/museum.ts` I widened the existing molding to 88 mm and gave it a darker bronze finish. All eight wells use one opal pane print with stepped rings and glazing bars. The panes cast live shadows. They keep the diffuse sky contribution in the bake, since the room exporter skips the `real-lit` material. No change to the long slot or the street windows.

  Use the museum sun vector (0.6161, 0.5592, 0.5547) from `src/game/real/rooms/sun.json`. From (−1.28, 2.10, −3.73) on the ship painting the ray crosses the opening at y = 6.30, then hits the pane at (3.94, 6.84, 0.97), 59 cm from its center with 95 cm radius. From the west wall (−13, 1.50, −3) it meets the next pane at (−7.12, 6.84, 2.30), 40 cm from center with 85 cm radius. Both passed straight through the old non-shadow-casting discs.
## Walk and marks out of ten

I used `REAL_EDITION=en REAL_PORT=5212 npx vite --config tools/real/sample.config.ts` and `tools/real/room.mjs`. Phone at 844 × 390 with `--phone --guests --hero=woman`, computer at 1280 × 720 with the scenery alone to see what the foreground hides. First number is phone, second where shown is computer. The eye column gives x,z at height 1.65 m → target x,y,z / vertical field of view. Walk and talk give the learner’s x,z, looking down −z or using the named conversation camera. The library has no conversation NPC in `plans.json`, so I used its circulation desk.

### museum

| View | Eye to subject | Before | After | First impression |
|---|---|---|---|---|
| entry | 0,8.5 → -1.9,1.93,-3 / 60 | 6.4 / 6.5 | — | Pale roof wells and white marks on the west wall compete with the collection. |
| ship | -1.65,-0.16 → -2,1.61,-2.5 / 56 | 5.9 / 6.1 | — | A bright slice cuts right through Running Before the Wind behind the sails. |
| wall | -4.25,-4.42 → -2.2,2.46,-10 / 57 | 8.1 / 8.3 | — | The high slot breaks the light into a line of bars. Small case labels need a closer look. |
| sky | -1,1.1 → -2,6.3,-2 / 62 | 5.8 / 6.0 | — | Pale edges vanish, leaving flat blue-white discs instead of framed openings. |
| gift | 1.76,8.42 → 1.95,1.08,7.7 / 47 | 5.2 / 5.1 | — | Pink, blue and yellow strips hang in a loose column over the floor of the box. |
| walk | -3.45,3.98 walk | 6.2 | — | From behind the learner a diagonal white ellipse bisects the exhibit. |
| tickets | -7.05,4.84 → -7,1.25,3 / 48 | 7.5 / 7.3 | — | Rates read clearly. Without Ben the whole ellipse is visible on the ship wall. |
| ben | -7,4.6 ben | 7.6 | — | Ben’s face and hands read clearly. A white slash floats above the elevator to the left. |
| harold | -5.22,1.5 harold | 6.3 | — | The skylight blows out Harold’s hair and brow and the wall behind. |
| west | -7.47,-2.4 → -11.8,1.56,-2.5 / 57 | 5.6 / 5.3 | — | Two bare white slashes. The frame of Along the Shoals hides the right edge of the rules. |
| gallery | 2.7,-4.5 → 8.65,2,-5.7 / 63 | 7.9 | — | Crates and a ladder give the cinema corner a use. The curtain is stiff. |
| exit | 0.23,3.1 → 1.7,1.58,9 / 62 | 8.1 / 8.4 | — | Sun from the front glazing gives long shadows and leaves the way out clear. |

### visitor-center

| View | Eye to subject | Before | After | First impression |
|---|---|---|---|---|
| entry | 0,4.45 → 0,2,-4 / 57 | 6.5 / 6.6 | — | Two drops cross the greeting. The rest of the room leads to Chuck. |
| walk | 0,0.95 walk | 6.3 | — | Brass caps and cords cross words as the learner approaches. |
| welcome | 0,-0.54 → -1,2.74,-6 / 59 | 5.7 / 5.6 | — | The two bowls cut straight through Welcome and Harbor. |
| left | -2.77,-2.4 → -4.15,1.89,-6 / 60 | 5.1 / 5.1 | — | An arrow sends a visitor into the lighthouse print and hanging buoys. |
| around | -3.15,-3.44 → -6.65,1.55,-4.53 / 62 | 5.5 / 5.6 | — | Around the corner there is only glass and a fern. |
| chuck | 0,-2.2 chuck | 8.2 | — | Chuck’s face and hand are clear. The learner covers the left of the Wi-Fi card. |
| counter | 0.25,-1.92 → -0.2,1.24,-3.3 / 53 | 6.9 / 7.1 | — | Prices, password and map are handy, but the arrow behind the till is misleading. |
| model | -0.3,2.4 → -2,0.88,1.5 / 49 | 7.9 / 8.2 | — | Boat and little houses read as a miniature. Toy trees have angular crowns. |
| shelf | 5.18,1.24 → 7,1.36,1.3 / 60 | 7.6 / 7.7 | — | A browser hides some prices. Without him the near-touching line of saucers under the mugs stands out. |
| map | 3.03,-2.85 → 4.5,2.36,-6 / 55 | 8.2 / 8.5 | — | The star on the map is easy to find. Smaller roads need a closer view. |
| guides | -5.7,2.36 → -7,1.23,2.4 / 59 | 7.6 | — | Repeated covers and a nearby browser obscure some of the lowest row. |
| exit | 0,-1.28 → 0,1.7,5.75 / 65 | 8.0 | — | The boat and tour boards frame the exit well. Fine lettering over it is small. |

## Checks

`EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ID` found no disconnected pieces at 3 cm tolerance in any room. It also flags faces from the back at 67, 65, 25 and 131 pieces respectively in museum, visitor-center, hotel and library. These include the backs of frames, shelves, book jackets and cushions, so I checked the views around them. A ray from inside a prop is insufficient evidence of a hole.


I counted indexed triangles after building the English rooms, excluding hidden parts and applying `thinner` to phone geometry. The visitor center went from 143,582 to 142,014 on computer and 100,080 to 99,710 on phone, excluding the moving fan. The hashes of the tall objects, solids and occupants together match the original. The light sheet still packs at 0.7514. The door recess and raised light fittings require a fresh bake.

The museum went from 163,129 to 163,097 on computer and 100,725 to 100,693 on phone. Its light density stayed at 1.70. Lights, windows, occupants and collisions have identical hashes. The rules board and skylight rims need new lighting. Picture sheet heights remained 4,052 and 3,860 out of 4,096 for museum and visitor center respectively.

`bash tools/real/heavy.sh npx tsc --noEmit -p . | grep -v audio` printed nothing. The unfiltered diagnostic log was also empty. After the edits `check_room.ts` still found zero unsupported pieces. Three additional rear-face hits in visitor-center are inside the closed door assembly at the handle, lintel and upper panel.
