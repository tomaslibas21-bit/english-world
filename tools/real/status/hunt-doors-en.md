no new light

# Maple Harbor doors, second round

I used the 50 minutes and the English edition in the assignment. Base `origin/realistic-sample` at `edb71bce7`. I counted all 26 plans, including the library and town hall. I treated “everybody” as every listed speaker, including alternatives for the same chair. The test tools use `VITE_EDITION=en npx tsx --import ./tools/edition-hook.mjs tools/real/…`. The room server needs `REAL_EDITION=en` as well. There was no tomas.md in the hunt folder.

## Checks

- `reach.ts` found a way from the spawn to every listed approach (43 in 26 plans) and to every exit. This is the game's route finder with the plan and the look's extra boxes.
- `check_camera.ts` stopped before the first room with “Cannot read properties of undefined (reading 'DEV')”. In `src/game/real/six.ts` I put the existing test for a browser location first so that Node never needs Vite's settings. The camera check now gets to the rooms. The browser setting and lighting are unchanged.

## Losing the learner at Dan's house

Stand by the short partition at (-3.17, -0.43), look west and tilt the rig to 0.12 on a 390 by 844 phone. The wall forces the lens upwards. Even as it looks down (vertical direction −0.558), Follow kept the full shoulder offset whenever centring the camera gained no extra distance. For the woman the head was beyond the left edge and both lower points below the frame. The robot's three points stayed out. This is a reproduction, not a claim to have the original robot's trace.

In `src/game/real/play.ts`, on a narrow phone indoors the lens also eases behind the learner when both positions are tight. At the same spot the head is now at (−0.15, −0.59) in the frame (edges ±1) and the learner fully opaque after 60 frames. At Dan's, 223 floor points × 20 headings × 4 tilts with the woman gave 2 persistent misses before and 0 after in portrait, 0 before in either wide shape. The intentional fade of the learner closer than 0.74 m still occurs in some tight spots. `tools/real/maple/door_camera.ts` holds the partition case and checks the door with both heights.

## A lurch when turning beside tall furniture

In the original `check_camera.ts`, four sweeps crossed the 1.2 m warning. In `play.ts` the arm was pulled in twice in the same frame when a cupboard could not be hidden. The first ease already applies rate 15. I reduced the extra rate to 10, bringing the two together to 25. The immediate wall cut is unchanged. Repeating those three rooms gave 1.24 → 1.08 m at the airport (phone), 1.28 → 1.08 and 1.21 → 0.86 m at the station (phone and computer), and 1.24 → 0.89 m at the office (computer). All zero past the room. Smaller rapid moves and close approaches remain, especially turning against furniture.
