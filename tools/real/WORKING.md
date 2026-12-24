# Working on the realistic look, several people at once

Read `README.md` here first (how the look is made, where things come from), then this. The aim, in the owner's words:
"something realistic", "GTA 6 style", a Caribbean Mexican beach town in warm late-afternoon light, "very impressive
visuals". It is the "Cinematic" option of the trial world styles: everything here only draws the game differently, the
game's own rules, places, texts and conversations stay as they are.

## Rules that always hold

- Only the branch `realistic-sample`. Never touch `main`, `spanish-edition` or anything published; no pull request.
- The look stays off unless chosen, and only `src/game/real/`, `tools/real/`, `public/real/` and the `real-*.html` pages
  change. The one hook in the game is `startCinematic()` in `src/game/Game.ts`; if it needs more, add the least possible
  and make sure the game is exactly as before with the style off.
- Everything is made here: shapes, surfaces and sounds by code. From outside only what may be used in products that are
  sold (CC0 or alike), listed in `README.md`. No real brands, no real people, no known characters: shop names, labels,
  posters and pictures are invented.
- The people keep who they are: name, age, build, skin, hair, clothes and colours as in `src/editions/es/content/npcs.ts`
  and their portraits (`git show HEAD:public/scenes-es/ref/cast/<id>.webp > file`), but as realistic people.
- Phones matter as much as computers (the owner plays on an iPhone 13 Pro Max; many learners have weaker ones). In view at
  most about 500,000 triangles on the phone tier and 1.5 million on the computer tier; small downloads (say how big);
  nothing may get blurry to save time.
- Comments and notes in plain, simple English, in the style of the files around them. Commit titles are one line, no
  other text.

## A fresh machine

    git clone --filter=blob:none --no-checkout https://github.com/tomaslibas21-bit/english-world.git && cd english-world
    git sparse-checkout set --no-cone '/*' '!/public/audio' '!/public/audio-*' '!/public/scenes' '!/public/scenes-*' '!/docs' '!/logs' '!/public/ads'
    git checkout realistic-sample && npm ci
    pip install --break-system-packages bpy numpy pillow opencv-python-headless scipy oidn     # Python 3.13

`oidn`'s library folder (`.../site-packages/oidn/lib.linux.x64`) goes on `LD_LIBRARY_PATH` for `light.py` only: it breaks
`bpy`. The recordings' site is not reachable from here; stand-in voices are in `voice/`.

## Several on one machine

Each has a copy of the repository (a git worktree with `node_modules` linked) and a port of their own:

    REAL_PORT=5211 npx vite --config tools/real/sample.config.ts                      # the look's own pages, no reloading
    VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite --port 5311                          # the game: /?style=cinematic

- Two cores, 8 GB, no graphics card. `heavy.sh COMMAND` for light bakes, long tests, `npx tsc --noEmit`, builds and films
  (one at a time for everybody); `browser.mjs` for pictures (two browsers at a time, closed again after use). Never leave
  a browser or a server running that nobody needs; stop only what you started yourself.
- Quick looks first: small pictures, few samples, the light at 512; the full light once at the end.
- `share.sh "Title" files...` commits those files and pushes them to the common branch after taking in the others' work.
  Share whenever something is finished and works, not at the end of the day. Files several people use (`materials.ts`,
  `surfaces.ts`, `kit.ts`, `person.ts`, `folk.ts`, `rooms/lib*.ts`): add to them, don't change what others rely on.
- A type check (`heavy.sh npx tsc --noEmit`) before sharing code. Two errors are known and not ours: the missing
  `barista` manifests in `tests/`.

## How to judge the work

Look at your own pictures as a stranger would, from where the camera really is (behind the learner's shoulder, about 1.6 to
2.2 m high, and in talks 1 m from a face), at the computer's and the phone's size, and moving things as a row of pictures
over time. Ask each time: would this pass as a frame of a good open-world game? What gives it away: things that float,
sink in or go through each other, straight edges without a bevel, even colour without wear, light without contact shade,
everything the same size or perfectly straight, hands and hair. Fix the worst thing first, then look again.

What went wrong before, so it need not again: a light map belongs to exactly its shapes (bake again after any change);
`npm`-style rounded corners used at inward corners leave holes; people in the air or 20 cm in the ground; feet that slide;
trees and lamps in the road; two flat faces in one plane that flicker; phone and computer tiers that were not both opened.

## Notes

Each job has a file in `tools/real/status/`: what is done, what is open, numbers (triangles, sizes, times). Keep it short
and up to date: it is how the others know.
