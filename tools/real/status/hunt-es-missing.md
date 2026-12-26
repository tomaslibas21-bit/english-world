no new light

# Puerto Colibrí · what survives the change of look

Spanish game at `origin/realistic-sample` (`44a57e0fd`). I count the things a player can distinguish or use. I counted 2,377 `.add(` calls in 114 TypeScript files in `src/game` and `src/editions/es/game`, excluding `real`, at the starting revision. I traced their parent groups and mode owners. Parts of one object, such as a car's doors and tyres or a character's limbs, go together. I exclude non-scene uses of `.add` such as vectors, sets and CSS classes. Paths start at `src/game/` unless stated. The board, truck, coconut and street prop work stays with the named owners. I took “Dan’s party” to mean both the indoor dinner and the Spanish party lesson in the garden.

### Travel and street signs

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Surf school ring and spreading halo | at (−44.6, −70.85) on sand while walking | now | surf/mode.ts tick and surf/play.ts marker → real/drive/marks.ts |
| Boat diamonds | on foot within 60 m, including the lanchas on the sand | now | rides/Rides.updateBoatMarkers → real/drive/marks.ts. See repair below |
| Motorboats, propellers, water mask | pier and beach | yes | real/sea/shore.ts Fleet follows Rides, sea/boats.ts masks water |
| Other lanchas | beached and offshore | yes | Fleet.of, sea/harbour.ts, positions from the actual ride list |
| Sailing, spray, wake | aboard | yes | sea/shore.ts sail and film |
| Bay boundary | afloat | partial | real/town/shore.ts has a line of fishing floats. These do not trace the game's three-sided rides/Rides.buoys boundary |
| Parked vehicle keys | walk up to an available parked car | yes | Rides.updateParkingKeys offers all within 15 m, real/drive/marks.ts shows nearest inside 5.5 m and restores the list |
| Convertibles | three starting cars | yes | real/drive/fleet.ts, real/drive/index.ts. The Drive prompt also works on these, keys are for parked models |
| Taxi job | start, decision, drop-off | yes | real/drive/marks.ts draws the ring, turning lane and stopBay |
| Taxi passenger | on a job | yes | real/cars/guest.ts and drive |
| Skid marks and spray | slide, sand, water | yes | real/drive/effects.ts |
| Parked car bodies | on the street | yes | real/drive/garage.ts and fleet |
| Road exit | leave town | yes | real/drive/lift.ts and desert |

### Player, people and prompts

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Tap on the ground | walking by touch in town, rooms or grotto | now | Game.clickMarker → real/guide.ts |
| Dotted path | guided walk | yes | guidance.ts, real/guide.ts draws the game's instances |
| Ring, column and stone | task goal, secondary marks | yes | withGuide in real/cinematic.ts, rooms/inside.ts, grotto/show.ts. Column fades close to the camera, ring hidden when reached |
| Player | walk, run, follow, jump, swim, climb | yes | Game.player.root → real/hero.ts, hero-move.ts, play.ts and water poses |
| Talk | by a named resident | yes | Game.npcLayer → real/town/people.ts and real/rooms/inside.ts. Names, topics, captions and Talk remain HUD |
| Other staff | at a counter, one-line greeting | neither | `src/editions/es/content/ambient.ts` defines empty STAFF_LINES |
| Passing pedestrian | walking routes | yes | ambient.ts → real/drive/walkers.ts, town/people.ts |
| Walkers with dog | in the street | yes | ambient.ts and dog.ts → real/life/pets.ts. Different population |
| Bump | pass too close | yes | Game.react, drive/walkers.ts follows the walker’s position and heading, response via StreetLife |
| Overhear | walk past a pair | yes | street/world.ts, Game.streetChatterNow, real/town/people.ts |
| Street encounter props | dog, lead, bag, spilled fruit, shining coin, thread, hand props, birds | separate | street/world.ts → real/town/strangers.ts, strangers brief |
| Pigeons | square, ground and in flight | yes | Game.pigeons → real/life/flocks.ts. Eight in the old test, 12 phone or 24 PC in the new flock |
| Incoming call | phoneDueNow, answer or decline | yes | Game.phone, real/cinematic.ts phone.shoot. Same HUD |
| New message | textsDueNow, read | yes | Game.texts, shared HUD |
| Friend meeting | following an invitation | yes | phone/meeting.ts → real/town/friend.ts via TownView.friend |
| Gift in hand | session earns a keepsake | yes | keepsake.ts → real/gifts.ts via TownView.gift |
| Visitor bench | Sit, Stand up next to Renata | bench only | Game.benchReturn, real/town/props.ts and parts.ts |
| Notice board | approach its front | separate | Game.nearest, noticeboard/posting.ts, es-boards |
| Poster | face a board, Read | separate | ads/board.ts, ads/world.ts and readingView.ts, es-boards |
| Loudspeaker truck | passes on the road | separate | ads/truck.ts, es-truck |
| Outdoor door | within 3 m on foot | yes | town.doors → real/town/fronts.ts, buildings.ts. Door label from Game.updateHud |
| Indoor exit | within 1.8 m of exit | yes | world/interiors.ts → real/rooms/parts.ts entrance. Cave has separate exits |
| Jump, run, camera, map, menu, phone, radio | HUD controls | yes | Common game controls and overlays. Riding and activity controls use each mode’s state |

### Activities and their buttons

The action inventory follows `Game.updateHud`, `interact`, the mode prompts and the extra actions on taps. A shared prompt is evidence of a trigger. The last column names what draws its subject. `games/`, `drive/`, `town/`, `rooms/` here are under `real/`.

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Barista shift | Café counter, within 1.2 m | yes | barista/mode.ts adds the station, guest, cup, order and food. games/barista.ts, barista-things and barista-pour, games/marks.ts moves the controls |
| Karaoke | café stage, 1.2 m | yes | karaoke/stage.ts, microphone on hand → rooms/cafe.ts, games/karaoke.ts |
| Exercise | inside GYM_MAT radius | yes | gym/entry.ts, poses.ts → rooms/gimnasio.ts, games/gym.ts and exercises.ts |
| Billiards | table spot, 1.07 m | yes | billiards/table.ts, cue in Game.spawnNpc → rooms/billiards.ts, games/billiards.ts and felt.ts |
| Arcade | each nearby cabinet, ahead of the exit | yes | arcade/props.ts → games/arcade.ts and arcade-things.ts, cabinetPoint prompt |
| Film tickets | museum counter | yes | CINEMA_TICKETS in Game, rooms/museum.ts |
| Watch | museum by CINEMA_SEAT | yes | cinema/mode.ts, film.ts and puppets.ts → games/cinema.ts screen and seats |
| Public phone | station near STATION_PHONE.markZ | yes | world/interiors.stationPhone → rooms/station.ts |
| Passport | town hall 1.55 m of (0, 0.1) | yes | Game passportPrompt, rooms/townhall.ts |
| Browse | library display within 1.15 m | yes | world/libraryRoom.ts LIBRARY_STOPS, rooms/biblioteca.ts |
| Per-book covers | on that display if shelf data returns | partial | library/jackets.ts adds library-jackets, the look paints its own books. See below |
| Sit, read, stand | within 1.15 m of either armchair’s approach | yes | library/readingSeat.ts → games/reading.ts, LIBRARY_CHAIRS by index |
| Play ball | hotel pool within 1.55 m after lesson | yes | pool/mode.ts ball and timing marks → real/pool/scene.ts, including spread, aim and ready |
| Lotería | join by talking at the square | yes | loteria/scene.ts table, cards, lit and unlit markers and cast → games/loteria.ts and town/square.ts |
| Surf lesson | board rack, paddleboards and kayak at west beach | yes | surf/play.ts reach → town/beach.ts, real/surf/scene.ts coach, learner, boards, wave and controls |
| Cenote tour | accept by talking | yes | cenoteTour/animals.ts and mode.ts, real/sea/tour.ts |
| Drive a taxi | within 2.5 m of marker | yes | taxi/mode.ts → drive/marks.ts and drive/talk.ts |
| Drive, Sail, get out | Rides.near on foot or aboard | yes | Game chooses nearest, drive/index.ts, real/sea/shore.ts |
| Climb out | swimming beside pier | yes | Rides.climbOut, real/town/shore.ts |
| Road game | road exit, choice and run | yes | road/props, track, gates, view, lift → drive/lift.ts and real/desert |
| Sea game | offshore word course | yes | sea/view, backdrop, buoys → real/sea/run.ts, isles.ts and marks.ts lane boards and word overlay |
| Camera and answers | photowalk find, aim and snap | yes | Game passes quests.aim and spots to real/cinematic.ts finder |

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

**Did my tap land?** At (17, −21.5), tapping the paving at (17, −25) put a white ring into the main scene for 600 ms. The town draws only the guide and ride marks on top of its own picture. Its regular ring shader also expects a radius of 0.93 m, well outside this ring’s 0.25–0.40 m. Game.clickMarker now sends this one to the guide when the Spanish cinematic camera is in use, removes it from its actual parent, and real/guide.ts preserves the scale, fade and floor height. The check exercises both a room and raised pavement, including restoration after drawing.

**Where does the lesson start?** surf/mode.ts adds the ring and halo through the old scene host. The look only requested the scene of an active surf lesson. Game.ts now passes the existing marker beside the ride markers in real/drive/game.ts. real/drive/marks.ts includes it when the game shows it. No copy of the marker, timer or lesson rules. The same check failed on “surf school start” before the change. It passes both editions for visible, hidden and restored state.
