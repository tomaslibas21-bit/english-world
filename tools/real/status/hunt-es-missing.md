no new light

# Puerto Colibrí · what survives the change of look

Spanish game at `origin/realistic-sample` (`44a57e0fd`). I count the things a player can distinguish or use. I counted 2,377 `.add(` calls in 114 TypeScript files in `src/game` and `src/editions/es/game`, excluding `real`, at the starting revision. I traced their parent groups and mode owners. Parts of one object, such as a car's doors and tyres or a character's limbs, go together. I exclude non-scene uses of `.add` such as vectors, sets and CSS classes. Paths start at `src/game/` unless stated. The board, truck, coconut and street prop work stays with the named owners. I took “Dan’s party” to mean both the indoor dinner and the Spanish party lesson in the garden. “Now” means restored or made legible in this branch. Where an event produces no picture in either Spanish style I say so explicitly. Other briefs’ rows describe my starting revision.

### Travel and street signs

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Surf school ring and spreading halo | at (−44.6, −70.85) on sand while walking | now | surf/mode.ts tick and surf/play.ts marker → real/drive/marks.ts |
| Boat diamonds | on foot within 60 m, including the lanchas on the sand | now | rides/Rides.updateBoatMarkers → real/drive/marks.ts. See repair below |
| Motorboats, propellers, water mask | pier and beach | yes | real/sea/shore.ts Fleet follows Rides, sea/boats.ts masks water |
| Other lanchas | beached and offshore | yes | Fleet.of, sea/harbour.ts, positions from the actual ride list |
| Sailing, spray, wake | aboard | yes | sea/shore.ts sail and film |
| Bay boundary | afloat | now | real/town/shore.ts real-offing follows all three edges of rides/Rides.buoys |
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
| Other staff | at a counter, one-line greeting | no | Neither style. `src/editions/es/content/ambient.ts` defines empty STAFF_LINES |
| Passing pedestrian | walking routes | yes | ambient.ts → real/drive/walkers.ts, town/people.ts |
| Walkers with dog | in the street | yes | ambient.ts and dog.ts → real/life/pets.ts. Different population |
| Bump | pass too close | yes | Game.react, drive/walkers.ts follows the walker’s position and heading, response via StreetLife |
| Overhear | walk past a pair | yes | street/world.ts, Game.streetChatterNow, real/town/people.ts |
| Street encounter props | dog, lead, bag, spilled fruit, shining coin, thread, hand props, birds | yes | street/world.ts → real/town/strangers.ts lay and HOLDS. Some still use the old props, strangers brief |
| Pigeons | square, ground and in flight | yes | Game.pigeons → real/life/flocks.ts. Eight in the old test, 12 phone or 24 PC in the new flock |
| Incoming call | phoneDueNow, answer or decline | yes | Game.phone, real/cinematic.ts phone.shoot. Same HUD |
| New message | textsDueNow, read | yes | Game.texts, shared HUD |
| Friend meeting | following an invitation | yes | phone/meeting.ts → real/town/friend.ts via TownView.friend |
| Gift in hand | session earns a keepsake | yes | keepsake.ts → real/gifts.ts via TownView.gift |
| Visitor bench | Sit, Stand up by Información Turística | now | Game.benchReturn, real/town/props.ts, parts.ts and real/cinematic.ts |
| Newspaper reader | end of visitor bench at (−48.45, −17.5) | no | ambient.ts:458 reserves that spot. real/town/people.ts has other sitters |
| Renata | visitor centre pavement at (−52.4, −14.75) | yes | src/editions/es/content/townQuests.ts, real/town/extras.ts |
| Notice board | approach its front | no | Game.nearest, noticeboard/posting.ts, es-boards |
| Poster | face a board, Read | no | 13 in src/editions/es/game/ads/spots.ts, ads/board.ts, ads/world.ts and readingView.ts, es-boards |
| Loudspeaker truck | passes on the road | no | ads/truck.ts, es-truck |
| Outdoor door | within 3 m on foot | yes | town.doors → real/town/fronts.ts, buildings.ts. Door label from Game.updateHud |
| Indoor exit | within 1.8 m of exit | yes | world/interiors.ts → real/rooms/parts.ts entrance. Cave has separate exits |
| Library entrance and exit | library on either side of the door | yes | Game libraryDoor prompt, real/town/fronts.ts and real/rooms/biblioteca.ts |
| Swim and dive controls | over deep water | yes | Game.updateHud ride set to swim or dive, real/sea/shore.ts and under.ts |
| Jump, run, camera, map, menu, phone, radio | HUD controls | yes | Common game controls and overlays. Riding and activity controls use each mode’s state |

### Activities and their buttons

The action inventory follows `Game.updateHud`, `interact`, the mode prompts and the extra actions on taps. A shared prompt is evidence of a trigger. The last column names what draws its subject. `games/`, `drive/`, `town/`, `rooms/` here are under `real/`.

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Barista shift | Café counter, within 1.2 m | yes | barista/mode.ts adds the station, guest, cup, order and food. games/barista.ts, barista-things and barista-pour, games/marks.ts moves the controls |
| Karaoke | café stage, 1.2 m | yes | karaoke/stage.ts, microphone on hand → rooms/cafe.ts, games/karaoke.ts |
| Exercise | inside GYM_MAT radius | yes | gym/entry.ts, poses.ts → rooms/gimnasio.ts, games/gym.ts and exercises.ts |
| Billiards | table spot, 1.07 m | yes | billiards/table.ts → rooms/billiards.ts, games/billiards.ts and felt.ts. Play pool at (−0.25, 1.65) |
| Don Memo's cue in hand | standing by the table before a game | no | Game.ts adds billiards-owner-cue to his right hand. A guest has a cue in rooms/billiards.ts. Memo gets his when games/billiards.ts starts |
| Choose a game, Carretera del Desierto | pool-hall at (3.011, 3.612) | yes | arcade/cabinets.ts, props.ts → rooms/billiards.ts, games/arcade.ts and arcade-things.ts. Checked label and machine |
| Choose a game, Billar | pool-hall at (3.972, 3.604) | yes | same path, second cabinet and label verified |
| Film tickets | museum counter (−5.55, 4.6) | yes | CINEMA_TICKETS in Game, rooms/museum.ts. Movie tickets shown at Iván’s desk |
| Sit down and watch | museum at (4.23, −3) beside CINEMA_SEAT | yes | cinema/mode.ts, film.ts and puppets.ts → games/cinema.ts. Sit down with Una ola, por favor on screen |
| Public phone | station at (−5.2, 6.65) | yes | world/interiors.stationPhone → rooms/station.ts. Call in front of Teléfono público |
| Passport | town hall within 1.55 m of (0, 0.1) | yes | Game passportPrompt, rooms/townhall.ts. Abrir el pasaporte at the desk |
| Browse | library display within 1.15 m | yes | world/libraryRoom.ts LIBRARY_STOPS, rooms/biblioteca.ts |
| Per-book covers | on that display if shelf data returns | no | library/jackets.ts adds library-jackets, the look paints its own books. See below |
| Sit, read, stand | within 1.15 m of either armchair’s approach | yes | library/readingSeat.ts → games/reading.ts, LIBRARY_CHAIRS by index |
| Play ball | hotel pool within 1.55 m after lesson | yes | pool/mode.ts ball and timing marks → real/pool/scene.ts, including spread, aim and ready |
| Lotería | join by talking at the square | yes | loteria/scene.ts table, cards, lit and unlit markers and cast → games/loteria.ts and town/square.ts |
| Surf lesson | board rack, paddleboards and kayak at west beach | yes | surf/play.ts reach → town/beach.ts, real/surf/scene.ts coach, learner, boards, wave and controls |
| Cenote tour | accept by talking | yes | cenoteTour/animals.ts and mode.ts, real/sea/tour.ts |
| Drive a taxi | within 2.5 m of marker | yes | taxi/mode.ts → drive/marks.ts and drive/talk.ts |
| Drive, Sail, get out | Rides.near on foot or aboard | yes | Game chooses nearest, drive/index.ts, real/sea/shore.ts |
| Climb out | swimming beside pier | yes | Rides.climbOut, real/town/shore.ts |
| Road game | road exit, choice and run | yes | road/props, track, gates, view, lift → drive/lift.ts and real/desert |
| Driver and passenger | getting a lift on the road | yes | road/lift.ts → drive/lift.ts, desert/car.ts and cars/riders.ts |
| Ghost of best run | road race | yes | road/view.ts ghost → desert/car.ts ghostly and desert/desert.ts |
| Mountains, road tiles, signs, sky and cacti | desert run | yes | road/props.ts, track.ts and view.ts → desert/land.ts, sky.ts, things.ts and flora.ts |
| Three word gates | approaching and passing each answer | yes | road/gates.ts → desert/gates.ts |
| Speed streaks, dust and right answer burst | driving, boost and finish | yes | road/view.ts → desert/dust.ts step and cheer |
| Sea game | offshore word course | yes | sea/view, backdrop, buoys → real/sea/run.ts, isles.ts and marks.ts lane boards and word overlay |
| Rider, scenery, spray, wake and birds | offshore run | yes | sea/view.ts → sea/run.ts copies the wing instances and sea/shore.ts draws the moving boat and water |
| Gold sparks | cross a sea gate correctly | now | sea/mode.ts answer → SeaView.celebrate → sea/run.ts, sea/marks.ts answerSparks |
| Extra bow spray and sky pulse | same reward | now | sea/view.ts and sea/backdrop.ts → sea/run.ts, sea/shore.ts fan, desert/sky.ts flash |
| Camera and answers | photowalk find, aim and snap | yes | Game passes quests.aim and spots to real/cinematic.ts finder |

### Outdoors

The sources are Game.ts, ambient.ts, world/town.ts and world/mexican.ts unless named. Paths in the last column are under real/. “Yes” means the thing or its local equivalent is visible. It does not imply the same placement of every chair, plant or shop decoration.

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Red convertible for sale | P25 at (99.25, 50.9), also outside the lesson | now | addMaggiesCar → drive/fleet.ts, stage.ts |
| SE VENDE | by Margarita | now | Spanish theme.ts → town/south.ts, town/signs.ts |
| Party directions | between house numbers 12 and 24, street approach | now | addBackyard → town/south.ts |
| Garden gathering | Ximena and Marcos, s63 | yes | town/south.ts gate and stepping stones, town/props.ts garden table and flags, town/people.ts |
| Balloons on the gateposts and pitcher service | party decorations | no | no equivalent set at the side gate and on the cloth in town/props.ts. There is a grill and drinks table in the approach yard |
| First arrival, plane | airport, fly-in | yes | arrival.ts, arrive.ts, air.ts and town/east.ts |
| Airport forecourt, taxi queue and dispatch booth | outside arrivals | yes | town/east.ts, town/props.ts |
| Sky, sun, clouds, haze | town, flight, light in rooms | yes | stage.ts, far/, rooms/inside.ts. Own environment and shadows |
| Pavements, crossings, road paint, speed bumps | town | yes | town/ground.ts, streets.ts and decals.ts |
| Road exit markers | east and west | yes | world/roadExit.ts → drive/exits.ts, lift.ts and desert/ |
| Bus stop, shelter, seats | stop and terminal | yes | town/props.ts, south.ts |
| Parked coaches | station platforms | yes | town/props.ts coach at (31, 41.3) and (57.5, 41.3) |
| Moving buses and traffic | road routes | yes | drive/fleet.ts reads ambient.traffic, cars/crowd.ts drivers and passengers |
| Trees, palms, bushes, flowers | streets, gardens and shore | yes | plants.ts, green/, town/buildings.ts, west/green.ts |
| Benches, seats, café tables | street fronts and square | yes | town/parts.ts, props.ts, west.ts |
| Walls, facades, doors, windows and display stock | every building | yes | town/plan.ts, buildings.ts, fronts.ts, inside.ts, peek.ts, district files |
| Names, menus and chalkboards | shops and food carts | yes | town/signs.ts, west.ts, south.ts, centre.ts. Local wording. Poster reading is separate |
| Fire hydrants, bins, lamps, stop signs, street names | junctions | yes | town/props.ts, parts.ts |
| Mailbox | post office | yes | town/centre.ts post |
| Park and playground | Las Palmas | yes | town/south.ts, props.ts |
| Stalls, goods, vendors and carts | tianguis | yes | town/props.ts stall, cart, town/produce.ts, centre.ts |
| Kiosco, steps, hanging flags | square | yes | town/square.ts and centre.ts, world/papelPicado.ts → town/papel.ts |
| Church and flowers | behind stalls | yes | town/buildings.ts and centre.ts |
| Promenade, beach, sand and rocks | malecón | yes | town/beach.ts, shore.ts, rocks.ts |
| Sunshades, beach beds and hammock | shore | yes | world/beachHammock.ts → town/beach.ts |
| Fishing gear, kayak and tour hut | beach | yes | town/beach.ts nets, kayak and toursHut |
| Surf shack and equipment | by Nayeli | yes | town/beach.ts laOla and surfboard |
| Pier and lighthouse | harbour | yes | town/shore.ts, faro.ts and buildings.ts |
| Gulls and pelicans | harbour | yes | life/wings.ts, town/shore.ts |
| Hotel pool and water | hotel grounds | yes | town/props.ts pool, pool/scene.ts |
| Swimming, diving, bubbles, light, reef and fish | bay | yes | rides/undersea.ts → sea/under.ts, shore.ts and wet.ts |
| Splashes and rings | swimming, stepping into water | yes | water.ts → sea/shore.ts, west/swim.ts and pool/scene.ts |
| Dust, tyre smoke, water recovery | driving | yes | dust.ts, rides/carWaterEffects.ts → drive/effects.ts |
| Crash debris and dents | after impact | yes | rides/crash.ts → drive/effects.ts and fleet.ts |
| Car and boat passengers | rides | yes | world/carVisuals.ts and rides/Rides.ts → cars/owners.ts and sea/crew.ts |
| Portraits and cutouts | learner, caller and NPC cards | yes | portrait.ts, cutout.ts and styleScene.ts are separate from the town render |
| Character bodies, equipment and hand poses | actors, gesture, work and activity rigs | yes | characters/Character.ts, StyledCharacter.ts, builders.ts, hands.ts → hero.ts, person.ts, hands.ts and individual modes. No cast edits |
| Material test probes | developer view | no | Game adds these to inspect the old renderer. No learner prompt |
| Parked fleet batching and vehicle loader | cars on the street | yes | world/carModelLoader.ts, parkedFleet.ts → drive/garage.ts and cars/garage.ts |
| Merged street and room geometry | world batches | yes | world/townMerger.ts and util.ts → town/buildings.ts, rooms/set.ts and kit.ts |
| Cartoon outlines | old style mode | no | world/styled.ts and world/util.ts are material choices, no extra task object |
| Maple quest objects | English-only | no | world/mapleQuestProps.ts, outside Puerto Colibrí |

### Ruins, cenote and grotto

| What | Where and when | Seen | Evidence |
| --- | --- | --- | --- |
| Mirador and barrier posts | on the way west | yes | real/west/ends.ts, where.ts and real/about.ts |
| Site, pyramid, painter’s canvas and carved stones | ruins | yes | world/mexican.ts → real/west/site.ts, castillo.ts, ruins.ts and carving.ts |
| Pepe on the rock | Rosario, x08, west lawn | yes | First stationary LIE entry in real/west/ruins.ts and west/iguana.ts, visible from (−133.65, −67.3) |
| Other iguanas | kerb, platform, terraces | yes | Same list and west/iguana.ts |
| Cenote deck, rails, floats, water | west end | yes | real/west/cenote.ts, pool.ts and alive.ts |
| Cave glow and moving fireflies | look across from deck, even by day | now | cave/index.ts caveLure, cave/grounds.ts → real/west/alive.ts glows |
| Enter the grotto | boca by water, grieta and ojo on land | yes | Game.nearWay, real/west/alive.ts glyphs, shared Enter and jump prompts |
| Cave ceiling, rocks, roots and luminous vegetation | underground | yes | cave/Cave.ts → real/grotto/rock.ts, dress.ts and relics.ts |
| Water, drops, falls and shafts of light | pools and openings | yes | real/grotto/water.ts, beams.ts |
| Guardians and gate veils | talk then pass | yes | Game.cave.pass, real/grotto/alux.ts and show.ts reader |
| Stones, halos, glyphs and bursts | examine and solve | yes | Game glyph prompt, real/grotto/show.ts reads the stone state and real/grotto/relics.ts draws it |
| Great tree | approach Yaxché | yes | Game tree prompt and tree-heard, real/grotto/show.ts and dress.ts |
| Leaving the grotto | exit by a way | yes | Game cave exit and real/grotto/show.ts |

### All 26 interiors

I followed world/interiors.ts and world/libraryRoom.ts into real/rooms/index.ts and each builder below. These rows cover the furnishings together with the old small props belonging to them. I checked the visitor centre, Diego’s house, library, cantina, bus station, museum and town hall in play and traced the others in source. All have a separate room builder. Matching a set’s purpose does not guarantee every loose prop was re-created.

| What | Where | Seen | Evidence under real/rooms/ |
| --- | --- | --- | --- |
| Walls, floor, lamps, doors, windows, cooling and wall panels | rooms on entry | yes | room.ts, set.ts, parts.ts and district room builders |
| Counters, chairs, desks, sofas, plants, woven mats, shelves and pictures | throughout | yes | furniture.ts, home.ts, greens.ts, art.ts, prints.ts, individual builders |
| Occupants, seated guests, conversation partners | while inside | yes | inside.ts, guests.ts and talkers.ts |
| Town plan | visitor-center back wall | now | Game.mapPanel → visitor.ts line 45 and prints.ts townPlan. See walking test below |
| Counter, model, music listing, leaflets and postcards | visitor-center | yes | visitor.ts |
| Chef’s kitchen, set dinner, sitting area and hosts | dans-house | yes | casa.ts. Enter, Exit and Talk to Diego seen. Natalia stands to the right |
| Reading table, bird mural, lamps and armchairs | library | yes | biblioteca.ts, libros.ts. Bookshelf data exception above |
| Vault, baggage, passport control, signs, flag and waiting seats | airport | yes | airport.ts and equipaje.ts |
| Ticket windows, queue, timetable, public phone, cash machine, shoeshine and seats | station | yes | station.ts |
| Reception, luggage, key rack and lounge | hotel | yes | hotel.ts |
| Café bar, coffee machine, bread, small cups, menus, tables and karaoke | sunny-cup | yes | cafe.ts and karaoke.ts |
| Reservations book, laid tables, open kitchen and till | trattoria | yes | trattoria.ts, comida.ts |
| Produce crates, scales, hanging wares, shelves and till | market | yes | market.ts, puestos.ts, produce.ts |
| Bar, billiard cues and table, game cabinets | pool-hall | yes | billiards.ts |
| Stairs, Maya figures and vessels, scale model, ticket counter and screening room | museum | yes | museum.ts and chac.ts |
| Seafood, grill and sea view | the-pier | yes | pier.ts and marisco.ts |
| Desks, computers, plans, water and meeting furniture | office | yes | linea.ts |
| Laptops, cacti, lounge and WiFi dog | sproutly | yes | sproutly.ts |
| Landing, living room and fitted kitchen | apartments | yes | palmas.ts |
| Exercise mats, ring, bags and equipment | gym | yes | gimnasio.ts and sport.ts |
| Waiting turns, ticket dispenser, cash and teller positions | bank | yes | bank.ts |
| Display clothes, hats, shawls, guayaberas and till | threads | yes | threads.ts, garments.ts and bordados.ts |
| Mirror stations, chairs, products and wash area | salon | yes | salon.ts and coiffeur.ts |
| Cartons, cabinet, cooler, scales and consultorio | pharmacy | yes | pharmacy.ts and pharmacy-things.ts |
| Drinks fridge, shop stock, register and counter | gas-station | yes | tienda.ts |
| Parcel scale, queue, stamps, forms and service counter | post-office | yes | post.ts and postal.ts |
| Keys, tariffs, desk and car display | car-rental | yes | rental.ts and garage.ts |
| Examination couch, screen, equipment and consulting room | clinic | yes | clinic.ts, clinic-things.ts |
| Shield, desks, forms and service bay | police | yes | police.ts |
| Passport service, papers and seated wait | town-hall | yes | townhall.ts and oficina.ts |

### Things said or done during a conversation

I checked 174 Spanish situation calls with 43 distinct names passed to `c.event` against `session.ts`, `Game.onSessionEvent`, `convEvents.ts` and `kit/modes.ts`. Yes includes shared UI or sound. A script event with no visible effect in either style is marked separately. The recordings were unavailable.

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
| cocos-mission | Don Polo | yes | Game.cueCocosMission updates the checklist, es-coconut |
| cocos-show | coconut preparation | no | cocosShow.ts adds to original scene, es-coconut |
| drive | p25 test drive | no | Neither style. No handler in Game or modes |
| phone | p25 rival | no | Neither style. Different from a call session |
| handshake | p25 deal | no | Neither style. No event-driven pose |
| follow | s69 offer to walk | no | Neither style. No follow action wired to the event |
| fuel | s71b filling up | no | Neither style. No fuel action wired to the event |
| serve | s72 order, s77 haircut, s35 workout | no | Neither style. No event-driven object |
| text-message | p29 landlord | no | Neither style. No handler here. The scheduled text system is separate |
| meeting-outcome | p27 ends | no | Neither style. No direct event display, distinct from the physical meeting |

## Brought back

**Where is the way down?** From the boardwalk at (−129.8, −6) the entrance was dark behind the blue water. There already were three glow quads, three glyphs and 46 fireflies, including 16 in the mouth. Draw callbacks fired on all three meshes. The light was deep in the recess and the smallest sparks only 1.5 pixels. In real/west/alive.ts I widened and moved the mouth glow toward the waterline and brought its flies slightly forward. Set a 4 px floor for the flies and reduced the close cap to 23. No change to sun, terrain, other glow positions, counts or shader length increase. I compared the same phone camera, daylight and time from deck, water and rocks. The dim cyan light and individual gold specks stand out from the dark now. A stronger test looked like a disc, so I kept the original intensity. At (−132, 1.48, −6) looking toward (−144, 0.6, −6) the isolated west frame stayed at 451,624 triangles and 104 calls. At (−138, 1.06, −5.8) it stayed at 391,048 and 95.

**Can one stand before the plan and read it?** Yes now. Game.mapPanel shows the ground canvas on the old room wall. The new room already had a better plan, with names and streets. I kept the first round’s work fitting the labels. At 640 × 360 the small print was about four pixels high and two visitors stood between me and the board. Moving the lens closer ran it into a visitor’s head in one test. Instead real/rooms/inside.ts lifts the view over them and narrows it while the learner stops facing this plan. Walking on, stepping away or turning away brings the normal view back. No other room, pose, label, action or baked surface changed.

I walked straight up at x = 3.2, 4.2 and 5.35 from z = −2.5. The stops at (3.17, −5.62), (4.23, −3.89) behind the pair and (5.22, −5.62) gave the west, middle and east of the plan. I could read Información Turística, Avenida Juárez and Café La Ceiba across it on the left, Banco del Puerto in the middle and Aeropuerto on the right. The frame covers part of the town at once. Turn or sidestep to read under a thumb control. The view eased from 50° to 19–22° and returned to 50° when I turned. At 360 × 640 I stopped behind a visitor at (3.75, −3.77) and saw the labels above their heads at 34°. Back by Don Chuy the view returned to 62°.

**Which boat can I take?** At (12, −64) in the unstyled game, `rides.marks` had seven instances and one draw. Near (15.7, −68.5) the Sail button and diamonds were visible together. The look took `parkingKeys` and the taxi objects but left `marks` in the old scene. Added the game's instanced mesh to the same extra pass in `real/drive/marks.ts` in Spanish. Its positions, bob, range, visibility and mounting rules stay with Rides. No new geometry, material, shader or asset. `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_missing.ts` failed before and now passes for seven, hidden and zero markers, including cleanup. Also passed with `en` for the unchanged path.

**Where does the lesson start?** surf/mode.ts adds the ring and halo through the old scene host. The look only requested the scene of an active surf lesson. Game.ts now passes the existing marker beside the ride markers in real/drive/game.ts. real/drive/marks.ts includes it when the game shows it. No copy of the marker, timer or lesson rules. The same check failed on “surf school start” before the change. It passes both editions for visible, hidden and restored state.

**Did my tap land?** At (17, −21.5), tapping the paving at (17, −25) put a white ring into the main scene for 600 ms. The town draws only the guide and ride marks on top of its own picture. Its regular ring shader also expects a radius of 0.93 m, well outside this ring’s 0.25–0.40 m. Game.clickMarker now sends this one to the guide when the Spanish cinematic camera is in use, removes it from its actual parent, and real/guide.ts preserves the scale, fade and floor height. The check exercises both a room and raised pavement, including restoration after drawing.

**Margarita was selling an invisible car.** In P25 the learner hears about a red convertible. The old car in world/town.ts even has a solid collider. The standalone town plan puts a sedan here, but early.ts supplies a different list to stage.ts. The running game had zero cars within 4 m of (99.25, 50.9) and showed an empty drive behind the seller. real/drive/fleet.ts now appends CONVERTIBLE after all 18 Spanish parked rides. It shares the existing car model and garage file cache. It has no keys or Drive button. The red-on-cream notice reads SE VENDE as in the Spanish theme. I put it on the carport’s existing front post, clear of the glass as the model changes with distance. real/town/south.ts uses the existing paper sign sheet. The regression check failed with 18 instead of 19. It now matches every old index and the new coordinates, heading and colour in Spanish and leaves the English list alone. In the first phone view at (100.65, 46.94) Talk partly covered the sale notice. I raised it 48 cm and checked the whole sign and prompt were visible together.

**The Stand up button appeared while I was still standing.** In the visitor yard at (−47.5, −16.3), Sit moved the player to (−47.55, −17.5) and turned them. The old character sat down. The new one stayed upright in the bench. Game.ts now passes the existing Spanish bench state through TownView. real/cinematic.ts asks the same hero to sit facing the street, on this bench’s 0.457 m seat, with the pelvis over the slats. A 60-step pose check using the gait tool’s mover on each body gave hip heights of 1.172 → 0.721 → 1.172 m and 1.073 → 0.713 → 1.076 m, feet still down. Stand up returns to the approach.

**What turns me round on the water?** The game marks all three edges of the bay. real/town/shore.ts had 16 small fishing floats in a crooked line offshore. Zero stood on the game’s limit. I used the same orange instanced mesh for the game’s spacing and positions, enlarging the floats and reducing their segments. I read the instance matrices of both versions in the west sample. All 28 now match the game (20 across z = −146 and four down each side at x = −106 and 176). The mesh costs 1,792 triangles instead of 1,920. From (−98, −107) looking west across the water I could see three in a line.

**Directions to the party.** At the Las Palmas gate the game has a “Fiesta → al patio” notice. Only the opening in the wall and distant flags showed where to go. real/town/south.ts adds a paper sign to the existing wall. The flowers and thumb control obscured the first version. Standing at (−44.15, 44.88) I could read the new “← Fiesta en el patio” on the right, pointing back towards the opening. The sign centre is at (−46.275, 0.78, 46.064), 6 mm clear of the finish. Both new notices face the street (π). Neither adds to the baked shapes.

**A right answer at sea lost its gold sparks.** sea/mode.ts calls SeaView.celebrate. The game adds the burst and birds to its own scene. real/sea/run.ts took the birds and drew the gate result but had no path for the burst. It now borrows the same 16 instances while live for a Spanish frame. real/sea/marks.ts shifts them with the boards and returns them in a finally block. I ran the real SeaView celebration in the browser with a boat at z = −443, the film’s boat at −300. First spark z = −301.496, 16 instances at full opacity at the start, 16 at half opacity after 325 ms and zero at 660 ms. The mesh was back in its game scene at its original offset after every pass. 128 existing triangles while live. The regression check covers both editions. This was an isolated scoring effect test, not a complete offshore run.

**The splash and sky cue were also missing.** The extra spray was in the old scene and the new sky did not see the right-answer pulse. real/sea/run.ts now checks the game’s current burst once and calls real/sea/shore.ts fan and Sky.flash. Reduced motion skips the pulse. In a separate check of the branch and spray method, two successive right answers with repeated frames gave four opposing jets and two pulses, or four jets and zero pulses with reduced motion. In English both counts stayed zero. I checked the actual fan method in the browser with a test emitter. With the boat heading out, velocity x was +5 and −5 m/s, 14 drops per side on a phone. It reuses the spray buffer, sun uniform and shaders.

## Left for others, most missed first

1. **A particular book on the library table.** The game can mount two real covers on the old meshes and raycast them for a particular book. The new table has four different upright books with illustrations drawn by the look. Browse and both seats work, but a cover and its pick target need to agree. See Game.ts (book pick), library/jackets.ts, library/bookPiles.ts, real/rooms/biblioteca.ts and real/rooms/libros.ts. No local shelf index or book service here to verify the two live titles. I left the interactive display for a joint change to picking and covers.
2. **The bench companion.** The old ambient reader sits with a newspaper on the left end. Other people sit on other benches in the look. See ambient.ts:458 and real/town/people.ts. Townspeople are outside this assignment. The title of ed4a5a07a confused the neighbour with Renata. After checking the positions I corrected the comment. Renata is a separate quest character nearby.
3. **Don Memo’s cue before a game.** Game.ts:1572 adds billiards-owner-cue to his right hand. I checked that child on Memo in the old scene graph. From (1.42, 2.1) facing 2.62 radians, Talk was right, but the loaded cinematic Memo stood empty-handed next to another guest holding a cue. See real/rooms/talkers.ts, real/rooms/billiards.ts, real/folk/doing.ts and real/games/billiards.ts for the hand-off at game start. This is a townsman’s prop. I did not alter his pose.
4. **Party decorations.** The way in, hosts and the food gathering are there. The two bunches of three balloons above the gateposts and the exact pitcher-and-cup arrangement from world/town.ts addBackyard are missing. See real/town/props.ts and real/town/south.ts. I left the set dressing alone under the geometry budget.

The board surfaces and reading camera, advertising truck, Don Polo’s coconut and street encounter accessories have their own briefs. I left them to those owners.

## What I checked in play

I used the two Spanish games from the same branch in local Chromium with SwiftShader. One left the style off, the other used `?style=cinematic`. I used the original checkout and fresh games after changes. I advanced the game clock at 1/30 s steps, put the player at the approaches, used the game’s triggers and inspected the frames. Main phone checks were 640 × 360. I also used the review shelf profile to enable reading. Positions are (x, z) in metres. The inventory includes source checks as well as play checks. I did not finish every lesson, test every language of the HUD, or load any remote recordings.

- **Calls and meet-up.** With phone calls enabled and s83 due, `phoneDueNow()` then the phone tick produced Andrea’s Answer card in both styles. Answer opened s83. I used `finishPhoneCallForTest` for café, Friday, 7:30 pm. Approach (−58, −4.4) triggered Andrea at (−59.2, −2.7). Her greeting “¡Hola! ¡Llegaste justo a tiempo!” appeared with her. I also brought up Sofía’s s89 video call in cinematic and checked the handler reached the active session.
- **Text and bus.** With s85 completed, texts enabled and the call cooldown elapsed, `textsDueNow()` and the phone tick gave Diego’s dan-dinner message and Read. `ride("visitor-center", "bus")` showed the bus banner and delivered me to (−56, −12.3) with Enter. Same result in each style.
- **Overhear and bump.** One pair in range at (22.45, −32.2). `streetChatterNow()` succeeded and the cinematic line asked about the flowers in front of the church. I used `placeForReaction("bump")`, then `react("bump", {force:true})`. Walker 38’s “Perdón, no me fijé” was visible. I let the reaction clear before testing the next call.
- **Pigeons.** The first old bird at (33.56, −37.23) rose 1.07 m in a third of a second. I saw the new flock open its wings and take off when approached in the square.
- **Rides and ground hints.** On foot at (−80, −8.25) the game submitted two parked car keys. In cinematic I saw the nearest key and at (−80, −6.2) the Drive prompt. At (−67.2, −41) a starting convertible offered Drive without a key, as designed. At the lanchas I saw all seven marker instances drawn in one call, then none when I boarded lancha-beached-1. At (−44.6, −68.95) I saw the surf circle and lesson with Nayeli. The tap ring went from zero draws in the new town to one while fading, then disappeared after its 600 ms. Both sitting down and getting up on the visitor bench matched the prompts after the repair.
- **Margarita and both parties.** A repeat camera at (99.25, 45.55) showed one red convertible where the list was empty before. The phone scene there drew 202,892 triangles plus 32 in the overlay. Inside dans-house, Diego (−1, 2.8), Natalia (1.3, 2.3), food and the laid table appeared. I followed the garden route to Ximena’s Talk prompt in the separate s63 scene.
- **Pepe.** I could see the still iguana on the rock from (−133.55, −67.3) facing −1.29 radians. As a separate trigger check I armed a PepeDiscovery instance at (−135.15, 0.712, −67.5). At heading −2.14 the held value reached 0.5 and waiting cleared within 17 ticks. This bypassed Rosario’s conversation.
- **Cenote.** I got the entrance at boca (−139, −5.45), grieta (−141.9, 3.54) and ojo (−144.4, −14.5). I used Enter in the water and arrived in La Sala del Agua. The way back at (0, 5.1) offered Back up to the cenote.
- **More buttons.** In cinematic the arcade cabinet titles, station Call button, Movie tickets by the museum counter, Sit down at the cartoon screen and passport action at the town hall matched the object in view. See the coordinates in the activity table. I checked the prompts, without playing those activities through.
- **Library.** Browse at (−2.58, −2.65), then both chair approaches, both games. Read opened the reader. After dismissing it I saw a seated learner, headphones and Stand up. The new scene used the turquoise chair first and coral second. I checked the controls and pose, not book playback.

In the classic comparison views a large sand-coloured surface sometimes hid parts of the cenote and the view towards Pepe after moving directly west. I could still check the prompts. No old rendering changes. In a short landscape window a street reaction card crowded the phone controls and the s89 card overlapped another control. The handler accepted the call. I did not measure touch targets or change the shared HUD.

## Checks to repeat

- `VITE_EDITION=es npx tsx --import ./tools/edition-hook.mjs tools/real/check_missing.ts` passed. Repeat with `VITE_EDITION=en` to check the edition guards. This tests boat and surf markers, tap heights and restoration, the order of parked cars and the extra prop, gold burst placement and cleanup.
- `bash tools/real/heavy.sh npx tsc --noEmit -p . 2>&1 | grep -v audio` printed no diagnostics. TypeScript exited 0.
- No new asset files, geometry bakes or light maps. Net increase across the 13 changed runtime source files is 4,849 bytes, or 1,850 bytes comparing the gzip sizes of the individual sources. These are source deltas, not a measured production bundle. The sale car uses the existing convertible model. I sampled phone scenes and did not measure a full-game maximum on every device.
