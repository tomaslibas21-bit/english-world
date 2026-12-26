no new light

## What stands now

The cinematic look has 34 place cards. I checked the original 32 at full
size against `src/content/locations.ts` and the catalogue on `mh/live`
(`818e6b94`). I removed `surf-palapa` and `cocos`, both from the other town.
I kept the library and Town Hall for their doors. Old Stone Ring is a
landmark without a task. I counted phone calls separately because the
game gives them the call icon.

I tried five cameras for each new subject with `exits=1&cove=1` before
refining the views. The sand view keeps Harbor Surf's sign and boards
together. The water view shows the whole jetty up to the lighthouse.
I read (90, 47) as the subject and shot Town Hall from the street to its
northwest so that the tree and parked car clear the sign and clock.
The path leads into the main mouth at (−135, −63). I retook Harborview
without a terrace and Harbor Market with its whole sign. From inside
The Pier, the island is off to one side. I chose a view across the water with the restaurant,
wharf and lighthouse in the same frame.

The capture tool keeps street views when a room shares the ID. It uses
the live asset directory and refuses to replace a card with a file of
14,000 bytes or more.

The two maps show the surf shack, rack, boards, kayak and pier walk.
I used the street plan and the hotel and point kerbs at the west bend,
and drew the park beneath the road at the east bend. The live game
already overlays Slate Cove and the island beyond the ground canvas.

## Checks

I verified the surf site, both cave mouths, jetty, cottage and tower on
the composed map at six pixels per metre. All 8,654 samples at least
half a metre inside the west bend along the axes matched the road surface
from `onRoad`. Switching the look off restored the original canvas exactly.
In the running game the arrow sits on Harbor Road and the full map's dot
projects back to the saved (−101.50, −45.00) on a 1280 × 800 screen
and to (−101.51, −45.01) on a 430 × 932 screen. I inspected both HUD
layouts at full size, freezing the 3D loop to check the UI after loading.

Chromium decoded all 34 images at 240 × 160. I checked all 59 situations
in both card styles and at the end of a conversation, 177 checks in all.
The 52 set at a place picked up the right pictures and the seven calls
kept their icons. The live list uses `panel: "scenarios"`. I marked the
surf and keeper tasks complete in a test save and expanded the cave list.

I exercised both Pause paths directly with the four IDs. Changing
destinations while waiting now replaces the previous picture. This
checkout has no cinematic Town Hall room yet. The cave has a separate
renderer, and visiting the surf school or lighthouse normally takes place
outdoors. These pictures are available when a load requests the ID.
The existing renderer still decides when to wait.

## Verification

- `npx tsc --noEmit -p .` passed without diagnostics.
- `npx vitest run tests/real-` passed all 44 tests in 12 files. Two earlier
  runs timed out in real-town-in-parts with two renderers sharing the CPU.
  I put the remaining browser and tests on separate cores and kept the
  tests and timeouts unchanged.
- `VITE_WORLD_STYLES=1 npx vite build` passed. Later retakes replace static
  WebPs at the same paths.
- The cards occupy 269,506 bytes, up 10,152 bytes from the original 32.
  The biggest is Town Square at 11,074 bytes. There is no new 3D geometry.
  The phone camera trials for the four new places stayed under 168,000
  triangles.

The beach light is present. If the scene changes after integration, rerun
`REAL_PORT=5211 node tools/real/places.mjs harbor-surf,lighthouse,gruta,town-hall,hotel,the-pier,market`
on the sample server from the brief.
