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
  For game checks I use a temporary adaptation with `english-world-progress-v1`,
  the start coordinates above, the live level picker and keys or pad actions.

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

The initial simultaneous game runs exceeded the capture tool’s 600 s
wait for the renderer. Retrying with a longer allowance. Playback and
project checks in progress.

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
  audio. This run checks the live game, not rendered pixels.
- In the 960×540 desktop sample the short board was tucked behind the
  learner and inside the desktop answer area. Matched the teaching rack
  to Surf.ts at offsets −0.5, −2.9 and 1.9. Framed the two speakers below
  the question. Projected the rack edges, faces and chosen board into
  960×540, 1280×720, 390×844, 844×390 and 720×900. At 960×540 the short
  board now ends near x=498, before the answer column at x=536.
- The production build passed with a warning about the existing dynamic
  wheel-kit import. The first realistic test run passed 42/44, with two
  town tests exceeding their 60-second timeout under parallel load.
  Retrying with a single worker. Three live tests exceeded 5 seconds.
