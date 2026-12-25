# Games A: barista, billiards, arcade

How the small games are drawn: the game tells what goes on (`view()` in its `mode.ts`, handed on by `game:` in `Game.ts`),
a scene in `src/game/real/games/` draws it in the realistic room. `types.ts` says what a scene has to have, `index.ts` which
game has which, `marks.ts` where cup, guest and camera have their places in our rooms, `figure.ts` and `hands.ts` make
hands take, carry, tip and put back things (the learner's and the cast's), `things.ts` makes loose things from the rooms' pieces.

To look at one without the game: `REAL_PORT=5211 node tools/real/games.mjs OUT barista '{"name":"a","do":[["work"],["wait",3],["order"]],"t":5}'`
(`--phone`, `--woman`; `src/game/real/sample/games.ts` explains it).

## Barista (Café La Ceiba): works
Doña Carmen has a face of her own now (`tools/real/cast_mix.py`, mixed from others). Tray, cups of five kinds, coffee, milk
with a pattern, ice, pastries, paper bag, lid; guests walk in, take their tray or cup and bag with them, the next one waits.

## Billiards (La Buchaca): works
Both players walk round the table, bend over the cue, bridge hand on the cloth; balls roll by the game's own physics.

## Arcade (La Buchaca, the two machines by the door): works
"Carretera del Desierto" (`road`, a wheel) and "Billar" (`billiards`, stick and buttons) stand only there. `arcade.ts` is loaded with the
room, after billiards, and stays (`Inside.fetch`: one scene for each game of a room): its machines stand there all the time, the baked ones
(`part: "arcade"` in `rooms/billiards.ts`) are hidden from then on; the light map is untouched.
- The game shows its menu (`ArcadeMode.view()`): the learner steps up, hands on stick and buttons or on the wheel, the stick or wheel goes
  the way one goes through the list, a finger presses; the picture shows the same page with the game's own prints; its light falls on the
  deck (`lay`), on face, hands and shirt (`SHINE` in `person.ts`), and shows in all that is polished (`mirrored`).
- The drive being fetched, and the choice before it (road owned, nothing drawn yet), is this scene too: they sit at the wheel already.
- The camera stands to their left and goes by what the menu's panel leaves free of the screen; `ui/look.css` puts the panel to the right, on a phone below.
- Going there and coming back is one movement (`soft`, `Frame.from`).
- Page: `… games.mjs OUT arcade '{"name":"a","do":[["at","billiards"],["wait",2],["select","1"]],"t":1}'`; `&ui` in the address: with the game's own panel.
- Size: about 26,000 triangles on a computer, 8,500 on a phone, both machines together.

## Played through in the game, 24 Dec 17:45
All three on the phone's size and the computer's, from the first word to the last, without a moment of the old look. While a game's
scene is still on its way, the room stays as one saw it last (`seen` in `inside.ts`). A film of a game: `tools/real/gamesfilm.mjs`.
Could still be better: the woman's long hair covers part of the barista's picture on wide screens when she leans; a guest's tray goes with
them out of the door; whoever turns the aim slowly at billiards slides a little on their feet.

## Second round (review 13), 24 Dec: billiards and arcade
**Billiards, the shot.** Everything lies on one line that is worked out from the cue ball: tip 1.3 cm before it, the hand on the cloth 19 cm behind it (on the rail when the ball lies near: a flatter hand, `bridge(…, true)`), the cue 3 to 5 degrees steep
(up to 10 over a rail), the back 10 degrees off level, the chin a hand over the cue, the back hand just where the forearm hangs straight down at the moment of contact (`plumb`), the back foot 4 cm off the line, legs nearly straight.
After the shot they stay down for 0.85 s and follow the ball with their eyes (`eyes`, `gaze`), then stand up. The aiming line comes when they lie over the cue (at the latest after 2.6 s, or as soon as one turns it).
Camera 56 degrees down (`TABLE_EYE`), the floor's pattern steps back while one aims (`calmFloor`). Pockets with curved jaws, round holes, leather all round (`rooms/billiards.ts`; its light has to be made anew).
To measure a pose: `S.scene().who()[0]` on the page of the small games (tip, dir, line, fig.p.P).
**A game waits for whom one plays with** (`late` in `inside.ts`): if Don Memo isn't made yet, the room stays as one saw it last (or, just come in, as one sees it from the door) for up to 15 s, no stand-in. (The second figure beside Don Memo came from the list of guests that grew with each visit: it is copied now.)
**Arcade.** Over the learner's left shoulder, 15 degrees off straight on; the glass 86 % of the height while one reads the list, there in a third of a second; names dark on orange or cream on dark, no glow round them (`Tube.calm`).
## Second round (review 13), barista: 24 Dec 20:00
- **Camera** (`marks.ts`, `COUNTER_VIEW`): from behind the learner's left shoulder with a long lens; cup and hands in the middle, the guest's face
  left of them, the learner in the outer quarter. `CounterFrame.across` says where the guest's face goes (share of the width).
- **Tray**: short brass handles, 10 cm wide, 5 cm over the board. The learner pushes it with flat hands on its near edge; the guest goes with the
  fingers under both handles, and only when both hands are there (`HandAt.there`) is it lifted; 0.15 s later the learner lets go.
- Whoever takes something looks at it and smiles a third less. The learner's other hand rests on the counter while pouring.
- Karaoke: the microphone 7 cm before the lips and 3 cm under them; seen with a long lens from between the tables (computers).
- Lotería: until Don Beto himself is made, his stand-in looks at the players.

## Third round (review 17), billiards: 24 Dec
- **The ball waits** (`SHOT_VIEW` in `billiards/mode.ts`, empty in the game's own look): asked for a shot at once, he walks to his place, bends down (0.55 s), lies still (0.2 s), draws the cue back (0.3 s), and only then
  it runs. Who lies there already draws back and plays. (After 5 s of waiting he is simply there.)
- After the shot: the cue follows the ball, stays a third of a second, comes back a forearm's length, he gets up in 0.6 s and walks away with it.
- Both walk at 1.35 to 1.5 m/s (before 1.7 to 3.4), 1.8 at most when a shot is waiting.
- The hand lies 23 cm behind the ball (20 to 28 where there is room). Between two games the cue lies along the side of the table, never over the triangle.
- The lower camera keeps both people's heads and arms in the picture; while one chooses a ball it always looks from the same side.
- The break itself: the balls run by the game's own rules; hit straight, the triangle breaks up well.

For Tomas: At the billiard table the man no longer jumps into his pose. He walks to the ball, bends down, aims, pulls the cue back and hits. Don Memo does the same.
## Third round (review 17), arcade: 24 Dec 21:30
- **While they drive** (`starting`) the machine shows the drive itself (`Tube.drive`): the road bends by `course(t)`, the wheel follows it (up to 32 degrees each way, with small touches back), the car on the glass answers in two or three pictures; metres and
  speed above, others on the road. The body leans 0.13 s after the wheel. The machine next door is 40 % darker meanwhile.
- **Camera** from the learner's left (`EYES`, a place of its own `drive`): glass, whole wheel, both hands and the face in one picture; the list is still read nearly straight on.

## Fourth round, barista: 24 Dec 22:00
(The camera has moved a little since: see below.) Camera right behind the learner's left shoulder and over the counter (`COUNTER_VIEW.work`), as on the photograph: tray and hands in the middle, Mía, the guest and the café behind. Cup and face are both sharp (`lens`), board and tray in darker wood, a woven mat on the tray.

## Third round (review 17), barista: 24 Dec 22:40
- **Camera** (`marks.ts`): 74 cm nearer, 24 cm higher; sharp from 40 cm before the cup to 40 cm behind it (`Lens`), the guest's face again once they have their order.
  The cup stands on the right of the tray now, so that the learner's left arm does not hide it; an order's tray has saucer, spoon and a paper napkin from the start.
- **Pouring** (`barista-pour.ts`: the stream; `pour` in `barista.ts`: one movement for reaching the cup, tipping and pouring, one for upright and back). First jug: the lip from 8.5 to 5.5 cm over the cup.
  Second: from 12 to 3 cm, in small circles. The cup is left so empty that the milk lifts it by 2.7 cm (`brewed`), the leaf of foam grows from the middle (`Drink.turn`). `Step.own`: upright (0.23 s) and
  back (0.35 s) take their time also when the player hurries; everything else goes up to 1.9 times as fast. Nothing is finished in one picture any more: whoever presses quickly sees all of it, and
  the handing over waits for it (up to 3.5 s behind the game; a guest never leaves before they have their order).
- **The tray's way** (`way` in `barista.ts`): lies, take, over, both, lift; then the next one is fetched from behind the learner's back (`fetch`, `bring`). To go: cup, lid from the pile, bag; the guest
  takes both from the tray, the learner draws it back. Pastries come from a small board beside the till with the tongs.
- **Hands**: `Handle.off` and `fat` (how much thicker palm and fingers are than their bones say), `by: "under"` (a tray from below, thumb on the rim) and `"touch"` (fingertips on the saucer).
  `REAL_PORT=5211 node tools/real/barista-hold.mjs '{…}' [--woman] [--all]` measures the skin against the things over a whole round without drawing (a minute): farthest gap, deepest place, lean, jug, stream, tray.
  To find a grip: `"try"` runs code of one's own in that page.
- **Folds** where the learner bends: `BEND` in `hero-wear.ts`, switched on by a scene (`me.folds = true`); off, it costs nothing. The other games could use it.
- Those at the tables look up one after the other when somebody gets their order (`lookUp`).
- `gamefilm.mjs --as=2`: a 960x540 film framed as 1920x1080 is (the game's panels are so many pixels high; without it the camera stands much too far off).
- Measured over the whole round (`barista-hold.mjs`, Doña Lupe's latte): hands at most 0.8 mm from what they hold and 3.0 mm in it (him), 2.9 and 2.4 mm (her); pressed quickly 0.7 and 5.5 mm (the guest's thumb while she
  walks off). To go: thumb and little finger up to 9 mm in the paper bag; the grip on a pastry could not be measured (the tool takes the thin crust for the inside).
- Open: the working picture was seen on the games' own page only (in the game itself: the beginning, on a phone); the empty board before the tray; looks from the tables are so far off that one hardly sees them.

## Fourth round, arcade: 25 Dec 0:00
Reading the list (`near`) one looks from the learner's left at shoulder height, as on the photograph: glass, stick, both hands and his face. The eye goes by the glass (`stop: 0.56`), so shirt and wall in the sun are not white any more. On phones held upright as before.
On phones his skin lies deeper under the shirt on top of the shoulders (`hero.ts`): it came through as a spot when both arms reach ahead.

## Rounds by the photographs, 24 Dec 23:45: billiards, the shot
- **The shot has a camera of its own** (`front`, `ahead` in `games/billiards.ts`): with a cut, as soon as whoever plays lies over the cue and the shot is asked for: low, from beyond the far rail, the ball coming at us, their eyes behind it. It stays 1.45 s after the ball has gone, then a cut back to the high one.
  Whoever waits is put at the table's side for that picture (score in `ahead`: beside the line, not near the camera) and is back where they were after it. No aiming line, no rings meanwhile.
- The back lies turned over the table (`BB`: the right shoulder up): the elbow no longer sticks up beside the head.
- The cloth is paler, warmer and shows its threads when one looks along it; from above it is as it was.

## Billiards from above, fifth round: 25 Dec 0:05
- **Table** (`rooms/billiards.ts`, `band`, `turn`): round corners (5.8 cm) and a round upper edge, lighter, warmer wood. Cement tiles of 13.5 cm (`uvs`), as on the photograph.
- **Floor while one aims** (`calmFloor`): it only gets darker now, it no longer turns grey; the tiles round the rug more than the rug itself.
- **Camera** (`TABLE_EYE`): nearer and closer to the middle of the table; the table is 7 % larger. Don Memo looks on from beside the middle of the table (on upright phones from the far end, where there is room for him).
- **Grey and white hair** (`cast/hair.ts`, everybody one talks to): no longer violet and glittering: `gPale` (warmer, less shine), `gFar` (calmer where a hair is thinner than a pixel).

## Handing over has a camera of its own: 25 Dec 00:12 (7.5 before, 8.0 now)
- From "give" to the guest's thanks nothing lies over the picture, so the camera glides (0.9 s) from the work place to the photograph's view: Mía at the left, the guest and the tray in the middle, the learner's shoulder and arm at the right
  (`handView` in `games/barista.ts`; phones held upright: nearer to the guest). It goes only when the tray really moves (whoever presses quickly still sees the pouring), and back for the next order.
- The game puts the guest's bubble and the green tick by its own camera: `follow` gives the right places to `ui/look.css` (`data-hand`, `--hand-x` …). Seen in the game with a bubble put in by hand (960 × 540): beside her face, the price free. The guest's elbows come down while she draws the tray in (`elbowOf`): one stuck out sideways for a second and a half.
- `play_at.mjs --light`: the phone's pictures at a computer's size (the computer's own don't fit into 8 GB).
- 1:37: the room itself got a darker eye at 1:05 (`exposure.json`); from above and at the shot it opens a little for it (`stop` in `billiards.ts`: 0.64 and 0.74), the pictures are as light as before. At the shot whoever looks on stands a little behind the ball (`ahead`), the free arm hangs beside the thigh (`atSide`).
- Seen in the game itself (phone's tier, 844 x 390): room, table and Don Memo's question "¿Lisas o rayadas?" are right. The match after that was only seen on the page of the small games.

**Barista, 25 Dec 1:45:** the counter is 1.10 m high and reached short guests (Doña Lupe) to the chin: whoever is short stands up to 14 cm higher there (`g.up` in `games/barista.ts`, the footrail nobody sees from behind the bar). Lines of age have a soft shade of their own now (`cast/face.ts`: under the eyes, beside the mouth, in the forehead's lines) and none runs through the lips.

## Billiards, the shot, sixth round: 25 Dec 2:28 to 2:38
- **The cloth** was half as light as on both photographs (measured: 23 78 47 at the shot, theirs 56 112 77; from above 21 61 39, theirs 50 106 82): base 1.8 times as light, and a pale bloom when one looks along it (`MORE.felt` in `rooms/billiards.ts`). Now 43 105 74 and 24 88 62.
- **The lens** at the shot closes further (`stop` 0.56, was 0.74): faces, shirts and the street behind the door are no longer pale.
- **His right elbow** stays behind his head at the strike (`elbow` in `Player`); after it one sees the sleeve for a moment as the arm goes through.
- Seen on both tiers, from above, at the shot, and the room from the door. Colours and a pose only: no new light.
- 2:38: the lighter cloth is there only while a game is on (`FELT` in `games/marks.ts`): with the room's more open lens it looked like mint from the door for three minutes on the branch.
Open: behind the break is the street, not the bar (the table's own direction); Don Memo's shirt and hair are lighter than on the photograph (his look belongs to the chat about the people one talks to).

## Billiards, 25 Dec 3:30 (review 29 C)
Whoever needs the rest fetches it as they set off and carries it upright in the left hand (`fetch`), bends down with it, its head goes ahead over the rail like the cue's tip and is set down on the cloth: whole all the time (before, it came up through the table). They put it away as they leave for their waiting place. The cue swings with the arm as the learner walks. Don Memo shifts his weight every 4 to 9 seconds (`shift`), whoever waits chalks the cue now and then.
To look at it: `games.mjs OUT billiards --phone`, `["balls","0,0.1,-0.35;…"]`, `["aim","180"]` (the ball is out of reach there).

**Billiards, 25 Dec 3:40:** whoever shoots stands 14 cm further back (`0.77 + this.fall.dz` in `plan`): before, the head lay over the bridge hand and the left arm was folded under it; now it is stretched, the hand is seen from above, as on `billiards-aim.jpg`; the chin 15 cm over the cue (`BB[4]`).

## At the wheel, sixth round: 25 Dec 5:06 to 5:40 (beside `arcade-wheel.jpg`)
- **His shirt** was blue there (B 45 over R; the photograph's is grey: 0): less of the room's cold light, a stronger warm lamp from the sunlit wall behind him (`glowOf` in `games/arcade.ts`; hers weaker, her shirt is warm already). Measured now 17 over R, the back 132 (was 126, theirs 155).
- **Camera** reading the list: further to their left and 10 cm lower, so that one sees wheel, both hands and the watch; from afar the whole lit sign is in the picture (its upper half was cut off).
- **Machines** (`arcade-things.ts`): the gear lever is a red ball on a rod in a steel plate with four screws; the black edge round the boards is rubbed and chipped (`bordo`).

