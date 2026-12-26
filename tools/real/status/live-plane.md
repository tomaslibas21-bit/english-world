no new light

## What stands

Based on mh/live at 818e6b94. TownAds and BannerPlane still choose the
headline and run the flight. TownView passes its position, board mesh and
print size to the look. The look imports the aircraft, cloth, shadow and
motor together on the first visible pass. At the end it releases its own
meshes, textures and sound. The game retains its atlas.

The high wing has a cream and harbour-blue skin, glazing, struts, fixed
gear and a soft propeller disc. The line splits into three strands tied to
a weighted spar. Waves run aft over a 40 × 8 grid, with more swing at the hem.
Both faces read left to right from the game's actual print. The motor
uses Web Audio, moves from ear to ear with a slight pitch change, and
follows distance and the world's volume and mute controls.

## Assumptions and integration

- I took the Game.ts handoff to include lifting the cinematic startAds
  guard. It disabled the entire game source, including the development
  preview. The shared TownAds data loads as in the regular game. Only the
  look's extra module waits for a flight.
- When combining with live-boards, keep one startAds call and restore
  `zone: this.zone.id` in the TownAds update in Game.ts. The temporary
  empty zone in 7af4c984 prevents prompts for unmounted ground posters
  on this branch. Observation uses the displayed camera. The non-cinematic
  path still uses its own zone and rig.
- The flight at z = −101 would cast its shadow out to sea. I offset the
  shadow 38 m towards the beach, keeping the sun's slope and the climb
  over The Pier. The same silhouette feeds the moving and learner shadow
  maps and a swell-following surface that fades in the shallows.

## Checks

- TypeScript clean, all 44 real tests passed, cinematic Vite build passed.
  The plane chunk is 13.01 kB, 5.86 kB gzip. All 123 ads tests passed
  unchanged on a separate CPU with one worker after three timed out
  alongside the software renderers.
- Checked the whole 36 s pass at 20 steps/s on both tiers with a simulated
  stage. The airframe has 2,306 triangles. The tow and water bring that to
  6,794. Adding 17 per shadow map gives 6,828 triangles and four line
  segments. Off-camera cloth buffers stayed still. Disposal left no
  attached meshes.
- Checked the three-minute start, click, natural end, preview, interruption
  and ground-board visibility with TownAds and in-memory progress. In
  Chromium the motor measured −42 dBFS per side at 36 m, −52/−65 at
  100 m to one side and silence at 150 m and after stop. A mock graph
  checked mute, disposal, restart and the 1.5 s cutoff if another scene
  takes over between town frames.

## Looking in the game

Used play_at.mjs and window.__ads.planeNow() with six seconds to start
and four-second picture steps. On this CPU the game caps a frame at
50 ms, so I also sampled positions along the game's clock in the test
page. I checked the full-size 1280 × 720 desktop and 428 × 926 phone
pictures, as well as both faces in a close view.

- On the phone I read “Got the keys?” on the sand and promenade at
  x = 30 and “Slow down, please!” at (50, −68). Two views from
  (50, −65) show the wing shadow crossing the wet sand and clearing it.
  At (50, −69) it passes over the learner's head and shirt and the
  chair beside them. No look plane or drone modules were requested
  before the call. The tow detached at the end.
- On desktop I read “Top down!” on the promenade and Harbor Road at x = 0.
  A tourist's panel covered the banner at (0, −68). In an isolated render
  using that camera, “Slow down, please!” was clear. I checked the paint
  after correcting the kit's fourth colour component for transparency.
  Both views of the tow in a half-float buffer had finite, nonnegative
  channels and alpha at most one.
- Sampled street draws stayed below 195,000 triangles on phone and
  685,000 on desktop.

## Sightlines

The Pier sign and restaurant fill the specified view at (−30, −66). From
the east terrace at (−20.25, −70.25), looking out at 2.50 rad, I could
see the aircraft, line and spar, with a parasol in front of the first
words. Trees and dialogue panels can also cover the print. Test on an
open stretch of shore for a clear reading. I kept the original flight
path, depth order, buildings and interface.
