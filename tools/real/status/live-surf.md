no new light

# Harbor Surf · live-surf

Working from `origin/mh/live` at `818e6b94`. I take the highest level to mean
`advanced` and the starting mark to mean the ring at `SURF_SPOT.start`
(−104.2, −69.9). The post at `crestMarker` is a separate landmark beside the
wave. The rack, paddleboards and kayak have additional prompt radii. I use
the short-sleeved rash vest and board shorts specified by `surfLook`.

## Initial checks

- The live rules already hold the wave back until the last strokes. The
  cinematic scene adds another 3.3 m during the questions and still targets
  0.45 m extra after “now”. A quick response can put the rider on flat water.
  Maren’s demo also bends the wave around the learner in the next lane.
- The live first steering call comes 0.58 s into the ride. The old picture
  uses its own 0.78 s pop-up clock. The live scene exposes the pop time.
- The beach has a fixed rack by the hut and a second display in the lesson.
  Neither removes the chosen board. The mode’s ring lives in the plain scene.
- The supplied capture tool uses the old town’s save key, spot and input API.
  The initial full-town capture was adapted to use the current profile
  key and start coordinates, but did not make it through town startup.

## Repairs and checks

- The wave now follows the live strokes without the extra 3.3 m. The
  stand-up window drives the last lift and the live pop clock drives the
  feet, with the stance ready by 0.55 s. Maren’s demonstration uses her
  actual wave lane, width and sweep.
- A left input decreases the lane coordinate, so world X increases. From
  the old shore-side camera this projected to the right. The catch and
  ride now share a seaward shoulder. The frame leaves space for the cue,
  answer buttons and directional pad.
- The teaching display is only out for the beach conversation. Selecting
  a board removes it there and masks its matching rental at the hut.
  Leaving the lesson or disposing its scene restores the rental and ring.
  The original crest post, paddleboards and kayak stay in place.
- Compared the original and new hut built after `buildGround` using
  `Kit.pack()`. All 1,910 fixed pieces in that check had identical
  positions, normals, UVs, indices, chart sizes and packed coordinates.
  Both tiers produced the two sets of individually tagged boards,
  including fins and stripes, and the 96-triangle ring. Checked the
  ring’s upward normals and both radii (0.62 and 0.84) at the live start.

- The realistic board used to move sideways during the last 0.7 seconds
  of gliding, before the step, then keep sliding into the next question.
  It now takes its position from the live board, including the half-second
  dismount, footfall, hold and release. A fall had an extra 2.5 m offset
  that sent the board back across the swimmer. Removed that offset and
  placed the swimmer at the realistic surface, scaled to their height.
- Cleared residual spray, wave and camera state on re-entry. Matched the
  foam opening after a successful turn to the live 0.13 s fade.
- The initial TypeScript run passed. A temporary SurfPlay host using
  the loaded x04-surf conversation has checked leaving just after the
  paddle-out starts, including restoring the original player at the ring.

## Playback

- With the real SurfPlay, Surf, controls, outfit and loaded conversation,
  I ran at 20 steps/s in a temporary host. Desktop beginner used key
  presses at 960×540. Phone advanced used pad actions at 390×844 and
  deliberately pressed up too soon. Both paused during the stand window
  and finished one wave. Beginner followed 4/4 calls. Advanced fell once,
  retried and followed 6/6. Also stopped both at paddle-out. All four
  exits restored the original player and NPC visibility and placed the
  player at (−104.2, −69.9). Host substitutes for town navigation and
  audio. This first check ran without rendering.
- In the 960×540 desktop sample the short board was tucked behind the
  learner and inside the desktop answer area. Matched the teaching rack
  to Surf.ts at offsets −0.5, −2.9 and 1.9. Framed the two speakers below
  the question. Projected the rack edges, faces and chosen board into
  960×540, 1280×720, 390×844, 844×390 and 720×900. At 960×540 the short
  board now ends near x=498, before the answer column at x=536.

## Cinematic verification

- Full-town runs exceeded the original 600 s wait for the renderer. The
  longer run was still preparing the town after 15 minutes. I used the
  surf sample page with a temporary host for SurfPlay, the live overlay
  and makeSurfScene, retaining the actual camera, surfers, boards and sea.
  This isolates the lesson. It does not check the walk to or away from
  the hut. For the rack I checked layer masks with stand-in objects using
  the part names from the separate geometry test.
- Chromium completed the beginner round with the cinematic scene at
  960×540, 4/4 first attempts and successful restoration. I logged a
  position every 0.25 s, from the first pop through stepping off. Across
  28 samples the hull centre stayed within 6 cm of the surface.
- On the advanced retry, the crest overtook the shortboard during the pop.
  At 0.10 s the hull was 35 cm below the surface. I limited the spring
  travel to keep the middle of the deck out of the water. A separate
  steep-rise test at 15, 20, 30, 60 and 120 fps passed for both actual
  board sizes. Maximum immersion was 4.68 cm short and 6.48 cm long.
  This last guard was checked numerically after the browser loaded.
- Chromium also completed advanced at 390×844. The touch actions
  produced a deliberate early fall, the reason question, a retry, 6/6
  first attempts on the ride, a walk in the shallows and restoration at
  the hut. Both runs advanced the cinematic scene at 20 Hz on the phone
  tier, drawing selected frames. The final browser log had no errors.
- Viewed the beach boards, paddle-out, demonstration, catch, push and
  first call in the desktop sample at full size. Also checked the live
  overlay on desktop for board choice and “Lean left”, and on the phone
  for “Lean right”. On desktop both people and all three boards are
  clear of the answer column. The phone cue and pad clear the learner.
  In both ride views the near crest obscured the back foot. I raised the
  camera with wave height and moved it closer to the line of the crest.
  Checked projections for a 0.25–2.7 m wave on both screens. The last
  camera change still needs a fresh rendered picture.

## Project checks and remaining limits

- TypeScript passed twice and the world-styles production build passed
  with the existing wheel-kit import warning. The build preceded the
  last framing refinements. Compiled the final ride and scene modules
  separately with esbuild after the last full TypeScript check.
- All 34 surf tests passed with a longer timeout. The realistic suite
  passed 43/44 with one worker. The real-town-in-parts wall comparison
  exceeded its 60 s limit while the renderers were busy. After they
  closed, that test passed alone with its original timeout (35.83 s
  for the run). All 44 passed across the runs.
- At 960×540 the microphone invitation covers part of the text card
  during board selection. That overlay is outside the assigned files.
  The realistic sample uses a simplified background. An in-town walk
  from the prompt through exit, recorded speech and a full triangle
  count of town remain unverified. Only the ring adds street triangles.
  No changes to the game rules, cue timers, controls, or plain mode.
