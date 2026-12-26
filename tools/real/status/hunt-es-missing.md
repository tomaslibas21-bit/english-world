no new light

# Puerto Colibrí · what survives the change of look

Spanish game at `origin/realistic-sample` (`44a57e0fd`). I count the things a player can distinguish or use. Parts of one object, such as a car's doors and tyres or a character's limbs, go together. I exclude non-scene uses of `.add` such as vectors, sets and CSS classes. Paths start at `src/game/` unless stated. The other four orders are recorded here and left to their owners.

### Travel and street signs

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Boat diamonds | on foot within 60 m, including the lanchas on the sand | now | rides/Rides.updateBoatMarkers → real/drive/marks.ts. See repair below |
| Motorboats, propellers, water mask | pier and beach | yes | real/sea/shore.ts Fleet follows Rides, sea/boats.ts masks water |
| Other lanchas | beached and offshore | yes | Fleet.of, sea/harbour.ts, positions from the actual ride list |
| Sailing, spray, wake | aboard | yes | sea/shore.ts sail and film |
| Bay boundary | afloat | partial | real/town/shore.ts has a line of fishing floats. These do not trace the game's three-sided rides/Rides.buoys boundary |
| Parked vehicle keys | walk up to an available parked car | yes | Rides.updateParkingKeys offers all within 15 m, real/drive/marks.ts shows nearest inside 5.5 m and restores the list |
| Convertibles | three starting cars | yes | real/cars/fleet.ts, real/drive/index.ts. The Drive prompt also works on these, keys are for parked models |
| Taxi job | start, decision, drop-off | yes | real/drive/marks.ts draws the ring, turning lane and stopBay |
| Taxi passenger | on a job | yes | real/cars/guest.ts and drive |
| Skid marks and spray | slide, sand, water | yes | real/drive/effects.ts |
| Parked car bodies | on the street | yes | real/cars/garage.ts and fleet |
| Road exit | leave town | yes | real/drive/lift.ts and desert |

### Things said or done during a conversation

I checked Spanish situation calls to `c.event` against `session.ts`, `Game.onSessionEvent`, `convEvents.ts` and `kit/modes.ts`. Yes includes shared UI or sound. A script event with no visible effect in either style is marked separately. The recordings were unavailable.

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| call | dial another person | yes | Ring and caller toast in convEvents |
| incoming-call | second caller | yes | Same ring and a named toast |
| hold-music | on hold | yes | Timed waiting toast only |
| voicemail | recording starts | yes | Recording instructions toast |
| phone-buzz | e.g. s84 evening | yes | Timed ring, no object added |
| beep | on the phone | yes | Sound cue |
| hang-up | end of call | yes | Soft sound |
| knock | arrival at door | yes | Knock and toast |
| enter | someone walks over | yes | Name in toast, event spawns no actor |
| taste | kitchen | yes | Tasting toast, no extra prop |
| plant | office accident | yes | Fall sound, no moving plant in either |
| screen | wrong review tab | yes | Toast for Ben's review |
| outro | end of scene | yes | Summary toast |
| dialogue-pause | before a line | yes | Session waits before pushing line |
| pay | purchase | yes | Coin sound |
| give | receive an item | yes | Game shows givenItem toast. Keepsakes depend on session end |
| mark-map | directions | yes | Location toast and map hint |
| mark-location | directions | yes | Same handler |
| sign | signing papers | yes | Signature toast |
| taxi-ride | after conversation | yes | pendingRide → ride, travel banner then reposition |
| bus-ride | after buying a ticket | yes | Same fade and arrival path, neither game puts a learner in a moving bus |
| board | plane | yes | Flight banner and return to AIRPORT_EXIT |
| go | legacy transfer | yes | Taxi handler, no direct Spanish call found |
| photowalk | accept in town | yes | photowalk/mode.ts, shared clues, cinematic finder |
| directions-asked | street question | yes | photowalk/mode.ts counts it, no new scene |
| directions | answer | yes | Same mode sets destination and UI, guidance.ts → real/guide.ts |
| alux-pass | grotto guardian | yes | Game calls cave.pass, gate state reaches real/grotto |
| tree-heard | heart of grotto | yes | Game calls cave.treeHeard, stones enabled again |
| ruins-pepe | Rosario mentions Pepe | yes | Arms ruinsDiscovery.ts for a half-second look within 2 m. See west/ruins.ts and west/iguana.ts |
| surf | lesson | yes | Game.pendingSurf then surf/mode.ts and real/surf/scene.ts |
| billiards | accept group | yes | billiards/mode.ts, real/games/billiards.ts |
| pool | accept | yes | pool/mode.ts, real/pool/scene.ts |
| loteria | accept | yes | loteria/mode.ts and cinematic round |
| cenote-tour | choose plan | yes | cenoteTour/entry.ts and real/sea/tour.ts read the same animals |
| cocos-mission | Don Polo | separate | Game.cueCocosMission, es-coconut |
| cocos-show | coconut preparation | no | cocosShow.ts adds to original scene, es-coconut |
| drive | p25 test drive | neither | No handler in Game or modes |
| phone | p25 rival | neither | Different from a call session |
| handshake | p25 deal | neither | No event-driven pose |
| follow | s69 offer to walk | neither | No follow action wired to the event |
| fuel | s71b filling up | neither | No fuel action wired to the event |
| serve | s72 order, s77 haircut, s35 workout | neither | No event-driven object |
| text-message | p29 landlord | neither | No handler here. The scheduled text system is separate |
| meeting-outcome | p27 ends | neither | No direct event display, distinct from the physical meeting |

## Brought back

**Which boat can I take?** At (12, −64) in the unstyled game, `rides.marks` had seven instances and one draw. Near (15.7, −68.5) the Sail button and diamonds were visible together. The look took `parkingKeys` and the taxi objects but left `marks` in the old scene. Added the game's instanced mesh to the same extra pass in `real/drive/marks.ts` in Spanish. Its positions, bob, range, visibility and mounting rules stay with Rides. No new geometry, material, shader or asset. `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_missing.ts` failed before and now passes for seven, hidden and zero markers, including cleanup. Also passed with `en` for the unchanged path.
