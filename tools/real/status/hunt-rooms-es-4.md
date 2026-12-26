New light needed — threads

# Puerto Colibrí · rooms-es-4 · round two

I used the 50 minutes in the assignment, starting at 08:48 UTC, and the Spanish cinematic rooms at `edb71bce7` fetched from `origin realistic-sample`. The checkout tracks only main by default, so the base here is the requested FETCH_HEAD. I took the older design briefs as background and the hunt papers as the handover instructions. No tomas.md in this checkout.

## Repaired

- **Threads** · The door trim showed through five shelves and the dressing room had a dark patch visible from the entrance aisle. In `rooms/threads.ts` I kept the shelf's left end, shortened the five bays and header together, inset the back between the end posts and ended the beam against the full-height partition. Its cap ends at 8.785 m on the wall, before the door casing at 8.82. The overlapping oak and lacquer faces and both shared plaster faces are gone in the built geometry. Packed piece count stays 12,721. `tall_things.ts threads` updated just the seven camera boxes in `rooms/tall.json`. Type check clean.

## First walk

I used `room.mjs` with guests and the woman learner. I took “look first” room by room. Each phone set has the walking camera at spawn and on approach, a portrait talk and three 1.65 m views. At Hilos I also used the desktop walking and talk cameras, the reverse view and three desktop details. The first six desktop views alone took ten minutes here. For the other rooms I used the desktop tier for closer inspection without guests or the film pass. Paty has no set approach in plans.json so I chose (-1.9, -0.95).

## Sound on inspection

`npx tsx tools/real/check_ways.ts threads salon bank post-office pharmacy` reported all five OK. The 30 cm radius walker has a way to each conversation and back to the exit with the rooms' extra obstacles in place.

## Before repairs

- **Threads 6.7/10** · Warm light and a good view of Valeria, but a black rectangle on the dressing room wall and a pale striped post through the last bay of shirts. Phone, 768 × 432, FOV 55°, (3.3,1.65,2.4) towards (5.9,1.35,4.4) and (-2,1.65,-2.5) towards (-2,1.3,-5.7). Desktop and phone peaks on the walk were 1,031,426 and 358,987 triangles.
- I measured pairs of overlapping rectangles facing the same way, at the same depth, in the built meshes. At Hilos the fitting-room beam overlaps the end wall by 26 × 42 cm before bevels. The back door's left trim and the oak backing share 1,931 cm². At the salon the two printed boards over the colour chart share 280 cm². At the bank an oak leaflet rack shares 3,862 cm² with the marble wall.
- `check_room.ts` found 907 back hits in the group around the salon shelf and 132 at the bank ticket machine. Nothing hanging by its 3 cm test except 39 pieces at the pharmacy baskets. That test omits the loose base and supports in pharmacy.ts, so I would not use that count alone to change them.

## Outside my part

- Hilos, desktop `--guests --hero=woman` from (5.5,1.65,-1.9) towards (4.3,1.18,-3.6), FOV 55°, hero hidden. A bag with its shadow but no shopper by the shelving. The same shopper is present on the phone looking directly at the shelves. The bag appears in this sample after a talk, so check culling and the sample's saved player position before assuming it happens in play. Valeria's right cuff also appears to cut into the stone on the desktop talk shot. Left people and their belongings alone.
