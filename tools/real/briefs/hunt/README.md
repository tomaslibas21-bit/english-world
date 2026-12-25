# The bug hunt: what holds for everyone

Two games stand on this one branch, `realistic-sample`, and share nearly all their code: **Puerto Colibrí** (Spanish, a small beach
town in Caribbean Mexico) and **Maple Harbor** (English, a harbour town in New England). People learn a language in them by walking
about, going into 26 rooms and talking to those who live there. Many learners are over 40; many play on a phone, some on an old
one. The realistic look ("cinematic", three.js) is new and nearly finished. Now it is to become sound: you take one part of it, look
for what is wrong or weak, prove it, repair it, prove that it is repaired.

Your part is one of the files beside this one. Read `tools/real/WORKING.md` first (its rules hold), then your part, then the notes it names.

## Your machine

You have it for yourself (five cores, 19 GB, Chromium, no graphics card: pictures are worked out by the processor and take a while).

    cd /workspace/english-world && git fetch origin realistic-sample && git worktree add -B hunt/NAME /workspace/look FETCH_HEAD
    (cd /workspace/english-world && npm i --no-save --no-audit --no-fund playwright-core@1.66.1 esbuild@0.28.2)
    cd /workspace/look && ln -s /workspace/english-world/node_modules node_modules
    export CHROME=/usr/bin/chromium BROWSERS=2 REAL_PORT=5211 GAME_PORT=5311
    VITE_EDITION=es nohup npx vite --config tools/real/sample.config.ts > /tmp/look.log 2>&1 &        # the look's own pages: rooms, streets, small games one at a time
    VITE_EDITION=es VITE_WORLD_STYLES=1 nohup npx vite --port 5311 --strictPort > /tmp/game.log 2>&1 &   # the game itself: http://localhost:5311/?style=cinematic

`VITE_EDITION=en` (and other ports) for Maple Harbor. `NAME` is the name of your part. The recordings are not in the repository and
their site can't be reached: a missing voice is no finding.

## How to look

| What | With |
|---|---|
| a room from any place, by the walking camera, from above | `node tools/real/room.mjs OUT ROOM '{"name":"door","cam":[0,1.7,5.4],"look":[-0.5,1.5,-4]}'` (`--guests`, `--phone`, `--hero=woman`) |
| the streets from any place | `node tools/real/town_at.mjs OUT '{"a":[[x,y,z],[x,y,z],55]}'` (`--phone`: much quicker here) |
| the game from a place of your choice, step by step | `node tools/real/play_at.mjs OUT '[["wait",0,3],["in","gym",12]]' --place=town,0,-8,3.14 --phone` |
| movement, 1/60 s a picture however slow the machine is | `node tools/real/steps.mjs …` |
| the whole game, situation after situation, by itself | `node tools/real/through.mjs OUT TURNS.json "s72-cafe" --phone` (a built version) |
| a player who does things at random and writes down what goes wrong | `node tools/real/robot.mjs OUT MINUTES NUMBER --phone --only=…` (a built version) |
| the small games by themselves | `games.mjs`, `loteria.mjs`, `surf-game.mjs`, `pool_shots.mjs` |
| walking, ways, cameras, movement in numbers, without a browser, in seconds | `npx tsx tools/real/walk_town.ts`, `reach.ts`, `check_room.ts`, `check_camera.ts`, `stands.ts`, `stay.ts`, `gait.ts`, `springs.ts` |

Every tool explains itself in its first lines. Numbers first, pictures where only eyes can tell. Look at every picture yourself, at
full size and in crops, as a stranger would. When a tool you need isn't there, write it (short, in `tools/real/`, with two lines on
top that say what for and how).

## What counts, and how to go about it

1. **Worst first.** What stops a learner (stuck, black, silent, frozen, a button that can't be reached) before what looks wrong,
   what looks wrong at a place everybody passes before what only an artist sees.
2. **Proof before repair**: a small program, a number, a picture, or the path through the code. What can't happen isn't repaired.
   No rewriting to taste, no new layers: the least change that cures it, in the style of the file.
3. **Look elsewhere for the same mistake.** Most mistakes were made more than once: find all of them, cure them together.
4. Where a small check can hold it for good, leave one.
5. **Proof after repair**, and `npx tsc --noEmit -p . | grep -v audio` prints nothing.
6. A light map belongs to exactly its shapes: fixed shapes of rooms and streets, lamps and windows only change where it must be, all of
   a place together, and you name the place as one that needs new light. Loose things, colours, surfaces, words can change freely.

## Not yours

- The townspeople (`cast.ts`, `cast/`, `folk.ts`, `folk/`, `person.ts`, their faces, hair and clothes): others work there. Write down what you see.
- What the conversations say, the lessons, the recordings. A sign that doesn't fit what is said beside it is a finding: the sign changes, not the talk.
- The game's own files outside `src/game/real/`, unless a mistake of the look can be cured nowhere else; with the look switched off the game stays exactly as it was.
- Limits: no more triangles than now (phone 515,000 in any picture, computer 1,600,000), no longer shaders, no lower resolution, no files from outside, at most 50 KB more to download.
- No real brands, no real people, nothing from other games.

## Handing over

- Commit every finished repair by itself: a title of one line, no other text, no pictures. **Push at least every ten minutes**:
  `git push origin HEAD:refs/heads/hunt/NAME`. Your machine may be gone without warning, only what is pushed counts.
- **Never push to any other branch. Never touch `main`, `spanish-edition` or `realistic-sample`. Open no pull request.**
- Your report grows with the work, in `tools/real/status/hunt-NAME.md`: worst first; for each point what went wrong and for whom, how you know, what
  you changed (file), how you know it is cured; then what you found but didn't repair, and why; then what you looked at and found sound. In the first line: places that need new light, or "no new light".
- Your last message: the branch, its last commit, that first line, and the three findings that matter most.
