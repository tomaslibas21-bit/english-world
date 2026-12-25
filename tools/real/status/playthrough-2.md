# Played through once more: as the woman, on a phone held upright, from the last situation to the first

Taken 24 Dec 17:47. Played twice in full (24 Dec evening, night to 25 Dec), the second time with the newest branch.

How: the built game, five times as fast as the page from `vite` and with half the memory:

    VITE_EDITION=es VITE_WORLD_STYLES=1 npx vite build --outDir /tmp/game; (cd /tmp/game && python3 -m http.server 5301 &)
    GAME_PORT=5301 node tools/real/steps.mjs OUT --stay --phone --woman --size=390x780 --place=town,26,-17.8,1.57
    echo '{"scene":"s31-doctor","answers":14}' > OUT/jobs.json

The game itself puts the learner before whoever it is, every answer is one the game offers, pictures at the beginning, in the middle and at the end.
(No recordings on this machine: lines are read, not heard. A machine with 8 GB loses the graphics context after three to twenty conversations; that is
this machine, not the game: a phone's own pictures and shapes stay at 350 to 420 MB, `weigh.mjs`.)

## Mended
- **Nobody was there**: Don Polo, Doña Queta, Renata, Inés at the cenote's hut, Don Efraín, Citlali and Doña Rosario at the ruins had no figure in the new town;
  one talked to a roof or the sky. Whoever the game has in the street and `town/people.ts` doesn't show now gets a figure where the game has them (`town/extras.ts`).
- On phones every fifth of the town's people was left out, some the game needs among them (Marcos at the party).
- **After a lost graphics context (a phone that was in another app) all skins were wrong**: the fine lines of the skin are drawn on the card and went with it; they are drawn anew now (`cast/face.ts`).
- Faces in a patch of sun by a window burnt out (Toño at Brotecito, the check-in at the airport): while somebody is filmed indoors the sun falls on them as through a thin curtain (`cast/lamp.ts`, `sun`).
- Vale in the pool: the camera looked into a tree; it finds her now. Doña Toña was seen from behind; now from before, over her table (`acrossShot`).
- Who one talks to in the street held a phone to the ear or looked at one: Don Pancho at the bus stop, Marcos, Doña Rosario on the bench.
- The learner lifted a hand to her hair in the middle of a talk, right before the camera: not in talks any more.
- The director's white hair (Línea Clara) was one white patch: its strands are seen again.
- Jumping from the list of situations to a place in the west (ruins, cenote) was a dark picture until it had come: pictures of the town now, as after a lost card (`cinematic.ts`, `westward`).
- Don Rigo showed his back to whoever came from the airport and talked to him from the street side.
- The onions in the market's front row were grey plates: warmer now (each still has one even light: `lm: 5` in `produce.ts` `fruit`; about 34 for the front row would give them a light and a dark side, with a new light for the market).
- Phone held sideways: in a call the picture's middle lay behind the words, one saw a table and the floor; the face, or the phone with the meeting, stands in the free strip now (`phone.ts` `free`).
- The flat blue square before the hotel is a carpet with an edge now.

## Open (worst first)
| What | Where | Whose |
|---|---|---|
| Her hair in the light shapes of phones runs in zigzags with bright edges, right before the camera in every talk | all talks (`p25`, `p27`) | movement 6 (hair) |
| Brown and black hair of others gets a grey or mauve sheen beside a window | Fernanda (hotel), Sofía, Elena, the bus driver, the baggage desk | people |
| White beards and moustaches are single white dots from some metres | Don Efraín, the pharmacist, the landlord | people |
| Behind the broken tops of the walls one sees black wedges (the walls' inside) from the talks at the ruins | x06 to x08 (`ruins.ts`, `stone.ts`) | ruins |
| Who stands with the bright sea or street behind has a very dark face | s91a (florist), s33 | talks |
| The first picture of a talk by day is a little dark and gets lighter in half a second | s64a | talks |

## All situations (second round)
**Good**: s65a s65b s66 s68 s69 s62 s70 s72 s73 s35 s74 s75 s76 s77 s78 s79 s80 s81 s82 s34 s87 s88 s89 s90 s32 s33 s63 s83 s84 s85 s86 s64a s64b s64c s67a s67b s71a s71b s91b s31 p18 p24 p25 p26 p27 p28 p28b p29 p30 x01 x05 x06 x07 x08 x09 x10 x11 x12 x13 x14 x15 x16, and in the grotto x02 x03
**Small faults**: s91a (a dark face), and the hair named above.
**Broken**: none.
**Not played**: x04 (the tree at the grotto's end, behind all gates).
**Style off** (s72, s66 on the phone, as the woman): as before, no errors.
Panels on the phone (map, tasks, calls, settings, notebook, list of situations, passport, help): good, nothing cut off. The ride by bus to the hotel, in and out of the museum: good.
