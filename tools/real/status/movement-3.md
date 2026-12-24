# Movement 3: start, stop, turn, take off, land (`review-16.md` A), 24 December, evening

- **Moments by the clock** (`hero-move.ts`: `BEATS`, `moment`, `play`): while they set off, brake, turn hard, gather for a jump or land, the height of the hips and the lean of the trunk follow the
  director's table (ms, cm, degrees; one line each at the top of the file). Before and after they go over softly into what the gait does. The feet are planned as before and the legs reach for them.
- **Turning at a run** (`Swing` in `play.ts`): the turning itself gets faster over a sixth of a second (180 degrees: 13 at 80 ms, 45 at 160, 88 at 240, 137 at 320, 163 at 400; before: 108 at 160 ms). It only sets the
  limit of the game's own `Gait` and gives it back when the look is switched off; walking turns as quickly as before. The outer foot comes down soon and 13 cm wider, stands until most of the turn is over (`pivot`); the free foot
  goes round it, never through it; 11 to 13 degrees into the bend.
- **The run** (`hero-run.ts`): 216 (he) and 222 (she) steps a minute at full speed (228, 243), 179 and 185 in the jog; feet land 4 to 6 cm nearer under the body, tracks 2 to 3.5 cm wider, hips 2.2 to 3 cm over the foot that stands,
  the leg folds later and less: an ankle goes at most 18 to 26 cm in 1/30 s (27 to 40).
- `npx tsx tools/real/curves.ts [man|woman|both] [start,jog,stop,turn,quarter,leap,hop]` (new, seconds, no browser): each moment beside the table.

| mean difference from the table: hips, trunk | before (he) | now (he / she) |
|---|---|---|
| start into a jog | 2.4 cm, 6.6° | 1.7, 2.0 / 1.6, 2.2 |
| stop out of a jog | 2.5, 4.1 | 0.8, 0.2 / 0.5, 0.2 |
| stop out of a run | 2.5, 4.7 (leaned back 12°) | 0.3, 0.5 / 0.4, 0.2 (6°) |
| turn round | 5.0, 8.4 | 3.8, 3.6 / 2.7, 3.6 |
| landing, running | 4.4, 4.6 | 1.6, 1.7 / 1.9, 1.5 |
| landing on the spot | 3.2, 6.5 | 1.0, 1.6 / 1.2, 1.6 |

Checked: `studio.mjs` check of all movements (soles at most 0.8 cm in the ground, sliding at most 1.8 in his sharp turn while walking, as before), `walls.ts`, types, the game's movement tests.

Open: a jump out of a run goes higher (62 cm) than the table's half metre, that is the game's; the camera's turning was left as it is (92 degrees a second at most); eyes that go to the way first: movement 4.
