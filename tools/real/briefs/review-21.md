# Review 21: driving and movement after this evening's work (24 Dec, 23:20)

The same art director, the same hard measure (the best open-world games of 2026), the same drives and takes as in `review-18.md` and `review-19.md`, state of 23:05.
Driving: getting in 3 (was 2.5) · weight 3.5 (2.5) · camera 2.5 (3) · paint 5.5 · driver 3.5 (3) · tyres on the road 4.5 · smoke and lamps 4 (3) · street 5 · taxi's shots 2.5 · taxi's faces 3.5.
Her movement: side jog 4.5 (3.5) · side run 5 (4.5) · front jog 5.5 (5) · front run 4.5 (4) · turning 3.5 (3) · wall and jump 2.5 · hair and clothes 3.5 · light on her 5.5.
**Time: everything shared by 1:45 tonight** (top of `JOBS.md`). Take the faults from the top, share after each one, stop where you are at 1:30. Rules: `../WORKING.md`.

## A. Driving 4 (`drive/chase.ts`, `drive/hop.ts` or `cars/hop.ts`, `drive/`): look in NEWS who holds which file; the chat of Driving 2 has them first

Film again: `WHO=woman CAR=park DO="n4 e30 w110 wa28 w70 wd28 w50" RANGES=4-320 UI=0 node tools/real/drive.mjs OUT`; from in front `BY="6.5,2.2,1.6,38"`; taxi `CAR=taxi DO="n4 t260"`.

1. **Camera through the palm** (player, 9.0 to 9.9 s): it jumps in one picture, the trunk is hollow, somebody who walks there vanishes and comes back half see-through. A ball of 20 cm round the camera, look 300 ms ahead for what is in the way, go round or nearer
   beforehand, back to the old distance over 450 ms. What stands between fades evenly as a whole, never half.
2. **She jumps a metre and turns 90° in one picture** as she gets in (0.50 to 0.53 s): two steps with planted feet over 500 ms, then the turn over 250.
3. **Outer leg through the door** (0.77 to 1.53 s), hips hang still, then drop straight down: both hands on the sill, 25° forward, 5 cm over the sill, leg over in 350 ms, down in 220.
4. **A bicycle rack goes through bumper and headlamp** (from in front, 5.3 to 5.9 s) and does not move: the car stops at it, or the bicycle falls by 35° within 180 ms.
5. **The camera from in front goes into a house** (5.9 to 6.5 s; also in the game when one turns before a wall): 35° towards the street 400 ms before.
6. **Kerb** (6.5 to 6.9 s): rear tyres hang above the paving, then the body drops: each wheel stays on what is under it, 7 cm of spring, calm after 300 ms.
7. **It turns nearly on the spot** (7.4 to 8.9 s), its rear slides sideways: draw it so that the rear axle runs behind the front one (radius about 4 m); the rules of where the car is stay.
8. **Taxi**: the picture jumps wider at the start and he slides into the empty seat from the side (0.1 to 1.2 s): both sit there in the first picture. Five seconds of blurred street with a tiny face in the mirror (3.5 to 8.5 s): his face there at least
   12 % of the width, or back to the two after 1.5 s.

## B. Movement 7 (`hero-move.ts`, `hero-run.ts`, `feet.ts`, `view.ts`, `hero-hair.ts` movement only)

Film again: `node tools/real/stepfilm.mjs OUT mv.json --woman --size=720x540 --fps=30` (the takes: `review-19.md`); seconds below count from the start of each take.

1. **Stop out of a run** (side run, 2.97 to 3.23 s): the rear sandal twists for one picture so that its whole black sole shows; the braking foot touches, lifts again, both float, then the standing foot slides forward. Ankle rolls 10° at most, toes in line with the shin,
   over 133 ms; the first touch holds 167 ms; no moment with both feet in the air; the feet 12 cm apart.
2. **Turning round** (turn, 1.5 to 1.9 s): feet come together and swivel under her, knees fall inwards. Outer foot 30 to 40 cm to the side, hips 15 cm lower, two clear steps within 450 ms.
3. **Jog, side** (1.2 to 1.4 and 1.83 to 2.03 s): the swinging sandal nearly touches the ground, rises again, then lands: 8 to 12 cm clear in mid swing, one single way down.
4. **Jump onto the wall** (1.5 to 1.77 s): a frozen running pose. Front knee 25° higher, rear heel 18 cm tucked up, arms up by 30°; on landing (1.77 to 1.97 s) knee 40 to 50°, hips down 10 to 14 cm over 133 ms, then on.
5. **Run, side**: strides too long, she bounds: reach 15 to 20 cm shorter, 8 % more steps, knee 15 to 20° bent as the foot lands.
6. **From in front**: arms pump alike and stiff, fingers now and then spread like claws: shoulders turn 10 to 15° against each other, fingers bent 30 to 45°, wrists 50 ms late.
7. **Hair one solid mass, shirt stiff** (most of all while turning): tips 100 to 180 ms late, 6 to 10 cm to the side; the shirt's hem 2 to 4 cm of its own.
8. **Things before the camera along the promenade**: a bench, somebody who sits, the big letters cover her wholly: camera 60 to 80 cm higher there, or they fade to 10 % within 67 ms.

### Tables from the same art director (23:32), for points 1, 2 and 4

ms · what the foot does (cm before or behind the hips) · hips against standing (cm) · knee of the standing leg bent · chest forward

- **Stop out of a run**: 0 left touches 25 ahead · −4 · 20° · 10° | 100 left takes the weight · −10 · 38° · 3° | 200 right plants 43 ahead · −12 · 28° · −7° | 300 right brakes · −16 · 48° · −9° | 433 left settles 12 behind · −9 · 30° · −3° | 600 both planted · −3 · 14° · 2° | 767 stands · 0 · 5° · 0°
- **Turning round to the left**: 0 left brakes 30 ahead · −6 · 25° · 8° | 133 right plants 32 to the outside · −13 · 42° · 0° | 233 right loaded, hips turned by 45° · −18 · 55° · 9° | 333 left plants, turned by 120° · −15 · 43° · 13° | 433 right lets go, hips at 180° · −9 · 32° · 18° | 567 right lands 22 ahead · −5 · 23° · 14°
- **Jump onto a wall of 45 cm** (hips against the ground they came from): 0 right, last step · −6 · 26° · 12° | 133 left plants beside the wall · −14 · 48° · 22° | 233 left toe leaves · +5 · 8° · 15° | 400 right knee drives up · +43 · 85° · 12° | 533 highest, both feet clear · +51 · 75° · 10° | 683 right lands on the wall's middle · +40 · 28° · 14° | 800 takes the weight · +30 · 55° · 23° | 933 pushes off · +43 · 16° · 15°
