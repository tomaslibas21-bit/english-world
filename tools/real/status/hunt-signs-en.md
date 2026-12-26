no new light

# Maple Harbor lettering · signs-en

Round two on origin/realistic-sample at edb71bce7. I used the requested 50 minutes as the limit. The sample config selects Maple Harbor with REAL_EDITION=en. Lessons live in src/content/situations. Paths below are relative to src/editions/en/game/real unless marked shared (src/game/real).

## Repairs and checks

- **Gas & Go.** Drivers saw Premium 4.29 and Diesel 3.99 outside, ten cents more per gallon than the clerk (s71b-gas) and the store board (maple/r-gas-station.ts). Changed the two prices in maple/s3-gas.ts. Read all four rows on both faces from (100, 1.7, 2.2) and (108, 1.75, 2.2) on phone. Regular 3.49, Plus 3.89, Premium 4.19 and Diesel 3.89. Kept Plus, a separate grade on the pump with no spoken quote. The canopy can obscure part of the name from close up.
- **Corner Pocket.** In the pool hall the display changes when the live machines replace the room props. The English canvas recorded CARRETERA / DEL DESIERTO, BILLAR, Spanish prompts, two Spanish game names and 10 m / 37 km/h after a second at unit speed. Gated the marquee, deck, instructions, coin plate, scores, lists and start sequence in shared games/arcade-things.ts by edition. Matched rooms/billiards.ts to the Pool title in arcade/cabinets.ts. The same draw calls now read Desert Road, Pool, 1 PLAYER, TOWN GAMES and 33 ft / 23 mph (10.35 m/s). Used US quarters for the decorative coin slot. The existing front and back already select “Arcade” and “Arcade games & jukeboxes” in English. Kept the first round's Spanish units and gear marks. Type check clean.
- **Visitor Center.** The phone view from (−2.7, 1.66, −1.7) showed “← Restroom” beside a solid wall. The spoken answer is down the hall on the left. No hall is modeled here. I used the existing plaque in rooms/visitor.ts to identify the four actual lobster buoys on its left (maple/r-visitor-center.ts). Repeated the view, read the full label and saw the same 183,500 triangles.
- **Vehicles.** The police sedan said only POLICE. Gave the existing decal in cars/pictures.ts the station’s full name (maple/r-police.ts). Checked both directions in cars.mjs on phone from x = ±2.4. The full lettering is upright, correctly oriented and below both handles. Found a Celsius gauge on the same sheet. Converted 40/80/120 °C to 104/176/248 °F, with the same needle and spacing.
