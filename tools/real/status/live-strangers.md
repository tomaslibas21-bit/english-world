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

The type check printed nothing. Pictures and the other encounters are in progress.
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
and a windblown item must land only 1.65 m from the learner. I will check
nearby pavement and headings as needed, and keep the game rules in place.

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

All 24 phone encounters have appeared at the crossing or on its north
pavement. The new kite and two sitting poses were visible in the rerun.
The initial build completed successfully and the type check printed nothing.
I am repeating the checks after the latest adjustments.
