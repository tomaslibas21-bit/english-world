# What the live Maple Harbor has and what of it the look shows

As of 26 December 2026, branch `mh/live`, measured against `origin/main` (e77f5d94e). "Order" names the file beside this one that deals with it.

## Stands in the look since this week

| What | Where in the live game | In the look |
|---|---|---|
| Harbor Road round the hotel and out by Slate Cove | `src/content/road.ts` `harbor-west` | `town/plan.ts` `BENDS[2]`, `town/ground.ts`, `drive/exits.ts` |
| Surf school's hut, boards, sign | `world/harborSurf.ts` | `maple/s2-surf.ts` |
| Slate Cove: headland, two mouths, ring of stones, stair, arch | `world/slateCove.ts`, `slateCovePlan.ts` | `west/cove.ts`, fetched by `west/hook.ts` when one comes near |
| The caves behind it: five halls, 15 stones, gates, oak | `cave/`, `world/slateCave.ts` | `grotto/` (made for the same ground plan); Bram and Fern are stand-ins |
| Lighthouse island with jetty, keeper's house, bench | `world/lighthouseIsland.ts`, `rides.ts` | `town/rocks.ts`, `town/faro.ts`, `maple/s2-island.ts` |
| Box office, film title, three cinema seats | museum, `cinema/` | was there; the screen now shows "Lunch on the Fly" |
| Public telephone | station, `world/stationPhone.ts` | was there, at the same place |
| Barista with one line at the airport | (17.8, 8.85) | the woman behind the look's coffee shop, (11, -12.1) (`staff` in `rooms/airport.ts`) |
| Walls in rooms | each room's own | the look's own plan (`Game.ts` `block`), so nobody runs into furniture one doesn't see |

## Works, but the look steps back for it (the game's own simple drawing appears)

| What | Where | What is missing | Order |
|---|---|---|---|
| **Town Hall's room** with the passport | `interiors.ts` `passportRoom` | the room (the only one of 26) | `live-town-hall` |
| **Go Fish** at Dan's | `gofish/` | the scene; the learner's chair | `live-go-fish` |

## Missing or elsewhere in the look

| What | Where in the live game | Now | Order |
|---|---|---|---|
| Notice board with the phrase of the day | (36.25, -17.25) | not drawn; a corn cart stands there; the button appears at nothing | `live-boards` |
| Advertising boards: bus shelter, billboard, five doors, café window, surf school, four in rooms | `ads/spots.ts` | not drawn; the button "Skaityti" appears at nothing | `live-boards` |
| Plane with a banner over the beach | `ads/plane.ts` | not drawn | `live-plane` |
| Fountain | (30, -30) | nowhere (the bandstand stands there) | `live-photo-walk` |
| Gazebo's place for the camera | (44, -22) | the bandstand at (30, -30) isn't known as the target | `live-photo-walk` |
| Three hydrants, two umbrellas, pumpkins on doorsteps | see the order | missing | `live-photo-walk` |
| Two lobster boats at anchor, 44 buoys | (-43.6, -80.5), (76, -92); `maple.ts` `addHarborGear` | the look's boats lie elsewhere, so a boat is stopped by nothing | `live-harbor` |
| Small pictures for the task list: surf school, lighthouse, caves, Town Hall | `ui/places.json` | only a sign | `live-pictures` |
| Things and dogs of the people who come up to one in the street (glove, easel, cart, kite …) | `street/props.ts` | the people are the look's own, their things the game's simple ones | `live-strangers` |
| Keepsakes `slate_pebble`, `oak_leaf`, `cue_chalk`, `ticket` in the learner's hand | `content/keepsakes.ts` | unchecked | `live-talks` |

## There, but never played through in this combination

| What | Order |
|---|---|
| The surf lesson (rewritten in the live game since the look's scene was made) | `live-surf` |
| The nine talks only the live game has, and the friend one meets | `live-talks` |
| The caves from the door to the oak | `live-caves` |
| The film and the training at the gym | `live-cinema-gym` |
| Billiards, arcade, barista, karaoke, reading chair | `live-table-games` |
| The seven streets out of town, by car and taxi | `live-roads` |
| Walking everywhere, "Nuvesk mane" to every place | `live-walk` |
| The new places on phones: weight, halts, memory | `live-phone` |
| With the look switched off: is it `main`, to the last pixel? | `live-old-look` |

## Could be finer

Slate Cove's plants and life (`live-cove-green`), the island from near (`live-island`), how the new places sound (`live-sound`).

## Left out on purpose

- Furniture that only the live game's rooms have and no talk or game needs (`tools/real/plan_room.ts` lists it): the look's rooms are furnished in their own way.
- New faces and clothes (Maren, the keeper, Bram, Fern, Hana, Earl, Lizzie): another team's; until then stand-ins (`town/extras.ts`, `rooms/guests.ts`).
