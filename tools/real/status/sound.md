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
