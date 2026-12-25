# The two main characters

Done
- A studio for people (`real-studio.html`, `src/game/real/sample/studio.ts`, pictures from the shell with
  `tools/real/studio.mjs`): opens in 1 to 2 seconds, shows anybody of ours (main characters, Don Rigo, townspeople) still,
  walking, steered as in the game, on stairs, in the sun or the shade, as single pictures or rows over time.
- New bodies and clothes, made from the start by `tools/real/hero_body.py`, `hero_wear.py`, `hero_pack.py`, `hero_skin.py`:
  he is fit and moderately muscular, in a washed blue linen shirt (open collar with a stand, sleeves rolled up, its front
  tucked in behind a leather belt), light chinos, clean leather sneakers, a watch, sunglasses hung in the open neck; she
  wears a ribbed top, an open flowered shirt, denim shorts with a belt, leather sandals, a fine chain, bangles, small hoops,
  her sunglasses pushed up. The clothes are cut from pattern pieces, sewn and draped by a cloth simulation, so folds, seams
  and stitches are where they belong. Code: `hero-wear.ts`, `hero-pack.ts`.
- Her hair (`hero-hair.ts`): long, loose, a simple parting; how it lies (parting, sweep back over the ears, volume, one part over the
  right shoulder, waves) is worked out in `hero-hair-way.ts` from directions and outlines measured in the target pictures; 36 strands of 9 points hang and swing (weight, air, head,
  shoulders and back in their way), all locks and single hairs go with them. His: a short cut brushed to one side
  (`hero-face.ts`, with brows and lashes for both).
- Movement (`hero-move.ts`, made from the recordings by `tools/real/hero_moves.py`): a runner's run (`RUN` there: knee and
  hip as measured in people who run at 5 to 6 m/s; 179 steps a minute at 4.4 m/s, 189 at 6, 198 at 7.4: faster is longer
  strides and more flight, a foot stands on 0.9 to 1 m of ground), feet that stay where they stand, on kerbs and stairs too, steps on the spot
  when turning, a crouch, push, leap and landing for a jump; arms that swing past their own clothes. Measured with `S.check`
  (`sample/check.ts`): hands and forearms stay 1 cm and more clear of the body, a standing foot slides under 1 cm, soles are at
  most 0.5 cm in the ground.
- Faces (24 December, noon): lids of a real person's size that lie on the eyeball, eyes with a brown iris behind clear water, a
  dark lash line and shade under the lids, lips with an edge of their own that close at rest, brows, lashes and hairlines of
  hairs as thin as real ones (drawn see-through, `fineMaterial` in `hero-hair.ts`), pores, stubble or freckles, dull and oily
  places drawn when they are made (`hero-skin.ts`: nothing to download), hairlines lower, his ridge of the brow over the eyes.
  The shape comes from `tools/real/hero_face.py`: all measures are in one table there. Both are true to life in the sun and in
  the shade, on phones too.
- Faces and skin from the pictures of two made-up people (24 December, evening; how to: `briefs/face.md`, tools: `face/`). The heads are moved
  spot by spot until the finder's 468 points lie on the pictures' from in front, three quarters and the side (middle difference 0.4 to 0.6 mm; before: 2 to 3),
  lids by hand-read points, ears by 31 marks (they stood 12 mm too far back), lips straight from the pictures; her mouth is half the calm close-up, half the older picture.
  The skin is the pictures' own: pores, moles, stubble, brows, lines of the lips, laid on one sheet per person (`hero-*-face.webp`, phones `-s`), their light taken out, their
  colours tuned against our own drawing. `hero-skin.ts` makes relief and gloss from it. On top grow only a few fine brow hairs and the lashes, which stand on the drawn edge of the lid.
- Second round on the faces (24 December, night): after every fitting round the heads are evened out (`EVEN=1`, `even` in `face/hero.py`): nose and ears take the mean of both sides, the shift
  is smooth from point to point (the finder's points pull one by one: that had given her nose a ridge beside its middle and put her left ear 13 mm further out than the right). Still 0.5 to 0.7 mm
  from the pictures from in front and three quarters, 1.1 from the side. What the head has itself is taken off its skin (`finish` in `face/skin.py`): lashes round the lids, the line between the
  lips, shade at the corners of eyes and mouth, the holes of her nose. Lips close (the lower one goes on behind the upper) and run out thin at the corners; which points belong to the upper lip is
  told by how they hang together, not by their height. Eyes: brown with a dark rim, whites 12 % darker and warmer, a pink corner, less of the sky in them. Lashes sweep outwards and bend under
  the lid's fold instead of running into it. She rests with a trace of a smile (0.15), and every smile reaches the eyes (`squint`).
- Third round, her face (24 December, night). What had made both look tired and a little like dolls from three quarters was found by drawing the heads in plain grey and by laying our eyeballs into the
  side pictures: her eyeballs lay 6.5 mm too deep, his 9. They stand where the pictures have them now (`"eyes": {"ahead"}` in `face/<who>-points.json`), and the skin from the lids to brow, temple, cheek and
  nose is spanned anew, line by line (`sculpt` in `hero_face.py`): a lid, its fold, a slope up to the brow instead of a shelf. The mouth takes its form from the clean head, not from the one whose points
  were pulled one by one (that had torn the lips' fine net), stretched to the pictures' corners and edges (`lips`). On top of that a few deliberate departures from the pictures, `"charm"` in the same
  file (slimmer nose with a lifted tip, corners of the mouth up and out, cheeks a little higher, jaw softer; nothing of it while a head is being fitted, `HERO_PLAIN=1`), and a kinder skin, `"soften"` under `"skin"`
  (less shade under the eyes, no patches, fewer freckles). Hair: dark brown with warm brown lights, loose waves, a thinner lock over the shoulder. `face/film.json` is measured under the film of 19:36.
- His face has had the same repair (24 December, 22 h): eyeballs 9 mm further ahead, lids, brow and lips on a clean net, skin a little more even. **Speaking and smiling** (both): a smile made for these heads (corners
  more out than up, cheeks that rise, a soft fold beside the mouth) instead of the base target's, which ended in a sharp crease; mouths that close all along; teeth where they belong, ivory, darker the further back they
  stand; a dark inside; lids that unroll over the eyeball when they shut (his iris had shown through the lid in a blink). Her temple: strips of hair end at the hairline instead of running on as rows of dots.
- **Hair in the shade** (24 December, 22:40, `SKY` in `hero-hair.ts`): the side of a wave that looks up and hairs that run level there catch the light from around, between locks it is dark and warm; from some metres away those gaps go into the mean instead of
  staying black. Measured on `targets/hero-woman-cafe.jpg`: middle [64, 44, 34], there [65, 41, 29]. Her waves are 10 cm long instead of 13, ends thin out. His hairline begins hair by hair and gets denser over 1.5 cm. His cheeks, nose and ears are redder,
  the shaved beard cooler (`"blush"` in `face/skin.py`).
- **Phones**: from further off fewer triangles (`less` in `hero.ts`: skin and clothes use their coarser lists, strips of hair half or a third of their steps, lashes, teeth and hairs nobody sees are left out): at 4 m 15,500 (him) and 19,000 (her) instead of 47,000 and
  58,000, at 2.2 m 29,000 and 32,000, in a talk 38,000 and 45,000. On computers the same for single hairs: 309,000 and 433,000 at 4 m. No holes in his hair any more (the scalp is painted like hair), no angular single hairs round hers.
- **Phones, second round** (25 December, 0:00): her strips of hair have their steps where a wave bends (`rows` in `hero-hair.ts`, three lists), six thin round tufts are painted on each (`tufted`), and they turn to and fro with their wave: no more
  zigzag ribbons from behind, where every talk films her. His strips begin and end raggedly on a scalp of the same colour: no more scales in his neck. From further off the rims of lips and lids and the hairline keep their points (`userData.keep`,
  `cast/coarse.ts`): from 3 m her mouth had been torn open. Painted hairs finer than a picture point go into their mean: they had been a row of dots on the forehead. Drawn now, him / her: 0.9 m 42,100 / 51,500, 2.2 m 36,900 / 43,800,
  4 m 21,900 / 26,600 (skin and cloth have more than at 22:40 since movement 6 keeps the bent knees fine).
- **In the sun** (25 December, 0:15): light goes through ears and fingers (`THROUGH` in `hero-skin.ts`: red 13 mm, green 5, blue 3; computers), the edge of the sun's shade on skin is red, skin's own shade is felt further off where it turns away from the sun (it had
  been a comb). Hair against the sun glows at its outline only and lets brown light through (`LIGHT`, `gLet`): no black mass, no grey dust on the crown. Roughness: denim .84, her shirt .66, skin of the body .48.
- **Her clothes** (`HERS` in `hero-wear.ts`): long folds in the open shirt, a top that hangs from the bust, creases at the crotch and under the seat, each with a darker valley, because in the shade light comes from everywhere and shows no slope; the shorts are cut off,
  not hemmed (`FRAYED`). `closeShade`: a third less light from round about within 3 to 4.5 cm of a sleeve, a hem, the waist, hair that lies on them; worked out once when they are made.
- **Beside the target `targets/hero-woman-face.jpg`** (25 December, 1:26 to 2:53, the art director's seven points; both of them unless it says her): lids lower at rest, less white in the eyes, a wet line; skin with less gloss and finer pores, its shade warm below and cool above,
  sun and shade 2.7 to 1 on the cheek as in the target; softer edge of the shade (32 places on computers), a hanging necklace, lips and brows by the target's colours. Measured in the light of `tonight-final` (ours / target): cheek in the sun 239 176 143 / 238 169 136, in the shade 165 106 89 /
  160 105 85, chest 236 181 150 / 241 186 153.
- **Her hair anew** (25 December, 2:02, in `tonight-final`; plan: `briefs/hair.md`): six locks from the temple over the shoulder, S-waves that get shorter and higher further down (`WAVE_AT` and the lists beside it, `Lock.S`), hair before the ear (`FORE` in `hero-hair-way.ts`), single hairs over the forehead.
  At 2:52, for the next version: the lock falls close along the cheek (`RIGHT`), the other side waves in four groups by height (`S.out`) with ends at different heights (`cut`), a lower crown, the clouds' shade reaches the hair, and spots of sun between leaves count its own shade.
- **Gloss** (2:53, `LIGHT` in `hero-hair.ts`, his hair, brows and the surfers too): a clear streak and a copper one that is strong only where the sun has lightened the hair (`al.r`), next to nothing between the locks. Sunlit lock, dark / middle / bright strands: ours 38 22 18 / 84 50 32 / 161 120 91, target 31 19 14 / 88 55 38 / 170 123 94.
- **After `tonight-2`** (25 December, 3:23 to 4:11; for the next version):
  - His hair on phones (`hero-crop.ts`): more and narrower strips with 3 to 5 steps (`far`: their own three lists), dark at the root, thin at the end, a whorl over the crown, every strip shines at another place (`tilt`). Phones take fewer steps along a hair, so each step bends more: before, it stood up in spikes.
  - Her hair: loose strands in small groups at the outline, short hairs across a softer parting, hair tucked behind her free ear in a bow (no brush above it), on phones a lock in loose waves (it had crossed like a plait). In the water and on the surfboard it is as brown as in the street (`hero-swim.ts`, `surf/body.ts`: it was still blonde), and the clouds' shade reaches it there, too.
  - Skin (`hero-skin.ts`): the shade is read at places that turn from point to point (`gTurn`), so its edge is crisp and shows no grid; light from below is rosy on lips; neck cords, the pit of the throat, collarbones and his Adam's apple are a relief in numbers (`THROAT`), no triangles; fine relief on arms and hands (computers).
  - `hero.ts`: fingers 12 % (his) and 8 % (hers) slimmer, the necklace never under the skin, `softTurn`: cloth fades softly where it turns from the sun; it warns like the skin when `person.ts` words its shade differently.
- **A trap** (2:15): `hero-skin.ts` rewrites the shade of `person.ts` by its exact words. One of them had changed at 1:58, and skin in the sun was 1.55 times too bright. It now rewrites all of them or none and warns in the console ("warning: hero-skin.ts ...").
- Triangles on phones, him / her: 0.9 m 40,350 / 53,116, 2.2 m 36,739 / 44,383, 4 m 22,074 / 27,610 (3:30). Files: him about 448 KB, her about 456 KB, as before.
- **25 December, 8:35 to 17:10** (reviews 32 to 38; hers / his: hair 7.3 / 7.9, clothes 7.3 / 7.5 before the last step):
  - Clothes really hang (`hero-hang.ts`): a net of knots (hers 56, his 80) the body carries, the wind of a run lifts, braking presses on and lets go (`give`); each knot is drawn a little later than it is worked out, most at the hem (`late`), and never inside the
    body. Folds come with the pose at once and take a third of a second to go (`keep` in `hero-folds.ts`). Their own shade follows the moving cloth (`OwnShadow.also` in `person.ts`). Sunglasses swing on their hinge (`Dangle`).
  - Her hair falls in nine parts with a pace of their own (`PARTS`); of the five behind, two are drawn 30 ms sooner and three 8 to 22 ms later (`LATE`), so that they don't reach out together.
  - Faces: `hero-mien.ts` (blinks, looks, breath, effort in a sprint). A dark lash line and a rosy wet rim right at the drawn lid (`lidLines`), lashes of 4 to 5 mm, softer brows; behind the lips a mouth (`gPocket`), teeth as wide as people's are, a tongue.
  - Phones: closer than 0.85 m her strips have a list of their own, with a step wherever they bend half a millimetre.
- Hairlines: hers 3 to 10 mm lower, thin bent baby hairs in all directions, roots as dark as the lengths, a thin line of skin at the parting; her left ear is free: hair runs over its top and falls
  behind it. His: a small peak, dips beside it, hairs that sweep outwards, a few long ones that hang into the forehead.
- His shirt: folds from shoulders, armpits and over the belt (`FOLDS` in `hero-wear.ts`, the two sides differ), buttons with four holes.
- His hairline, temples and sideburns are the pictures' too (`EDGE` in `hero-crop.ts`). Her hair: dark at the roots, gold from the ears down, the parting shows only in front and
  hair runs back over it behind (no more notch at the crown), more air at the temples.
- His hair falls into strands on top and fades out in the neck; hers lies closer, behind one shoulder and in front of the other.
  His collar is folded down round the neck, his shirt spans the seat behind, his sunglasses rest on the shirt.
- Standing: weight on one leg (hips to that side, the other knee soft), feet turned out 10 to 12 degrees, knees over the feet:
  thigh and calf share one hinge that follows the foot (before, the knee bent 13 degrees inwards of where the leg pointed). A foot
  that points the wrong way after a turn takes a small step. Measured still, just stopped and turned on the spot.
- The flicker at the back of his sneakers (and the spark at her toe in the owner's picture): not two layers, but the one point
  in which the shoe's upper ended at heel and toe. It had no direction, so its light was no number: a black pixel that the
  film's glow turned into a dot with a white ring, now there, now gone. `sheet` in `person.ts` gives such points their
  neighbours' direction, all people's materials and the film's glow refuse numbers that are none.

For whoever moves the learner (`play.ts`, `cinematic.ts`)
- `makeHero(renderer, tier, who, heroFiles(folder, who), field)`; the files are `hero-man.bin` and so on.
- `hero.ground = (x, z) => height`: once, after `makeHero` (page and game do it with `townGround(...).height`). Feet and
  hips find their own way over steps; `root.position.y` may be the eased height as before.
- A jump: before `update`, set `hero.air = { up, vy }` (metres over the ground there, metres a second up or down) and put
  `root.position.y` at the ground's height + `up`; `hero.air = null` when they are down again. For a crouch first, set
  `{ up: 0, vy: 0 }` for 0.1 seconds, then let `vy` begin at about 3 (that is 0.47 m high). Everything else (arms, legs,
  landing, leaping from a run) follows from it. The studio does it: `[0.02, 0, 0, false, true]` in its `keys`.
- On stairs walk at about 0.8 to 0.9 m/s and run at about 1.7: then every foot finds a step (17 cm high, 34 cm deep).
- `hero.chat = true` in a conversation: whoever is not speaking listens (small nods, a smile, looks). `hero.look` as before.
- `hero.pose = "sit" | "stool" | "cup" | "phone" | "call" | "wave" | "give" | "cross" | "pocket" | "hip" | "hair" | "watch" | "hold"`
  (null: nothing). They go into it and back by themselves. To sit they stand with their back to the seat, its middle 0.4 m
  behind them (a bar stool's 0.3 m), `hero.seat` its height. Left alone they do a few of these by themselves.
- `hero.over`, `hero.wind`: for driving (`cars/riders.ts`), her hair streams in it.

Pictures: `/home/claude/wt/shots/hero/`

- Stopping: whoever slows down hard is about to stop: the foot in the air comes down ahead, heel first, where it will stand, the
  hips sink 6 cm and lean back, the other foot follows, the arms swing out. Setting off: 5 to 9 degrees of leaning, short quick steps.
- `tools/real/film-people.mjs` films anybody in the studio at real speed from any side (its head says how).

## How the movement works

Files: `src/game/real/hero-move.ts` (everything that moves the bones, class `Mover`), `hero-hair.ts` (`LongHair`: her hair), `hero.ts`
(calls them once a picture in `update`; cloth that lags, blinking, the mouth), `tools/real/hero_moves.py` with `moves.py` and `mocap.py`
(the two recorded cycles, packed into `public/real/hero-*.bin` by `hero_pack.py`).

- **The character's own room**: x their left, y up, z ahead, the root's place is 0. At rest all bones have no turn at all. Bones: `PEL S1 S2 S3
  NECK HEAD`, then for the left `CLA UP LOW HAND THIGH CALF FOOT BALL`, for the right the same + `SIDE`, then 15 finger bones a hand.
- **The cycles** (`Clip`: 30 poses, `sec`, `metres`, `on`: when each foot is down; it begins with the left foot coming down). The walk is a
  recording. (Since 24 Dec, afternoon, the run is no longer this one: see `hero-run.ts` and `status/hero-moves.md`.) The run's back and arms were a recording, its legs come from the table `RUN` in `hero_moves.py`: thigh, knee and foot in degrees
  over the cycle; `runner()` turns that into feet that stand still, the hips' height from the bent knee, a throw through the air between.
  Change the table, then `python3 hero_pack.py man DIR MOCAP_DIR ../../public/real` (6 seconds; `DIR` is `/home/claude/wt/work-hero/body-try`).
  `/home/claude/wt/work-hero/runs.py man` prints every joint of the cycle. How they hold back, arms, elbows: `mocap.style(...)` in `make`.
- **Speed** (`update`): steps a second = `MANNER.steps` or `.runs` (a + b x speed); the stride follows from the speed. Running faster keeps the
  ground a foot covers nearly the same (`wide`) and shortens the share of the cycle it stands (`len`); `warp` squeezes the clip to that.
  `run` goes from 0 to 1 between 2.3 and 3.5 m/s. The game's speeds: 4.4, after a while 6, with Shift 7.4 m/s; the look's page: 1.55 and 4.4.
- **Feet** (`legs`): the recorded foot is moved so that the point it stands on stays put in the world (heel, ball, end of the flat, tip: `sole`,
  `lowest`); in the air it glides to where it will land (`landing`, `flatAt` finds flat ground on stairs). `leg()` sets hip and knee with one
  hinge that follows the foot. The hips come down when a leg does not reach (`need`, `low`), and stand on the carrying leg (`tall`).
- **Stopping**: `halt` begins when they lose more than 5 m/s a second below 3.6 m/s; `ahead` is how far they will still roll (from the game's own
  spring); `stopping()` sends the foot in the air there, heel first; then the standing branch of `legs` places both feet. The hips give way
  through `dip`, a spring that jumping and landing use, too.
- **Setting off**: at least 2.7 steps a second while they gain speed; `pull` (a slow sense of getting faster) leans the pelvis.
- **Jumping**: the caller sets `hero.air` (`{ up, vy }`, see below). Crouch, push and landing through `dip`; `flyLeg`: legs in the air; `leap`: from a run.
- **Standing**: `stand()` lays one bone's turn over the rest; weight on one leg `S` (-1 to 1) that changes now and then, `drift` slow wandering.
- **Arms** (`arms`, `gesture`, `speaking`, `fingers`): gestures lead the hand's joint to a place (`lead`). `Shell`s are the clothed body's own
  measure; `tune()` finds once how far out the arms must swing, and every picture an arm that comes too near is turned away.
- **Head** (`head`): eyes first, then neck and head; nods, smile, brows (`hero.ts` puts them on the face).
- **Hair** (`hero-hair.ts` `swing`): 36 strands of 9 points, weight, drag, wind (`wind`, in a car `hero.wind`), head and shoulders in their way.
  **Cloth** (25 December): his shirt and her blouse hang in a net of knots (`hero-hang.ts`); folds, sleeves and trousers follow the pose (`hero-folds.ts`); `uDrag` only moves what is left (`sway`).

How it is tested
- `REAL_PORT=5211 node tools/real/studio.mjs OUT '{"put":"man","check":true,"rates":[60]}'`: feet in the ground, floating, sliding, hands against the
  body, for every movement in `sample/check.ts`; `"game":true` steers with the game's own quick starts and stops; `"check":["run"]` one of them.
- Rows of pictures: `'{"name":"a","put":"man","v":6,"row":8,"every":0.07,"from":90}'`; steered: `"keys":[[1.7,0,1],[2,0,0]],"game":true,"after":1.6,"n":18,"every":0.0667`.
- `tools/real/film-people.mjs`: films at real speed from any side.
Last numbers at 60 pictures a second: soles at most 0.5 cm in the ground, floating at most 1.6 (at push off), sliding at most 0.8, hands 0 to 2 cm clear.

Open, looks
- His shirt's collar looks right from in front, the side and behind (4:00) and was left as it is.
- Lower edge of her lower lip in the shade 131 66 54, target 153 79 89. Far side of her hair in the sun: bright strands 50 34 28, target 63 49 40.
- On phones the tufts over his right ear still lie a little like scales, and on the crown of her tied hair small dark gaps show.
- Making a character takes 2 to 5 s on a slow computer and stops the page for that long.
- Not seen since 1:26: both of them in the running game (without a graphics card it needs more memory than this machine has free). Seen on the pages: the hair of 2:02 standing, running, turning, in the car, in a talk, in the café and in the pool; that of 2:52 and its gloss the same but for the pool (phones: standing in a talk's pose only).

Open, movement
- Hands: 0.7 to 0.9 cm in his thighs for a moment while he brakes (his thighs come up as the arms come down); her hands 1 cm in the waistband
  in the pose `hold`. Arms swing out after a stop, but smaller than asked for.
- Not yet done from review 3: jump (crouch 0.12 to 0.18 s, legs different in the air, landing), hips against chest when walking, standing alive,
  turning on the spot with the eyes first, hair and hem that follow late, a look at the taxi. Not measured again: 30 and 120 pictures a second, stairs.
- In talks from close by her gesture `hair` puts her arm between the camera and whom she talks to: better leave it out while `chat` is on.

## For whoever makes the two heads anew (25 December, 17:40)

**1. Her hair** (`hero-hair.ts`; which way it runs: `hero-hair-way.ts`)
- Ribbons: on computers 124 locks (and about 40 at parting and crown), each of 7 strips 4.6 mm wide (`card`) and 36 single hairs 0.4 mm wide (`hair`; six times a real one). Phones: 56 locks, 3 to 5 strips of 12 mm, two hairs. The single hairs
  make the mass: without them only ragged strips are left. Strips of 2 mm look finer, but leave gaps.
- Light edges, in the sun: the clear streak in `LIGHT` (`s1 * .150`; at 0 they are gone and the hair is a dull copper). The strips' bent normals (`0.42` in `card`) have next to nothing to do with it, nor (in a room) the tone of each strip (`k`).
- The hard strand before her right ear: two things on top of each other. `faces` in the constructor (a thin lock drawn by hand, points in mm), and the front locks (`FORE` in `hero-hair-way.ts`), which `card` cuts off where they cross bare skin.
  Without `faces` the second still ends as a wedge on her cheek.
- What must stay, so that it swings: the 36 strands of 9 points (`G`, `swing`) and the binding of every drawn point: bone 0 is the head, bone 1 + strand * 9 + point the strand; down to where it leaves the head (`Way.off`) all of it on bone 0, below
  between the two nearest points of two strands of the same part (`L.b`, `L.w` in `strand`). Whatever is drawn, bound like that, swings. How it lets go of the shoulders is in there, too: friction (`PARTS`, first number), a slow way back to
  its place without a spring (`rate`), never into `dome`, `torso`, arms, the blouse (`under`) or under the chin. In a car: `update(dt, { room, wind })`; nothing keeps it out of the seat but that it lies on her back.
- `hero.ts` finds the meshes by name (`hero-hair`, `hero-hairs`, `hero-fine`, `hero-strands`) for the distances (`lessHair`, `userData.lists`, `.hairs`) and fades loose hairs in talks (`userData.loose`).

**2. The face** (`faceSheets`, `heroSkin`, `heroEye` in `hero-skin.ts`)
- Two sheets each, drawn once when they are made: colour (square root of the linear colour; alpha: roughness) and relief (blue: how deep). 2048 x 1536, phones 1024 x 768. Across: 0.5 + atan2(x, z - middle of the head) / (2 * A), A = 1.95; up:
  (y - eyes + LOW) / (LOW + HIGH), LOW 0.170, HIGH 0.098 m. The picture they are made from (`public/real/hero-*-face.webp`, 1536 x 1152, phones `-s` 1024 x 768) is laid out the same way. Beyond them the body's skin times `TAN`: the edge
  of a new sheet has to have that colour.
- From a photograph better: the colour of the skin with pores and uneven places (ours is 74 and 60 KB, and `soften` in `face/*-points.json` took more away: that is the smooth look), brows, stubble (it is only in the picture), lips, the hairline.
- Better left as they are, because they move: the lids (form: `hero_face.py`; edges: `lidLines` and `heroSkin`), lashes (`lidLashes` in `hero-face.ts`), eyes (`heroEye`), teeth, tongue and the inside of the mouth (`toothM`, `tongueM` in
  `hero.ts`, `gPocket` in `heroSkin`). A photograph's lashes, shade at the lids and line between the lips have to come off its skin first (`finish` in `face/skin.py`). 520 and 330 fine brow hairs stand on the drawn brows (`brows`, table `BROW`).
- Orange: her own colour (`TAN` 0.596, 0.286, 0.174, red to green 2.1) under warm lamps: her cheek in the café is 150 84 54. The golden factor for rooms in `heroSkin` (1.04, 1, 0.80) makes only 5 of 255 in blue.
- `hero-swim.ts` and `surf/body.ts` look for four of the skin's lines by their words (`vec3 gFlat;`, `roughnessFactor = gFace.a;` and so on) and warn in the console when they are gone; `hero-skin.ts` does the same with the shade in `person.ts`.

**3. To see them**: `REAL_PORT=5211 node tools/real/studio.mjs OUT tools/real/face/near.json` (both: talk in sun and shade, sides, behind, a run; `TIER=phone` for phones). In a room:
`node tools/real/room.mjs OUT sunny-cup --hero=woman '{"name":"room","at":[0,4.4],"rot":3.1416,"cam":[-0.23,1.585,3.478],"look":[0,1.52,4.4],"fov":24,"w":690,"h":810,"t":2.6}'` (his: `cam` 1.72, `look` 1.655; her right side:
`cam` 0.425, 1.585, 3.664). Targets: `briefs/targets/hero-woman-face.jpg` (sun, shade), `hero-woman-cafe.jpg`, `hero-man-walking.jpg` (of his face from near there is none).

**4. What they cost** (hers / his, without their own shade)
- Computers, at 0.9, 2.2, 4 and 7 m: 733,800, 551,320, 448,411, 388,898 / 546,621, 418,107, 344,905, 303,130 triangles, of them hair 515,936, 333,456, 230,547, 177,034 / 322,783, 194,269, 121,067, 83,024.
- Phones: 56,978, 48,304, 39,618, 38,845 / 46,755, 42,458, 37,010, 35,521, of them hair 24,078, 15,404, 9,426, 8,653 / 13,996, 9,699, 6,149, 4,660. Closer than 0.85 m hers are 61,372.
- Files: 458 / 451 KB on computers, 404 / 429 KB on phones. On the card about 33 MB of face sheets each, phones 8. To make them, here without a graphics card: 9 / 6 s, phones 2 to 5 / 2 s; not measured on a real one.

**5. Tried, didn't work**
- Phones: strips half as wide and twice as many: hardly better, 16,000 triangles and a second more.
- Hair that follows sooner by more friction or a share of her back's turn at once: it only swings less, or the others swing too far. Drawing some parts a moment sooner or later does it.
- Lids by one bow for both eyes (`FaceMap.lids`): a millimetre beside the drawn lid, each eye differently. Hence `lidLines`.
- Heads moved point by point to the finder's 468 points: torn lips, a crooked nose. The fitting has to be smooth (`EVEN=1`).
- Light from below made warm by hand: since the town's light has six sides it came twice and turned the skin orange in the shade; most of it is taken back.
- Skin on both sides for the inside of the mouth: not needed, the pocket is there and only had the wrong colour.

**Open**: his armpits have a small jagged spot while he walks (seen at four times the size). In a sprint up to 260 points of his trousers lie before the shirt at the buckle (160 before); not seen in pictures. The lock on her right begins its waves lower than the target's,
her nose is a little straighter. Not seen: both in the running game and in a mirror.

## Looks: going on

After review 5 and the target pictures. Done: heads (`hero_face.py`: the outlines lie on the target's from the front, half from the side
and from the side), brows, lids and eyes, lips, freckles, beard, shine by region (`hero-skin.ts`: the face's own colours are absolute now, each
head has a colour of its own in `BASE`), her hair, his hair (`hero-crop.ts`: slender locks in groups, `EDGE` is where it begins, `LONG` how long
it is, `at` which way it grows), ears (`ears()` in `hero_face.py`: measures in `SHAPE`), his collar behind. Lids, eyes and skin
after `review-10.md` and `review-11.md`: the skin's colours stand in `PALETTE` in `hero-skin.ts`, place by place with their roughness. Next: his
stubble and hairline, brows, mouths, cheekbones, noses, then his shirt, then the rest of both reviews, hands and clothes.
- Widths read off a picture taken from 1.5 m are smaller than in reality for what lies further back (an ear: 7 %): `fit` and `ears` count with that.
- `hero-hair-way.ts`: `Fall.way()` gives a lock's whole way from its root. The table `SWEEP` says how much hair goes back while it goes down, by
  height and depth; `RIGHT`, `LEFT`, `BACK` say how far all of it reaches at each height. Change those numbers to change the haircut.
- Loose hairs leave no depth, so they stay sharp on a blurred head: they fade out while `hero.chat` is on and one looks from behind.
- Far away only as many single hairs are drawn as one can see (`LongHair.far`).
- The surfers (`surf/head.ts`) use the same faces.
