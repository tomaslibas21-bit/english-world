# The camera: status (24 December)

**For Tomas:** On a phone held upright one now sees the whole room when one comes in: the learner stands small at the left, no longer in front of everything. People who stand between the camera and the learner dissolve, and the camera never sticks to the back of the head any more, not even with one's back to a wall. The task folds away after four seconds, and only the nearest person has a long name label.

## What it does now
- **Rooms, upright phone** (`play.ts` `Follow`, `rooms/inside.ts`): camera 2.2 m high and about 3.4 m away, learner at the left third, 62 degrees. If a wall is behind her, the camera stands in it or behind it and the picture begins on this side (`Follow.clip` → `cam.near`; `Ground.past`, `cut`, `hide` in `rooms/room.ts`): only where all four corners of the picture's beginning are inside the room, so one never sees past the room. In a corner it comes right behind her, then goes up; higher up it still looks ahead (72 % of the way down).
- **People in the way** (`see.ts`, `person.ts`): whoever is on the line to the learner or nearer than 1.2 m to the lens dissolves in fine points; their shade stays; never in a talk (`SEE.a.w = 0`), never those in one's own car. What they hold goes too, for it has the same paint.
- **Tight places in the streets** (`Follow.behind`, `open`): wall, roof, bus right behind: the lens stands in it and the picture begins before it. Else up, else round to the free side (only if nobody has just turned it). The learner gets glassy only below 1.1 m.
- **Phone:** the task's card folds after four seconds, once for each task, and stays small until one opens it (`ui/look.ts` `fold`). **Names:** the nearest in full, others name only, far ones none (`names`).
- Driving in a narrow window: the button "Get out" stands above the help line.

## Numbers (`npx tsx tools/real/check_camera.ts`, `check_street.ts`; no graphics card needed)
| | phone | computer |
|---|---|---|
| streets, 500 places close to walls: nearer than wanted | 0.2 % | 0.5 % |
| streets: shakes while nobody moves | 0 % | 0 % |
| rooms, all 26, looked round from every place: nearer than wanted | 2 to 8 % | 2 to 8 % |
| rooms: sees past the room | never | never |
| quickest turn in one picture (at 108 degrees a second) | 4.5 degrees | 4.6 degrees |

Nearest in a room: 0.4 to 0.7 m, at a few places between inner walls (airport -9.5,-10.7; museum 6.3,0.8). `FROM=x,z,yaw npx tsx tools/real/check_street.ts` shows one place in time.

## Not done, not seen
- Not seen on a real phone, nor in motion on a graphics card: the numbers say it does not jump, a film (`stepfilm.mjs`) would show it.
- When one turns quickly past a side wall the camera still comes in by up to 1 m in one picture (0.1 to 0.3 % of all).
- In a corner of a room, on a computer, it looks down from above: a wide picture has no room there.
- Rooms inside the game were seen only a few times here (the browser runs out of memory with town and room together); the room page uses the same code.
