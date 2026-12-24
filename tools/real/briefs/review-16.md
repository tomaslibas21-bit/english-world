# Review 16: both main characters, twelve takes, picture by picture (24 Dec, 20:45)

After movement 1 and 2. An animation director went through 1212 pictures (30 a second): her 3.8, him 3.5 out of 10, **measured against the best open-world games of 2026**, not against us two hours ago (then 5.0 with a milder measure). Side jog 4/4, side run 4/4, front jog 5/4, front run 4/4, turns 3/3, wall and jump 3/2.
"The biggest underlying problem is weight transfer: they move quickly without convincingly carrying their body mass through acceleration, braking and changes of direction."
What is good by now (look yourself: `steps.mjs`, `gait.ts`): the stride in the middle of a run or a jog, the lean, nobody goes through walls. What is weak: everything that is not steady: starting, stopping, turning, landing; and from the chest upwards.

The owner is Tomas, a language teacher: "natural movements", "no penguin run", "GTA 6 style". Rules: `../WORKING.md`, `../README.md`; what exists: `status/movement-1.md`, `walk.md`, `hero-moves.md`. Two jobs, side by side: A works on hips, legs and the path (`play.ts`, `gait`, `hero-move.ts`, `feet.ts`), B on everything from the ribs up, hair and cloth. Whoever changes a shared file says so in NEWS.

## A. Movement 3: start, stop, turn, take off, land

Times in ms; hips = height against standing, in cm; trunk = degrees forward (minus: back). Between the keys softly.

- **Start into a jog**: 0: 0/0° · 65: −2/5° weight goes over · 130: −5/12° loads · 200: −4/17° pushes · 280: −1/14° first flight · 350: −3/11° first contact · 420: −6/10° gives · 520: −2/9° · 650: −3/8° the steady jog. Eyes go to the way first, the pelvis 3 cm over the foot that stands, the free knee 65 ms later, heel down 65 ms longer.
- **Stop out of a run, in two steps**: 0: −3/14° · 70: −5/8° · 140: −6/5° first braking foot · 210: −10/1° · 300: −7/−3° second foot · 375: −11/−6° hardest · 460: −5/−3° · 560: −1/1° · 650: 0/0°. Now they sit down on a chair that isn't there: lean back 7° at most, last step but one 12 to 16 % shorter, the two feet 120 to 160 ms and 10 to 14 cm apart, knees 10 to 14° softer, arms fade over 220 ms, not at once. Out of a jog the same, smaller.
- **Turn round while running (180°)**: 0: −3/14°/turned 0° · 80: −6/9°/10° · 160: −10/5°/35° the outer foot plants, 12 to 16 cm wider · 240: −14/8°/75° deepest · 320: −12/12°/120° · 400: −8/17°/155° pushes out · 500: −3/15°/180° · 650: −4/12°. 10 to 14° into the bend; the planted heel lets go before the foot has turned 12°; shoulders lead the hips by 80 to 110 ms; ankles never cross. A quarter turn: 6 to 9° in, hips 4 to 6 cm in 80 ms before the push, 8 to 12 cm between the tracks. The camera comes 100 to 130 ms later, at most 200 to 230° a second.
- **Take-off**: 0: −3/12° · 65: −6/15° · 130: −12/19° · 180: −8/15° · 230: −2/10° · 270: +4/7° toe leaves · 370: +23/8° · 520: +34/10° highest.
- **Landing (0.5 m)**: −150: +36/8° · −80: +20/10° leg reaches · 0: −2/12° · 45: −11/18° · 100: −19/24° deepest · 160: −16/20° · 240: −9/14° · 340: −4/9° running on · 450: 0/0° if they stop. Knee 70 to 85° at the deepest. **Now his ankle goes up 34 pixels in one picture (33 ms) and the knee from 150 to 95°**: over 100 to 135 ms instead, and the loaded shoe stays within 1 cm.
- **The steady run**: her cadence is about 240 steps a minute: 210 to 224 (jog 174 to 184), with 5 to 7° more reach behind. Just before a foot lands it dips, rises again and lands: one even curve; toe of the free foot 3 to 4 cm higher, contact 6 to 9 cm nearer under the body, 15 to 22° in the knee when it lands, 32 to 38° within 65 to 90 ms. From the front: tracks 3 to 4 cm wider, pelvis 2 to 3 cm over the foot that stands, the loaded knee doesn't fall inwards.

Measure before and after: hips' curve, slip of a planted shoe, largest way of an ankle in one picture, cadence.

## B. Movement 4: arms, hands, eyes, hair and cloth

- **Arms**: hands rise too high in front: his forward hand 9 to 12 cm lower (it goes to his mouth), hers 4 to 6; elbows 3 to 4 cm nearer; ribs turn 5 to 7° against the pelvis; elbow opens and closes by 15 to 20° in each swing; shoulders 4 to 6° lower; the wrist follows the elbow by 35 to 50 ms.
- **Hands**: middle and ring finger curl 18 to 30°, thumb loose; wrists 8 to 12° straighter; no two peaks alike (3 cm of difference).
- **Eyes and head**: when they set off or run the eyes go to the way within 70 ms and the head follows in 140 to 180 ms (now they run several strides looking sideways); a glance aside: 12 to 16°, 180 to 250 ms. Breathing: jaw 2 to 3° open, chest.
- **Hair**: moves as one piece: 3 to 5 parts with 60 to 120 ms of delay and 2 to 4 cm of way of their own; settles in 180 to 240 ms; doesn't whip in a turn.
- **Cloth**: hem 1 to 2 cm, 55 to 85 ms late; his shirt covers the belt by 2 to 3 cm in every pose; sunglasses on his shirt swing 5 to 8° with 60 to 90 ms of delay.
- **Shade under a loaded sole**: 2 to 4 cm wide, there the moment it takes the weight.

## Also seen in these films (for whoever works there)

- **Sea**: level pale stripes, evenly spaced; **sailing boats**: eight to ten of the same, in a row, all turned the same way: three or four, of different size, heading and distance.
- Leaves' edges and paving sparkle a little while the camera moves.
- The visitor centre's roof: the underside of its gable is pure black.
- Surfing (much better, the wave is beautiful): the board's wake is a white strip with two straight, parallel edges, like tape on the wave.
- Gym: both still jump in the same beat. Karaoke: the two at the table sit in front of the singer and don't look up.
