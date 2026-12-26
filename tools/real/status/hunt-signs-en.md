no new light

# Maple Harbor lettering · signs-en

Round two on origin/realistic-sample at edb71bce7. I used the requested 50 minutes as the limit. The sample config selects Maple Harbor with REAL_EDITION=en. Lessons live in src/content/situations. Paths below are relative to src/editions/en/game/real unless marked shared (src/game/real).

## Repairs and checks

- **Corner Pocket.** In the pool hall the display changes when the live machines replace the room props. The English canvas recorded CARRETERA / DEL DESIERTO, BILLAR, Spanish prompts, two Spanish game names and 10 m / 37 km/h after a second at unit speed. Gated the marquee, deck, instructions, coin plate, scores, lists and start sequence in shared games/arcade-things.ts by edition. Matched rooms/billiards.ts to the Pool title in arcade/cabinets.ts. The same draw calls now read Desert Road, Pool, 1 PLAYER, TOWN GAMES and 33 ft / 23 mph (10.35 m/s). Used US quarters for the decorative coin slot. The existing front and back already select “Arcade” and “Arcade games & jukeboxes” in English. Kept the first round's Spanish units and gear marks. Type check clean.
