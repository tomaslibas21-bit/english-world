# The live Maple Harbor in the realistic look: what holds for every order

English Master's town, **Maple Harbor** (English, a harbour town in New England), is live from the branch `main`. Its realistic look ("cinematic",
three.js) was built in another project and has been brought over the live game on the branch **`mh/live`**. The streets, 25 rooms, the island, the
surf school, Slate Cove and its caves stand. What the live game has beyond that is in `live-list.md`; each order beside this file takes one piece of it.

You have **ninety minutes** (after eighty: report, last push, last word; your machine can be taken away at any moment). Your order names the files that are yours: others work at the same time on theirs. Read this page, your order and the
head of every tool you use. `tools/real/WORKING.md` explains the look in more depth.

## Your machine

    cd /workspace/english-world && git fetch origin mh/live && git worktree add -B hunt/live-NAME /workspace/live FETCH_HEAD
    (cd /workspace/english-world && npm i --no-save --no-audit --no-fund playwright-core@1.66.1 esbuild@0.28.2)
    cd /workspace/live && ln -s /workspace/english-world/node_modules node_modules
    export CHROME=/usr/bin/chromium BROWSERS=2 REAL_EDITION=en REAL_PORT=5211 GAME_PORT=5311
    nohup node node_modules/vite/bin/vite.js --config tools/real/sample.config.ts > /tmp/look.log 2>&1 &     # the look's own pages: streets and rooms, without the game
    VITE_WORLD_STYLES=1 nohup npx vite --port 5311 --strictPort > /tmp/game.log 2>&1 &                       # the game: http://localhost:5311/?style=cinematic

`NAME` is the name of your order's file without `live-`. There is no graphics card: a picture takes seconds to a minute. Voices aren't in the
repository; a missing voice is no finding.

| To see | Command |
|---|---|
| the streets, the beach, the island, Slate Cove from anywhere | `node tools/real/town_at.mjs OUT '{"a":[[x,y,z],[x,y,z],55]}' "--q=exits=1&cove=1"` (eye, what it looks at, angle; `--phone`: quicker) |
| a room from anywhere | `node tools/real/room.mjs OUT ROOM '{"name":"door","cam":[0,1.7,5.4],"look":[-0.5,1.5,-4]}' --guests` (`--raw`: a room whose light isn't made yet) |
| the game itself at a place of your choice | `node tools/real/play_at.mjs OUT '[["wait",0,3],["in","station",25],["key","w",2]]' --place=town,0,-8,3.14 --phone` |
| what a room of the live game has and the look doesn't | `node --import tsx --import ./tools/edition-hook.mjs tools/real/plan_room.ts ROOM` |
| walls one runs into and things one walks through | `node --import tsx --import ./tools/edition-hook.mjs tools/real/fit_room.ts ROOM --list` |

Lengths are metres. In the streets x runs east, z south, the sea is at z < −70; in a room x runs right and z towards the door. `rot` 0 looks along +z.

## Rules

1. **With the look switched off the live game stays exactly as it is.** Its own files (everything outside `src/game/real/` and `tools/real/`) only
   change where your order says so, and then only so that they tell the look something. Nothing of the look may be loaded without it.
2. **Fixed shapes and their light.** Streets, houses and rooms carry a baked light map that fits exactly their shapes, and you can't bake here.
   So new things in the streets are built as *loose* things that take the light lying over the ground, as `src/game/real/west/cove.ts` and
   `src/game/real/drive/exits.ts` do it: a `Kit` of their own, `materials({ ...look, lightMap: null, open: true })`. Rooms are baked anew after you:
   build the room's fixed shapes as they should be, look at them with `--raw`, and name the room in the first line of your report.
3. **Weight**: a street picture stays under 515,000 triangles on phones and 1,600,000 on computers. No pictures from outside, no fonts, no
   libraries; shapes and surfaces are made in code (`kit.ts`, `more.ts`, `maple/`). At most 50 KB more to download for your order.
4. The townspeople's bodies, faces and clothes, what is said in the talks, and the recordings are not yours. A new person gets a stand-in from those who exist.
5. New England at the start of fall, a working harbour, houses of around 1900. No real brands, no real people. Every word one can read is English and correct.
6. Before you hand over: `npx tsc --noEmit -p .` prints nothing new, `npx vitest run tests/real-` passes, `VITE_WORLD_STYLES=1 npx vite build` works.
   Look at your own pictures at full size, as a stranger would, on a computer's and on a phone's shape.

## Handing over

- Each finished step is a commit with a title of one line and nothing else. **Push at least every ten minutes** to your own branch:
  `git push origin HEAD:refs/heads/hunt/live-NAME`. Never push to `main` (it goes live at once), `mh/live` or any other branch. Open no pull request.
- `tools/real/status/live-NAME.md`: first line "needs new light: …" or "no new light"; then what stands now, how you know, and what is left.
- Your last message: the branch, its last commit, that first line, and one sentence on what a learner sees now that wasn't there before.
