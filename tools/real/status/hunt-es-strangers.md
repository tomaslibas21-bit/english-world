no new light

# Puerto Colibrí street encounters, round two

Started at origin/realistic-sample 44a57e0fd. Only moving things in the Cinematic town. I kept its named people and the checks for sight, room and passing cars. The street game, characters, lessons and recordings are read-only here.

I called all 24 Spanish street moments with the walking camera in the game at 428 × 926 and 960 × 540. The largest measured draws were 397,712 triangles on phone (Chayo) and 1,150,890 on PC (Mateo). Each ID has a visible example on each screen after repeats. The most important changes help a learner see the visitor and the thing they need to find, and make the thing go away when accepted.

## What the camera missed

- At [17, -21.5, 2.9] on phone, Carmen's bench and name hid the dog and much of the shopper with spilled fruit. The view cleared the sitter by 43 cm, enough to pass the 34 cm test. In town/strangers.ts, whole now prefers a path more than 77 cm from a sitter but allows a poorer view if necessary. With the same camera the singer, Lupita and the shopper moved from 73% across the picture to 13%, clearing the sitter by 155 cm.
- The 5.5% screen margin could cut off a wheel or put a sniffing dog at 101% across. In strangers.ts, clear reserves 92 cm around a knee-high target on phone. At [24, -22, 1.5] the dog target moved from 91% to 66%. At [18, -25, 0] bikes and carts moved from 90% to 62%. The new test kept all 24 successful placements in 28 calls. A 1.12 m margin lost a dog call.
- Mateo's kite at 7.6 m was above the picture. Even with a shorter string only the tail of the fish showed at [20, -62, 1.57] on phone. In town/handiwork.ts and town/belongings.ts the red diamond and fish fly on the reel side, closer to the learner on phone. Both showed on both screens. The first line crossed his chest within 16 mm of centre. Across 240 poses per kite per tier the new line stayed at least 163 mm from his body axis and 169 mm from his head.

## Dogs and things that change hands

- life/pets.ts stopped taking dogs once a passer-by had joined. In life/part.ts, life/pets.ts, cinematic.ts and town/strangers.ts four reusable places now cover the two passers-by, an arrival and a departure. I used the dog and lead children in TownActor order to keep the game's path and colour. With two existing leads, 13 calls per tier showed three leads for Lupita, two for a loose dog and two after departure. The brown and white dogs sniff and the black one trots. A familiar owner returns with a lead.
- The learner accepted a gift and the original disappeared after 0.48 s, but the visitor still held it. In belongings.ts the visible gift follows the game hand. All nine coffee, bracelet and fruit cup calls on each tier agreed after acceptance. The old drinking pose brought the learner's coffee within 6 mm of the giver's mouth, fruit within 9 mm. With the showing pose and angled pick, the minima were 166 and 39 mm over 240 steps per person per tier.
- The wallet floated at the game's 55 mm offset. A glint left alone after pickup could be mistaken for another lost thing. In belongings.ts and town/finds.ts I keep the original item's identity, correct the ground height and draw a soft flash only while the original flashes. At 1/60 s intervals the wallet, keys and glasses moved within 63–90 mm of the wrist, lost their glimmer and disappeared on handoff. The single-glove fallback test passes too.

## What the visitor says and what the learner sees

- Chayo stood beside an electric fan and a chair 85 cm away. In strangers.ts, town/puestos.ts and belongings.ts she waves a pleated hand fan, sits at 453 mm on a 455 mm cushion and stands up to leave the chair behind. Her other visit has a watering can. Chema held a shopping basket. He now holds the cork line of a net between his hands. Rafa's two scripts shared a cached pose, so whichever came first determined whether he read. Separate keys keep the paper with his second script in either order.
- In street/props.ts the corn and crepe carts shared simple boxes and a ring. The fixed town cart at 1.76 m was too wide. In puestos.ts and town/wares.ts I fitted its shapes to a portable 1.1 m counter, one Kit per stall. Close views showed corn with cobs (4,280 triangles), cups of esquites (4,628), crepe press and rolls (4,014), hammocks with folded stock or hats (1,570 or 1,730) and polish tins, brush and stool (748). Yoli's fingers reached 60 mm inside the counter on one side. In belongings.ts both carts now stand square to the vendor, 12 cm farther out. In 960 samples across both sides, casts and tiers the smallest clearance was 33 mm.
- The tourist held a menu, the jug carrier a parcel, the reporter and bracelet giver nothing. In strangers.ts and handiwork.ts I fitted the map, tablet, jug, microphone, bracelet, bags and cake carton to existing grips. I checked the held meshes close up and the hand and bone positions in all 60 variants on each tier.
- The same 15 cm ball stood for every fruit. Each now bounces with its own radius and the bag clears the first landing. Sunglasses, pareo and cap have their own shapes. A man chasing his hat still wore one in the desktop picture. In strangers.ts I picked the bareheaded older walker for this part. The repeated desktop shot and phone close-up each showed one hat.
- Both broken bikes looked sound. In life/wheel-shapes.ts, wares.ts and belongings.ts one chain hangs loose (5,760 triangles), the flat tyre lowers the front by 41 mm and the boy's small bike stays upright. Verified dimensions, ground contact and the two damaged shapes up close.

| Loose thing | Triangles | Size |
| --- | ---: | --- |
| Wallet, keys, sunglasses | 604, 516, 818 | 137, 155, 139 mm wide |
| Cap, hat, pareo | 792, 496, 720 | 295 mm, 362 mm, 1.52 m long |
| Mango, orange, lime | 384, 294, 384 | 142, 94, 78 mm long |
| Torn bag | 264 | 411 mm with handles |
| Bike, small bike | 5,580 each | 1.78 m, 1.27 m |
| Bucket with two fish | 656 | 352 mm wide |

## Sharing with Maple Harbor

I fetched hunt/live-strangers at e3f2b6321 and again at 10:06 UTC at 686423c81. Adapted belongings.ts, finds.ts and wares.ts, took pets.ts and part.ts including the PC visitor fur limit, and kept the newer KNOWN, eye, clear, room and whole here. Leo keeps his red and dragon kites and the fallen rider has the bike on its side. Corrected an edition.ts import caught by the first bike check and reran both casts.

## What remains and how I read the order

- I counted the 24 IDs in src/editions/es/content/street.ts. The scheduler skips r_cocos because it moved to x16-cocos. The browser check temporarily clears movedTo on that one record and restores it in finally. Don Polo still has the supplied st_polo figure. No change to scheduling or the lesson.
- The pool children are stationary cast figures at POOL_CIRCLE (pool/scene.ts), standing or seated in a ring. They have no street walk. I kept the scaled walking figures for Mateo, the little girl and the cyclist.
- For the people team, I saw a gap between Mark's shins and shoes in i_change a and i_survey b, an opening at Itzel's bent sleeve in i_photo a, shirt showing through the apron in r_cocos and hair through Chema's hat. These showed up best on the isolated figures. They belong to the clothing and character meshes. I left folk, cast and their animations alone. Chema holds the net in a working position without an individual stitch animation.
- A passer-by can briefly hide a rider or wheel. On phone the learner can cover part of Lupita's dog. The bracelet is small and partly hidden by fingers. I checked them close up as well. I kept the gesture and the real scale. The bench preference cannot suppress Carmen's name or prevent later crossings.
- In the forced desktop change of place to [30, -36, -1.6] the first i_lost_dog a call lost its person before the picture. I could not establish this in normal play. Repeating at [18, -25, 0] with time for the camera to settle showed the owner opposite the loose white dog and then the trotting black dog. I checked a with its brown dog in isolation on both screens.
- I took the shared dog, finds and goods code with the newer sight and identity checks on this branch. The later Maple Harbor gestures, companions and seated bread seller depend on changes to street/world.ts and folk that this branch lacks. Those interfaces are outside this order. I kept the available poses here. The English check is a compatibility check on an empty floor, with no Maple Harbor street pictures.

## What I checked and found sound

- In the game I reviewed the full frames and crops, including both guitarists, the two carts with wheels and canopies, the chair and fan, both kites with strings, Rafa's paper, the fish bucket, the glimmer and scatter of fruit. I also looked at 39 isolated cast views per screen. An extra request for i_carry d was invalid. Only a through c exist.
- The initial captures caught materials still warming and two black PC frames from skipping draws in my loading shortcut. I discarded these, restored drawing, waited for the camera layers and took fresh frames. I refreshed the changed street modules in the running pages and repeated affected calls, including the frames covered by the temporary import error. These were successive runs and targeted repeats. The original desktop process kept its earlier failure status. Vite also blocked the linked Nunito font files, so the HUD can use a fallback font. I corrected the tool's checks for a returning visitor (the familiar script has no second drop or loose dog), camera settling and the second hat. I syntax-checked those final edits without repeating the full sweep. For a fresh sweep use tools/real/strangers.mjs as in its header, once with --phone and once without.
- Both editions passed 60 real street cast calls per tier on the empty floor. The final Spanish handoff and removal run also passed. The project type check was clean and all 38 tests passed in the nine suites selected by `npx vitest run tests/real-`. The geometry check in tools/real/check_strangers.ts passed the bounds and counts above. Run it with the command in its header.
- Against 44a57e0fd, esbuild.transform on the changed game modules at ES2022 added 31,796 minified characters and 12,559 bytes after gzip. This estimates the download before the production build splits chunks. No new asset files, shaders, changes in resolution or fixed shapes.
