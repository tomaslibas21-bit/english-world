# Review 24: her movement once more, after movement 7 (film of 0:17, 25 Dec; 684 pictures, one by one)

Marks: jog from the side 5.5 · run from the side 4 · jog towards the camera 5.5 · run towards the camera 4.5 · **turning round 3** · jump at the low wall 4.5 · hair 4.5 · clothes 3.5 · feet on the ground 3.5 · light on her 5.5.
"The biggest giveaway is how little her body reacts to the forces acting on it." The curves have been filed at all day; these two jobs go another way. They may last until the usage ends (about 3:30): **share only what is clearly better in the film**, each piece
by itself (`jumps.ts`, `stay.ts`, `curves.ts` first). Films: `stepfilm.mjs`; both of them, man and woman. The game answers as quickly as it does now.

## A. Braking, turning round, landing: from recordings (Movement 8; holds `hero-move.ts`)
These three are single events, not a cycle: take them from people instead of from curves. CMU's recordings are free for this (`tools/real/README.md`, BVH files: github.com/una-dinosauria/cmu-mocap; `mocap.py`, `moves.py` bring them onto our skeletons). Look through the
index for run to stop, run and turn (180 degrees), jump forward, jump down; print hips' height, knees and speed over time before you choose. Then: cut from the contact on, fit the way travelled to the game's own braking (root of the game leads, feet are held by the legs'
solver), crossfade over 80 to 120 ms at a foot's contact, mirror it for the other foot.
1. **Stop out of a run** (7.2 to 7.5 s): both feet rearrange themselves under her, the rear sandal slides forward. Two steps in 350 to 450 ms, each foot that stands stays within 1 cm, the other is lifted 6 to 10 cm; hips 6 to 9 cm lower on the first, chest back, then over the feet.
2. **Turning round** (16.8 to 17.3 s, the weakest): the outer foot is set 15 to 22 cm outside the hip, hips 6 to 9 cm lower within 130 to 170 ms, that knee 40 to 50 degrees; no split stride out of it (30 to 40 % shorter), chest 12 to 16 degrees towards the way out, the outer arm opens 25 to 35 degrees.
3. **Jump and landing** (20.8 to 21.4 s): thigh 10 to 15 degrees higher, rear heel 12 to 18 cm higher at the top, the landing leg stretches 100 to 130 ms before it touches; then knee 25 to 30 degrees, 45 to 55 within 130 ms, hips 7 to 10 cm down, chest 10 to 15 degrees forward, up again in 250 ms.

## B. Weight in jog and run; shirt and hair (Movement 9; holds `hero-run.ts`, `hero-wear.ts`, `hero-hair.ts` `swing`/`update`)
1. Landing knee: it arrives nearly straight and springs back at once (1.9 s, 5.7 to 5.9 s): lands at 15 to 22 degrees, gives to 30 to 35 (jog) or 38 to 45 (run) in 70 to 100 ms, hips 3 to 4 cm down with it, then a long push off the toes.
2. From the front (9.4 to 10.3 s, 14.2 to 14.5 s): footprints 6 to 10 cm apart sideways, hips 2 to 3 cm over the leg that carries, the knee that swings forward 3 to 5 cm further in, its ankle within 3 cm of the knee's own line (now the heel hooks inwards behind the thigh).
3. Chest and hips turn against each other (jog 4 to 6 and 3 to 4 degrees, run 8 to 12), hips tilt 2 to 3 degrees, the head bobs a third less than now; elbows 75 to 110 degrees, fingers loosely and unevenly bent.
4. Setting off she looks round 70 degrees in 0.14 s: eyes first (60 ms), head in 220 to 280 ms, shoulders 80 ms after it.
5. Her open shirt moves like painted skin: its hem 2 to 4 cm by itself, 80 to 140 ms late; folds of the shorts at the hip that change with the thigh. In a turn the hair's ends swing 8 to 15 cm out, 120 to 180 ms late.
