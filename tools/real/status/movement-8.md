# Movement 8: braking, turning round, landing from recorded people (`review-24.md` A), 25 December, night

How it works: `tools/real/takes.py` cuts a piece out of a CMU recording (turns of the bones in the world, lengths as a share of the leg, 30 pictures a second, about 4 KB a piece) into `src/game/real/hero-takes.ts`; `hero-take.ts` reads and mirrors it;
`hero-move.ts` plays it (`tk`, `recordedStop`, `playTake`, `showTake`, `stepTake`, `ease`): the game's root leads as before. When the key is let go the piece and the picture of it are taken whose feet are where theirs are and go the way theirs go (four pieces, each also mirrored).
The piece's own clock runs as its way shrinks like the game's (`whenLeft`), its whole way is stretched or shortened to theirs (`g`), no foot is asked to go faster than 10 m/s against the hips. A foot that comes down stays, the legs' solver does the rest.

| piece | from | what |
|---|---|---|
| `stopA` | subject 127, take 17, 0.23 to 1.17 s | out of a run: left foot ahead, a longer step of the right one, the left beside it; hips deep, back upright |
| `stopB` | 143, take 02, 0.36 to 1.02 s | right, then both close together |
| `stopC` | 143, take 42, 3.33 to 4.02 s | out of a jog: left, right, the left one beside it |
| `stopD` | 16, take 08, 0.50 to 1.36 s | one long step onto the heel, the other foot beside it |

They stand calm where a recorded person of the same day stands calm (143: 143_42 at 4.1 to 4.4 s); from that the back's lean and flat feet are measured.

**1. Stopping: done** (shared 25 Dec, 1:22). Hips 4 to 11 cm down (her, him) at 80 to 170 ms, back 5 degrees behind upright, two steps, then the second foot beside the first; a standing foot slides at most 1.7 cm (its heel lifting), as the run itself does; an ankle goes at most 27 cm (once 30) against the hips in 1/60 s.
