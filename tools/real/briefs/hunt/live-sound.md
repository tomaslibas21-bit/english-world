# Order: how the new places sound

Read `live-README.md` first. Branch `hunt/live-sound`.

**Now**: the look makes its own sounds, without recordings (`src/game/real/sound/`: steps by the ground one walks on, rooms, wind, sea, cars). The places that came with the live game have none of their own: Slate Cove, the surf school, the lighthouse island and its jetty, Harbor Road's bend round the hotel.

**Wanted**
1. **Steps**: trodden shingle on the cove's paths, short turf, slate on the stair and round the ring, hollow boards on the jetty and in the surf hut, gravel on the island, asphalt on the bend (`BENDS[2]` in `town/plan.ts`), brick on the promenade. The learner's, and those of others who pass.
2. **Places**: at the cove the wind in the arch and the grass, the swell working in the rocks below the headland (louder towards x -140, z -72), gulls; at the surf school the boards knocking, a radio far off, breakers; on the island the wind round the tower, a rope against the mast, the lamp's motor close to the door, a bell buoy far out.
   Before the two cave mouths a breath of cool air and drops from inside.
3. Everything quiet enough that a voice is always understood (the game lowers the surroundings while somebody speaks: `sound/index.ts`), and nothing that repeats audibly within a minute.
4. The rooms: the Town Hall has its sounds already in `sound/rooms.ts`; the station's telephone rings now and then, the airport's coffee stand hisses.

**Your files**: `src/game/real/sound/`.

**How to look and listen**: the sounds are worked out by numbers: `tools/real/sound*.mjs` and `tools/real/briefs/hunt/sound.md` on the branch `realistic-sample` show how to write them to a file and measure them (loudness, silence, clicks). Listen to nothing you can't measure: give peak, loudness in LUFS and the spectrum's middle for each new sound.

**Done when**: a walk from the hotel to the ring and up the stair, written to a file, has the right step for every ground and no click, no sound is louder than the sea at the promenade, and the page fetches nothing new for it. First line of the report: `no new light`.
