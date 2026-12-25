# Talks as in a film

Two files hold it all; `rooms/inside.ts`, `cinematic.ts` and `grotto/show.ts` only call them.

- `talkcam.ts`: the camera. `Cues` reads off the game what happens (who speaks, how long the line still is, whether the learner was understood, what goes from hand to hand); `TalkCam` picks one of seven set-ups and goes there.
  - `first` both, from behind the learner, wide enough to see where we are (while the scene's card is open and 1.5 s after); `over` over the learner's shoulder; `close` nearer (every third line, a question asked back, after a miss); `mine` / `mineClose` the learner,
    as soon as words come in at the microphone, and for 2 s in the middle of a long line (they nod); `both` from the side while something is handed over, `hands` the same from beside the learner where something stands in the way.
  - The learner is shown when they speak for the first time in ten seconds or for longer than 1.7 s, not for every "sí, gracias"; while somebody reads the answers the camera does not move. Somebody else who joins in (the meeting at Línea Clara) is cut to.
  - It glides where it stays on the same side of the two, and cuts only where it changes sides. Never a cut within the first 2 s of a picture. All set-ups are on one side of the line between the two; which side (over the right or the left shoulder) is chosen at the beginning by how many set-ups are free there.
  - Every set-up is tried three times a second: walls and tall things (`Ground.free`), everything in the room between 0.7 and 2.5 m (`rooms/block.ts`: small cubes of 5 cm, made once from the room's shapes round each person one can talk to), guests and other people. If nothing passes: `talkShot` as before. With "less movement" in the system's settings: always `talkShot`.
  - Sizes are given as metres of picture at the face, not as degrees, so somebody behind a deep counter is as large as somebody one stands before.
- `talkacts.ts`: what the learner does: greets, is puzzled or glad; gives papers, taps a card, pays, takes a cup or a paper. The thing is one object that changes hands or lies on the counter; the people of the cast reach out for it (`Life.lead`). The mouth: `ownvoice.ts`. New poses in `hero-move.ts`:
  papers, card, cash, paper, take, clasp (he), heart (she). Listening: a look down and up again every five to ten seconds, no pose twice within half a minute, no hand near the face while the camera sees it (gestures while they speak, nods: below).
- **Chairs**: `chairs` in a room's file (`the-pier`, `office`): who talks to somebody at a table sits down opposite them. Another room: one line, `chairs: { who: [x, z, the way it looks, how high] }`, and a chair in its shapes.
- Light (`cast/lamp.ts`): the lamp of the people one talks to now comes from the side the camera is not on; the learner has the same lamp in a talk.
- **To see it**: `node tools/real/talkfilm.mjs OUT talks.json --light` films a whole talk in the game picture by picture with made-up voices and answers (its head tells how) and prints what the camera did, second by second. `--light` is the phone's look under the computer's words: the full look needs more than 6 GB without a graphics card.

## What the learner does with what is said (25 December; review-37, points 1 to 4; `talkacts.ts`, `ownvoice.ts`, `hero-mien.ts`, `Mood` in `hero-move.ts`)

Before, one and the same gesture went with every sentence, the hand at belly height; the lips went through syllables nobody had said.

- **Their lips say their words**: `saying(text)` lays them out letter by letter, `OwnVoice` keeps the whole answer and a place in it, as the microphone hands the words over (or a typed answer at once); a little faster if it lags behind. Shut within 90 ms of the last word. How far they are is there for the hand (`mood.words`, `mood.said`).
- **A gesture when its word begins**, by word lists in both languages (`SAYS`): what they want (`point`: out by 11 to 15 cm and back), about themselves or something that hurts (`self`: hand on the chest, 5 degrees forward, inner brows up, no smile), thanks (near the heart, with a nod), a question (`ask`: palm half open, brows up); `beat` if nothing in the whole answer has one. "Gracias, ¿y usted?" goes straight from the heart to the other one. Wrist at 126 to 128 cm (hers) and 133 to 135 (his), before 113 and 118: in the picture above the words on the screen. Fingers one after the other, 0 to 72 ms. At rest again 350 ms after the last word.
  At least 1.7 s between two (his 2.6), never the same within 5 s; he points once an answer. None while something goes from hand to hand or while they sit.
- **Listening**: a nod of 3 to 5 degrees over 0.3 to 0.45 s, 180 to 350 ms after the word that weighs most in the line or where the other one takes breath, at least 2.3 s apart (his 3.3), and always when the camera has just turned to them; hers now and then twice. Eyes between the other's two eyes and mouth (2 to 4 degrees, 50 to 90 ms), lids close where a line ends, a deeper breath every 8 to 14 s.
- **Looking for a word** (`cues.seek`: microphone on, nothing heard for 1.3 s): lips a little apart, after 150 ms the eyes 8 to 10 degrees aside and up, the head follows by 4 to 5, inner brows up, a breath, lips together, a hand that begins something and doesn't know what (`seek`); after 1.4 s back to the other one with a small smile, or at once when the word comes.
- To see it without a game: `mood` and `line` in the studio's shots (`sample/studio.ts`), e.g. `{ put: "woman", chat: true, mood: { cued: true, say: { k: "ask", t: 0, T: 1.45 } }, line: "¿Dónde está?" }`.

## What was weak before (24 December, filmed in the game)

| second | what one saw |
|---|---|
| 0-1 | the scene's card, and behind it whatever wall the walking camera happened to look at |
| 1-3 | one jump-free glide over the shoulder; the face one eighth of the picture's height behind a counter; guests walked through the picture |
| 3-end | the same picture until the last word, whoever spoke. The learner's back of the head, never the face |
| your turn | the learner says the answer and one sees the other one wait. Arms hanging, no gesture: indoors the figure was never told that it is in a talk (`hero.chat`) |
| "Aquí tiene" | nothing was handed over |

## Known, and not mine

- Hair with the sun behind it burned out in the airport; while they are filmed it now gets a third of the sun (`hero.ts` KH).
- Townspeople one talks to in the street (not the cast) are never shown from quite near (`TalkCam.near`), and their hands don't reach out for what is given.
- Seen only in the phone's look (this computer is too small for the full one in the game); the two main characters' materials with the lamp were made and looked at in the full look, too.
- With a real microphone, and on a real phone, nobody has tried it yet.
