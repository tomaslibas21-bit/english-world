# Movement 8: braking, turning round, landing from recorded people (`review-24.md` A), 25 December, night

How it works: `tools/real/takes.py` cuts a piece out of a CMU recording (turns of the bones in the world, lengths as a share of the leg, 30 pictures a second, about 4 KB a piece) into `src/game/real/hero-takes.ts`; `hero-take.ts` reads and mirrors it;
`hero-move.ts` plays it (`tk`, `recordedStop`, `playTake`, `showTake`, `stepTake`, `ease`): the game's root leads as before. How the hips, the back and the arms go is the recording's; when and where a foot comes down is planned from the game's own way as the move begins, and the recording's clock is led through those moments. A foot that comes down stays, the legs' solver does the rest.

| piece | from | what |
|---|---|---|
| `stopA` | subject 127, take 17, 0.23 to 1.17 s | out of a run: left foot ahead, a longer step of the right one, the left beside it; hips deep, back upright |
| `round` | 143, take 42, 1.90 to 3.04 s | turning right round out of a run: he brakes with two quick steps, both feet turn, a small step of the inner foot, off it the new way (the only 180 degree turn at a run in the whole database) |
| `leap` | 127, take 26, 0.50 to 1.64 s | off the right foot, the left knee high, both legs folded, both reach for the ground, knees and hips give |

They stand calm where a recorded person of the same day stands calm (143: 143_42 at 4.1 to 4.4 s); from that the back's lean and flat feet are measured.

**1. Stopping: done** (shared 25 Dec, 1:19; done again at 2:10 after the film from the running game: the recording's steps, hurried to the game's short way, had put both feet down within 30 to 130 ms, a foot at 13 m/s against the hips).
Now every step is planned when the key is let go (`recordedStop`, `falls`): the foot on its way lands when the run has it, the next ones 190 to 235 ms after each other, 25 to 35 cm before the hips, until one stands 14 to 17 cm before the other where the game brings them to rest (two or three landings, 370 to 570 ms in all).
The recording's clock goes through these landings (`clock`), so hips, back, arms and how a foot is lifted and set down are recorded; where a foot goes is its own smooth way from how fast it went (`stepStop`, `letGo`). Fastest foot 7.3 m/s against the hips (before tonight 14.9), an ankle at most 13 cm in 1/60 s (before 26; a steady run has 13), feet that stand slip 0.0 cm, hips 8 to 11 cm down out of a run, 5 to 9 out of a jog, back 7 to 10 and 4 to 6.5 degrees behind upright, soles lifted 6 cm.
The arms go against the legs (`AGAINST`), one comes down later than the other. Joins (`ease`, `blend`): hips and legs in about 150 ms, back, head and arms in about 220, and the hips go on as fast as they went. Three more recorded stops (143_02, 143_42, 16_08) were tried and left out: their quick double steps do not fit the game's way.

**2. Turning round (more than 112 degrees, faster than 2.4 m/s): done** (shared 25 Dec, 1:36; done again at 2:27 after the film from the game: head, chest and hips had turned together over feet that swivelled under her). `recordedRound`, `stepRound`: the game's own steering is run ahead for a second (`Gait` with `Swing`'s limit), so the way there is known at the first picture and the steps are planned like those of a stop:
the outer foot lands 23 to 36 cm past the hips (`PLANT`) 110 to 160 ms after the key (if the inner foot is due first, that one brakes and the outer one follows 130 ms later), carries the turn on its ball and pushes off over its toes for 135 to 230 ms; the inner one lands on the new way 330 to 480 ms after the key, and the run goes on in the same foot.
The recording's clock goes by the way they face (`clock`), its hips 60 ms behind the game's turn (`LATE`), chest and head at later pictures of it (`SOONER`): half way round the head is there at 185 ms, the chest at 250, the hips at 285 (out of a jog 165, 215, 250). Hips 7 to 9 cm down, lean 15 to 19 degrees into the way out, up again with the push. An ankle goes at most 16 cm in 1/60 s (before: 29; steady run: 13), feet that stand slip at most 1.2 cm.
If it does not fit (or they are too slow), the older `goRound` takes over.

**3. The leap out of a run and its landing: done** (shared 25 Dec, 1:41). `recordedLeap`, `playLeap`, `leapLeg`: from the moment they leave the ground until they are down the recording has the whole body, as far on as their flight is (`share`). Once down the run has the legs again at once (at 6 to 7 m/s a foot stands for a tenth of a second,
the recorded man, who was slower, stood four times as long), and the recording keeps the hips, the back and the arms for a third of a second. Front thigh level at the top, the rear leg stretched at the push, then folded under the seat; hips 14 cm under standing 100 ms after the touch, up again at 340 ms, back 21 degrees forward.
Done again at 2:15 after the film from the game: before it the hips go down once (4 to 5 cm in 35 to 85 ms, lowest while a foot still carries them, then one arc: `now.to` where the crouch begins); in the air the leg that pushed stays further back than the recorded one (`APART`): knees 14 to 31 cm apart until the front leg reaches for the ground, before 0 to 5;
the first step after it comes 18 percent sooner and catches them (`CATCH`), hips 10 to 13 cm down 70 ms after the touch, up again 270 ms later. At 2:46: the foot that lands had been told to let go again after 17 to 25 ms (a mark left from the take-off, and the last centimetre of the way down counted as a new crouch when many pictures a second are drawn): now it stands 125 to 183 ms, as long as its leg reaches, and leaves smoothly; the arms stay closer (her 80, him 60 percent of the run's). At 2:55: the hips leave the ground at one speed (their own push stops as the game lifts them: `shown.v`, before there was a kick of 3.4 m/s in one picture) and no longer jump 2 to 6 cm when the recording ends (`left.t = 9`); no deeper before it than there is time for. Still drawn: the crouch itself, the hop on the spot.

**4. Setting off** (2:15): the foot that stands behind goes first and goes ahead at once (before, the front one was pulled back 5 to 12 cm), 18 to 22 degrees forward, then 8 to 12, the arms against the legs.

**5. Joins** (3:01): when the key is let go or turned while a leg is just stretched, that foot leaves the ground at once and its heel stays up (`heel`, `part`), instead of pulling the hips down 4 to 5 cm for a picture: the hips' speed changes by at most 0.7 m/s from one picture to the next in a stop (before tonight 1.5), 1.7 in a turn (2.3). The head turns over a longer time than recorded, because the game turns twice as fast.
Feet that brake or turn come down before or past a kerb's edge, not on it (`even`). Standing, a little of the weight (1 to 3 cm) goes over and back every 2 to 4 seconds (`sway1`).

New checks: `stops.ts` (when and where each foot lands in a stop, how fast it goes), `rounds.ts` (the same for a turn; `rounds.ts woman sprint 1.4` prints one of them every 1/30 s; DIR=1,0 for a quarter turn), `joins.ts` (jumps of hips, hands, head where pieces join; all at twelve moments of the stride), `jumps.ts` now with quarter turns.

Measured by twelve moments of the stride, both characters, out of a run and a jog, at 30, 60 and 120 pictures a second, on the real bodies (`studio.mjs` check: soles at most 0.5 cm in the ground, 0.2 floating in the turn), over a kerb of 15 cm. Looked at: side, behind, front.

**6. Landing on something higher** (3:20, after the second film: the sandal went under the wall's edge, both feet were in the air again at once): how long they still fly is now worked out from the ground on their way (`fall`: the wall's top ahead, not the street below them), and the recording's picture goes on evenly so that it is over just as they come down.
On a wall of 0.45 m, at 60 places and moments each: the foot that lands stands 100 to 167 ms (before 17 to 183), no sole inside the wall, hips 7 to 11 cm down (less after a small fall: `deep`), an ankle goes 13 to 16 cm in 1/60 s in the mean (before 26 to 30). Check: `wall.ts` (`wall`, `kerb`, `down`).

**7. Brushing past something while the key is held** (3:27): it was not the kerb. Run through the real town without a browser (`runs.ts`, 200 runs straight on), she slows down now and then because the game holds her before a wall, a chair, a post (`feet.stopped`), and for that moment the figure was told to brake to a stand (12 of 69 times she began a stop and set off again).
Now the figure is told so only when it has been held for 0.16 s and is slow already (`Pace.now` in play.ts), and the run's posture fades over 0.2 s instead of at once: 0 of 104. A kerb of 0.14 m alone never began a stop (`wall.ts kerb`, 240 runs). No sole goes more than 0.2 cm into the kerb on the way up; on the way down see `wall.ts down`.

**8. Standing** (3:30): with one foot on a kerb they set that foot down again every quarter of a second, for ever (older than tonight): the hips stood between the two heights and the lower foot "could not be reached". Now the hips come down until it stands, and it stays: 0 steps in 288 stops beside a kerb, looked at for five seconds each (before this step 1254), a foot moves at most 1.3 cm. The chest breathes 1.7 times as deep (after a run it did already so, up to 2.5 degrees). Check: `stands.ts`.

**9. Setting off, again** (3:35): both arms are in their rhythm from the first tenth of a second: the one against the leg that goes first is forward at 100 ms, the other one swings back at once (`first`; before it hung before the body for 200 ms); the first foot is lifted half as fast. Hips 5 cm down at 170 ms, 18 to 22 degrees forward.

**10. The arms at the end of a stop** (3:37): they come down with the last step, not after it: both hang 500 to 600 ms after the key is let go, one about 100 ms after the other.

**11. How braking begins** (3:57, after the third film): a foot that was about to land as the key was let go was lifted 6 cm once more and dropped within one picture (its clearance was counted as in the middle of a whole step). Now it just goes on down, and lands nearer when there is little time (20 to 34 cm before the hips): a knee turns at most 23 degrees from one picture (1/60 s) to the next, before 40; the back leans 4 to 7 degrees back instead of 6 to 10. Check: `begins.ts`.

**12. How a leap lands, again** (4:03): the leg that lands reaches 18 to 21 cm ahead of the hips (`TOUCH`; before 5) with its knee bent by 17 degrees (`SOFT`; before straight), and the hips go on down as fast as they fell (`comeDown`, `playLeap`): on the wall the knee goes 17, 35, 42, 41 degrees in the first pictures (1/60 s), on flat ground 17, 36, 50, 53. The chest stays 13 to 17 degrees forward (`FORE`; before 6 to 9). The foot stands 133 to 142 ms at a run, 183 to 200 at a jog; the way back into the run takes 0.48 s instead of 0.40.

**Open**
- Steps 6 to 10 have not been seen in the running game; steps 1 to 5 were (film `movement-2.mp4`, 3:04).
- Quarter turns (less than 112 degrees) are still the older way: a lean and quick steps. The planned steps work there, too (`ROUND` = 1.3), a clear cut off the outer foot, but an ankle then goes up to 27 cm in 1/60 s at a run; not taken.
- In a turn with three steps her shins pass each other with about 5 cm between their middles.
- The crouch before a leap, the hop on the spot and walking to a stand are still drawn curves. At a full run a foot can't stand longer than 125 ms after a leap: the game goes on at 7.4 m/s.
- One stop only is recorded (`stopA`), so stops differ by the moment of the stride, not by the person recorded; him and her by step time, depth, width (`STEPS`, `STOP.deep`, `WIDE`, `STAG`).
- The run from behind was measured, not changed: feet 11 to 13 cm apart (her), 13 to 15 (him), hips 6 to 9.5 and chest 9 to 14 degrees against each other.
