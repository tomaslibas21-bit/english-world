no new light

# Street encounters in Maple Harbor

Based on the requested `mh/live` fetch (818e6b94). I used the 50-minute window and
`hunt/live-strangers` for handover. All additions are moving objects.

## Dogs

Jess's dog joins the town herd, with the right coat and a lead from the closer
hand to the collar. The lost dog sits at the game's search point without a lead.
When the learner helps, it follows the game's return path. The town reuses the
dog and lead slots after departure. The game exposes the dog and search point
read-only. Its own drawing and movement are unchanged with the look off.

Maple Harbor's `pool/scene.ts` is a stub with no walking children. I am using
the existing younger stand-ins, as the order allows.

## Small things

The game keeps testing its own objects. Separate meshes follow its fall,
pickup, wind and bounce movements, and share one material. The glint is a
small soft star. I counted the indices of each merged shape divided by three
and checked its bounding box in metres. The wool glove has 680 triangles,
wallet 604, keys 516, felt hat 496, scarf 560, newspaper 456, apples 294,
torn bag 264. A glove is about 22 cm long and a wallet about 14 cm wide.

## Beside the speaker

Martha's wooden easel holds a striped light tower or two sailboats, painted
in coloured patches (268 or 270 triangles including the easel). Sal's cart
has pretzels on hooks (3,700) or a cider barrel, cups and apples (2,012).
The bicycle is the town cyclist's lighter model (5,580), scaled down for
the boy. The skateboard has a curved deck and trucks (752). Fish tails
stick out of the pail (656). I checked their bounds and index counts.

In the first phone check the game declined the west-facing crossing calls.
The marked point is in Main Street. The game won't put actors in traffic,
and a windblown item must land only 1.65 m from the learner. I used
nearby pavement and other headings, keeping the traffic rules in place.

## People, paths and birds

The cinematic camera offers the game the town's clearance map, sight lines
and post/trunk test. TownStreet applies those extra checks to placements
and tests each departure step and candidate route against the map. Only this
look supplies the extra checks.

Visitors can nod, indicate a nearby object, open a hand or bend their knees
and reach for a dropped item. Ruth has a bench and three visitors to the
town flock, following the original pigeons' places and pecks. The fisher
can hold a rod and the interviewer a microphone. Dana has a water bottle.
A thank-you gift disappears on handover. I used the light town figures
(1,654–1,942 triangles in the cast) since the full computer figures alone
exceed 20,000. The visiting dogs use at most the 3,530-triangle coat plus
a 312-triangle lead and collar. The guitar itself is 4,032 on desktop and
2,672 on phone. The existing hand props I checked were at most 1,734.

## Kite and first pictures

Leo's diamond and dragon kites dip on a bowed string and climb when
the learner helps. The original game keeps its own flight and timing.

The 12 real test files passed (44 tests). In the running game on a phone
I could see the guitar, the brown dog on its lead and the lighthouse from
the requested crossing at yaw −2.43. A low bollard hid part of the legs
at this angle. The town sight map records trunks and tall posts. Short
street fixtures can still obscure the lower part of a person. I used the
sidewalk at (11, −16) facing north for the cart, where I could see the
baker, hooks, pretzels and striped awning. The right edge cropped one wheel.

## Framing and falls

In the first phone run the red kite could fly off the left edge, the front
wheel of a bicycle could be cropped and the random scatter of birds could
put them behind the bench. Leo now takes the side that has room, the cart
and bike turn toward the middle near the edge, and Ruth's birds feed in
front before they take off. The skater crouches, lands on the pavement and
gets up. The young rider has a chain hanging off his crank (5,760 triangles
for the bike). The woman has a flat front tyre. The boy sits with his
hands braced beside the fallen small bicycle.

## Verification and limits

I called all 24 encounters in each area on both screen shapes in the
cinematic game in Chromium. I inspected the pictures at their rendered
size. I treated the two suggested places as areas because placement can
refuse a heading. I used the following positions and camera headings.

| Shape | Crossing | Waterfront |
| --- | --- | --- |
| 428 × 926 | (10, −9) at −2.43 for musician, dog walker and painter, then (11, −16) at 3.14 | (6, −64) at 1.8, then 3 for the lost dog |
| 960 × 540 | (11, −16) at 3.14 | (6, −64) at 1.25 |

I used streetNow, cleared the previous visitor and reset encounter progress
between calls. I bypassed the neighbourhood requirement in the test page
to see the waterfront visitors at the crossing. The game still chooses the
actual positions. Both shapes used the lighter graphics setting and reduced
pixel density under software rendering. I checked 23 full street renders
on the narrow crossing run and two more by the water. For the other
views I reused the rendered
street background at each camera position and drew the visitors, props
and animals over it with the game renderer. This checks appearance and
framing but misses changes in shadows and static scenery hiding things.
I repeated the wide views after waiting for the visitor materials to load.

The largest measured visitor pass in those repeats was 9,394 triangles
including the pigeons. The largest full street frame I measured was 302,985.
The added source lines total about 47 KB before compression, about 17 KB
gzipped. This is an estimate of size, not a measured bundle difference.

The final type check was clean, all 44 tests across 12 real test files
passed and the world-styles production build succeeded. I ran
`npx tsc --noEmit -p .`, `npx vitest run tests/real-` and
`VITE_WORLD_STYLES=1 npx vite build`.

Remaining risks include low fixtures, passing townspeople and narrow
phone margins. At the water facing 3, a passer-by overlapped the seated
dog on the right, and the girl looked very close to the sea wall. At
(6, −64) facing 1.25, the full phone render showed the girl and seated dog
clearly on opposite sides of the learner (299,610 triangles). The same
angle showed Ruth seated with all three pigeons at her feet (302,985). Tiny
items are easier to locate by their glint than by their silhouette at
a distance. The repeated phone shots showed the kite, both seated falls
and the three bicycle variants. I did not verify every dialogue branch,
every 30-second departure or a full high-detail desktop street render.
