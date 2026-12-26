New light needed — Maple Harbor town west (brightness and colour, both tiers).

# Maple Harbor · west Main Street · eyes-en-5

Base `edb71bce7` (checked against the remote realistic-sample head). I took the 50 minutes in the order over the general round time. The rectangle bounds the outdoor walk. I included both named interiors, the hotel garden and the pool. No tomas.md in the hunt folder. I used the two art notes in the order as the first stops. The sample config reads `REAL_EDITION=en`, set alongside VITE_EDITION. Paths below are in `src/editions/en/game/real/` unless stated.

## First walk

- **Hotel trolley, 4/10.** Stand at (-90.6, 1.65, -15.86) looking at (-91, .92, -17.25), 53°. From the street the top bag looks like a gold ingot. From above, three bevelled blocks have no grips, fasteners or way to open them. The lobby's own cart makes a useful comparison. In `town/west.ts` the wheels are open tubes at .08 m of radius .075 under a deck starting at .16. Even an ideal circle leaves 5 mm of air. Actual tire vertices span y .15867 to .30133 in world coordinates, 8.67 mm below the deck.
- **Pool fence, 5.5/10.** From (-110, 1.65, -33), green shows between the red and white arcs. The eight open tubes in `town/props.ts` end on different planes. Each joint has a vertex up to 13 mm off the next rim. The two hooks begin 8 cm in front of the fence and pierce the ring. At the gate even the final post at x -103.3 is a thin picket.
- **Pharmacy corner, 5.8/10.** At (-80, 1.65, -1.75) an orange pumpkin disappears into the cask. Its centre (-80.87, -.44) is only .277 m from the hydrangea centre (-80.75, -.19). Measuring the actual squash radius against the closest stave vertices gives −170 mm of clearance.
- **Hotel approach, 6/10.** At (-87, 1.65, -12.8) the same pink flower towers above each cask by the door. Along the pavement at (-96, 1.65, -15) it repeats to the end of the arcade. `maple/planting.ts` supplies the same species and 1.14 scale four times, with yaw varying. `maple/s5-sites.ts` repeats the pattern at 1.08 along the east wall.
- **Pharmacy windows, 6.4/10.** At (-88, 1.65, -2.5) the identical trio of two pale jars and a brown one appears on both sides. Each label is a blank paper band with one dark dash. The side view past the bench at x -92.9 shows the same jars again.
- **Hotel garden, 7.6/10.** The fern fans and faded hydrangeas suit the shingles, though the rear border has a thin bare stripe next to the path.
- **West Main Street, 8/10.** The crosswalk, stopped van and worn yellow paint read well from both ends. The road finishes quite abruptly at the farm gate.
- **Hotel interior, 7.7/10.** Walking in, the thin gold lettering breaks up on the phone and both lounges have the same dark cut flowers. The key rack, telescope, full check-in pad and domino game hold up much better.
- **Pharmacy interior, 7.7/10 for scenery.** Small medicine panels repeat, but the prices, forms and boxes hold up even at arm's length. The shelves at First Aid show the $10.99 syrup, $4.99 lozenges and $14.99 allergy medicine of s75.

## Repairs

- **Trolley** in `town/west.ts`. Same spot, load colours, deck height and footprint. The trunk has two buckled straps and a grip. The fluted teal shell has a telescoping handle and a tag. The soft-sided ochre bag pulls in at the top and has leather loops. The four capped wheels now reach y .147 on the brick, with outboard forks ending at y .31, flush under the brass edging. Counting the built west mesh inside the same 1.36 m square gives 502 → 606 triangles, offset by the pair of urns below.

- **Entrance planting** in `maple/garden.ts`, `planting.ts` and `s5-sites.ts`. Preserve the seven centres and reduce the largest radius. Lavender asters and golden mums in flared green urns frame the entrance. One hydrangea and rust mums bookend the walkway in oak. The side wall gets three different plantings. Built mesh counts per urn 168 vs 224 for the cask. This saves 112 fixed triangles, 1,480 more for the five changed plants at close range on phone, 2,640 on desktop and 200 at distance on either tier.

- **Pool fence and buoy** in `town/props.ts`. Both ends of the opening now have capped posts. The fence touches the lawn at .14, down from .15. Omit the duplicate post at each of the four corners. Build the coloured panels with the same radial sections, return the cord into the ring at four points and turn the two hangers under the inner lip from the rail. The ring skin drops from 672 to 560 triangles. New `tools/real/check_harborview.ts` measures 12.991 → 0 mm mismatch in the built mesh and checks the end posts. Run it from the root with the command on its second line.

- **Pharmacy corner** in `maple/main.ts`. Shift the pumpkin 40 cm across and 9 cm toward the window to (-81.27, -.35) and put the base on the paving at .152. The same check now includes the pumpkin. The closest of 32 staves clears the full pumpkin radius by 59.7 mm at the vertices, up from −169.8 mm. It takes up less pavement than before.

## To pass on

- In the talk shot Olivia wears a **Fernanda** badge. Compare `src/content/npcs.ts` and `src/game/real/cast/people.ts`, olivia. Mr. Okafor wears **Héctor** in the other talk and his striped blue collar comes right up to his chin with an opening below. Both tags are set in that same cast file. Cast belongs to others.

## Checks

First pass at 768 × 432 with `town_at.mjs` (8 hotel front, 10 pool and garden, 10 street and shop) and `room.mjs --guests --hero=woman` (10 per room, lit true). Both room walks include the follow camera, the conversation at the plan's approach point, the counter, opposite seating or aisles, a look back at the exit and details at 1.65 m. Phone pass and both desktop room walks complete. Desktop street walk in progress. English `check_pavements.mjs` on the existing map reports 0 objects and 0 paths in conflict.

Both English interiors returned zero unsupported pieces with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ROOM`. Back-face candidates (25 hotel and 27 pharmacy) are ray hits to inspect, not a count of visible holes. I left the first round's pool climb and map work alone.
