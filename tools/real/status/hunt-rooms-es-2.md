no new light

# Puerto Colibrí · rooms-es-2

I used the 50 minutes in the assignment, the four Spanish interiors only and the fetched `origin/realistic-sample` at `edb71bce7`. I took the film notes as starting points to verify in the current game. No `tomas.md` in this revision. I used the hunt handover instructions in place of the older general sharing instructions.

## First checks

- **Mercado Municipal.** In `rooms/market.ts`, the centre of Chiles y Especias is at (−4.08, 2.27) in plan, above Licha's bananas at (−4.05, 2.12). The actual spices are at (−9, 0.4). That is 5.26 m from the sign. Check which counter a learner sees below the words. The floor test in `check_ways.ts` passed and `check_room.ts` found zero unsupported pieces at 3 cm.
- **Earlier repairs.** Read `hunt-es-r6.md` and the room entries in `hunt-signs-es.md`. The branch already has the changed signs, nine pineapples, separate hands of bananas and clay border from `241421d33`, the higher lamps, roof fringes, ice glass and 198 tile faces from `0cdbbce58`, and the subsequent light maps. Keep those changes where they work. The view of the sea uses `rooms/park.ts` on three sides, including the phone.
- **Method.** Spanish sample server on 5211, `room.mjs --guests --hero=woman`, walking camera at spawn, talking camera with the named speaker, other eyes at 1.65 m. Phone 720 × 405, computer 1120 × 630. The score for a room takes both tiers into account.
