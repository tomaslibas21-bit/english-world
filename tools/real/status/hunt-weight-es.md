no new light

# Puerto Colibrí · weight-es · round 2

Base `origin/realistic-sample` at `edb71bce7`. I used the 50 minutes and Spanish game in the assignment. The hour tests use scripted time. This machine has software graphics, so browser timings describe this machine, not an iPhone or a laptop. I count the main picture separately from the sun and personal shadow passes.

## Automatic quality after a pause

On a computer a slow stretch before hiding the tab counted towards the next drop. Four slow seconds, a second hidden with frames still arriving, then 1.25 s at 20 fps took the learner from Middle to Light. In the other direction, eleven fast seconds before a ten-second talk counted towards recovery. Only about a second of fast play after the quiet period put a busy machine back on Middle.

`src/game/real/pace.ts` now discards both runs and the unfinished second on an interruption. Choosing a step starts a fresh measurement too. No step, resolution, drawing or threshold changed. `npx tsx tools/real/check_pace.mts` failed both cases before and passes both now. The two interrupted traces stay at steps 3 and 2. A continuous slowdown still drops a step after five full samples and continuous recovery below the starting estimate still raises it after twelve. A short busy spell alone does nothing. Manual Full holds. A failed trial within three minutes still caps further automatic retries in that session.

The current computer step appears in Graphics when Settings opens (`ui/steps.ts`). There is no popup. On phones `cinematic.ts` has no Pace instance. Below the texture limit it hands pixel ratio back to `Game.adaptResolution` (two-second averages, quarter steps down to 1, three easy samples to go back up, up to 1.75 on High). That automatic pixel ratio is not shown. I left these controls and the first round's startup safeguards alone.
