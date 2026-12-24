# Surfing

Done
- The whole lesson in the realistic look, in the game itself: talk on the sand, boards, paddling out, the wave to dive
  under, Nayeli's ride, waiting, catching, riding (both levels), falling, stepping off. `cinematic.ts` draws it while the
  lesson is on (`drawLesson`); with the look off nothing changes. The rules (`logic.ts`) are untouched.
- `src/game/real/surf/`: `profile.ts` (the breaking wave's cross-section, drawn by hand for each phase), `water.ts` (one
  sheet of sea with the waves in it, its light, foam, the learner's lane), `textures.ts` (ripples, foam, the sheet that
  remembers foam; all drawn by the graphics chip, nothing to download), `spray.ts` (drops and mist), `scene.ts` (reads
  Surf.ts every frame and puts everything; the film camera), `sound.ts` (roll, hiss and thump of the wave), and the
  people and boards (see `surf-rider.md`).
- `real-surf.html`: the lesson by itself, played by a script: server `REAL_PORT=5213 npx vite --config
  tools/real/surf.config.ts`, pictures `node tools/real/surf.mjs` (`QUERY="town=1&who=woman"`, `TIER=phone`). In the game:
  `node tools/real/surf-game.mjs` (its head says how).

Decided
- The wave stands 46% higher by its curl than the game's own, and the learner rides 0.34 m further down its face: it
  should tower. Nothing in the rules hangs on either. Place, width, side that breaks: the game's.
- The curl follows the learner (a second behind), so one always rides by the tube.
- The camera is lower and on the beach side of the wave (the game's looks over it from behind): one sees the face, the
  tube and the town. Where to lean is shown by two lines of foam with clear water between them.
- While one rides, the sea streams by at a surfer's speed although the game moves the wave slowly.

Numbers
- To download: 236 to 242 KB (people only). Triangles in view without the town: computer 465,000, phone 135,000.
- The water per pixel: phone 14 texture reads on open water, 19 in white water (counted in the code). No real graphics card here: the
  frame rate on a phone is NOT measured.

- The rest of the sea (wading, swimming, boats, the word game on the open sea): see `sea.md`. The game has no ride for a
  kayak or a paddle board, so there is nothing to draw there.

Open
- Try it on a real iPhone: nothing here could measure how fast it runs there.
- The first time a lesson starts before its people are loaded, the old look shows until they are.
- At the very end of a ride the board slides a little way over dry sand.
