New light needed for Maple Harbor east (airport forecourt and taxi rank, both tiers, brightness and colour).

# Maple Harbor · eyes-en-1

I used the 50 minutes in the assignment over the general round time. The limits x 100–175, z −30–5 apply to the exterior, including the fare board at z 4.92. I left the terminal interior and neighbouring lots to their own passes. Base `edb71bce7` from `origin/realistic-sample`. The English sample uses `REAL_EDITION=en` as well as `VITE_EDITION=en`. Paths for town art below start at `src/editions/en/game/real/`.

## Repairs

**Airport directions.** Coming up the road the glass left just the ends of Arrivals visible. To the right, a post and shade together left only De. The signs were at y 4.131 m. The low glass started at 3.222 m, 3.2 m in front of them. I checked the lamps alone from the road, from the taxi side and from straight ahead. They intercepted 157 of 1,404 rays for Arrivals and 139 of 2,106 for Departures. Arrivals is already straight ahead from the road.

In `maple/s3-terminal.ts` I shortened all five pendants and hung them on the high side of the roof. Their glass now starts at 4.402 m, 77 mm above the lettering panels. Both boards sit over the sliding entrance, one on each half, clear of the posts on the two walks. The door, posts and roof stay put. In the lobby visible through that glass, the centre bar bisected Baggage. I lined up the word space with the bar in `maple/s8-lobby.ts`.

Repeat with `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple/airport.ts`. This check includes the posts and beam. From x 119 through 131 at z −8 and −3.85, heights 1.65 and 2.2, it casts a 9 × 3 grid per word at each step. Arrivals went from 157 blocked to 0 out of 1,404, Departures from 244 to 0 out of 1,404. Type check clean.

The phone repeat shows both words from A1, A3 and a step under the canopy. At A2 the narrow 35° shot still points at the old location, leaving the end of the word at the edge. At the same spot and aim with a walking field of 55° both words fit without overlap. The sliding door seam now falls between Baggage and Claim from A5.

**Luggage trolleys.** In A8 and A9 a deck emerged from the hydrangea. The six rigid decks were 86 cm long and spaced just 27 cm apart at exactly the same height. A player walking past could see edges cutting across the trays. I counted 128 trolley vertices inside the tub's maximum radius below its rim, up to 19.7 cm in. The front wheel also stopped 3 cm below the tray.

In `town/east.ts` I parked two carts separately in the gap between the same tubs. Each has forks supporting the wheels, bars connecting the grip to the deck and a small hand luggage rack. The decks now have 29.8 cm between them. The closest low vertices are 21 cm outside both tub envelopes, with the wheels down at pavement height (0.152 m). The carts went from 1,848 to 1,212 triangles together. Type check clean.

## Walk in progress

The English walking map matched 1,056,698 triangles at the start. The four destinations on the Harbor Cab board match the English s66 fares in cents (2450, 1850, 2175, 2050).

I used the same cameras with `tools/real/town_at.mjs` on phone and computer.

| View | Eye → aim, field of view | Before | After | What stands out |
|---|---|---:|---:|---|
| A1 | 123, 1.65, -8 → 134, 4.13, -8, 35° | 3.5 | — | Only the ends of Arrivals show around the shade. |
| A2 | 123, 1.65, -3.85 → 134, 4.13, -0.95, 35° | 3.5 | — | The right shade and column leave only De on the taxi approach. |
| A3 | 122.2, 2.1, -7.2 → 134, 3.8, -6.8, 50° | 6.1 | — | A stem cuts Arrivals even at shoulder height. |
| A4 | 128.1, 1.65, -6.8 → 134, 2.6, -7.8, 58° | 7.7 | — | Readable at the kerb, but the ATM looks like an empty box. |
| A5 | 131.8, 1.65, -8 → 134, 1.9, -8, 68° | 7.4 | — | The door seam cuts the middle of Baggage at eye height. |
| A6 | 132.2, 1.65, -5.45 → 133.42, 1.28, -5.55, 61° | 5.4 | — | Completely blank ATM screen and a solid black ledge. |
| A7 | 131.7, 1.65, -3.75 → 133.25, 0.78, -3.12, 62° | 7.7 | — | Convincing bench, plain cases without much detail. |
| A8 | 132.25, 1.65, -12.1 → 133.28, 0.88, -13.8, 61° | 4.8 | — | Tray edges flash through each other. A flower tub occupies the front cart. |
| A9 | 131, 1.65, -17.8 → 133.3, 1.95, -8, 60° | 5.5 | — | A shelf sticks out past the hydrangea with the cart hidden inside it. |
