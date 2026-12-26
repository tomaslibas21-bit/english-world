no new light

# At the tiller in both towns

I used the 70 minutes and the private hunt/boat branch in the assignment. Base origin/realistic-sample was 799e83f93. The bay and the run use the same two boat models and the same two sets of bones. I checked the owner's picture and the earlier hunt reports. The English pier exit in hunt-walk concerns getting ashore, outside this pose.

## The backward hand

Reproduced from behind and alongside in the studio with the game's boat, swimwear and crew. I measured the angle between elbow-to-wrist and wrist-to-middle-knuckle, and the distance between the centre of the intended grasp and Boat.grip, before the swimwear adjustment. At rest in the motorboat he bent 123° and she bent 103°. At full left lock with 10 m/s² lateral load it was 164° and 162°. In the lancha even going straight they missed by 579 and 632 mm. The worst miss at lock was 844 mm. The old grip was 1.10 m behind the lancha bench and the shorter arm is 0.48 m from shoulder to wrist. The free hand floated above the knee.

I moved the visible stern bench in sea/boats.ts aft to put the handle 5 cm ahead and the sailor beside it. The game positions, controls and outboard pivot stay put. I used the shorter reach to set the rendered throw in boats.ts and shore.ts. The old ±0.5 radian tilt swept the long grip across 79 cm. At ±0.17 it still travels 28 cm between stops. The pose in sea/crew.ts starts from that moving grip and the bench, pelvis turned 24° or 28°, shoulders about 52°. The left thumb faces the bow. With a straight wrist the elbow traces a circle around the tiller. I intersect that with the reach of the upper arm, choose the lower elbow and allow the wrist to yield when the palm reaches its limit. Turning the forearm with the palm also removed a 142° flip I caught between adjacent poses while trying the shared twist distribution at right lock.

A sweep with the two sets of bones, both hulls, 21 steering settings, lateral loads of 0 and ±10 and acceleration of 0 and ±9 gave a grasp error rounding to 0 mm throughout. Wrist bend was 0–10° for him and 0–21° for her. The largest change of any left arm joint was 7° for a tenth of full steer. I checked behind, in front, at the sides and close to the hand in the studio. I am still checking individual finger clearances and the response to a wave.

## Closing round the handle

The grasp centre alone cannot tell whether the rubber shows through a finger. In close-ups and a scan of the posed phone mesh at both locks, the ring finger on his hand and middle finger on hers entered the cylinder by 6 and 3 mm respectively. In sea/boats.ts I took both point and tangent from the actual slope of the tube. In sea/crew.ts I placed the bar further into the palm and included the pads of the fingers when closing them. On the phone meshes, checking the raised ribs as well, the closest visible hand vertex was now about 1 mm outside the rubber for each rider. The same steering sweep now gives 0–10° wrist bend for him and 0–23° for her with 0 mm rounded grasp error.

## The other points of contact

The feet were aimed at estimated heights and the same pose was used in shoes and in swimwear. hero-swim.ts lowers the whole skeleton by 18 mm for him and 13 mm for her after posing. It now tells crew.ts how much to allow for while seated. I put the soles on the measured deck, opened the stance and used the solved knee to put the free hand down. In the first bench test his trunks floated 33 mm above the low seat. Adjusting the pad under the hip joints brought this to 3 mm, with both bare soles on the planks to within 1 mm.

## Vanishing on the lancha

In a close view looking back from the bow at the new seat, the engine and grip were visible but both people disappeared. The renderer tested a 1.6 m sphere about the middle of the boat while the seat was 2.35 m aft. I applied crew.ts's existing swimming bounds while aboard too. Leaving the boat restores the walking bounds. Repeated the same front and reverse close-ups of both hands on the tiller at both locks and both people stayed in frame.

## Riding over a wave

The old spring moved the pelvis up and down by as much as 50 mm relative to the bench. It could push the body through the boards, and the head copied all the roll. In sea/crew.ts the hips now flex first about the seat, the back follows on a longer time scale and the neck cancels most of the hull's pitch and roll, within the neck limit. Both responses use elapsed time and reset on boarding.

I ran five seconds of repeated waves with peak pitch 0.16 rad, roll 0.21 rad and heave velocity 1.9 m/s. At 10, 30 and 60 Hz with both figures on both boats the worst head tilt relative to vertical fell from 12° to 2°, the pelvis joint moved vertically by at most 1 mm and the hand stayed on the grip. A further sweep across both shoe heights with simultaneous roll, heave, steering and acceleration gave 37–149° of elbow flexion and at most 24° of bend at the tiller wrist.

## Which way to look

In the bay a positive steer turns the bow to the right (rides/drive.ts subtracts yaw from heading), but the head followed the tiller to the left. On the run positive lateral velocity also turns the bow right (sea/boat.ts), yet the outboard went the other way from the bay. In real/sea/run.ts I made the steering signal agree with the bay. In real/sea/crew.ts the eyes lead the bow a little and the gaze starts fresh on boarding. With both rigs and hulls at full lock for 38 frames at 30 Hz, head yaw was +13 to +14° left and −10 to −12° right, within 1° of straight at rest. Type check passed. The game's movement and cameras stay as they were.
