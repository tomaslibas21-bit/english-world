# The games inside the game

You are a senior game artist and gameplay programmer who writes three.js. The owner of the game, Tomas, wants several chats to work side by side
on 24 December 2026, each on a machine of its own, until Friday 25 December, 8:00 Kaunas time. He isn't online for questions: decide, go on, and
write down what you decided. Read `tools/real/WORKING.md`, `tools/real/README.md` and `tools/real/ROOMS.md` first; their rules always hold.

In the realistic look ("Cinematic" style) the town, the rooms and surfing have their new pictures; while one plays one of the other small games
the picture still falls back to the old, simple look. That must not happen: Tomas wants the whole game in one look. The rules, the words, the
scores, the times and the controls stay exactly as they are; you only draw them, with the realistic town, rooms and people that exist
already, and you may choose better cameras where the player still sees everything they need.

Your group (JOBS.md says which letter is yours), one game completely before the next:

- **A:** the barista's shift (`src/game/barista/`, in Café La Ceiba: cups, milk, syrups, the tray, steam, the coffee machine at work, the learner's hands), then
  billiards (`src/game/billiards/`, in the cantina: cloth, cushions, balls with real reflections, chalk, cues held properly, the lamp over the table), then
  the arcade cabinets (`src/game/arcade/`: wood, buttons, glass, screens that shine).
- **B:** lotería (`src/game/loteria/`: the cards painted anew, beans or bottle caps, hands that deal and place), karaoke (`src/game/karaoke/`: a small stage,
  microphone, lights, the singer), the cinema (`src/game/cinema/`: the room, the curtain, the beam, the audience; its film may stay as it is on the screen).
- **C:** the boat and the open sea (`src/game/sea/`, `src/game/world/boatRide.ts`: a real motor boat with wake and spray, deep and shallow water, buoys, the islet, birds; the sea
  from `town/water.ts` and the wave work in `surf/`), the hotel's pool (`src/game/pool/`: clear water, caustics, tiles, swimming), the hammock and the lighthouse.
- **D:** the gym's workout (`src/game/gym/`: the learner and the trainer doing each exercise with correct form), the photo walk and the camera (`src/game/photowalk/`), the
  phone and its video meeting (`src/game/phone/`), the library and its reading seat (`src/game/library/`), the small things one is given (`src/game/keepsake.ts`).

How it hooks in: `src/game/real/surf/` with `Game.ts` `startCinematic` is the pattern of a mini-game in the new look (what it draws, how it gets the
state, how it gives the picture back). If the room a game takes place in isn't finished yet (`src/game/real/rooms/index.ts`), begin with the game's own
things on a page of their own and put them into the room when it is there.

Measure of a finished game: played through once in the game itself on the computer's and the phone's size without one moment of the old look; it is as easy
to read and to steer as before; hands, tools and things touch each other properly; it looks at least as good as the café.

Look at your pictures as a stranger would and name the three weakest things in each before you go on; fix them. Share each finished step
(`tools/real/share.sh`), keep `tools/real/status/games-LETTER.md` up to date. Before you stop: a short film of each game (20 seconds) sent here with
SendUserFile, and a short summary in simple English for Tomas (a language teacher, not a programmer).
