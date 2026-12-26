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

- **Trolley** in `town/west.ts`. Same spot, load colours, deck height and footprint. The trunk has two buckled straps and a grip. The fluted teal shell has a telescoping handle and a tag. The soft-sided ochre bag pulls in at the top and has leather loops. The four capped wheels now reach y .147 on the brick, with outboard forks ending at y .31, flush under the brass edging. Counting the built west mesh inside the same 1.36 m square gives 502 → 614 triangles, offset by the pair of urns below.

- **Entrance planting** in `maple/garden.ts`, `planting.ts` and `s5-sites.ts`. Preserve the seven centres and reduce the largest radius. Lavender asters and golden mums in flared green urns frame the entrance. One hydrangea and rust mums bookend the walkway in oak. The side wall gets three different plantings. Built mesh counts per urn 168 vs 224 for the cask. This saves 112 fixed triangles, 1,480 more for the five changed plants at close range on phone, 2,640 on desktop and 200 at distance on either tier.

- **Pool fence and buoy** in `town/props.ts`. Both ends of the opening now have capped posts. The fence touches the lawn at .14, down from .15. Omit the duplicate post at each of the four corners. Build the coloured panels with the same radial sections, return the cord into the ring at four points and turn the two hangers under the inner lip from the rail. The ring skin drops from 672 to 560 triangles. New `tools/real/check_harborview.ts` measures 12.991 → 0 mm mismatch in the built mesh and checks the end posts. Run it from the root with the command on its second line.

- **Pharmacy corner** in `maple/main.ts`. Shift the pumpkin 40 cm across and 9 cm toward the window to (-81.27, -.35) and put the base on the paving at .152. The same check now includes the pumpkin. The closest of 32 staves clears the full pumpkin radius by 59.7 mm at the vertices, up from −169.8 mm. It takes up less pavement than before.

- **Window displays** in `maple/display.ts`. On the pharmacy branch alone, vary heights and stock on small oak stands. At the door, a white mortar with its wooden pestle echoes the hanging sign. The window names First Aid and Vitamins match the two departments inside. Joined paper bands replace the dashes on the bottles. The two 6.38 m display builds together drop from 3,128 → 1,966 triangles including lamps and reveals, or 1,968 → 1,912 with fine pieces removed, before the two little signs. Contents extend 11.5–46.7 cm into the wall within the 7–52 cm recess.

- **Deck tree, 6.9/10 → 8/10 for fit.** Looking down from (-102, 1.65, -33.95), the iron at the foot of the tree ran into the new post and previously ran beyond the paving. In `plants.ts`, s = 1.1 makes the original half-width .962. Add .0275 for half the frame in `src/game/real/green/grass.ts`. That puts it 89.5 mm over the edge of the deck and 12.5 mm inside the post near z -35.11. Added a .77 × .87 half-size to the existing list in `maple/s5-walks.ts` used by `s5-land.ts`. This leaves 102.5 mm of paving and 179.5 mm to the post. Same tree, no change to triangles or paths.

- **Cask bases.** The top of the brick is .147 m at (-97.31, -17.28), (-79.54, 1.58) and (-79.56, 2.22). Default bases at .152 left 5 mm of air under one hotel and two pharmacy casks. `maple/planting.ts` records this height for the brick sites. `maple/garden.ts` seats the containers and their flowers together. Downward rays at the centres vs lowest mesh vertices after repair give 0 mm to rounding for all seven hotel and six pharmacy containers.

- **Hotel desk sign.** In `rooms/hotel.ts`, closer spacing, the loaded 900 weight of Nunito and larger letters within both original pictures. `src/game/real/rooms/office.ts` takes an optional size for raised lettering. Only this sign opts in, leaving .76 as the default. No extra pixels, shapes or light. At (0, 4) on the carpet the phone now resolves both lines. Compare walking to (0, .8) and looking up from (.85, 1.65, -2.36). The second line needed the size change as well as a heavier face.

- **Hotel parlours.** In `rooms/hotel.ts` I kept the vases and varied the cut flowers. At (-2.65, 1.65, 1) and (5, 1.65, 1), both tiers show blue by the green sofa, cream by the red and the desk bouquet in rose. With the new lettering I would give the lobby 8.3/10.

## To pass on

- In the talk shot Olivia wears a **Fernanda** badge. Compare `src/content/npcs.ts` and `src/game/real/cast/people.ts`, olivia. Mr. Okafor wears **Héctor** in the other talk and his striped blue collar comes right up to his chin with an opening below. Both tags are set in that same cast file. Cast belongs to others.

## Recheck

After changes to fixed outdoor geometry I used the same sample renderer and cameras with `light=0`, keeping the old sheets off the new shapes. Treat these as shape, clearance and readability checks. The final light and colour need a pass after the bake. The rooms use the supplied lighting.

- The phone trolley view now shows three different closures and grips. From the lamp post and across Main the two low urns leave the gold lights and lobby sign unobstructed. The first low close-up showed bright steel faces like solid discs. In a follow-up I matched them to the rubber and kept a 2 cm steel axle end at each fork. In the oblique view at (-93, 1.65, -16.35) the plants beyond the cart change from pale asters to yellow to rust. Also checked at hand height and from .49 m for wheel contact.

- In the same phone and desktop views at the fence, no more lawn between the stripes. Front on from (-110.27, 1.65, -31.58) both hooks curl under the inner edge. Tracing up from the top of each hook to the built triangles found a further 1.77 mm gap. Raising the seats 2 mm gives .26 mm purchase on both sides. Both ends of the fence are visible from the path.
- At the same pharmacy corner and from above at (-81.1, 1.65, -1.23) the phone shows brick either side of the pumpkin and the stem intact. At (-88, 1.65, -2.5) the mortar reads against the window to the left of the door. Vitamins and the green First Aid board are legible from the pavement.

## Checks

First pass at 768 × 432 with `town_at.mjs` (8 hotel front, 10 pool and garden, 10 street and shop) and `room.mjs --guests --hero=woman` (10 per room, lit true). Both room walks include the follow camera, the conversation at the plan's approach point, the counter, opposite seating or aisles, a look back at the exit and details at 1.65 m. All 48 locations checked on both tiers. English `check_pavements.mjs` on both the existing and the fresh in-memory map reports 0 objects and 0 paths in conflict.

Both English interiors returned zero unsupported pieces with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/check_room.ts ROOM`. Back-face candidates (25 hotel and 27 pharmacy) are ray hits to inspect, not a count of visible holes. I left the first round's pool climb and map work alone.

The English regression check also covers diversity of flowers and containers and all four tire contacts. It gives [0, 0, 0, 0] mm wheel gaps, zero ring mismatch and 59.7 mm to the staves. `npx tsc --noEmit -p .` passed with no diagnostics, including audio.
