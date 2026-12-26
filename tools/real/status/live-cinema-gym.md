no new light

# Museum cinema and Harbor Fitness

I used `mh/live` at `818e6b94` as the base and the 50-minute order. I read
“twice” as two ten-call rounds per screen shape, including Again. The live
program, calls, scoring, feedback windows, controls, dialogue, voices and
baked geometry are unchanged.

## Museum

- Left the centre seat at (3.25, −3) clear. Gael had the learner's mark.
  He now sits on the other red cushion at z = −2.44, opposite Pili at −3.56.
  The old seat measurement was keyed to the centre. Set Gael's cushion
  height and low armrest pose on his new mark. The museum guest check
  (`check_folk.ts museum --who=pili,gael --moments=24`) found at most
  0.5 mm of error.
- The old hall ran on an 81-second schedule. Its curtains and lights now
  follow the actual 47-second show and title. The closing curtain comes
  after the last handoff. The reduced-motion storyboard starts open.
  Mask the live title and fade between the folds and preserve the depth
  of the audience in front. Start seating them while still in the museum.
- Sample left, middle and right on the film clock. The mobile film keeps
  the sandwich at least 29 pixels wide, which could fill the old 16-pixel
  sample. The larger phone sample gives the hall the colours of the shot.
  The full picture still renders directly in the game's target rectangle.
- Played the entire film from the seats in both shapes. The widescreen shot
  shows Pili and Gael on the outer cushions and the middle seat clear. The live
  button placed the learner at (3.25, 0, −3). On the phone I tapped all three
  sandwich targets. On the wide view I used mouse clicks for Take and Share
  and arrow keys and Space for Catch. I checked the targets at 8.125 s,
  32.625 s and 44.125 s. All three responded and both runs restored the
  learner to (4.23, 0, −3) in the museum.

## Workout

- A fast answer sequence could overwrite exercises waiting behind the
  long takes. Running and push-ups vanished in a minimum-delay simulation.
  Fit entrance, movement and recovery between answers. Both learner rigs
  now show all ten in order. With 120 Hz pose sampling, the palms bottomed
  out 4 mm over the mat and the supporting feet reached the surface.
- Enter the full ready stance under the fade. Previously the hips could
  move to the mark before the feet. Rechecked the first frame with the
  old walk offset by 60 cm. Both rigs put the feet on the mat immediately.
  Clear the previous stance on exit and dispose of private shadow materials.
- The walking camera inherited the workout zoom (0.709 on the phone).
  Fold that zoom into the field of view, leaving unit zoom for the walk.
  Three's projection matrices with view offsets agreed within 5e−16 at
  428 × 926, 1024 × 600 and 1280 × 720. Ease back on the same side of the
  mat. For opposite directions use the game's fade alone so the camera
  does not pass through the learner.
- Used Jordan's mat button, Start, the exercise choices, Again and Done.
  Both sizes scored 10/10 first time in round one, then 10 completed and
  nine first time in round two. A second squat played on request. When
  I picked toes for running, the learner bent down and Jordan ran, then
  the retry worked. Both returned to walking at (−6.4, 0, 2.4).

## The 30-second warning

I reproduced `game gym Error: game took too long` on a cold museum-to-gym
switch with software rendering. Jordan was present. The room and training
button were visible before I started. It is the shared `Inside.fetch`
watchdog. The clock starts on the offer and covers module loading, scene
construction and readiness. It can expire while the main thread is busy.
Dropping the room cancels the offer and ignores late completion. A quick
switch on its own does not imply failure.

The shared renderer keeps the room view while the scene is pending. On
timeout it marks the scene unavailable. Tracing `Inside.play` through
`Game.drawTown` shows that the ordinary game renderer then draws the
workout with its live controls. I saw the room and button after the warning
and exercised the room-leave reset before playing the successful retry.
The fallback workout itself was checked in code. The scene no longer polls
40 × 150 ms for Jordan. The room waits for its first talker and checks
the cast at entry. A slow import can still expire outside these files.

## Verification and limits

I used local Chromium with the live game and advanced its clocks between
captures every five game seconds and at the calls and poses. The phone
was 428 × 926 with the woman. The 1024 × 600 run used the game's man rig
and computer layout on the lighter rendering tier. Full-detail desktop
startup did not finish in time. I separately checked the opening curtain
and seated audience in the 1280 × 720 desktop hall sample. The final stance
and camera corrections were checked numerically after the walkthroughs.
The single gym warning above was the reproduced issue. No scene exception
appeared during play. Local recordings are absent.

`npx tsc --noEmit -p .` was clean, `npx vitest run tests/real-` passed
all 44 tests in 12 files, and `VITE_WORLD_STYLES=1 npx vite build` passed.
