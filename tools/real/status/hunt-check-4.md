no new light

# check-4 · Street pass 05 and Room walk 5

Checked the joins at 86227a8c and b36f432e against origin/realistic-sample (edb71bce). I used the assigned 50 minutes and the 14 rooms in the report, including the salon where the chair was deliberately left alone. There is no tomas.md or shots/ in this tree. Camera checks use new views, so the old matched counts cannot be reproduced exactly.

## Repaired

- A single hanging request for a nearby room kept Peeks.busy set indefinitely. All subsequent shopfronts on that walk stayed at preview detail. The fetch in src/game/real/town/peek.ts now uses line.ts’s existing fetchFile, with retries and its one minute of no progress on the line. The small sheet stays visible. Extended check_peeks.mjs with a request that never answers and a simulated clock. Before, loading was still true. After, the next room reached layer 1 in both editions.

- When a window finished decoding after the town closed, it could draw on a disposed renderer, allocate another array and replace the next town’s shared window texture. The street sheet already checked for this, the nearby room pictures did not. In src/game/real/town/peek.ts discard late textures, always clear the busy flag and dispose the copy plane with the town. With a held decoder and a counting renderer, tools/real/check_peeks.mjs drew twice instead of once in both editions before the fix. Now the next town keeps its own texture and layer numbers. Run as in the header with both VITE_EDITION values. Full worktree type check clean.

- Both towns showed old rooms through shop windows before the nearest full pictures arrived. The sheets in public/real and public/real-en still came from 86227a8c and 8c00bd57. In each edition 25 local phone pictures changed afterward. The flat behind the arch changed visibly. The unused library tile also changed its ceiling in Maple Harbor. Repacked both rooms/street.webp files from the current pictures, including the shared town hall fallback. No new requests. Spanish grew by 150 bytes to 54,278, English by 1,072 to 55,914. Added a comparison to tools/real/street_rooms.mjs. With sharp 0.34.5, running `node tools/real/street_rooms.mjs --check` and the same with `EDITION=en` returned 1 for both old sheets and 0 after packing. Run without --check after the next room pictures are packed, then check again with the same encoder.

## Sound

- Both fresh (--fresh) and shipped maps now pass check_pavements.mjs. No object or path conflicts in 1,026 objects in Puerto Colibrí and 1,242 in Maple Harbor. Each has 64 route checks across phone and computer, with and without parked cars. The salon passage clears both ways in both towns. The two pots, scooter and bench reported on the old map no longer fail.

- VITE_EDITION=es and en with npx tsx --import ./tools/edition-hook.mjs on reach.ts, flood.ts and run_rooms.ts. All 26 layouts passed reach in each run, no one-way cells and no through-wall, outside or shove counts over 905,983 indoor frames combined. The flood and sprint tools use the recorded library plan. These checks cover routing, not limbs or individual chair clearances.
