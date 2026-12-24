# Review 19: movement once more, both of them, 1368 pictures (24 Dec, 22:05)

After movement 3 and 4 (state 21:20). The same art director, the same hard measure (the best open-world games of 2026), her / him: side jog 3.5/3 · side run 4.5/4 · front jog 5/4.5 · front run 4/3.5 · turn 3/3.5 · wall and jump 2.5/3.
Much of what costs points now is the picture, not the body: things in front of the camera, a foot that pops, a hand on an invisible wall. The same takes again: `mv.json` below,
`node tools/real/stepfilm.mjs OUT mv.json --woman --size=720x540 --fps=30` (without `--woman`: him).

```json
[{"name":"run-side","secs":4.4,"setup":[["at",[-52,-9.2,1.57,0.3]],["wait",2]],"keys":[[0.3,"down","Shift"],[0.32,"down","w"],[3.0,"up","w"],[3.02,"up","Shift"]],"track":[[4.0,1.2,0.9,0,0.92,0.6,38]]},
 {"name":"run-front","secs":3.4,"setup":[["at",[-52,-9.2,1.57,0.3]],["wait",2]],"keys":[[0,"down","Shift"],[0.02,"down","w"]],"track":[[0.7,1.3,4.4,0,1.05,0,36],[-0.5,1.45,3.6,0,1.15,0,36]],"after":[["up","w"],["up","Shift"]]},
 {"name":"turn","secs":4,"setup":[["at",[-40,-9.2,1.57,0.3]],["wait",2]],"keys":[[0.2,"down","w"],[1.4,"up","w"],[1.42,"down","s"],[2.6,"up","s"],[2.62,"down","a"],[3.4,"up","a"]],"track":[[1.2,2.2,-4.4,0,1.0,0.6,42]]},
 {"name":"jump","secs":3.4,"setup":[["at",[-6,-66.5,1.57,0.3]],["wait",2]],"keys":[[0,"down","w"],[1.2,"press"," "]],"track":[[3.8,1.2,1.0,0,1.05,0.5,42]],"after":[["up","w"]]}]
```

Two jobs side by side. Rules: `../WORKING.md`; what exists: `status/movement-1.md`, `movement-3.md`, `movement-4.md`, `hero-moves.md`.

## A. Movement 5: feet that stay, and the body over them (`play.ts`, `hero-move.ts`, `feet.ts`, `hero-run.ts`)

1. **His rear shoe slides as he stops out of a run** (side run, 7.20 to 7.33 s): its tip goes 255 points forward over the paving in 100 ms at the height of the ground. It stays where it is or lifts clearly before it goes forward. Everywhere: a loaded foot
   moves 1 cm at most (jog) or 1.5 (run); heel, ball, tip each have their own hold; from the last third of the stand on the hold goes from the heel to the ball, the heel rises 18 to 30° before the tip lets go.
2. **Her landing foot pops up** (jump, 21.23 s): 31 points up in one picture while hips and head go down, then down again. Same place to land from 120 ms before the touch until the foot leaves again; corrections over 67 to 100 ms.
3. **Jump in phases**: −200 to −100 ms hips −6 cm, knees 35°, chest 15°; −100 to 0 hips −12, pushing knee 55°; push 0 to 100; up 100 to 300: front hip 60°, knee 75°, the other arm forward; at the top 10 cm between shoe and wall; the last 120 ms
   the foot comes under the hips, knee 20 to 28°; 0 to 100 after the touch: knee 48 to 58°, hips −10 to −14; 100 to 200 chest 18 to 23° forward; on after 200 to 400. Today both run on in the air as on the ground, the knee hardly gives.
4. **Turning round**: speed drops to a walk, a small shuffle with crossed feet, then a long leap. Keep 15 to 25 % of the speed at the tightest point; outer foot 25 to 35 cm to the side, hips −13 cm at 45°, knee 50 to 60°, 12 to 18° into the bend, outer arm 25 to 40°
   out, head 60 to 90 ms before the chest, chest 40 to 70 before the hips; a flat foot turns 12° at most.
5. **Arms and legs in step**: at the highest point of the right knee the left hand is at its foremost (within 33 ms): today it comes 80 to 100 ms late. Chest turns 11 to 15° against 8 to 11° of the hips in a run (7 to 10 against 5 to 7 in a jog); chest 11 to 15° forward (run), 6 to 9 (jog).
   Her stride in front 12 to 18 % shorter, the foot lands 10 to 20 cm before the hips; first steps out of the stand 60, 82, 100 % of the stride.
6. **Stopping**: arms go on until 400 ms after the brake; hips −7 at 167 ms, −11 at 267 (knee 40 to 48°), chest 6° back at most, a last small shift of weight, breath that calms down over 3 to 6 s.
7. **He raises a hand against nothing** (jog, 2.73 to 3.27 s: stopped by a flower bed's edge before the green house): the hand only goes up where a wall is within reach at that height, palm 0.5 cm from it; and nobody comes to rest inside a bed with leaves through the shoes.

## B. Movement 6: the picture of the one who runs (`view.ts`, `play.ts` camera, `hero-hair.ts`, `hero-wear.ts`, `hands.ts`)

1. **Things in front of the learner**: palm trunks, bicycles, a café railing, posts and the big letters pass across the whole picture while one runs along. Rays to head, hips and both ankles: if three of four are blocked for 50 ms, the camera goes round or nearer
   (80 to 120 ms there, 350 to 500 back); slim or decorative things (posts, rails, bicycles, trunks, letters) fade to 15 % within 100 ms and come back over 200; people, cars, riders never. 8 % of air over the head, 7 % under the feet; in a jump the camera
   starts to rise 100 ms before and takes 55 to 65 % of the height (now the head leaves the picture).
2. **Turning round**: camera 100 to 150 ms later, at most 160° a second: "much of the turn comes from the camera".
3. **Hands**: base joints 25 to 40°, middle 35 to 55, tips 15 to 25 while running, thumb at the index finger, wrists 12° at most; 2 to 4 cm between knuckles and hips. His hands hang open and spread.
4. **Hair**: 12 to 18 strands of their own; the upper 15 % holds to the head, the middle 50 to 80 ms late, tips 100 to 160; 5 to 10 cm up and down, 4 to 8 to the sides, forward 10 to 15 cm when she stops, at rest after 350 to 500 ms. In the shade it must not turn into one dark mass.
5. **Cloth**: her open shirt's front edges 2 to 5 cm; his hem 2 to 4 cm, folds where the raised thigh meets the shirt (35°, 55°, 75°): today a round thigh pushes through its edge; sunglasses on his shirt swing 12° sideways, 15 to 25° forward, 1 to 2 cm off the chest.
6. **Eyes**: 8 to 15 m ahead while running, on the landing 200 to 300 ms before a jump, to the way out 150 to 250 ms before a turn; whoever or whatever will pass within 1.2 m gets a glance (eyes, 60 to 90 ms later the head, 80 to 120 later the chest). Faces that work: jaw, cheeks and brow while running.
7. **Behind them**: women in long skirts by the sea move like cones; loungers with the same hand behind the head; six bicycles all alike; café guests who never move. (Sails, palms' shade, the letters' white needles, the thatch: done 21:30 to 21:45.)
