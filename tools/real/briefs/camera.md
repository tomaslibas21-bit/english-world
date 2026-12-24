# The camera: always a good picture, on computers and on phones held upright

You are a senior gameplay camera programmer who writes three.js. The owner of the game, Tomas, wants several chats to work side by side, each on a machine of its own, until Friday 25 December, 7:00 Kaunas time. He isn't online for questions: decide, go on, and write down what you decided. Read `tools/real/WORKING.md` and `tools/real/README.md`
first; their rules always hold. He wants the camera "like GTA": it moves by itself while one walks, one sees where one goes, and nothing is ever in the way.

Where it is: `src/game/real/play.ts` (`Follow`: streets), `src/game/real/rooms/inside.ts` (rooms, talks), `src/game/real/cinematic.ts` (puts them together), `uSeeA` / `SEE` in `materials.ts` (what lies between camera and learner is cut open). Look at it with `node tools/real/phone_shots.mjs OUT` (a phone held upright, with all buttons: twelve rooms, twelve
streets) and `game_shots.mjs`, `look.mjs`-like pictures of the game on a computer; `film.mjs` / `stepfilm.mjs` for how it moves. Without a graphics card a picture takes long: take few, small ones.

What 27 phone pictures showed on 24 December at 17:00 (streets are fine: the learner takes a third of the height, one sees the town):

1. **Rooms on a phone held upright: the learner is all one sees.** In the airport, at Lucía's, in the clinic she covers half the width and hides what the room is about. In a narrow picture she belongs in the lower third or to one side, at most a third of the width; the camera higher (2.1 to 2.4 m), further away, looking slightly down past her into the room, a wider angle
   (up to 62 degrees upright). On entering a room the first look must be the room's best one: from the door towards its middle, with her at the edge; if the door's wall is behind the camera, let the camera stand in the doorway or go through that wall (the wall fades), instead of pressing against her back.
2. **People in the way**: in the bank a guest stands between camera and learner and fills the picture. Whoever comes within the line of sight, or closer than 1.2 m to the camera, dissolves softly (as walls do, or by fine dots), guests, people one talks to and passers-by alike, in rooms and streets; their shade stays. Never during a talk with them.
3. **Tight places**: at the taxi stand and under the station's roof the camera is pushed to 0.7 m behind her head: hair fills the picture. Never nearer than 1.5 m (computers) or 1.8 m (upright): rather go up and look down, swing to the free side, or make what is behind transparent; only when nothing helps the learner herself becomes glassy (from 1.1 m on).
4. **The task card** covers a third of an upright phone when one enters a room (it opens by itself there; outside it is small). On phones it stays small in rooms, too, and only opens by itself when a new task begins, for four seconds.
5. The labels over people's heads lie over each other (Doña Toña over Paola on the square): the nearest one in full, others smaller or away.
6. Then go through all 25 rooms and 24 streets on both kinds of screens: at the door, in the middle, in two corners, at each counter, while turning round once, while running past walls, stairs, counters, under roofs, between parked cars, through bushes; at each talk's beginning, middle and end. No jump, no shake, no look into walls, nothing cut open that one would miss.
   Turning by finger and by mouse feels the same as before (his settings stay); the camera only corrects itself when one doesn't touch it.

Numbers to keep: no more drawing than now; the talk's framing (over the shoulder, face lit, `Meter`) stays as it is; the keys go by what one sees. Tests: `npx vitest run src/game/real` and those with "camera" in their name.
Keep `tools/real/status/camera.md`. Share after every point. Before you stop: before-and-after sheets of six rooms on a phone sent here with SendUserFile, and three sentences in simple English for Tomas (a language teacher, not a programmer).
