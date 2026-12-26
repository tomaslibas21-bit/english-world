no new light

# Maple Harbor · round two

I used `origin/realistic-sample` at `44a57e0fd`. I took “left” to mean what a learner can see or hear in the English cinematic game. I also checked files available to the loader but kept them separate from reachable scenes. People and clothes are observations only. No `tomas.md` in the hunt folder.

## Repaired

- **At street level the birds still belonged to Puerto Colibrí.** `sound/town.ts` asked for a great kiskadee and a flock of parrots with answering calls, played wind in palm blades at the original sites and sent the knife grinder and sweet-potato vendor past on timers. The English copy under `src/editions/en/game/real/` uses the actual Maple planting list for perches and broad leaf rustle. It drops the five old sounds from preloading and playback. No changes to the shared bank, voices or geometry. `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple_sounds.ts` counts requests at the sound desk over 600 seconds with seed 71. Kiskadee 34 → 0, parrot 6 → 0, pipe 5 → 0, steam whistle 4 → 0, palm loop active → absent. Afterward 60 warbler, 25 gull and 83 wave calls, with wind, leaves, traffic and crowd loops still present. The English source is 770 bytes shorter than the shared file. When merging any other street sound changes check the English schedule too.
