# From "Go" to the first picture (taken 25 Dec 09:00)

Aim: with the title page open for 10 s or more the flight begins 5 s after "Go" on a computer, 3.5 s at a phone's size (now 14 to 15 and 10); pressed at once a third less than now; a phone downloads
at most 7 MB before the flight (now 10.9). Not one point of a picture may change. The shaders are the coordinator's part (materials' program keys, `paintSurfaces`, `warm`, `rehearse`, the environment's pictures, `farShade`).

## Step 1: the town's shapes are made beside the page (25 Dec 10:25)

`town/worker.ts` makes all shapes of the town (`town/shapes.ts`: the builder, the squares phones draw by, the panes, the ripples, the shade under things) while somebody still writes their name; the page only takes
them over (`townMeshes`, no copying). `town/ahead.ts` begins the worker, once: as soon as the title page stands still, or when the look starts without one. Where there is no worker, or it breaks, or it says nothing for 60 s,
the page makes the town itself as before.

| | before | after |
|---|---|---|
| the town on the page, this machine, without a browser (ms) | 6,000 to 8,000 | about 95, the longest piece 60 |
| `createStage`, a phone's start here (s, everything slow here: no graphics card) | 25.1 | 19.5 |
| handed over from the worker (MB, moved, not copied) | | 78 phone, 113 computer |
| code: the look's own file + the worker (KB, packed) | 445 | 420 + 230 (behind the title page) |

Proof that nothing changed: hashes of every array of every mesh, old way against new way: phone 1,175 meshes with 7,330 arrays, computer 1,230 with 7,660, the camera's obstacles, the shade, all lists: the same.
Pictures of six places the same (where people or late windows move, the old version differs from itself by as much). `check_light.mjs`: all five parts right. The first talk begins, also without a worker and with one that breaks.

### What others have to know
- **A new house needs nothing new.** `buildTown` (now `town/build.ts`) and `Kit` work as they did.
- **What the builder notes down for the page (signs, flags, panes, ramps, pots …) lies in `town/lists.ts`**, not in the file that fills it: the worker has its own copy of every file, so a list anywhere else stays empty on the page.
  Files that fill them pass them on (`export { SIGNS } from "./lists"`), so nobody has to look elsewhere. **`node tools/real/check_ahead.mjs`** (45 s, no browser) says "NOT SENT: …" for a list, or any variable of a file, that the page would miss.
- What the worker loads must not need the page: no `document`, no pictures, not the game's store. Lists of materials (`MORE` in `more.ts`), where plants stand (`green/where.ts`) and the pool's rim (`town/pit.ts`) have small files of their own for that.
- Panes are numbered by lot (its place in `LOTS`), because the page's materials don't exist beside it; `byHouse` in `town/glass.ts` translates.
- Tools that build the town in Node: `import { buildTown } from "../../src/game/real/town/build"`, no argument any more.

### Decisions
- The worker begins for everybody who has this look and the town chosen, not only for those who have been here: it costs work, but nothing to download except its code. Never where the browser says it should save data. Whoever picks the light mode ends it.
- Once the look has come for the shapes they are its own; the title page can't stop the worker any more.
