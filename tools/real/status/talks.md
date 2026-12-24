# Talks as in a film

Two files hold it all; `rooms/inside.ts`, `cinematic.ts` and `grotto/show.ts` only call them.

- `talkcam.ts`: the camera. `Cues` reads off the game what happens (who speaks, how long the line still is, whether the learner was understood, what goes from hand to hand); `TalkCam` picks one of seven set-ups and goes there.
  - `first` both, from behind the learner, wide enough to see where we are (while the scene's card is open and 1.5 s after); `over` over the learner's shoulder; `close` nearer (every third line, a question asked back, after a miss); `mine` / `mineClose` the learner,
    as soon as words come in at the microphone, and for 2 s in the middle of a long line (they nod); `both` from the side while something is handed over, `hands` the same from beside the learner where something stands in the way.
  - The learner is shown when they speak for the first time in ten seconds or for longer than 1.7 s, not for every "sí, gracias"; while somebody reads the answers the camera does not move. Somebody else who joins in (the meeting at Línea Clara) is cut to.
  - It glides where it stays on the same side of the two, and cuts only where it changes sides. Never a cut within the first 2 s of a picture. All set-ups are on one side of the line between the two; which side (over the right or the left shoulder) is chosen at the beginning by how many set-ups are free there.
  - Every set-up is tried three times a second: walls and tall things (`Ground.free`), everything in the room between 0.7 and 2.5 m (`rooms/block.ts`: small cubes of 5 cm, made once from the room's shapes round each person one can talk to), guests and other people. If nothing passes: `talkShot` as before. With "less movement" in the system's settings: always `talkShot`.
  - Sizes are given as metres of picture at the face, not as degrees, so somebody behind a deep counter is as large as somebody one stands before.
- `talkacts.ts`: what the learner does: greets, speaks with the mouth while the microphone hears words, is puzzled or glad; gives papers, taps a card, pays, takes a cup or a paper. The thing is one object that changes hands or lies on the counter; the people of the cast reach out for it (`Life.lead`). The mouth goes with the words the microphone hears. New poses in `hero-move.ts`:
  papers, card, cash, paper, take, clasp (he), heart (she). Listening: a look down and up again every five to ten seconds, no gesture twice within half a minute, no hand near the face while the camera sees it.
- **Chairs**: `chairs` in a room's file (`the-pier`, `office`): who talks to somebody at a table sits down opposite them. Another room: one line, `chairs: { who: [x, z, the way it looks, how high] }`, and a chair in its shapes.
- Light (`cast/lamp.ts`): the lamp of the people one talks to now comes from the side the camera is not on; the learner has the same lamp in a talk.
- **To see it**: `node tools/real/talkfilm.mjs OUT talks.json --light` films a whole talk in the game picture by picture with made-up voices and answers (its head tells how) and prints what the camera did, second by second. `--light` is the phone's look under the computer's words: the full look needs more than 6 GB without a graphics card.

## What was weak before (24 December, filmed in the game)

| second | what one saw |
|---|---|
| 0-1 | the scene's card, and behind it whatever wall the walking camera happened to look at |
| 1-3 | one jump-free glide over the shoulder; the face one eighth of the picture's height behind a counter; guests walked through the picture |
| 3-end | the same picture until the last word, whoever spoke. The learner's back of the head, never the face |
| your turn | the learner says the answer and one sees the other one wait. Arms hanging, no gesture: indoors the figure was never told that it is in a talk (`hero.chat`) |
| "Aquí tiene" | nothing was handed over |

## Known, and not mine

- In the airport the sun falls through the roof onto the two at the passport desk: the tops of heads shine almost white there (hair in the sun). Hair: the people's own chat.
- Townspeople one talks to in the street (not the cast) are never shown from quite near (`TalkCam.near`), and their hands don't reach out for what is given.
- Seen only in the phone's look (this computer is too small for the full one in the game); the two main characters' materials with the lamp were made and looked at in the full look, too.
- With a real microphone, and on a real phone, nobody has tried it yet.
