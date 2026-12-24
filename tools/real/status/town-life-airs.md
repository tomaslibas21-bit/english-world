# Small life: what the air moves

Code: `life/airs.ts` and `life/air-*.ts`. Taken 24 Dec 15:25.

Done
- **Cloth that already stands in town** moves in the wind: `sway` in `kit.ts` (an option of any piece), drawn by `SWAY` in `materials.ts` (material "cloth+"). The piece itself and its light stay as they are:
  no new light is needed. On: washing, awnings' and parasols' edges, stall roofs, hammocks and shawls at the stalls, tablecloths, the museum's banners, tarpaulins. New washing gets it by itself (`washing`).
  `cut` makes shirts, trousers, dresses and striped towels out of the plain pieces. Its own shade on the ground is that of the piece at rest.
- **Flags** (`FLAGS` in `parts.ts`: police, town hall, station, lifeguard) are worked out as cloth, only while one sees them. The still ones are left out (`gone`).
- **Steam and smoke** (`airs(k, "pot" | "plate" | "grill" | "flue" | "chimney", place)` in `parts.ts`): corn cart, taco stand, grill in the garden, café's and trattoria's flues, El Muelle's kitchen and chimney. One drawing for all.
- El Muelle's two fans turn, the barber's post climbs, the pharmacy's cross has a programme, the lighthouse's lens turns and flashes at you every 4.5 s.
- **A kite** over the beach, somebody on the sand (26, -71) holds the line and looks up.
- **A fountain** in the park's pond (106, -36).

