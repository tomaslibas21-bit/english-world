no new light

# At the tiller in both towns

I used the 70-minute limit in the assignment for round two. I worked on hunt/boat from origin/realistic-sample at 799e83f93 and checked the owner's picture and earlier reports. I chose to put the free hand on the knee.

## The backward hand

I reproduced it with both figures in the studio. I measured the angle between elbow-to-wrist and wrist-to-middle-knuckle and the distance from the intended grasp to Boat.grip, before the swimwear adjustment. At rest in the motorboat his wrist bent 123° and hers 103°. At full left lock with 10 m/s² lateral load it was 164° and 162°. In the lancha even going straight they missed by 579 and 632 mm. The worst miss at lock was 844 mm. The grip was 1.10 m behind the lancha bench and the shorter arm is 0.48 m from shoulder to wrist.

I moved the visible stern bench in sea/boats.ts aft to put the handle 5 cm ahead and the sailor beside it. The game positions, controls, cameras and outboard pivot stay put. I used the shorter reach to set the rendered throw in boats.ts and shore.ts. The old ±0.5 radian rotation swept the long grip across 79 cm. At ±0.17 it travels 28 cm between stops.

The pose in sea/crew.ts starts from that moving grip and the bench, pelvis turned 24° or 28°, shoulders about 52°. The left thumb faces the bow. With a straight wrist the elbow traces a circle around the tiller. I intersect that with the reach of the upper arm, choose the lower elbow and allow the wrist to yield when the palm reaches its limit. Turning the forearm with the palm also removed a 142° flip I caught between adjacent poses while trying the shared twist distribution at right lock.

An initial sweep with both figures, both hulls, 21 steering settings, lateral loads of 0 and ±10 and acceleration of 0 and ±9 gave a grasp error rounding to 0 mm throughout. Wrist bend was 0–10° for him and 0–23° for her.

## The right sleeve in a hard left turn

I checked the posed skin and clothes against the triangles of the boat. On the Maple Harbor phone the right sleeve of his pullover cut the starboard gunwale in both a bay turn and the same turn at sea. I counted 20 pairs of intersecting triangles in each, at heights of 757–769 mm in the motorboat. His bare elbow cleared it. Pulling that elbow in by itself made the free wrist bend further.

In sea/crew.ts I limited his lean towards that side to 0.11 radians. His shoulders have less room than hers. Under 10 m/s² lateral load this brought his right elbow 28 mm inboard and 34 mm higher. His hand follows the knee as before. Repeating the two four-angle views and the triangle check left zero crossings at either place.

## Closing round the handle

The grasp centre alone cannot tell whether the rubber shows through a finger. In close-ups and a scan of the posed phone mesh at both locks, the ring finger on his hand and middle finger on hers entered the cylinder by 6 and 3 mm respectively. In sea/boats.ts I took both point and tangent from the actual slope of the tube. In sea/crew.ts I placed the bar further into the palm and included the pads of the fingers when closing them. Checking the raised ribs as well, the closest visible hand vertex in swimwear was now about 1 mm outside the rubber for each rider on the phone and 0–1 mm on the computer.

## The other points of contact

The feet were aimed at estimated heights and the same pose was used in shoes and in swimwear. hero-swim.ts lowers the whole skeleton by 18 mm for him and 13 mm for her after posing. It now tells crew.ts how much to allow for while seated. I put the soles on the measured deck, opened the stance and used the solved knee to put the free hand down. This replaced the old fixed hand target in sea/shore.ts, sea/crew.ts and sea/boats.ts, previously 17 cm above the seat regardless of who sat there. In the first bench test his trunks floated 33 mm above the low seat. Adjusting the pad under the hip joints brought this to 3 mm, with both bare soles on the planks to within 1 mm.

On the Puerto Colibrí computer his left shoe also shared a tiny patch of the motorboat planks, with four triangle pairs meeting at y = 247 mm near the toe. The height difference was below the precision of the millimetre check. To keep the two surfaces apart I allowed 0.5 mm for the soles in sea/crew.ts. At both stops, straight ahead and on a wave on each hull, the repeated computer scan measured 0.5 mm under each shoe and no intersections.

## Street clothes on the bench

The first contact check in swimwear missed what happens after they dry out. I measured the visible triangles, omitting the hidden street clothes when bathing. On the computer his summer shorts sank 2 mm into the motorboat seat, whereas the autumn trousers in Maple Harbor hung 12–16 mm above the seats. On the right the knuckles could sink 24 mm into the leg of the trousers. I adjusted the hip and palm heights in sea/crew.ts for the cut of each outfit and how far the knees open on the higher thwart. The free hand now turns a little over the knee as the shoulder moves. In the loaded sweep his worst free wrist bend went from 43° to 25°, hers from 31° to 23°. Checking points of the fingers against the surface of the bare knee led me to relax the fingers too. That brought their closest vertical gap from as much as 14 mm inside to within 1 mm inside or 8 mm above in the coarse starting mesh.

## Vanishing on the lancha

In a close view looking back from the bow at the new seat, the engine and grip were visible but both people disappeared. The renderer tested a 1.6 m sphere about the middle of the boat while the seat was 2.35 m aft. I applied crew.ts's existing swimming bounds while aboard too. Leaving the boat restores the walking bounds. Repeated the same front and reverse close-ups of the hand on the tiller at both locks and both people stayed in frame.

## Riding over a wave

The old spring moved the pelvis up and down by as much as 50 mm relative to the bench. It could push the body through the boards, and the head copied all the roll. In sea/crew.ts the hips now flex first about the seat, the back follows on a longer time scale and the neck cancels most of the hull's pitch and roll, within the neck limit. Both responses use elapsed time and reset on boarding.

I ran five seconds of repeated waves with peak pitch 0.16 rad, roll 0.21 rad and heave velocity 1.9 m/s. At 10, 30 and 60 Hz with both figures on both boats the worst head tilt relative to vertical fell from 12° to 2°, the pelvis joint moved vertically by at most 1 mm and the hand stayed on the grip. A further sweep across both shoe heights with simultaneous roll, heave, steering and acceleration gave 38–149° of elbow flexion and at most 25° of bend at the tiller wrist.

## Which way to look

In the bay a positive steer turns the bow to the right (rides/drive.ts subtracts yaw from heading), but the head followed the tiller to the left. On the run positive lateral velocity also turns the bow right (sea/boat.ts), yet the outboard went the other way from the bay. In real/sea/run.ts I made the steering signal agree with the bay. In real/sea/crew.ts the eyes lead the bow a little and the gaze starts fresh on boarding. With both rigs and hulls at full lock for 38 frames at 30 Hz, head yaw was +13 to +14° left and −10 to −12° right, within 1° of straight at rest.

## Fitting the gear around the moved bench

I checked the existing things on the other end of the seat as well. With the new bench, the lancha's oar ended 47 cm short of the near edge and the fuel can reached 3 cm into the space of the side support. The can already floated 13 mm off the planks and 34 mm above the ribbed deck. In sea/boats.ts I took the shaft length and the height at both ends from the bench positions, slid the can 9 cm aft, put its base on the deck and led the hose round the back. Its forward face now ends 1 cm before the bench edge, the shaft crosses the aft bench and the blade rests on the forward one. The shapes use the same vertex and triangle counts.

## Checks

From a running studio use `REAL_PORT=5211 CHROME=/usr/bin/chromium node tools/real/tiller.mjs`, adding `--pc` for the computer. Choose the studio port for either town. It settles the rider at left lock, then drives the actual outboard and rider through 41 settings in a swell. It checks the grip in wrist coordinates, the palm and thumb, bounds, elbows and wrists, shoulder movement, jumps between frames, head tilt and gaze, clearance of the sleeve and distance from the free hand to the knee.

On the Maple Harbor phone the test passed for both riders in both boats, in swimwear and in shoes. Across 328 measured poses the largest wrist bends were 8.9° for him and 14.2° for her, the largest arm movement between adjacent settings was 3.7° and the largest head tilt was 2.7°.

I also ran the steering sweep with a local triangle check. At both stops, straight ahead and on a wave I compared the visible body and garment triangles with the bench, hull and motor, including the actual grip. Across both towns, both tiers, both people, both hulls and swimwear or shoes this covered 128 samples. The last overlap was the Puerto Colibrí shoe contact above. I repeated eight computer samples for him in shoes, including all four with the contact, and found no crossings. In those sweeps the largest tiller wrist angle was 17.5°, the largest head tilt was 2.7° and the largest step between arm rotations was 3.7°. These are sampled measurements. They do not model cloth flutter in the shader.

## Four views around the driver

I used the studio phone meshes and the motorboat. I advanced Shore.move in the bay and Shore.out at sea, with Fleet, Afloat and the real skeleton, then turned the camera round the result. For each rider I looked from astern, from both sides and from the bow at rest, hard left, hard right and on a wave. The two towns gave 128 views in all, Puerto Colibrí in swimwear and Maple Harbor in autumn clothes. These are isolated views with the boat on the studio floor. I set the loads and the wave for comparison. After limiting his lean I repeated his hard left turns in both towns, in the bay and at sea.

I then looked at both sailors in swimwear from the same four angles at each stop on the longer lancha at sea, another 16 views. The elbows bent as the handle came in and opened as it went out. In each of the four poses I measured a 1 mm gap to the nearest point of the grip, 2 mm between the swimsuit and the bench, bare soles level with the deck to the nearest millimetre and no crossing of the boat triangles.

I also ran the phone framing at 390 × 844 in the studio. I took the bay camera from Shore.film and the sea chase position, direction and field of view from SeaBoat.drive and SeaView.pose/render. The low bay angle partly hides the grip behind the outboard. The higher view at sea shows the hand on the tiller going straight and moving to port as the boat steers right. I left the cameras alone.

I drove the Puerto Colibrí beach motorboat in the full cinematic game on a 390 × 844 phone viewport. At 12 m/s I checked the game canvas going straight, to starboard and to port. The driver stayed beside the engine. From directly astern the engine can hide part of the grip. The port turn exposed the hand and bent arm most clearly. The three open-water frames counted 337,514–337,566 triangles.

## What I left alone

The earlier English pier exit report concerns getting ashore. I stayed with the seated pose. The stand-to-seat blend is still the game's transition. I checked the settled pose and steering, without trying to solve contact while someone is halfway aboard.

For the in-game check I used the direct boarding shortcut from tools/real/sea-game.mjs. On the Puerto Colibrí beach boat, 1.55 and 2.55 seconds after boarding, I saw the hull broadside at close range. The driver was outside those frames. This shortcut skips Game.boardRide and its normal landing and surfacing steps. I could not confirm the same view by boarding on foot, so I made no change to the camera. The full Maple Harbor game timed out behind the loading screen on this machine. I used the Maple Harbor studio and both paths through Shore for the views there.

## What I checked and found sound

The bay and open-sea routes share the same boat and joint code. The heading and hull placement in the game already agree with the controls. I left the game's motion, recording and camera code alone. The outboard pivot is where its bracket meets the stern. Both ends of the oar rest on the existing bench tops after the adjustment.

The complete `npx tsc --noEmit -p .` produced no diagnostics. I ran it incrementally again after adjusting the soles and it was clean. I changed no shaders, texture sizes or triangle counts. For a size check I minified the five changed game files with esbuild, concatenated and gzipped them. Against 799e83f93 the increase was 1,217 bytes minified and 495 bytes gzipped.
