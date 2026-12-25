no new light

# Walk — checks in progress

I used realistic-sample b36f432e5. This revision has a single cinematic town (walkmap --check matches all 1,379,324 triangles). There is no src/editions/en. English uses the base files. I used VITE_EDITION=es then en with `npx tsx --import ./tools/edition-hook.mjs tools/real/flood.ts` so the interiors really do differ. I took the airport exit as the outdoor start and each spawn as the indoor start. Without the optional library shelf, the library uses its recorded plan plus the cinematic furniture. I used Sam where the story offers two partners.

- The new flood joins walkable patches by directed jumps and drops and runs backwards too. Streets with parked vehicles at 10 cm, rooms at 5 cm with the game's own ledges, extra boxes and standing people (walk_rooms.ts). Town in both editions: 4,012,928 cells on foot, 20,400 more with jumps, none reached without a way back. Same verdict in 26 Spanish rooms. This is a grid screen with generous jump ranges, not proof about every angle or moving obstacle.
- The first 44 stair and platform routes passed. For long walk_town runs I reused the route already found by the reachability check and the search arrays, keeping the same neighbours, costs and order. The repeated shape probes compare squared distances before taking a length. Type check clean.
