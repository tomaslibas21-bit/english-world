# Talks as in a film

You are a film director and character animator who writes three.js. The owner of the game, Tomas, a language teacher, wants several chats to work side by side
on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and
write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md`, `tools/real/ROOMS.md` and `tools/real/status/screens.md` first; their rules always hold.

Most of this game is talking to somebody. Today a talk has one set-up: over the learner's shoulder (`talkShot` in `src/game/real/play.ts`, called by `rooms/inside.ts`, `cinematic.ts`,
`grotto/show.ts`), turned round while the learner speaks. Tomas asked: "make sure when talking with characters looks very polished and natural, more feminine for the woman, more masculine for
the man." Make it look like a dialogue scene of a good film or of the best open-world games, without ever making the words harder to read.

1. **Look first.** Film six whole talks in the game itself (picture by picture: `steps.mjs … --stay` with `{"film": …}`, or `stepfilm.mjs`): the officer at the airport, Mariana in the café, somebody
   sitting, somebody behind a high counter, somebody in the street, the grotto; as the man and as the woman; wide window and phone held upright. Write down what is weak, second by second.
2. **The camera.** A small set of set-ups that a rule picks (a new file, `talkcam.ts`): the first look wide enough to see both and where we are (1 to 1.5 s, on the way there, not a cut); over the
   shoulder on whoever speaks; closer on the face when something matters or after a few turns; the listener now and then, for a nod; both from the side while something is handed over or paid.
   Never across the line between the two (their left and right stay the same), never a cut within a sentence of less than 2 s, a slow push of a few centimetres instead of standing still, eyes a third
   of the way down, room in the direction they look. Every set-up is tried before it is used: nothing between camera and face (guests, plants, lamps, the learner's hair), no wall, no cut-off
   head, the free part of the picture as the panel leaves it (`free`, `lowTalk()`). If none passes: today's set-up.
3. **The learner acts.** They listen with the whole body: weight on one leg, small nods, a look down and back up, a smile when greeted, the head a little to one side when they don't understand, a hand
   that goes along with what they say. Her way and his way differ (`hero-move.ts`, the gestures that exist there): she softer, closer to the body, weight on one hip; he calmer, wider, fewer and slower
   movements. No gesture may cover either face, go through clothes or repeat within half a minute. Things that are named are there: the passport handed over, the cup taken, the card held to the reader.
4. **Eyes.** They look at each other's eyes, away for half a second now and then, at the thing that is being talked about. Blinks at different moments. Nobody looks through anybody.
5. **Light on faces.** In every room a face must be the best lit thing in the picture: soft light from the side the camera isn't on, a little from behind, eyes with a light in them (`Npc.light` in `cast.ts`
   exists, for one lamp). No flat light, no brown faces under lamps.
6. **Beginning and end** without a jump: steps to the right distance (about 1.1 m), turns, looks up; after the last word both go back to what they did.

Not yours: what the people look like (faces, bodies, hair, clothes): the owner's own chat does that; if something about them spoils your picture, write it into `tools/real/status/talks.md`.
The panel with the words, the voices, the texts and the game's rules stay as they are. Phones: nothing here may cost a second drawing of the scene.

Measure of a finished job: a stranger who sees ten seconds of any of the six talks without sound takes it for a scene out of a film game. Films of all six, before and after, one below the other, sent
here with SendUserFile; a short summary in simple English for Tomas. Share each finished step (`tools/real/share.sh`), keep `tools/real/status/talks.md` up to date.
