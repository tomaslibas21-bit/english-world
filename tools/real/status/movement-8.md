# Movement 8: braking, turning round, landing from recorded people (`review-24.md` A), 25 December, night

How it works: `tools/real/takes.py` cuts a piece out of a CMU recording (turns of the bones in the world, lengths as a share of the leg, 30 pictures a second, about 4 KB a piece) into `src/game/real/hero-takes.ts`; `hero-take.ts` reads and mirrors it;
`hero-move.ts` plays it (`tk`, `recordedStop`, `playTake`, `showTake`, `stepTake`, `ease`): the game's root leads as before. For the turn the piece and its picture are taken whose feet are where theirs are; its clock runs as its way shrinks like the game's (`whenLeft`), its whole way is stretched or shortened to theirs (`g`), no foot is asked to go faster than 10 m/s against the hips. A foot that comes down stays, the legs' solver does the rest.

| piece | from | what |
|---|---|---|
| `stopA` | subject 127, take 17, 0.23 to 1.17 s | out of a run: left foot ahead, a longer step of the right one, the left beside it; hips deep, back upright |
| `round` | 143, take 42, 1.90 to 3.04 s | turning right round out of a run: he brakes with two quick steps, both feet turn, a small step of the inner foot, off it the new way (the only 180 degree turn at a run in the whole database) |
| `leap` | 127, take 26, 0.50 to 1.64 s | off the right foot, the left knee high, both legs folded, both reach for the ground, knees and hips give |

They stand calm where a recorded person of the same day stands calm (143: 143_42 at 4.1 to 4.4 s); from that the back's lean and flat feet are measured.

**1. Stopping: done** (shared 25 Dec, 1:19; done again at 2:10 after the film from the running game: the recording's steps, hurried to the game's short way, had put both feet down within 30 to 130 ms, a foot at 13 m/s against the hips).
Now every step is planned when the key is let go (`recordedStop`, `falls`): the foot on its way lands when the run has it, the next ones 190 to 235 ms after each other, 25 to 35 cm before the hips, until one stands 14 to 17 cm before the other where the game brings them to rest (two or three landings, 370 to 570 ms in all).
The recording's clock goes through these landings (`clock`), so hips, back, arms and how a foot is lifted and set down are recorded; where a foot goes is its own smooth way from how fast it went (`stepStop`, `letGo`). Fastest foot 7.4 m/s against the hips (steady run: the same), an ankle at most 13 cm in 1/60 s (before: 25), hips 8 to 11 cm down, back 7 to 10 degrees behind upright, soles lifted 6 cm.
The arms go against the legs (`AGAINST`), one comes down later than the other. Joins (`ease`, `blend`): hips and legs in about 150 ms, back, head and arms in about 220, and the hips go on as fast as they went. Three more recorded stops (143_02, 143_42, 16_08) were tried and left out: their quick double steps do not fit the game's way.

**2. Turning right round (more than 129 degrees, faster than 2.4 m/s): done** (shared 25 Dec, 1:36). `recordedRound`, `roundClock`: the game's own steering is run ahead for a second (`Gait` with `Swing`'s limit), so how far on they will come and when is known at the first picture; before the turning point the clock goes by
the way still ahead, after it by the way back (there it runs nearly at life's speed). The way they face is the recording's (it is up to 40 degrees ahead of the root's for a moment and meets it at the end), a smaller or larger turn than 180 is spread over it (`turnMore`). The foot on its way keeps as far from the
standing one as recorded (`led`), and goes round it. After the first step on the new way the run goes on in the same foot. If it does not fit (or they are too slow), the older `goRound` takes over.
Hips 10 to 11 cm down, chest leads the hips by 10 degrees and leans 25 degrees into the way out, on the new way 470 ms after the key; an ankle goes at most 29 cm in 1/60 s (before: 24, but with feet that swivelled together under her), soles at most 1.2 cm in the ground, sliding at most 1.5 cm.

**3. The leap out of a run and its landing: done** (shared 25 Dec, 1:41). `recordedLeap`, `playLeap`, `leapLeg`: from the moment they leave the ground until they are down the recording has the whole body, as far on as their flight is (`share`). Once down the run has the legs again at once (at 6 to 7 m/s a foot stands for a tenth of a second,
the recorded man, who was slower, stood four times as long), and the recording keeps the hips, the back and the arms for a third of a second. Front thigh level at the top, the rear leg stretched at the push, then folded under the seat; hips 14 cm under standing 100 ms after the touch, up again at 340 ms, back 21 degrees forward.
Done again at 2:15 after the film from the game: before it the hips go down once (4 to 5 cm in 35 to 85 ms, lowest while a foot still carries them, then one arc: `now.to` where the crouch begins); in the air the leg that pushed stays further back than the recorded one (`APART`): knees 14 to 31 cm apart until the front leg reaches for the ground, before 0 to 5;
the first step after it comes 18 percent sooner and catches them (`CATCH`), hips 10 to 13 cm down 70 ms after the touch, up again 270 ms later. Still drawn: the crouch itself, the hop on the spot.

**4. Setting off** (2:15): the foot that stands behind goes first and goes ahead at once (before, the front one was pulled back 5 to 12 cm), 18 to 22 degrees forward, then 8 to 12, the arms against the legs.
