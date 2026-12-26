no new light

# Puerto Colibrí street encounters, round two

Started at origin/realistic-sample 44a57e0fd. Only moving things in the Cinematic town. I kept its named people and the checks for sight, room and passing cars. The street game, characters, lessons and recordings are read-only here.

## Lupita and the missing dog

The old lay() drew the game's box dog. In life/pets.ts the original meet() stopped taking dogs once a passer-by had joined, so later visitors would be missed. I brought life/part.ts and life/pets.ts across from hunt/live-strangers e3f2b6321. Four reusable places cover the two passers-by, an arrival and a departure. Empty places clear their dog and lead. The one change to real/cinematic.ts feeds the visitors into the same list.

The shared branch also added accessors to street/world.ts. Here town/strangers.ts reads the existing dog root and lead from TownActor.things in the order set in its constructor. This keeps the actual path and coat. The lost dog sniffs off the lead at the game's search point and can come back when helped. Lupita's lead goes to the nearer hand.

## Reading the order

- I count the 24 IDs in the Spanish street content. The scheduler skips r_cocos even in development because it moved to x16-cocos. Exercise that drawing separately in the test page and keep the shipped schedule.
- The pool children are stationary cast figures at POOL_CIRCLE (pool/scene.ts), standing or seated in a ring. They have no street walk. Keep the walking youngsters for Mateo, the little girl and the cyclist.

Checked the two-child order against TownActor and the heading and lead against Dog.update. The project type check printed nothing. Pictures in progress.

## Finds, fruit, bicycle and catch

In street/props.ts the fruit was a single 15 cm ball whatever fell, the bucket held two cylinders and a ring, and the same hard octahedron flashed over dropped things. The large wallet floated if its own drawing was exchanged without accounting for the 55 mm game offset.

Brought in town/belongings.ts, finds.ts and their dependency wares.ts (bike, fish and the English wares) from e3f2b6321. One shared loose material, cached geometry, separate moving shadows, a soft glimmer only while the original flashes. The display remembers the first child when the game moves it into the hand. It leaves the game objects alone. The fruit follows each bounce with its own resting radius. I put the torn bag clear of the first orange's landing point. Floor finds stay put when the learner circles them.

Added folded sunglasses with a bridge and two lenses, a six-panel cap, a striped pareo with a folded corner, blushing mangoes and green limes. Viewed the shapes close up. Run `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_strangers.ts` to check bounds, colours and counts.

| Loose thing | Triangles | Size |
| --- | ---: | --- |
| Wallet, keys, sunglasses | 604, 516, 818 | 137, 155, 139 mm wide |
| Cap, hat, pareo | 792, 496, 720 | 295 mm, 362 mm, 1.52 m long |
| Mango, orange, lime | 384, 294, 384 | 142, 94, 78 mm long |
| Torn bag | 264 | 411 mm with handles |
| Bike, small bike | 5,580 each | 1.78 m, 1.27 m |
| Bucket with two fish | 656 | 352 mm wide |

## The vendors

The two corn orders and the crepe rolls all got the same ring and boxes in street/props.ts. The hammock rack held two lines and no hats, the shoeshine box had no stool. The full fixed cart in town/props.ts is 1.76 m across at the counter and adds a sign and steam to the fixed scene. At just 85 cm from the person it would run into them. I adapted its canopy, wheels, pot, cobs and grill for a 1.1 m counter. Each portable stall is one Kit gathered into a single moving mesh (town/puestos.ts, wares.ts and belongings.ts). The English carts still use their own kinds.

Close views and index counts showed cobs and jars (4,280), cups of esquites (4,628), the open crepe press with rolls, cheese and a jar (4,014), hammocks with tassels and folded stock (1,570) or two hats (1,730), and the free stool with footrest, brush and polish tins (748). Don Rafa already used the paper pose but the cache key in strangers.ts didn't distinguish his two scripts. Calling a then b reused his empty hands, and b then a kept the newspaper. Now each has its own pose with the same identity.

## Chayo, Chema and what people carry

Chayo's old chair stood 85 cm to the side and had an electric fan fixed to it. She stood empty-handed or held flowers. Chema held a shopping basket instead of the net. HOLDS also gave a parcel to the man with a water jug, a plain glass to the fruit shopper and nothing to the reporter or the person bringing a bracelet.

In strangers.ts, puestos.ts and belongings.ts, Chayo sits on a 455 mm cushion under her at the game's stop. She turns a pleated hand fan, gets up to walk and leaves the chair where it stood. Her other appearance has a watering can. Chema supports a hanging net by its cork line between his hands. In handiwork.ts the new objects fit the existing poses. I replaced only the individual hand meshes and kept the hand solver and the casts untouched.

In addition to check_strangers.ts, I fed all 60 cast variants through Strangers and the real Folk rigs on both tiers with a flat floor and stub textures. Checked finite bone and held-object matrices, the paper on Rafa's second variant, chair alignment and standing on departure, dog leads present/absent, and removal of meshes and shadow copies between calls. All 120 passed. This isolated check uses stand-in game roots, separate from the browser sweep.

## Mateo's two kites

The game puts the sail 7.6 m above the boy (TownActor.props) and runs the line from its own hand. From the walking camera the thing he says to look at can be out of the picture. In handiwork.ts and belongings.ts I used his red diamond with bows and a fish with a striped back and fins, bamboo spars, a reel, and a bowed string from the reel to the bridle. Shortened the line in the look only. The game still supplies the dips and turns. Reset the bearing when he returns and hide the string until the first hand pose.

The mesh check counts 176 and 116 triangles for the two sails, 92 for the spool and 80 for the strand. Both variants ran through the rig check on each tier.

## Studying the map and carrying the shopping

HOLDS gave both the man unfolding a map and the woman with a tablet two leaves of the café menu. It put a market bag in one hand and a basket in the other, and used a taped brown parcel for the cake. In strangers.ts and handiwork.ts the open street plan now uses the wider newspaper grip. The tablet is rigid, the cake has a lidded carton and ribbon and both hands hold market bags. The mesh checks measure the plan at 493 mm, tablet at 255 mm and carton at 272 mm wide. Repeated the 120 pose checks.

Through 4b8333c69, comparing the changed game modules against 44a57e0fd with esbuild.transform (minified ES2022) then gzip gave a delta of 11,282 bytes. This is a module estimate, before the final build splits chunks. No new textures, shader code or changes to resolution.

## The visitor kept the gift

The first acceptance test with StreetLife.streetNow("a_mango", "a") and TownActor.answer(true) showed the game prop hidden after 0.48 s but the cup in the look still visible. The same code path serves the bracelet and the coffee. In town/belongings.ts the held object's visibility now follows the gift the game put in its right hand. On a new encounter it shows again. Reran the nine gift calls in the phone fixture with real game actors, the original scheduler, flat empty ground and no renderer. Each started visible and all nine agreed with the game on acceptance.

## Returning the lead and the things people drop

In i_lost_dog, a and b sniff. In c the text says the black dog trots. I had set sniff on every lost dog. In strangers.ts c now follows the game's moving target with its head up. Repeated 13 calls per tier with two standing leads already in the herd. Counted three visible leads for either of Lupita's dogs, two for each lost dog, two afterwards and no leftover visitor. Coat indices 0, 2 and 1 and sniff on, on and off as intended.

Ran the complete Spanish cast through StreetLife.streetNow and TownStreet.prepare with the real street characters, Strangers, Folk, dogs and a synthetic empty floor, no display, input or audio. All 60 variants on each tier had a visible townsperson. I stepped dropped things at 1/60 s through pickup. The glimmer vanished, wallet, keys and glasses centres were 63–90 mm from the right wrist and all three disappeared after the handoff. The nine gifts agreed with the game on the computer as well.

## Fingers in the counter

I compared the posed body vertices to the two boxes of the cart in its local coordinates. With the cart on the opposite side the learner could see Yoli put her hand through the steel, up to 60 mm into the case. The angle to the player had made the clearance different on each side.

In belongings.ts the two Spanish carts stand square to the vendor, 12 cm farther along the same side, with the ground sampled again there. They stay put while the person turns or walks off. I ran 60 samples, 0.13 s apart, for each variant of both vendors, cart left and right, on both tiers. No vertices in the counter or body in those 960 samples. Smallest clearance was 33 mm. I also measured Chayo in the chair on the phone mesh. Her lowest sitting point was 453 mm on the 455 mm cushion, with no vertices below 440 mm over the cushion, and the lowest point of her shoes 3 mm under the floor.

## A line through the boy

The first line from the reel went across Mateo to the opposite side. With the fish it came within 16 mm of his centre line at chest height. In handiwork.ts and belongings.ts the kite flies on the side of the reel and the line sags down whichever way he faces. For each kite on each tier I sampled 240 poses at 0.13 s intervals. The closest point in the torso band was now at least 163 mm from the vertical axis and 169 mm from the head joint.

As a compatibility check I ran the same empty-floor calls against the English cast. All 60 variants on each tier showed a person. This checked the shared code, including pickup and handoff, without changing Maple Harbor's own files.

## Offering a drink

The drink pose repeatedly lifted the learner's coffee to the speaker's own lips. Worse, it treated the fruit cup's pick as a straw. In a 24 s run, cup vertices came within 6 mm of the mouth and fruit-cup vertices within 9 mm. In strangers.ts I used the single-handed pose for showing an object, with the corresponding cylindrical grip. In handiwork.ts I shortened the pick and angled it out. Across all six givers on both tiers over 240 steps each, the smallest distances were 166 mm and 39 mm respectively. The acceptance and return checks still pass.

## Looking in the game

In the first phone pictures I saw the chair without the sitter. Her root already had visible set. shaders/warm.ts takes a new mesh off the camera layers while it prepares its material. I added a wait for the layers and a fresh frame to the running capture and queued the phone series again. In the next frames I could see the hats beside Don Teo, the glimmer over the glasses and Chema standing with a net. Doña Carmen's name and bench cut across the view from the suggested plaza point. I added more starting places in tools/real/strangers.mjs. The check calls streetNow on the running game, waits for the meshes, records a picture and checks the moving parts. Run it twice as in the header, once with --phone.

Black frames with just the HUD in two desktop test shots came from my temporary skip of the expensive draws during loading. The camera pass counted only two triangles. Restoring the render call and repeating gave 801,467 triangles for Chucho and his guitar. Added a check for an empty pass, sails without strings, empty hands, a missing chair and missing goods. On the phone my earlier test page still had the old kite. I reloaded the street modules via Vite on both test pages, checked for the reel, handoff and 528 indices in the sail, and queued repeats. None of the test code runs in the game.

## Behind the bench

At [17, -21.5, 2.9] on a phone, the bench and Carmen's name hid the dog and most of the shopper with the spilled fruit. The ray from the camera to the visitor missed the sitter's centre by 43 cm. The 34 cm test in rooms/block.ts let it pass. The slats individually are too thin to count as broad scenery in view.ts.

In town/strangers.ts, whole still rejects the same blocked places. It gives a low score to a line within 77 cm of a sitter so the game can choose a clearer view. It still accepts that place if it's the only one. Repeated TownStreet.prepare from the same camera for the singer, Lupita and the shopper. All three moved from 73% across the screen to 13%, with 155 cm between the ray and the seated resident. No loss of available placements for these three at the three plaza stops.

## A dog and half a bicycle at the edge

The normal 5.5% screen margin fits the centre of a stand. A wheel and most of the loose dog went off the right edge on the phone. The dog's actual centre had moved to 101% across. In strangers.ts clear allows 92 cm to either side of the points that TownStreet.prepare tests at knee height on phones. This covers half the 1.78 m bicycle and gives the dog room to turn. Floor-level finds keep their much smaller margin.

Compared four passes at three plaza positions and seven encounters each. At [24, -22, 1.5] the dog target moved from 91% across the screen to 66%. At [18, -25, 0] the bike and carts came in from 90% to 62%. I tried 1.12 m as well. That would have stopped the lost dog call at the second point. The 92 cm check kept all 24 of the originally successful placements in the 28 calls. Repeated the Spanish casts on both tiers and viewed both complete counters with their wheels and canopies on the phone.

## Only the tail in the picture

On the phone at [20, -62, 1.57] Mateo stood 18% across the screen. The fish flew 1.14 m to the side and 1.6 m behind him, leaving only the tail in view. In belongings.ts I brought the sail towards the learner on a phone. Both kites were visible in the repeated pictures. One trial put the line just 27 mm from his head, so I tried several positions and repeated the 240-pose checks for both sails on both tiers. The final phone line stayed at least 173 mm from his head and 253 mm from the body axis.

## A second look at the shared dogs

Fetched hunt/live-strangers again at 10:06 UTC, from e3f2b6321 to 686423c81. Took its life/part.ts and life/pets.ts and marked the visitors in town/strangers.ts. This keeps the extra close fur off the visiting dog on PC so it shares the limit with its owner. Passing and wild dogs still keep their own levels of detail. The project type check was clean.

## Two sound bikes where the riders ask for a repair

The first two cyclists described a loose chain and a flat tyre, but both bikes had taut chains and round tyres. Took the opt-in dropped chain in life/wheel-shapes.ts and the two damaged shapes in town/wares.ts from 686423c81. In belongings.ts the small bike stays upright by the boy with the jammed pedal. The boy who fell in Maple Harbor has the fallen one. The geometry check now covers all of these. The loose chain brings that bike to 5,760 triangles. The flat tyre lowers the front by 41 mm. The small, fallen and flat bikes still use 5,580 each, with their lowest point on the ground.

## The other kite

Leo's second kite is a dragon, not the fish in Puerto Colibrí. Without a separate shape it got a second red diamond. Kept the Maple Harbor sails from 686423c81 in town/wares.ts and chose them in belongings.ts. The geometry check counted 172 and 224 triangles. The first run exposed a wrong relative path to edition.ts in the preceding bike commit. Corrected that import and repeated all 120 Spanish and 120 English calls successfully. This includes both sets of kites and all the cyclists.

## Two hats on a windy day

The desktop view of i_wind a showed one hat on the ground and a second one on the man's head. Two of the three older walkers have straw hats built in (tools/real/folk_people.py). In strangers.ts I used the third, Frank, when a hat blows off. The phone close-up shows him bareheaded with the hat lying ahead of him. Checked the young man losing his cap too. His usual figure is already bareheaded.

## A glint left behind

Street adds a glint after the dropped thing. If we first see the group when the thing has already gone to a hand, the glint is first. Leave a lone child alone. The same guard preserves the single glove in the fallback test. That was the one failure in 38 tests, and all five stranger tests now pass. The 60 Spanish casts on each of the two settings also passed the handover and removal checks.

## Returning visitors in the picture check

On a repeated phone call to i_lost_dog the dog was now on a lead. This was the familiar script, which has no search point. The same script omits dropped and windblown things (street/world.ts). Adjusted the checks in tools/real/strangers.mjs for this and the second hat, allowed 14 steps for a change of camera as in the repeated desktop calls and stopped waiting for materials on a vanished person. The last edits to this tool passed node --check. I did not repeat the whole browser run after editing its assertions.
