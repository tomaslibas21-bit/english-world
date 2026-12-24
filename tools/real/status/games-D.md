# Games D: gym, photo walk, phone, library, small things

How the small games are drawn: see `games-A.md`. Pictures without the game: `REAL_PORT=5202 node tools/real/games.mjs OUT gym '{"name":"a","do":[["do","squats"]],"t":0.7}'`
(`reading` for the armchair).

## Gym: works
- `games/exercises.ts`: the eight exercises as a trainer shows them (hips, feet, hands at every moment; for any body), each beginning and ending in the
  way they just stand. `games/gym.ts`: Mónica and the learner on the mat of Gimnasio Colibrí, their clock, soft shade under feet, hands and trunk.
- The game's rounds, times and buttons are untouched. A push-up takes 2.2 s here instead of 1 s: it may end while the next call is already heard.
  Steps and palms are heard when they really meet the mat (`gym/drawn.ts` `GYM_DRAWN.hit`). Camera and places: `games/marks.ts` `gym`.

## Library: works
- The room itself is new (`rooms/biblioteca.ts`): a wall of books with a rolling ladder, the table for homework, new books under the arched windows, a
  hummingbird on tiles, two armchairs with lamps, the lending desk, the old catalogue. The game has it only when its book radio is set up, so its plan
  (`plans.json`) has to be made with `VITE_RADIO_FILES=https://audio.dvikalbesdainos.lt/spanish-master-en` set for the game's server; without it
  `old_rooms.mjs plans` leaves the library out.
- `games/reading.ts`: one sits down, headphones on, an open book in both hands, turns a page, looks up. Camera of its own.

## Small things one is given: works
- `gifts.ts`: all 24 of the game's keepsakes as real things in the learner's right hand (tickets, receipt, note, prescription, map, loteria card with Spanish
  print, keys, coffee, coconut with straw, bottle, shopping bag, balloon, flower, shell, pebble, leaf …). They look at it for four seconds, then carry it;
  cups and the coconut they drink from; bag and balloon hang and float by themselves.

## Phone, photo walk: being tested in the game
- On a call the learner now holds the phone to the ear; on a video call before them (`cinematic.ts`, `T.call()`).
- Andrea (`lizzie`), the friend who waits in the street after her call, is in the cast now; `town/friend.ts` draws her there.
- The photo walk's book, quiz and photos are drawn in the new look (`Game.ts` `outside`, `place`, `captureCamera`); the finder goes by the new camera.
- Photo walk, tried in the game on a phone's size: near the thing one is after and once one stands still, one looks with the learner's own eyes (`finder.ts`),
  so nobody's back is in the picture; the first look goes to the thing, into the middle of the frame, afterwards a hand turns it as always. Where this look has
  a thing elsewhere: `PLACES` there. **New in town: the hammock between the two palms on the beach** (`town/beach.ts`): it was missing. The letter box is pink now,
  as the clue says ("el buzón rosa"). The temple still has the old look, for the ruins aren't in this look yet (`cenote.md`); the finder will follow by itself.
- **To try something in the game quickly: `tools/real/play_at.mjs`** (as `play.mjs`, but begins at a place, without the flight: 40 s instead of ten minutes here).
