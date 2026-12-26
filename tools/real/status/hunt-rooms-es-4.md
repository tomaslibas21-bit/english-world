no new light

# Puerto Colibrí · rooms-es-4 · round two

I used the 50 minutes in the assignment, starting at 08:48 UTC, and the Spanish cinematic rooms at `edb71bce7` fetched from `origin realistic-sample`. The checkout tracks only main by default, so the base here is the requested FETCH_HEAD. I took the older design briefs as background and the hunt papers as the handover instructions. No tomas.md in this checkout.

## First walk

I used `room.mjs` with guests and the woman learner. The plan is twelve views per room across the two tiers, with both walking cameras at spawn, the game's talking camera on both tiers (phone in portrait), a shoulder view on approach, a look back and six more views at 1.65 m. Paty has no set approach in plans.json so I chose (-1.9, -0.95).

## Sound on inspection

`npx tsx tools/real/check_ways.ts threads salon bank post-office pharmacy` reported all five OK. The 30 cm radius walker has a way to each conversation and back to the exit with the rooms' extra obstacles in place.
