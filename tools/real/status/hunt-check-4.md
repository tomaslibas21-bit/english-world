no new light

# check-4 · Street pass 05 and Room walk 5

Checked the joins at 86227a8c and b36f432e against origin/realistic-sample (edb71bce). I used the assigned 50 minutes and the 14 rooms in the report, including the salon where the chair was deliberately left alone. There is no tomas.md or shots/ in this tree. Camera checks use new views, so the old matched counts cannot be reproduced exactly.

## Repaired

- Both towns showed old rooms through shop windows before the nearest full pictures arrived. The sheets in public/real and public/real-en still came from 86227a8c and 8c00bd57. In each edition 25 local phone pictures changed afterward. The library in Maple Harbor even changed its ceiling. Repacked both rooms/street.webp files from the current pictures, including the shared town hall fallback. No new requests. Spanish grew by 150 bytes to 54,278, English by 1,072 to 55,914. Added a comparison to tools/real/street_rooms.mjs. With sharp 0.34.5, running `node tools/real/street_rooms.mjs --check` and the same with `EDITION=en` returned 1 for both old sheets and 0 after packing. Run without --check after the next room pictures are packed, then check again with the same encoder.

## Sound

- The shipped maps now pass check_pavements.mjs. No object or path conflicts in 1,026 objects in Puerto Colibrí and 1,242 in Maple Harbor. Each has 64 route checks across phone and computer, with and without parked cars. The salon passage clears both ways in both towns. The two pots, scooter and bench reported on the old map no longer fail.
