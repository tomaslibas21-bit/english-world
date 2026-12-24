# News for whoever is working on the realistic look

What the owner says while you work, newest first, with the job it is for. `share.sh` shows the newest lines after each push. If one is for you,
take it into your work and say so in your status file.

- 24 Dec 10:55, rooms: the new Café La Ceiba is in `rooms/cafe.ts` (finished, with its light, at 11:25). New for everybody: `spots`
  (a rail of small spotlights), `tubeWord` (a name as one glass tube of light), and **the street's windows now show the real room behind them**: when a room
  has its last light, `node tools/real/peek.mjs ID` takes its picture, then add the room and its height to `PEEKS` in `rooms/index.ts`.
- 24 Dec 11:25, rooms: two things in the light have changed, so take in the branch before your next light. `kit.ts` now keeps black lines out of corners in rooms (light maps made
  before it don't fit any more), and `room_bake.py` says NO LIGHT on … for whatever gets none: hidden backs are fine, everything else is inside out (`flip`), stuck
  through a wall (plants: `within` in greens.ts) or buried. The beams of `ceiling`, `churros` and `slice` were inside out: fixed.
- 24 Dec 10:35, everybody: "astra can watch video / play the game too e.g. to notice flickering, comment on movement etc. whenever needed." So every
  finished thing gets looked at by a second pair of eyes; what it finds comes here or in `review-N.md` (the first: `review-1.md`, about the town).
- 24 Dec 10:14, rooms: "I assume the cafe will have more tables and people, right? and maybe it could look more chic." It gets both today,
  and it holds for every room: chic, not folkloric, and full of life. What that means is in `../ROOMS.md` ("Chic and full of life"). Café La
  Ceiba is being done again that way right now: take the new one as the pattern (`src/game/real/rooms/cafe.ts`), not the first one with
  the green wall and the painted chairs.
- 24 Dec 9:35, trees and bushes: "when you're running through bushes it should look more natural, when working on bushes make sure that is put in
  place." So: leaves and twigs near whoever walks or runs give way (bent aside and down by where the learner is and how fast, within about 0.6 m),
  spring back a moment later, a few leaves or petals fall, a soft rustle; one brushes along the woody middle of a big shrub instead of walking
  through it. A place and speed for the shader: `BRUSH` in `materials.ts` if you need one (add it; `cinematic.ts` and `sample/page.ts` set it each
  frame from the learner's place). Other walkers and cars may use it later.
- 24 Dec 9:35, everybody: things that hang in the air. The washing lines on the roof terraces had nothing that held them. When you see a line,
  a sign, a lamp or a string without a post, a hook or a wall behind it, give it one (or write it here if it isn't yours).
- 24 Dec 8:42, everybody: SPACE jumps, everywhere one can walk.
