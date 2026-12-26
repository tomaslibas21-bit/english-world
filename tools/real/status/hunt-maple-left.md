no new light

# Maple Harbor · round two

I used `origin/realistic-sample` at `44a57e0fd`. I took “left” to mean what a learner can see or hear in the English cinematic game. I also checked files available to the loader but kept them separate from reachable scenes. People and clothes are observations only. No `tomas.md` in the hunt folder.

## Repaired

- **At street level the birds still belonged to Puerto Colibrí.** `sound/town.ts` asked for a great kiskadee and a flock of parrots with answering calls, played wind in palm blades at the original sites and sent the knife grinder and sweet-potato vendor past on timers. The English copy under `src/editions/en/game/real/` uses the actual Maple planting list for perches and broad leaf rustle. It drops the five old sounds from preloading and playback. No changes to the shared bank, voices or geometry. `EDITION=en node --import tsx --import ./tools/edition-hook.mjs tools/real/maple_sounds.ts` counts requests at the sound desk over 600 seconds with seed 71. Kiskadee 34 → 0, parrot 6 → 0, pipe 5 → 0, steam whistle 4 → 0, palm loop active → absent. Afterward 60 warbler, 25 gull and 83 wave calls, with wind, leaves, traffic and crowd loops still present. The English source is 770 bytes shorter than the shared file. When merging any other street sound changes check the English schedule too.

- **Airport, museum and bus station leaflet racks still advertised the Mexican town.** The three English rooms call `rooms/halls.ts:leaflets` (9 copies per rack). The first pictures by title were 2/0/3/4, 4/4/0/3/3 and 1/0/3/1 respectively. On the old six-photo sheet those include the temple (0), cenote (1), thatch (3) and decorated kiosk (4). In English `rooms/photos.ts` I reused the museum's existing lighthouse, sailboat and working boat prints. `maple/s7-prints.ts` takes just the text it uses and `rooms/room.ts` drops the old sheet request (55,358 bytes phone or 186,756 desktop). Rendered the actual rack draw callbacks for all 4 + 5 + 4 titles on canvas in Chromium and inspected the crops and lettering. No more photographs, no change to the rack or its light. Type check clean.
