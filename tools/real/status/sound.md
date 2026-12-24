# The sound of the place

How it is built (`src/game/real/sound/`)
- `dsp.ts`, `bank.ts`, `music.ts`, `tune.ts`: every sound as arithmetic, nothing recorded and nothing to download. They are worked out once, beside the
  page (`worker.ts`, `store.ts`), the most important first; all leave there equally loud (-23 LUFS), so the numbers elsewhere are dB against that.
- `desk.ts`: the channels (24 at most on phones, 40 on computers): volume, a filter for distance and walls, left to right; a room's echo.
- `steps.ts` (feet), `town.ts` (places, traffic, the trio), `rooms.ts` (a table: what each room hums, who murmurs, what is used at its counter).
- `ears.ts`: one frame in, everything heard out. It knows nothing of the game. `hearing.ts` writes the frame down after each picture, `index.ts` joins it to
  the game: while the look draws, it takes the place of `audio.step, land, jump, ambience, townSounds, motor` and four small effects; else the game's own play.
- One new method in `src/game/audio.ts` (`lookPlace`), nothing else in the game: its switch, its volume, its hush under a voice, in a talk, while recording.

Measure and listen: `REAL_PORT=5211 npx vite --config tools/real/sample.config.ts`, then `REAL_PORT=5211 node tools/real/sound.mjs OUT_DIR [square] [rooms] [--phone] [--woman]`: walks
and rooms as .wav files with their loudness. In the game (development): `window.__heard = []`, walk, save it, `node tools/real/sound.mjs OUT.wav --log=FILE.json`.

A new thing that makes a noise (a dog, a scooter): add it to `Town.update` with its place, or give the frame another list.

Numbers (24 Dec; voices in the game are about -20 LUFS)
- Alone: walking and running -38, the beach -36, by the trio -35, the market's door -35, Juárez -43 (a car that passes -33), the park -42, rooms -36 (market) to -47 (a quiet flat), driving -35. Peaks
  under -15 dB. So everything together stays 12 dB or more under the voices. No loop clicks; nothing comes back within two minutes that one would know again (`pair` in `desk.ts`), except the music.
- At most 24 at once on phones, 40 on computers. Memory: phones about 13 to 18 MB in town, computers 24 to 31; the worker needs about 3 s of one core here, after the first picture.
- In the game: a voice, the microphone, an open page: silent within 0.3 s (at once for the microphone), back after; with the look off, the game's own sounds are back, untouched.

Decided
- In a talk and under an open page the place is silent, as the game always had it: whoever learns by ear should hear the voice and nothing else, and the microphone never hears the town.
- Steps sound when the drawn foot comes down (`Mover.down`), not by a clock; sneakers for him, leather sandals for her; paving, asphalt, sand, wood, grass, tiles, boards.
- Waves come when the drawn sea's do. The trio's son is one piece with their hands: the sound's clock moves the hands (`BAND.at`).
- The church strikes the hours of the learner's own clock and one, two or three strokes at the quarters.
- Small games with a room or music of their own keep it (recordings the game had); the look's own goes down under them. The grotto keeps its own quiet, with our steps and a long echo.

Still to do
- Nobody has listened with ears yet: the balance is by numbers only. The places to change it: the dB numbers in `town.ts`, `rooms.ts`, `STEP` and `LOUD` in `steps.ts`.
- Not tried on a real phone: whether 24 channels and the room's echo cost it anything, and how it sounds from a small loudspeaker.
- Wading keeps the game's own splashes. The animals and wheels of the small life have no sound until they say so (`noisy.ts`).
