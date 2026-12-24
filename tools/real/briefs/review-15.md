# Review 15: the evening film, watched picture by picture (24 Dec, 18:45)

An animation director watched 65 seconds of the game (commit 9b2f1e12, 30 pictures a second). Marks: places and air 7.8, light 7.1, look of the characters 6.2, camera 6.5, water and surfing 5.3, **movement 4.8, touch between bodies and things 4.1**.
"The town itself is considerably more convincing than the people moving through it. The biggest remaining challenge is making the inhabitants look as though they physically belong in that world. Improving that would have a much greater impact than adding another layer of architectural detail."
Scenes: flight 7.8, square 7.6, grotto 7.3, café 7.2, pier 7.0, hotel 6.9, market 6.7, taxi stand 6.5, Lucía 6.5, convertible 6.2, pouring coffee 6.1, arcade 6.0, karaoke 5.9, her run past the letters 5.7, his run 5.3, her run 5.0, surfing 4.7, gym 4.6, jump at the promenade's wall 2.4. The measure for tonight: 8 for each.

The owner is Tomas, a language teacher. He wants "GTA 6 style", "natural movements", "no penguin run", "feet not in the ground", nothing that goes through something else, nothing that appears while one walks. Rules: `../WORKING.md`, `../README.md`. Each letter below is a job of its own in `JOBS.md`.
How to look: `node tools/real/gait.ts`, `walk_film`/`film.mjs` (README), the studio page (`?studio`), 8 to 12 pictures of one second side by side; measure (feet's slip in cm, distance of a shoe to the nearest shape, hips' height) before and after. A number one can read beats an opinion.

## A. Walls, steps and jumps (jump 2.4)

`play.ts` (`Walk`, `leap`), `hero.ts`, `hero-moves.md`, `town/solid.ts`, `walkable`. What the film shows: he runs along the promenade's knee-high wall at a flat angle; his figure keeps pointing INTO the wall while his path slides along it, so the front leg goes through the stone for ten pictures. Then Space: his feet go from the ground to the top in ONE picture (50 cm in 33 ms), knees fold, no load, and off he goes.

1. **Along a wall one turns along it**: when the path is pushed aside, the figure's heading follows the path really taken (within 0.15 s), and the body keeps as far off as its longest limb needs: 0.30 m standing and walking, 0.42 to 0.5 m from anything knee-high or higher while running alongside. Running straight at a wall: he slows down over the last metre, puts a hand or a forearm to it, stops; no running on the spot.
2. **Shoes and shins never in anything**: after the pose is made, check both feet, both knees, both hands against the shapes round them (the walk map's heights are enough for feet and shins) and push them out before the picture is drawn. Same for shoulders at door frames, hands at tables and cars.
3. **Up onto something** (kerb to 1 m) as people do it: up to 0.35 m a high step in stride; 0.35 to 0.7 m a step-up: eyes to the edge, last step 10 to 15 % shorter, hips down 10 to 15 cm (130 to 180 ms), leading knee up, foot 10 to 15 cm inside the edge with 5 to 8 cm of room over it, knee 35 to 50° when it takes the weight, 150 to 220 ms on it before the next push; 0.7 to 1.05 m hand on top, then hips, then a knee or both feet. The body's rise is one even curve; no foot moves more than 12 cm in a picture.
   Down again the same way: look, one foot, knees give (45 to 60° from a metre), hips 12 to 18 cm down, up again in 180 to 250 ms.
4. **In the air**: legs gather and get ready for the ground 100 to 140 ms before it comes; no held split; hands not higher than the shoulders for a small jump; arms open a little on the way down; the last 10° of the torso forward on landing.
5. **The shade of somebody in the air** gets cut off (a short bar instead of a person): the box of the walker's shadow picture (`WALKER`) has to hold the highest pose and slide out to where the shade falls.
6. Landing on slopes, stairs, sand and boats; jumping while a talk begins, at a door, on a phone.

## B. Walk and run (5.0 to 5.7)

`gait`, `hero-moves.md`, the retargeted motion. Both, from the front and from the side, on flat ground, up and down stairs, on sand:
- **Weight**: hips 3 to 5 cm towards the leg that stands, 4 to 6° of turn, 3 to 5° down on the free side, 4 to 6 cm up and down in a run, 3 in a walk; chest turns 7 to 12° against the hips, 40 to 60 ms later; lean 5 to 9° forward in a run (none now).
- **Tracks**: feet land on one line now: 6 to 8 cm further apart in a run, 8 to 12 in a walk; the free foot swings straight, not inwards (5 to 8 cm); foot lands 8 to 12 cm nearer under the body; knee 12 to 18° at touch-down, 28 to 35° under load; shoe bends 15 to 25° at the toes; heel first in a walk, rolling over 150 to 200 ms.
- **A planted foot stays**: 130 to 170 ms in a run, less than 1 cm of slip (measure it).
- **Arms**: elbows between 70 and 105°, not always the same; hands stay 5 cm further from the middle; wrists loose (5 to 8°, 40 to 70 ms late); fingers relaxed and not a fixed claw.
- **Head**: eyes on the way, now and then a glance aside (200 to 300 ms), breath in chest and jaw after a run.
- **Not a loop**: three variants of each cycle mixed softly, 2 to 4 % of difference in time and reach from step to step.
- **What hangs on them**: hair in groups with ends 80 to 140 ms late (4 to 8 cm), her open shirt 2 to 4 cm, his glasses in the shirt swing 6 to 12°, trouser legs, sleeves.
- She runs in sandals: a lighter, shorter stride than an athlete's suits her better.

## C. Being there: what the two do when nobody steers them

The camera goes round somebody who stands with hanging arms and looks at nothing (café, Lucía, market, hotel, karaoke). GTA's people always do something small. Standing: shift the weight every 4 to 9 s, look round at what is worth a look nearest to them (each room and each square metre of the town gets a few points of interest: the counter, the board, the sea, somebody who speaks, a dog), head first, then chest, 20 to 40°; read the menu; touch a fruit; hands in pockets, a phone, a bag's strap, hair.
Walking slowly near something special (grotto's falls, letters, church, mirador) they turn their head to it, 10 % slower. Greets back when somebody greets. Never a pose that stops them from walking off at once; never the same one twice in a row; not while somebody talks to them. In the hotel her raised hand goes into her hair and nothing moves: a hand that touches hair moves it, or doesn't touch it.
Also here: the ring on the ground round the player (taxi stand, Lucía) must not show in films or when nothing can be done there.

## D. Surfing, third round (4.7: wave 7.0, its behaviour 4.8, board 3.8, body 4.5, the three together 3.5)

`surf.md`, `surf-2.md`, `status/surf-rider.md`. **How it should look: `targets/surf-turn.jpg`** (our own frame made into a photograph: the lip, the spray, water that runs up the face in threads, her stance and wet hair).
- **Board**: takes its place from five points of water (nose, tail, middle, both rails): pitch, roll, height; the rail in the turn stays in the water (15 to 25° of roll first, then the turn over 300 to 500 ms), curved track, spray from the tail; never stands on its end (nose 10 to 15° less down); a small dip when feet land on it (2 to 4 cm, 3 to 6°).
- **Start**: one or two strokes with the arms, tail rises, half a second of acceleration; hands stay till the feet have the weight; front foot under the chest, rear 60 to 80 ms later; low for 150 to 250 ms.
- **Body**: chest 10 to 15° more forward and turned 20 to 30° to where she goes; hips 8 to 12 cm lower and OVER the feet: in both hard turns she sits on an invisible chair with both arms straight ahead. Head turns 150 to 250 ms before the board, one arm leads; arms 20 to 35 cm apart in height. Two real presses and stretches in the calm part. The second turn is another turn than the first.
- **Wave**: height of the crest varies 8 to 15 % along it, breaks at different times, the lip is thrown and falls; small ripples; foam that spreads, tears and fades within 1 to 2.5 s instead of streaks that slide; thin water is lighter; spray blown off the crest.
- **Hair and leash**: the tail is a stiff horizontal spike in turns: heavier, wet, 5 pieces, bends down; the leash always hangs together, sags, lies in the water.

## E. What touches the ground has a shade there

Everywhere: soft dark contact under shoes that follows each foot (in the gym one oval lies between two feet that are 80 cm apart), chair legs, table feet, wheels, kerbs of planters, posts in the sand and in the water (El Muelle's posts and platform seem to float: dark reflection, wet line, a ring of ripples and foam round every post), boats that rock on their own and disturb the water. Bright patches on his trousers in the grotto. Doña Lupe's saucer and pot (`barista`): things put down stop ON something.

## F. A calm picture: nothing appears, nothing crawls

1. **Trees appear at the end of the avenue in one picture** (somebody runs west along Avenida del Mar and crosses x = 45). Cause: `west/hook.ts` `near()`: the whole western part is switched on at `SHOW` = 45 and, the first time, whenever it has been fetched (`CALL` = -20, then at 90 m in plain sight). On computers fetch it while one is still in the airport and leave it on; on phones keep it off far away, but let it arrive: in fine points over 1 to 1.5 s (one shared number in `see.ts`, used by `fadeGlsl` in `green/look.ts`, `materials.ts` and `looseMaterial`, for the box `WEST` only), `FAR_CUT` after that. Look for every other thing that is switched by distance or by plots (`stage.ts` plots, `folk`, `fleet`, `life`, `litter`, `peek`) and do the same: far enough away to be small, softly, never while it's the thing one looks at. Walk the whole avenue, Juárez, the promenade and the road to the ruins both ways and film it; compare neighbouring pictures by program (a block of the picture that changes by more than the walk explains).
2. **Crawling edges**: roof tiles' lines from the air, railings, flags' strings, palm leaves, windscreens, signs. Thin things get wider and fainter with distance (at least 1.2 pixels wide, less cover), roof relief fades into a flat tone from 40 m, wires likewise; alpha-to-coverage where it isn't yet; textures' anisotropy; shadow edges that hop when the sun's picture is drawn anew. Measure on a still camera path of 60 pictures how much pixels flicker, before and after.
3. The film camera's own faults (roof under the nose, posts and ropes across the runner) belong to whoever films; the game's camera: `camera.md`.

## G. Cars with weight, and who is in them

`drive.md`, `cars.md`. Four wheels with springs of their own: over the yellow speed bump the front axle, then the rear one, each 60 to 90 ms late, the body follows softly; now the nose jumps up and one sees a gap under the bumper. Leans in bends, dips when braking. Wheels one can see turning (a mark, spokes, a valve). Drivers hold and turn the wheel, look into the bend, glance at people; people wait or step back when a car comes within 3 m, drivers brake for them.
Taxis at the stand all are number 027: numbers of their own, things in them (a cover, a rosary, a bottle, papers). Boats and buses the same way.

## H. Air and water

Flags, umbrellas, awnings, clothes and hair by the sea don't move, or all in the same beat: one wind (`WIND`) with gusts that travel over the square, every piece with its own size and delay, edges that flap, ropes that swing. Smoke spreads and drifts. The sea from the air: bright patches slide all together; two wave trains that cross, wind streaks, darker gusts, foam lines that break off instead of one white border. Pigeons that walk, peck, fly up when one runs at them.
