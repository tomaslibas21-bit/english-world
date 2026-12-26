no new light

# At the tiller in both towns

I used the 70 minutes and the private hunt/boat branch in the assignment. Base origin/realistic-sample was 799e83f93. The bay and the run use the same two boat models and the same two sets of bones. I checked the owner's picture and the earlier hunt reports. The English pier exit in hunt-walk concerns getting ashore, outside this pose.

## The backward hand

Reproduced from behind and alongside in the studio with the game's boat, swimwear and crew. I measured the angle between elbow-to-wrist and wrist-to-middle-knuckle, and the distance between the centre of the intended grasp and Boat.grip, before the swimwear adjustment. At rest in the motorboat he bent 123° and she bent 103°. At full left lock with 10 m/s² lateral load it was 164° and 162°. In the lancha even going straight they missed by 579 and 632 mm. The worst miss at lock was 844 mm. The old grip was 1.10 m behind the lancha bench and the shorter arm is 0.48 m from shoulder to wrist. The free hand floated above the knee.

## Which way to look

In the bay a positive steer turns the bow to the right (rides/drive.ts subtracts yaw from heading), but the head followed the tiller to the left. On the run positive lateral velocity also turns the bow right (sea/boat.ts), yet the outboard went the other way from the bay. In real/sea/run.ts I made the steering signal agree with the bay. In real/sea/crew.ts the eyes lead the bow a little and the gaze starts fresh on boarding. With both rigs and hulls at full lock for 38 frames at 30 Hz, head yaw was +13 to +14° left and −10 to −12° right, within 1° of straight at rest. Type check passed. The game's movement and cameras stay as they were.
