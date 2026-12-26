# Everybody else in town (the trio, the people one talks to, the townspeople)

The people one talks to indoors: taken 24 Dec 9:43, on it all day.

**Now (26 Dec): one person after the other gets a photo-like head, hair and clothes, out of pictures of an invented adult made with ChatGPT** (the owner, 24 Dec: the drawn portraits only say who
somebody is). How: `heads/README.md`; the numbers read from the pictures: `heads.py`. Nobody is done until ChatGPT gives our picture from the talk 8 of 10 for "could be a real person"
(the photograph itself gets 8.7).

Made that way: Mariana (`mia`), Officer Ramírez (`diaz`), Fernanda (`olivia`), Lucía (`marco_host`), Luis (`marco`), Don Héctor (`okafor`), Valeria (`chloe`), Ricardo (`aaron`), Gloria (`gloria`), Paty (`jessie`),
Don Ernesto (`patel`), Doctora Herrera (`carter`), Oficial Reyes (`reyes`), Itzel (`priya`).
Everybody else still has the older face, hair and clothes; they come next, in the order of the rooms (Don Chuy, Iván and Ana within the hour, then Don Arturo and Don Raúl; pictures of Emilio, Torres, Daniela and Medina at the airport are made).

What such a person consists of (`public/real/cast/ID…`):
- `ID.bin`, `-face`, `-zone`, `-ear`: the head and its skin; `-hair.bin`, `-locks(-s)`: the hair as reliefs from four sides and one for the talk's camera; `-light`: the light of a photograph of the same
  moment; `-worn(-s)` and a line in `worn.json`: the clothes as a photograph has them, with a collar that stands on a strip of its own (`cast/collar.ts`); `-sewn`: photographed embroidery.
- They move as before (`cast/life.ts`); mouths rest closed, nobody smiles for no reason.

Done
- **One method for everybody** (`src/game/real/cast.ts`, `cast/`): `makeNpc(renderer, tier, id, field)`. All share one net of points
  (`cast.py`), one painted skin (`skin_cast.py`), clothes cut in the page from a smooth suit (`cast/cloth.ts`, `cast/wear.ts`), hair grown
  lock by lock (`cast/hair.ts`) and one way to move (`cast/life.ts`). What is different from person to person: the body in
  `tools/real/cast_people.py`, the looks in `src/game/real/cast/people.ts`.
- **43 people**, each after their portrait: Mariana; Lucía and Luis; everybody the game puts behind a counter, at a desk or standing in a
  room (chloe okafor aaron gloria olivia chuck ben walter priya kevin nina jake tienda reyes marcus whitaker / brooks greg kate paul emily
  sam emma / jessie harold denise diaz grant rita patel dan nora maria vanessa russo carter jordan tyler aduana memo). Memo has no
  portrait: he is as `npcs.ts` says.
- What the list can ask for: hair (curls, waves, straight, braids with ribbons, short, combed, bald, grey), moustaches and beards, glasses,
  earrings; shirts, polos, guayaberas, blouses, jackets, white coats, waistcoats, ties, scarf, aprons, skirts, belts, uniforms with
  badges, name tags, lanyards, stethoscope, headphones (`cast/extras.ts`, `cast/prints.ts`). Another person is about eight lines.
- Numbers: computer 150,000 to 270,000 triangles each, phone 63,000 to 96,000; made in 1 to 5 s (computer) and 0.6 to 2.5 s (phone) on this
  slow machine, in steps, so that the page goes on drawing. Downloads: 190 KB for all together, skin 170 KB (phone 40), 18 KB a person.
- A page of its own: `real-cast.html`, pictures from the shell with `tools/real/cast.mjs` (its head says how). Opens in a second.
- The trio under the kiosk's roof: guitar, marimba and double bass built anew (wood, strings, frets, pegs, a painted front with the
  band's name), three players of their own in white guayaberas (`chema`, `nacho`, `kiko` in `folk.py`), hands with fingers that bend
  (`hands.ts`; every townsperson now has two bones a finger). What touches decides where a hand is: the mallet's head on the bar
  that sounds, a fingertip on the string at the chord's fret, the plucking finger at the end of the fingerboard. The guitar hangs from
  a strap and goes with the chest. Measured over the whole tune (256 moments): no hand or arm inside an instrument, clothes at
  most 7 mm (the guitar's lower edge on the shirt), soles within 3 mm of the floor.
  Pictures: `/home/claude/wt/shots/cast/trio-town.jpg`, `trio-town-phone.jpg`, `trio-over-time.jpg`.

- **In the game**: `rooms/talkers.ts` puts them into every room of the new look by itself (Mariana stands in Café La Ceiba): the nearest is made
  behind the door's fade, the others while one looks round (until then a townsperson stands there). They find the counter or table before them,
  work, look up when one comes near, nod while one speaks, and their lips follow the voice, as Don Rigo's. The talk camera looks at their eyes.

For whoever builds the rooms: nothing to do. `node tools/real/room.mjs … --guests '{…, "chat": "mia"}'` shows them. By hand:
- `const n = await makeNpc(renderer, tier, "mia", field)`; put `n.root` into the scene at their place, `n.root.rotation.y` as in the game.
- `n.place = { pose: "stand" | "counter" | "sit", desk: { y, z }, seat }`: `desk` is how high the counter or table is and how far in front of
  their middle its edge begins (m); their hands lie on it. `n.work = "wipe" | "type" | null`: what they do until somebody comes.
- Every frame `n.look = the learner's eyes` (a point in the world, or null: the camera), `n.listen = true` while the learner speaks (they
  nod), `n.say(speech, clock)` while they speak (as Don Rigo's), then `n.update(dt, camera, height)`, and `n.shadow(renderer)` where the sun gets in.
- `field`: the room's light as in `person.ts` (`uFieldSix` = 1 for six sides).

Open
- Not looked at yet in rooms of their own (only the café is built): how high the hands lie at each counter, six people at once at the airport.
- Hair is the most of it on computers (up to 140,000 triangles): could be less from 3 m on.
- Small things: a jacket's lapel is soft rather than cut; the white coat's skirt has a seam at the hip; Fátima's headscarf could be fuller.
- Those one talks to outdoors or on the phone (linda claire kyle brenda harris sara mr_grant dot sophie): need a headset, a cap, a flower.
- Then the townspeople's looks and movements, and the trio with the new people.

## 26 Dec, 7:40: the night's round

**Marks from ChatGPT, our picture of the talk beside the target ("could be a real person" / "the same person"), each from a new chat**: Mariana 7.1 to 7.7 / 8.3 to 8.5, Ramírez 7.3 / 8.6, Fernanda 6.4 / 8.0 (before the last cleaning of her skin), Lucía 7.3 / 8.5, Luis 6.4 / 8.3.
The owner asks for 8; nobody is there yet. The same picture can swing by half a point; the photograph itself got 8.7 and 9.0. What it names again and again: hair in too even bundles, eyes a little like glass, skin a little too smooth or orange, stiff collars.

- **Made anew for everybody**: necks and chests are the photograph's own (no hard edges of shade, no more orange than the face), collars stand on a strip of their own with a dark band inside, photographed cloth goes over softly into its own colour on the shoulders (a dark strap goes on, nothing round it turns grey),
  no skin comes through a raised shoulder, freckles of the photograph are taken out of the light (they lay on ours a second time, like dirt), eyes with a soft window in them, fewer and fairer lower lashes, hair lies 14 mm nearer where the photograph shows hair (no cheek or collar through it).
- **Luis has a normal collar now**: the one he had lay on his shoulders like a sailor's.
- Rules for the shaders: `smoothstep` only with rising edges, cuts (`discard`) last, or some graphics cards draw black. Done in `cast.ts` and `cast/`; `folk*.ts`, `person.ts`, `rigo*.ts` still have falling ones.
- New programs: castyoke19, :worn16, :under6(b), photoskin7, :photo3-, castunderglow6, castunder6, castrelief2, photoeye5, castwhite3 (`public/real/shaders*.bin` don't know them yet). Light sheets are 512 x 1792 where neck and chest are in them.
- `rooms/station.ts`: the middle pane is `pane-clean`; the brass ring of its speaking hole still stands before Don Raúl's face in the talk.
- Open: Luis and Paty with guests are over 1.5 million triangles; phones not looked at with all new people; guests who stand in things (NEWS, 26 Dec, 0:10); Don Ernesto's arms too orange; Fernanda's pearl and the doctor's hardly show.

## 24 Dec, 23:40: skin from the main characters

`tools/real/face/cast_sheet.py OLD_SKIN.webp`: both bodies come from one mesh, so faces are followed neighbour by neighbour from a point on the cheek and each spot of the cast sheet looks up its colour on the main characters sheets (which come from generated pictures). Brows, hairlines and lids are left out; broad patches count 62 % and are evened to the old mean, so everybody keeps their tone. Computers: 32 + 36 KB instead of 34; phones 7.5 instead of 10.
Hair drawn back (`hair.ts`): along the forehead 1.5 times as many, thinner bands. Grey: `tint` varies half as much from lock to lock.
Open: scalp still shows in the parting of brown and grey braids from above.

## 25 Dec, 0:50: people after photographs (the owner's message of 24 Dec, 15:47)

The drawn portraits only say who somebody is. The way for each person (the orders, word for word, and the numbers read: `tools/real/heads/README.md`):
1. ChatGPT makes an invented adult from the front, three quarters, side and back, then three flat-lit portraits.
2. `head_fit.py` builds the head from them, `head_skin.py` lays the pictures themselves on it (colours, pores, moles, brows, lids), `cast.py`, `cast_wear.py` as before.
3. ChatGPT makes a photograph out of the game's own picture of the talk. `moment.mjs` says what lies under each dot of that picture, `head_light.py` lays the
   photograph over it and keeps what is left between the two as a small sheet the light is multiplied by (`ID-light.webp`, 20 KB): skin and clothes are lit as in the photograph.
4. Loose hair is a picture too: ChatGPT makes the same pictures with nothing but the hair, on white; `hair_relief.py` lays them on shapes as deep as the hair is and leads their colours
   back through the game's film (`film.py`); the page shows the view nearest to where one looks from (`cast/relief.ts`).

- **Made, but not finished: Mariana (mia)**, computers and phones (7.3 to 7.5; the owner asks for 8). ChatGPT, shown the game's picture beside the target: 7.5 of 10 for "could be a real person", 9 for "the same person"
  (7.3 and 8.6 before step 3; the photograph itself gets 9.3). What it still names: dense hair at the neck, eyes a little glassy, the collar, the ear.
- **Made, but not finished: Officer Ramírez (diaz) and Fernanda at the hotel (olivia)**, 1:15 (marks from ChatGPT: Ramírez 7.1 of 10 for "could be a real person", 8.6 for "the same person"; Fernanda 7.3 and 8.6; the owner asks for 8), the same way; their hair needs no laid-out locks (`HAIR[ID]["bulk"]`: how thick it lies on the head and where it hangs).
  Fernanda's blazer and blouse are still the ones cut from the smooth suit (no lapels): a sewn blazer from `cast_wear.py olivia` tore at the sleeves (1:22): it needs its own cut, not the shirt's.
- 1:35: sun on skin no longer turns white (`head_light.py`: above 176 of 255 only a third counts), no lamp behind faces that have a photograph's light (it drew a pale line along the jaw), pores a little clearer, ears and eyes lighter. Mariana before and after in one picture: 7.3 and 7.8 of 10.
- **Next, in this order** (ChatGPT's lists and `../briefs/review-25.md`): hands and arms (the hand stays where it lies, the arm is solved to it), one pose each instead of the same one for all, lips closed while listening; Mariana's hair in smaller bundles with gaps, neck with the face's pores, softer collar; Ramírez' plait 25 to 35 mm further in and her jaw 4 to 6 mm wider a side; Fernanda's lapels, chin 3 to 4 mm wider a side, a 7 mm pearl; then Lucía and Luis (their targets are made, their numbers not read yet), then the others.
- 1:42: looked at all three from seven sides, speaking and with shut eyes (the sample page `cast.mjs`): teeth only while speaking, lids close well. Repaired: when the camera jumped (the start of a talk) the hair of the old side hung before the face for a third of a second (`Sides.update`); stripes and spots on jaw and temples (the light sheet's sides, where the talk's camera sees the skin only from the edge); a bare brown patch on the back of the head (`ground: 1`).
  Still to see from the side or behind: a thin brown line where the hair of one side ends (Ramírez, Fernanda), Mariana's hair ends in steps on her shoulder.
- Not looked at: how long they take to load, the same three on the phone from the side.
- Next: Lucía (marco_host) and Luis (marco): their targets are made (ChatGPT chats "6b2d6007" and "6b2d61a8"), the numbers for `heads.py` are not read yet.
- Everybody else: as before. Nobody shows teeth any more unless they speak.
- Sizes for Mariana: hair 756 KB (phones 206), face 134, clothes 191, the rest under 100. Triangles in her talk: 1.38 million (computer), 0.47 million (phone).
- Other files changed for this: `stage.ts` (`FINE`: single hairs over the finished picture), `cast/lamp.ts`, `cast/life.ts` (hands without a table), `rooms/inside.ts` (`Meter` can be used from outside).

## 25 Dec, 16:50: how they speak, wait and use their hands (review 37, points 6 to 9)

Looked at in their rooms with the store told what the game would tell: Mariana and Don Héctor on computers, Don Héctor on phones; mouths from near on three heads. **Not looked at yet: everybody else** (standing ones, sitting ones), the full game with its own clips.
- **Mouths** (`cast/lips.ts`, `cast/voice.ts`): the game knows the words of a line and the clip's loudness thirty times a second. The letters become sounds, the sounds are laid along the voice (1 to 7 ms a line), and each says how far jaw, corners, rounding, teeth and lips go and how much it insists: ordinary openings 3 to 9 mm, stressed ones 12 to 16; m, b, p shut; the next shape begins 40 to 90 ms before. Without a clip the words are spread over the line's time.
  The mouth's shapes in `cast.bin` are new (`cast_moods.py`, `lips()`: true millimetres: wide, round, pressed, teeth), the upper teeth sit where the lip hides them at rest, the hollow is a deep red.
- **Waiting** (`cast/attend.ts`): nothing repeats. The learner's turn: brows ask, eyes go aside once and come back, then the head a little to one side, a small nod and a hint of a smile ("take your time"); later a breath, a shift of weight, other hands. While words come in the eyes go between the learner's eyes and mouth; a nod after some words; understood: yes; not understood: a little nearer, brows together. No smile that stays: a third of what it was.
- **Hands** (`cast/counter.ts`, `cast/palm.ts`): both on the counter, one on the other, one alone with the other arm hanging; they change after 8 to 19 s. The poses were solved once for a hand of size 1 (`rests.ts`; everybody's hand has the same shape): fingertips 0 to 3 mm over the top (8 before), wrists 25 mm lower, fingers side by side (they stood 34 degrees apart). Mariana pushes her cup 4 to 5 cm aside, lets go, folds her hands for some seconds and takes it again.
  Seven small signs go with the words (an open hand, to you, to me, one that counts, both, over there, a shrug), one or two a sentence, never the same twice in a row.
- **Nobody stands in the counter any more**: recorded movement carried bodies up to 17 cm forward (Don Héctor's belly was 11 cm in the wood and hid his forearms). Now they stand 5.5 cm from the edge, by their own belly's reach (`Life.belly`).
- Glasses mirror half as much, over the pupils next to nothing.
- Seen and left: Don Héctor's shirt comes through his coat under the lifted arm (from the side only); his whole head needs the way after photographs.

