no new light

## Museum and gym on mh/live

Base `818e6b94`. I used the 50-minute order and the actual English game's
47-second program in place of the older durations in the notes. I count two
workouts as two ten-call rounds per viewport, including the round after Again.

- The museum's chairs are 0.56 m apart. Gael was seated at z = −3, the learner's
  place. Moved only his guest mark to −2.44 opposite Pili at −3.56. The rail,
  cushions and lighting are unchanged.
- In progress — check the curtain and projector, all three film interactions,
  Jordan's demonstrations and return to walking in both shapes.

## Hall

The 81-second curtain and card timings outlived their film. The hall now follows
`BEATS.title` and `FILM_SECONDS`, with the last curtain after the share, house
lights back before exit and an open curtain throughout the still storyboard.
The old overlay selectors had no effect on the live title or fade. Those now
show only between the folds. Preserve the audience depth under the hem (visible
in the old opening shot). Sample the film on its clock and on stills, with a
larger phone sample so the film's 29-pixel minimum sandwich cannot fill it.
Gael uses the cushion height and low armrests explicitly because the old
seat measurement is keyed to the now-empty chair.

## Gym loading and handover

- Enabled the room's existing soft camera and player return, cleared held stances
  and gestures on leaving, and released the two private shadow materials per
  athlete on disposal. A first picture that arrives on a picked beat now plays it.
- `Inside.fetch` starts a 30 s wall clock on the **offer**, including the dynamic
  import, creation and `ready`. The current gym plan has one talker. `Talkers.make`
  waits for the first talker, and `Inside.play` also gates entry on the cast in
  `own`. Removed another 40 × 150 ms poll for Jordan from this scene (timers can
  be far apart under software rendering). The shared watchdog is unchanged.
- `check_folk.ts museum --who=pili,gael --moments=24` measured at most 0.5 mm
  (no issues over 3 mm). First type check clean. A separate quick-answer
  simulation with the two learner rigs exposed dropped exercises in the old queue.

## Motion

- Played the real ten choices with the real learner rigs, taking the earliest
  allowed answer. The previous 1.45–2.25 s takes plus entrance and recovery
  dropped running and push-ups. Both rigs now perform all ten in order. Only
  the animation clock changes. The live round, feedback and input stay intact.
- Plant the hands before the weight comes down and keep them flat through
  push-off. At 120 Hz the measured palm points bottom out 4 mm over the mat
  for both learner rigs, with the supporting feet at mat level.
- Played the full film from the seats with the woman at 428 × 926. Tapped
  Play Along and all three projected targets, photographed every five seconds,
  plus the curtains, calls and exit. Returned to (4.23, 0, −3) in the museum.

## Opening shots and first workout

- First pass showed people appearing a seat at a time after the lights went
  down. Begin loading the audience on the museum's hall offer and initialise
  their poses together on their first frame.
- The gym warning reproduced here with a cold scene on the museum to gym
  switch under Chromium software rendering. Jordan was already in the room.
  The scene offer expired **before pressing Train**. The room, learner,
  prompt and action button remained on screen. Leaving the room clears the
  failed flag. Exercised that path and the second load succeeded.
- First phone workout from the mat, 10/10 first time, all eight exercises
  visible, followed by Again and a repeated squat. Type check passed and
  the 12 real test files passed (44 tests). Build and final checks in progress.

## Return and stance

- Phone second workout completed 10/10 with nine right first time, one
  deliberate wrong answer (toes instead of run) and a queued repeat. Jordan
  ran while the learner bent down. The exit restored (−6.4, 0, 2.4).
- The room reused the gym's 0.709 zoom even after the 0.7 s transition.
  Expressed the same projection as FOV with unit zoom. Verified with Three
  projection matrices and view offsets at 428 × 926, 1024 × 600 and 1280 × 720
  (maximum component error below 5e−16). Use the existing fade alone when
  coming from behind the mat, avoiding a camera path through the learner.
- The first widescreen ready picture showed the new mark taking the hips
  before the walking pose released the feet. Use the complete ready stance
  from the first frame after the fade.
- The 1280 × 720 hall sample showed the audience already seated, lit, with
  the curtains closed. Production build passed. Full-detail desktop startup
  was too slow on this CPU. I am using the lighter tier at computer dimensions
  with the game's own man rig, as in the visual tools' light option.
