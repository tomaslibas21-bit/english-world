# Games D: gym, photo walk, phone, library, small things

How the small games are drawn: see `games-A.md`. Pictures without the game: `REAL_PORT=5202 node tools/real/games.mjs OUT gym '{"name":"a","do":[["do","squats"]],"t":0.7}'`
(`reading` for the armchair).

## Gym: works
- `games/exercises.ts`: the eight exercises as a trainer shows them (hips, feet, hands at every moment; for any body), each beginning and ending in the
  way they just stand. `games/gym.ts`: Mónica and the learner on the mat of Gimnasio Colibrí, their clock, soft shade under feet, hands and trunk.
- The game's rounds, times and buttons are untouched. A push-up takes 2.2 s here instead of 1 s: it may end while the next call is already heard.
  Steps and palms are heard when they really meet the mat (`gym/drawn.ts` `GYM_DRAWN.hit`). Camera and places: `games/marks.ts` `gym`.

## Library: works
- The room itself is new (`rooms/biblioteca.ts`): a wall of books with a rolling ladder, the table for homework, new books under the arched windows, a
  hummingbird on tiles, two armchairs with lamps, the lending desk, the old catalogue. The game has it only when its book radio is set up, so its plan
  (`plans.json`) has to be made with `VITE_RADIO_FILES=https://audio.dvikalbesdainos.lt/spanish-master-en` set for the game's server; without it
  `old_rooms.mjs plans` leaves the library out.
- `games/reading.ts`: one sits down, headphones on, an open book in both hands, turns a page, looks up. Camera of its own.

## Small things one is given: works
- `gifts.ts`: all 24 of the game's keepsakes as real things in the learner's right hand (tickets, receipt, note, prescription, map, loteria card with Spanish
  print, keys, coffee, coconut with straw, bottle, shopping bag, balloon, flower, shell, pebble, leaf …). They look at it for four seconds, then carry it;
  cups and the coconut they drink from; bag and balloon hang and float by themselves.

## Phone: works
- `phone.ts` (`Phone`): while a call is on (`Game.ts` → `T.call()`: which kind, who is on it, who speaks) the learner's own camera: at the ear, the face from
  ahead, on the side where there is room; for the video meeting (s89) over the shoulder at the phone in the open hand. On its screen Sofía, Pablo and Sara
  are really there, each in a room of their own (a small scene of its own, the speaker drawn every second picture, the listeners every ninth), and whoever
  speaks moves the mouth. The camera keeps to the part of the picture that the game's panel leaves free. The same in the street and in rooms (`inside.ts`
  `ring`). A phone's own shade must be drawn once before somebody is seen in a new scene (`n.shadow(r)`), else the graphics card complains.
- Andrea (`lizzie`), the friend who waits in the street after her call: `town/friend.ts`. Tried in the game: she waits, one talks, she walks off.

## Photo walk: works
- Near the thing one is after, once one stands still, one looks with the learner's own eyes (`finder.ts`), so nobody's back is in the picture; the first look
  goes to the thing, afterwards a hand turns it as always. Where this look has a thing elsewhere: `PLACES` there; from where it is seen badly: `spot.from`.
- New in town: the hammock between the two palms on the beach (`town/beach.ts`). The letter box is pink, as the clue says ("el buzón rosa").
- Tried on a phone's size: the letter box (photo, name, album), lighthouse, piñata, kiosk, minibus, palapa, corn cart, boat, palm, bunting, temple.
- **To try something in the game quickly: `tools/real/play_at.mjs`** (as `play.mjs`, but begins at a place, without the flight: 40 s instead of ten minutes here).

## Not tried
- The game itself at a computer's size: this machine has too little memory for it (only the games' own test page was looked at in that size).
**Second round** (24 Dec 19:00, review 13). Gym: the workout's panels are dark with words one can read (`ui/look.css`); between two exercises both stand ready (`exercises.ts` `ready`: feet apart, the weight on one leg and over to the other), Mónica with her
hands on her hips while she waits; a soft lamp from the side on both (`games/gym.ts` `KEY`). Cinema and photo walk looked at in the game on a phone's size: no old look, everything readable; nothing changed there.
**Third round** (24 Dec 21:15, by the photograph `gym-jump.jpg`; 4.6 before, 6.8 now). The two are lit as in a film (`games/gym.ts` `light`, with the lamp of the talks): the windows behind them, high, throw their own soft shade over the
mat, sharp at the shoe, softer the higher what throws it (`games/fall.ts` `fall(tier, at, size, wide)`: takes two people's own shadow pictures, costs no triangles; any room or game can use it). `OwnShadow.box(w, h)`: more room in that picture for arms up or somebody who lies.
The learner starts 0.09 to 0.21 s after Mónica and in a time of their own (2 to 9 % slower). Mónica: trainers (`sport` in `people.ts`), training trousers with a broad band, seams and folds (`gym: true`), darker, looser braid with locks by the face (`easy: 1`: for every braid).
On the test page the first picture after a wait shows an old shade (nothing is drawn while time runs there): take a second one.

**Third round, gym** (24 Dec 21:20, review 17 C). Between waiting and an exercise the feet *step* (one after the other, 230 ms each, 4 cm high, also while the body turns) and stand still otherwise: planted feet slide 0.0 to 0.6 cm in seven of the
eight exercises, 2.9 cm where the feet jump back in the push-up (`tools/real/feet_gym.mjs` counts it). An exercise begins 140 ms after the call, the learner 150 ms after Mónica; the learner jumps 3 cm lower, arms 8° lower, squats a little less deep, 4 %
slower (`gym.ts` `Own`). While they wait the weight goes over every 3 to 4 s, each in their own time, and the free heel comes up. In the squat Mónica turns to the learner, looks over for half a second and nods. Shade: one under each sole, hardly any
between feet that stand wide apart. Two exercises called one after the other go into each other without standing up between them. Open: training shoes for the learner, folds at the hip deep in the squat.
**Photo walk, third round** (24 Dec 21:45; 6.0 before, 6.8 now). On the way the town was dark, as if the thing was already in the finder: now it stays bright, the frame is a faint hint (`ui/look.css`, `.photo-finder`); near the thing
the frame gets clear and the rest steps back a little. The learner's hands are never quite still while they look through it (`finder.ts`). The earth under trees and in beds was nearly black and looked violet in the shade: brown bark now, everywhere (`green/grass.ts`).
**Phone calls, third round** (24 Dec 21:58; judged against a film still, 6.0 before, 7.6 now). To look at one without the game: `tools/real/calls.mjs OUT ROOM call|phone '[2,1.5]' [--phone] [--woman] [--voice=ID]`. The phone is one now (`hero.ts` `held.phone`: round corners, metal frame, glass, two
lenses), its screen has round corners, whoever speaks a green frame (`Screen.card`), the rooms behind the colleagues are less washed out. The camera is sharp on the face or the phone and soft behind (`shoot` gives focus and aperture, indoors and in the street), for the meeting it stands
further to the left, so that hair no longer fills half the picture. On a call the lamp of the talks lights the face from the side, and the learner looks about while they listen (`eyes`), rather towards the camera. Not done: outdoors no lamp and no wandering eyes; a nod while the other one speaks.

## Phone calls, third round (24 December, 22:30)
- **Call at the ear** (`phone.ts`, `hero-move.ts` "call"): the camera stands on the side of the free ear, so no arm covers the face; three ways to stand (near, wider, from the side) that change when the word goes over, at most every nine seconds (on top of the other chat's sharpness, lamp and wandering eyes, which work in the street now too). The phone goes up beside the face, not past the eyes. The other arm lives: his hand in the pocket, hers across under the elbow, then some words with an open hand. `move.line = 1`: the other one speaks, small nods.
- **Hands in pockets everywhere** (`hero-move.ts` "pocket"): the fingers really go in; before, the hand hung before the thigh.
- **Video meeting**: near whoever speaks where the words leave little room (computer: words low in the picture; phone: upright), the whole phone else. Behind the three are our own office, kitchen and living room (`public/real/call-rooms.webp`, 13 KB, pictures of our own rooms).
- Open: the learner's own mouth does not move in a call; the first 0.6 s of a video call are seen from ahead.

**Photo walk, fourth round** (24 Dec 23:45; 7.1 before, 7.8 now; judged against a good open-world game's photo mode)
- What to do stands below the phone, not over the thing in it; the card is a quarter lower (name and meaning on one line; the reading tools ES/EN/IPA come with "?"); the shutter has a white ring (`ui/look.css`).
- Through the finder nobody turns into dots any more (`SEE` off while `finder.in`), and one goes on looking at the thing while one is asked what it is (`finder.ts` `last`, `lost`). The guide leads to the corn cart's front.
- New: the letter box (`buildings.ts` `letterBox`), what the corn cart sells (`props.ts` `corn`), piñatas in bands of colour. Between two houses 2 m apart there was a black slit in the path: closed.
- Pictures: the game itself on a phone's size (letter box, piñata, corn, bandstand, the question); on a computer only the things themselves.

**Gym, sixth round** (25 Dec 0:45; 7.8 before, 8.2 now, beside `gym-jump.jpg`): hands open when the arms go up (`open` in `games/gym.ts`: any hand higher than its shoulder, all exercises); Mónica's top hangs over her waistband (`hem`), her training trousers have deeper folds at hip, knee and ankle (`cast/wear.ts`, `gym`);
mat twice as light, boards a little lighter and warmer (`gimnasio.ts`).

**Photo walk, sixth round** (25 Dec 0:53; 7.8 before, 8.1 now; judged against a photograph as one knows it of a market stall)
- Piñatas: paper fringes (`crepe` in `materials.ts`, also in the market hall), all five of the front row hang below the sign, those behind in the gaps (`props.ts`).
- Phones held upright: near the bandstand, the temple, a palapa, the minibus and the hammock the finder goes to the wide lens (`BROAD` in `finder.ts`, at most 94 degrees). Seen in the game on a phone's size: bandstand, piñata.
- To begin the walk at any thing in a test: `quests.event("photowalk")`, then `useTownQuests.setState({ pinned: "kiosco", camera: true })`.
- Open: the bench before the bandstand's steps stands in the picture; from 11 m its roof still does not fit whole; the stall's cloth is plain red.

**Gym, seventh round** (25 Dec 03:33; 8.2 before, 8.4 now, beside `gym-jump.jpg`): the tree in the windows (`rooms/room.ts` `LEAFAGE`); Mónica smiles while she moves, a little less when she waits, and her eyes no longer stand wide open (`gym.ts`, given back when the workout ends); her top darker, her trainers' soles grey; boards less pink; the mat takes a little light from the windows. No new shapes. 1,012,000 triangles on computers, 247,000 on phones. Open: the jumps from recorded people.

**Gym, eighth round** (25 Dec 04:18; only how they move, for review 29 B, without recordings): jumping jacks (`exercises.ts` `jacks`): 1.42 s; load 6 cm, a quarter of a second in the air, 8 cm; hips give 7 to 10 cm within a tenth of a second and come up twice as slowly; the arms' weight arrives 60 ms after the feet. Squat: no standstill at the bottom, 2 cm of give, a push that is strongest there. Breath: faster and deeper after an exercise, calm after some ten seconds (`Trainee.breathe`). Planted feet slide at most 0.8 cm (push-up 2.9, as before). Seen in the game itself, too (first call, answer, jump, praise). While they wait the hands hang beside the thighs, no longer before the hips.
