no new light

# live-walk

Based on mh/live at 818e6b94. I used the requested 50-minute budget and /workspace/look. All checks concern the cinematic look in Maple Harbor.

## Baseline

- `node --import tsx --import ./tools/edition-hook.mjs tools/real/reach.ts` passed all 43 listed approaches and the exits in all 25 drawn rooms. Town Hall has its own live interior and is counted as a street destination. The library is included even where the shelf is optional.
- `node --import tsx --import ./tools/edition-hook.mjs tools/real/fit_room.ts --list` ran for all 25 rooms. The two largest apparent invisible areas were Union Station (14.50 m²) and the museum (12.88 m²). The scan covers heights 0.20–1.60 m. A low stage, stairs that cannot be climbed or an area behind a rail can account for empty cells. I count separate misplaced or missing obstacles in walkable space as places to repair.
- I interpret the 5 cm limit as the height change and unintended displacement per 1/60 s frame, excluding ordinary forward motion (walking at 4.4 m/s already covers 7.3 cm) and the deliberate fade between room and street coordinates.
- On the map the lighthouse says “Prie namelio laukia švyturio prižiūrėtojas.” (The lighthouse keeper waits by the cottage.) **Nuvesk mane** calls Game.guideToLighthouse. On the mainland objectiveTarget asks Rides.boatApproach for a reachable boarding point, with a “Plaukti” prompt by the boat. While boating or swimming the guide points to the island jetty and leaves steering to the learner. On the island the goal is the keeper’s approach. No land route across the bay is expected.
