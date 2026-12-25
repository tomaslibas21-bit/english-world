# Played through, from the first situation to the last

By the first tester (computer size, 960 x 540, as the man; second round as the woman), 24 December 14:10 to 25 December. The second tester plays on a phone held
upright, as the woman, from the last to the first.

**How:** `node tools/real/through.mjs OUT TURNS.json "ids" [--walk] [--phone] [--woman] [--old] [--more]` plays situations by itself in the *built* game: walks there along
the guide's way, talks with the situation's own answers to the end (`turns.ts` makes TURNS.json), takes pictures (walk, card, talk, talk, after) and writes down errors, pauses,
how long a room took, and every moment in which the old look was drawn. Between its pictures it draws nothing, so a slow computer needs three to five minutes for one.

## What came out
- All 66 situations can be played to their end (x03 and x04 only from the list of situations, see below). Every answer was understood, nobody was twice at the end, no moment of the old look was left.
- **Second round** (as the woman, with the branch of 25 December 0:00 to 1:45), 14 situations: airport, Hilos, coconuts (without pictures), bus stop, filling station, lotería, interview, meeting, Doña Queta, Paola, taxi stand, surf school, pool, the dentist's call: all to their end, no moment of the old look. At the pool the learner had no face: mended (below).
- **Style off, played** (25 December 2:00, computer, man): bus stop, café, interview and Paola on the square, to their end in this branch and in the live game (`spanish-edition`),
  picture beside picture: the same, but for people who sway. (Paola: over the left or the right shoulder by chance, in both games: 11 of 22 starts here, 14 of 22 there.)
- With the style off nothing has changed: every change outside `src/game/real/` was read against the live branch (`spanish-edition`). One thing was not guarded (the photo walk
  helped with the letter box on upright phones in the old look, too): mended.
- The panels (map, tasks, notebook, situations, phone, settings, help, passport) are all in the new clothes.

## Mended on the way
- Talks in the street are seen over the learner's shoulder, as indoors; both turn to each other; whoever is busy looks up, and their lips move; over the other shoulder where a post is between.
- The interview is held across the desk (`stands` in a RoomSpec: where one stops to talk to somebody).
- The pumps of the filling station stand where the game has them, so one sees Doña Chela.
- **The snorkel tour** (`sea/tour.ts`, `real-tour.html?look=side|above|fish|both`): twelve yellow-tailed fish, two sea turtles, coral behind them, dark glass for Inés' words; Inés stands at her hut only once.
- Rings of light dots at the edge of hair in talks (points without a colour in the blur, `stage.ts`).
- A room whose light doesn't come is drawn in the old look, not black (`rooms/room.ts`).
- **The learner without a face in the water** (pool; at the beach, too, whenever the sea was there before the swimwear): the skin in swimwear was copied from skin that had the water in it already, and got it twice (`dryOf` in `sea/wet.ts`). `through.mjs` says now which material is NOT DRAWN.
- Doña Toña is sharp, not the bank behind her. Hilos opens again.

## Still open, worst first
| Where | What | Whose |
|---|---|---|
| Rooms with many people (office: seven) | the talk begins while the room is still dark: 40 s on this slow machine, some seconds on others. Better: the scene's card waits until the room is there | phones / computers |
| The ruins, the square, the avenue | 2.2 to 3.0 million triangles drawn on computers with all shades (`renderer.info`, the largest single drawing): over the limit of 1.5 | computers, town |
| Going west (x -104, z -50; x -95, z -14) | a stop of 1 to 2 s of plain arithmetic while the meadow is made (`createWest`), and the picture is dark until it is ready if one gets there quickly | the west, computers |
| Whoever starts a situation in the street from the list | for a moment nobody stands there while the scene's card is open (their figure is still being made; walking up to them they are there) | the background people |
| The picture outdoors in a talk | one drawing takes this machine (no graphics card) 10 s now, measured at the bus stop; the same situation took twice as long as in the afternoon: all in the drawing of the town itself, 1.3 million triangles at 960 x 540, four samples a point. A graphics card hardly notices; old laptops without one will | computers |
| Square, corner of Juárez | the tree with the large cut leaves: near by its leaves look like torn paper | trees |
| x03, x04 from the list of situations | they open in the town with nobody to be seen (the same in the old look) | the game's own, left as it is |

## Not tested by this tester
- The taxi by the map, the bus, driving a car, saving and coming back.
- The whole run of the game's own tests (it takes over ten minutes here and was never finished; the 121 of the photo walk pass).

## Every situation (first round, computer, man)
| Situation | Place | How it is | Note |
|---|---|---|---|
| s65a-passport | airport | good |  |
| s65b-baggage | airport | good |  |
| s66-taxi | taxi-stand | good |  |
| s68-hotel | hotel | good |  |
| s62-visitor-center | visitor-center | good |  |
| s72-cafe | sunny-cup | good |  |
| s69-local | town-square | good | mended: the learner looked past her |
| s70-museum | museum | good |  |
| s32-mercado | market | good |  |
| s73-restaurant | trattoria | good |  |
| s81-apartment | apartments | good |  |
| s82-neighbor | apartments | good |  |
| s78-bank | bank | good |  |
| s79-post | post-office | good |  |
| s75-pharmacy | pharmacy | good |  |
| s74-clothes | threads | good | mended: the room would not open for an hour (a missing word in the code) |
| s77-salon | salon | good |  |
| s76-dentist-call | phone | good | in the first round the call's label lay over the face; clear now |
| s80-support-call | phone | good | in the first round the call's label lay over the face; clear now |
| s35-gym | gym | good |  |
| s87-interview | office | good | mended: one sat behind her chair (in the old look too); now across the desk |
| s88-first-day | office | good |  |
| s89-video-call | phone | good | in the first round the call's label lay over the face; clear now |
| s90-running-late | phone | good | in the first round the call's label lay over the face; clear now |
| s34-meeting | office | good |  |
| s63-party | sophies-house | good |  |
| s83-invite-call | phone | good | in the first round the call's label lay over the face; clear now |
| s86-old-friend | town-square | small faults | when one starts it from the list she comes a moment late |
| s85-dinner | dans-house | good |  |
| s84-date | the-pier | good |  |
| s33-small-talk | bus-stop | good | mended: the shelter's post stood before his face |
| s67a-tickets | station | good |  |
| s67b-bus | station | good |  |
| s71a-rental | car-rental | good |  |
| s71b-gas | gas-station | good | mended: Doña Chela was hidden behind the pump |
| s64a-checkin | airport | good |  |
| s64b-security | airport | good |  |
| s64c-gate | airport | good |  |
| x01-surf | surf-palapa | good | mended: she looked at her paper all the time |
| x05-tienda | gas-station | good |  |
| s91a-lost-wallet | town-square | good |  |
| s91b-police | police | good |  |
| s31-doctor | clinic | good |  |
| p25-used-car | cedar-lane | good |  |
| p26-complaint | phone | good | in the first round the call's label lay over the face; clear now |
| p27-meeting | office | good |  |
| p28-kitchen | the-pier | good |  |
| p28b-review | office | good |  |
| p29-landlord | apartments | good |  |
| p30-start-over | dans-house | good |  |
| p18-startup | sproutly | good |  |
| x02-alux-kin | gruta | good |  |
| p24-flood | phone | good | in the first round the call's label lay over the face; clear now |
| x03-alux-nikte | gruta | small faults | from the list of situations it opens in the town without Nikté (the game's own way: she is deep in the grotto); played in the grotto it is the cenote chat's |
| x04-yaxche | gruta | small faults | as x03 |
| x06-custodio | ruinas | good |  |
| x07-pintora | ruinas | good |  |
| x08-rosario | ruinas | good |  |
| x09-alberca | hotel | good |  |
| x10-loteria | town-square | good | mended: she was blurred, the bank behind her sharp |
| x11-billar | pool-hall | good |  |
| x12-album | visitor-center | good |  |
| x13-por-donde | town-square | good |  |
| x14-cenote | cenote-tour | good | mended: the snorkel tour was wholly in the old look |
| x15-taquilla | museum | good |  |
| x16-cocos | cocos | good | good; slow on this machine only |
