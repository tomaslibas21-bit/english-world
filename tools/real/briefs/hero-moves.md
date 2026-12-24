# The main characters' movement: run, sprint, stop, set off, jump, stand

You are a senior gameplay animator and programmer of a big third-person game. The owner, Tomas, wants several chats to work side by side on 24 December 2026, each on a machine of its own, until
Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md` and `tools/real/status/hero.md`
("How the movement works") first; their rules always hold.

What he said about the man and the woman one plays as: "when they're running looks like a penguin running", "they both walk like zombies", "their look and natural movements", "SPACE should have you jump, just
like GTA", "morefeminine for woman more masculine for man". Much of that is better since (24 Dec, noon); the jog is good now. Another helper works on **how they look** (faces, hair, skin, clothes: `hero`'s
shapes and pictures) at the same time: leave that alone, touch only the movement in the files you share, share small steps often.

Below: a film of both from the side (`tools/real/film-people.mjs`), looked at picture by picture by a second reviewer (GPT-6.3 Astra), 13:15. Marks out of 10, him / her: jog 7.1 / 7.3, run 6.4 / 6.5, sprint 5.1 / 4.9,
stop 3.8 / 4.1, stand 5.4 / 5.6, set off 4.0 / 3.8. Bring each to 8 or more. The game must stay as quick to steer as it is: the body answers in the first picture, the learner stops where the game
says (the game's own speed curve is in `Game.ts`; make the braking distance part of the look: contacts, lean and sinking hips tell the weight; if the game itself needs a softer stop from a sprint, 0.3 to
0.4 s, change it only for this look).

## The five that count most, in this order
1. **Sprint: legs that fold.** More steps, shorter ones, knees up, heels to the seat, the front foot drawn back before it lands, no long split.
2. **Stopping in contacts:** two to four shortening steps, hips sink, weight goes over.
3. **Setting off:** hips and arms begin with the first push, not after it.
4. **The upper body tells the speed:** elbows, chest against hips, shoulders, lean.
5. **Feet:** heel rises step by step, toes bend, active landing, locked to the ground.

## Targets
| | jog 4.4 m/s | run 6 m/s | sprint 7.4 m/s |
|---|---|---|---|
| steps a minute, him / her | 180 / 186 | 200 / 208 | 222 / 230 (now about 200) |
| length of a step in the sprint | | | 2.0 m / 1.93 m (now 2.24 / 2.19) |
| foot on the ground | 180 to 200 ms | 140 to 160 | 115 to 135 |
| in the air between | 125 to 155 ms | 130 to 155 | 125 to 155 |
| lean of the whole body (only 2 to 5 degrees of it in the waist) | 6 to 9 degrees | 9 to 13 | 12 to 16 (setting off 15 to 22) |
| knee bent most in the swing | 95 to 110 | 110 to 125 | 125 to 140 |
| thigh forward from upright | 40 to 48 | 50 to 60 | 62 to 75 |
| heel to seat, nearest | 25 to 35 cm | 15 to 25 | 8 to 18 |
| sole before it lands | 5 to 12 toes up | 0 to 7 up | flat to 7 down |
| knee at landing | 15 to 22 | 17 to 24 | 18 to 25 |
| ankle before the hips at landing | 25 to 35 cm | 20 to 32 | 18 to 30 |
| upper arm forward / back | 20 to 30 / 25 to 35 | 30 to 42 / 35 to 45 | 40 to 55 / 45 to 60 |
| elbow (inside) in front / behind | 80 to 95 / 95 to 115 | 70 to 90 / 105 to 125 | 60 to 80 / 115 to 135 |
| hips up and down | 6 to 9 cm | 5 to 8 | 5 to 7 |
| hips turn each side / drop | 5 to 7 / 3 to 5 | 6 to 9 / 2 to 4 | 8 to 11 / 2 to 4 |
| chest turns each side | 6 to 9 | 8 to 12 | 10 to 15 (against the hips 18 to 26 in all) |
| shoulder forward | 1 to 2 cm | 2 to 3 | 3 to 5 |

- **Leg:** the thigh comes forward right after the push; both legs far apart for no longer than 40 to 65 ms; hers keeps the shin folded longer. The foot sweeps back 50 to 80 ms before it lands. Contact in four phases: takes the
  load (20 to 40 ms), shin goes over the foot (ankle 8 to 16 degrees), heel rises over the last 35 to 45 %, off the toes (ankle 20 to 35 down, toes bent 20 to 35). Her sandals bend at the ball of the foot, his shoes press together 3 to 6 mm.
- **Locked feet:** a point on the ground from landing to leaving, heel first, then ball, then toes; less than 1 cm of sliding, 5 mm into the ground. Draw the points in the studio to see it.
- **Height of the hips** isn't a sine: down into the landing, lowest at 40 to 55 % of the contact, faster up in the push, an arc in the air, down again before the next landing.
- **Spine:** 20 % of the turn low, 35 % in the middle, 45 % at the chest, chest 20 to 40 ms after the hips. The head takes back 50 to 70 % of it, looks ahead, comes 20 to 45 ms late; when they brake it goes on 2 to 4 cm.
- **Arms:** the hand in front comes up to the chest in the sprint, the one behind clearly passes the hip; the forearm follows 25 to 50 ms late; shoulders loosen where the arm turns round. Hands: wrist 5 to 12 degrees back, forearm turning 5 to 10, little
  and ring finger more bent than the first, thumb on it, no two hands alike, tension goes within 250 to 500 ms after a stop.

**Stopping from a sprint** (0 to 100 ms: it begins at once, the next step gets shorter; 100 to 280: first planted foot, hips down 8 to 14 cm, knee 35 to 55 degrees, body 3 to 8 degrees back; 280 to 480: a second,
shorter step, body comes upright; 480 to 700: a last catching step; 700 to 950: balance). From a jog one step and a half. Then it does **not** snap into the standing pose: one foot stays 10 to 22 cm before the other, 60 to 70 % of the weight on one leg, the other knee 5
to 12 degrees bent, hips go 2 to 4 cm too far and come back, chest needs 200 to 350 ms more, arms swing out for 150 to 300 ms.
**Setting off:** 0 to 70 ms weight onto the standing foot; 50 to 120 hips down 3 to 6 cm; 80 to 160 arms, opposite each other; 100 to 220 lean 15 to 22 degrees and push; 200 to 350 a first step 25 to 40 % shorter; 350 to 650 into the run. The eyes go first, 50 to 100 ms.
**Standing** after running: breath 0.55 to 0.8 a second, chest 1 to 2 cm, shoulders 0.5 to 1; over 5 to 10 s down to 0.2 to 0.33 a second, 0.4 to 0.9 cm; small shifts of weight, fingers, a look about; him and her never in time with each other.
**Jumping:** a dip of 80 to 120 ms, arms up, knees after them, landing on the balls of the feet, knees and hips take it, arms come down; while running: off one foot, on into the run on the other without a break.
**Her hair:** 5 to 8 parts that move on their own, each with 3 or 4 joints, roots 10 to 25 ms late, middle 60 to 100, tips 100 to 160; 30 to 45 % less up and down, 10 to 25 % different from each other, goes on forward when she brakes, tips need 350 to 650 ms
to come to rest, never through shoulders, neck or back. **Clothes:** his linen hem 1.5 to 3.5 cm, 50 to 100 ms late, front panels open a little when he sets off, sleeves 0.5 to 1.5 cm; hers 1 to 2.5 cm, 40 to 90 ms; denim stiff.
**Him and her:** him relaxed, grounded, strong: arms a little wider, stronger back, heavier first planted foot, settles slower, stands a little wider. Her light, coordinated, quick: arms closer, turn round quicker, gathers in quicker
steps. No swaying hips, no knees inwards, no limp wrists, no puffed-up chest.

## How to work
Films from the side, from behind (as one plays) and from the front with `film-people.mjs`, at 1/4 speed picture by picture; measure from the skeleton itself (print joint angles, contact times, sliding per step) and compare with the table;
then in the game: walk, run, Shift, stop, turn round while running, run up steps, jump over things. Phones get the same movement (it costs no triangles). `tools/real/share.sh "Title" files…` after each part that is clearly better.
Keep `tools/real/status/hero-moves.md`; at the end three sentences in simple English for Tomas (a language teacher).
