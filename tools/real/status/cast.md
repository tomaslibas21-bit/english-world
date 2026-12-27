# Everybody else in town (the trio, the people one talks to, the townspeople)

The people one talks to indoors: taken 24 Dec 9:43, on it all day.

**26 Dec, 14:20: the owner stopped this work.** What was done is on the branch; nobody is improved any further until his numbered list is there (then exactly what is on it). In its place a test: **talks as film** (see "Talks as film" below), with Itzel first.

**27 Dec: the owner's numbered list** (he looked at the page "People you can talk to", pictures by `tools/real/people_shots.mjs`): exactly what is on it is changed, nothing else. His numbers: 1 diaz, 2 priya, 3 kevin, 4 grant, 5 nina, 6 aduana, 7 olivia, 8 chuck, 9 mia, 10 ben, 11 harold, 12 marco_host, 13 marco, 14 chloe, 15 okafor, 16 jessie, 17 aaron, 18 gloria, 19 walter, 20 denise, 21 jake, 22 tienda, 23 memo, 24 reyes, 25 rita, 26 patel, 27 dan, 28 nora, 29 brooks, 30 maria, 31 vanessa, 32 greg, 33 kate, 34 paul, 35 emily, 36 emma, 37 whitaker, 38 russo, 39 sam, 40 carter, 41 marcus, 42 jordan, 43 tyler, 44 alux_kin, 45 alux_nikte, 46 renata, 47 queta, 48 rosa, 49 lucy, 50 mrs_lee, 51 vinnie, 52 sophie, 53 mark, 54 frank, 55 maggie, 56 dot, 57 surf, 58 custodio, 59 pintora, 60 rosario, 61 st_polo, 62 vale, 63 diego, 64 santi, 65 tona.
What was done, and with what (all of it in `cast/people.ts` for one person at a time):
- **Hands** (`cast/hands.ts`, `life.ts`, `counter.ts`, `hold.ts`): `rests` says what somebody does with them while they wait: hanging, one or both on the counter, folded in front (one lies in the other, fingers side by side, none between each other), on the knees, on the bench. Only a few have a hand on the counter now. Hanging hands keep clear of trousers, skirts and aprons; a cup is held by its handle, a bag hangs from a hand under a straight arm, a phone lies in the fingers, a board is held at its edge. The same for the simple people (`folk/doing.ts`: `slab`, `slack`, `draw` for the painter).
- **Necks**: collars that lie as a shirt's do (`stand` only where the photograph has room for one), no white strips; heads sit on their necks without an edge.
- **Faces**: `matte` takes the shine off skin (castskin, `uMatte`), `wake` says how wide the eyes are, `lean` how far somebody leans forward or back, `warm` a small closed smile; Lucía's and Doctora Herrera's hair goes over into the skin.
- **Eight people in the street are as fine as those in rooms once one is near** (`town/neighbours.ts`): lucy, sophie, mrs_lee, queta, renata, surf, frank, custodio. Until then, and from further off, the simple figure stands there. A palm hat for whoever wears one: `cast/hat.ts` (Look `hat`).
- Don Rigo (`rigo.py`): a slim neck, no double chin, a closed smile that reaches his eyes. The aluxes (`grotto/alux.py`, `grotto/alux.ts`): large warm eyes with an iris, a friendly mouth, both feet clear of the water.
- **Lips**: with the game's recordings they moved for nobody, because `ch.talking` isn't set in a talk any more; `cast/voice.ts` asks now whose line it is and whether a voice is to be heard.
- **From the learner's own eyes** a post or a street lamp between the two isn't in front of a face any more: one leans past it (`talkcam.ts`, `LEAN`; `view.ts`, `side` and `bars`), Don Pancho at the bus stop for one. Whoever sits in a chair with arms keeps the elbows inside them (`nature.tuck`: Santiago, Pablo). Paola's front hair falls close to her cheeks in soft waves (`hair.hug`). Citlali paints on her canvas with a brush (`folk/doing.ts`, `draw`).
- **Hair that lies as hair does** (`cast/hair.ts`, `cast/relief.ts`, `cast.ts`; each only for whoever names it in `cast/people.ts`): `hair.fine`: many thin hairs instead of broad ribbons (`finePicture`); `hair.root`: how light the skin under it is painted at the parting (.5 as before); `volume` below nought: closer to the head; Licenciada Salinas, Natalia, Camila, Paola, Doña Lupita. `hair.fore` (-1 or 1): on that side a photographed head of hair lies beside a broad cheek instead of behind it, and runs out softly (Lucía; two programs of her own, `castrelief6…fore-1` and `castrelief6soft…fore-1`; everybody else's keep their text letter for letter).
- **Five women have their hair out of photographs since 27 Dec, 9:00** (his 25, 28, 29, 36 and 49: Doña Lupita, Natalia, Licenciada Salinas, Camila, Paola). The strand hair, even the finer one of the night, still looked like a wig from near: ends like torn strips, a gap at the temples. What the photographed heads have (`relief.ts`) works on a drawn head, too: `tools/real/hair_drawn.py` takes the photographs of somebody invented, bends them a little (2 mm on average) so that the hair runs along the drawn face, paints it in another colour if need be, and makes the relief as for everybody else. Faces, bodies and clothes are as they were.
  Whose photographs: Doña Lupita's, Natalia's and Licenciada Salinas' own (made on 26 Dec, before the owner stopped the photographed heads); Camila has Natalia's waves in dark brown, Paola Ana's hair in black. In `people.ts` it is one word, `hair: photo(COLOUR, TIPS)`; the files are `ID-hair.bin`, `ID-locks.webp` (a computer: 0.5 MB a person together), `ID-locks-s.webp` (a phone: 0.25 MB). Triangles: 2000 to 4200 for the side one looks from. `hair.fine` has nobody any more.
  New in `hair_relief.py`, each only for whoever names it: `edge` (beside a cheek the hair lies where the hair next to it lies, not at the face's edge), `ring` (an earring hangs before the hair), `over` (how thick clothes are that were not hung beforehand), `gain` (how light it is without a picture of the talk). For everybody made with it from now on: skin is looked for 255 mm behind the eyes instead of 150.
  **Found, not touched** (not on his list), all seen only from behind: of those whose heads were made after photographs before (looked at: Itzel, Fernanda, Valeria) the skull stands through the hair as a dark round spot (that 150 was too little), and where the sheet's own edge counted as part of somebody (Itzel, Fernanda) the hair of the back hangs 4 to 5 cm beside the head. Both are repaired in the tools (`hair_relief.py`, `FROM`; `hair_photo.py`, `alone`): making their `ID-hair.bin` and `ID-locks*.webp` anew takes it away.
- `nature.smiling` (`cast/life.ts`): a slight smile that stays (Gloria). Agente Medina's eyes are a little smaller (`cast_people.py`, `aduana.bin`).
- **From the learner's own eyes, the second time** (`talkcam.ts`): `LEAN` says how far to the side and how far up or down: one also stoops under an awning or looks over flowers (Doña Mari at her stall was only seen over the shoulder before). The paper flags over the party's courtyard hang higher and tighter (`town/lists.ts`, `papel.ts`, `props.ts`): they hung before people's faces there.
- **The last look, 27 Dec, 6:00**: a strip of forehead skin lay on Oficial Ramírez' hair like the edge of a mask, seen from in front only (`tools/real/hair_strip.py` takes such a strip off a hair sheet), and her badge sat half inside the cloth. Ricardo had a pale thread between chin and neck and a dark spot at his temple, Doctora Herrera the same thread (`tools/real/light_line.py` takes it off a sheet of light). Doña Lupita has loose copper waves (they were crimped like wool), Iván a slight smile that stays, and Camila's straps no longer stand through her hair.
- **No hair hangs in the air any more** (`stage.ts`, `Film`): whoever stands between the game's camera and the learner is left out (`see.ts`), but the single hairs that are drawn over the finished picture were still there. They go with their person now.
- **The brush** (his number 16, "Paty's face looks like paintbrush went through it, but I saw more of this pastel look everywhere"): it was in the game, not only in my pictures. The page puts its last pictures together (`shaders/steady.ts`) and knew only how the camera moves; whoever breathes or turns their head was smeared, the more the fewer points a computer draws the scene with (0.4 to 0.6 each way on the owner's Mac). Now it knows how people move (`shaders/movers.ts`): head, chest, hips, arms and legs of everybody within 9 m, the learner and Don Rigo too, by their bones. Whoever makes a figure with bones of its own says so with `moves(root, bones, joints, names)` and takes it back when it is thrown away.
  The simple figures (`folk.ts`: Marcos, Doña Margarita, Doña Chela, Polo and everybody who walks about) are marked for it in `folk/look.ts` (the picture's fourth channel, .995: near enough to 1 to change nothing else); what they hold goes with their hands (`grab`).
  It costs 0.4 ms a picture on the M2 Pro (measured turn about, Paty filling the picture: 11.6 to 12.0 ms). Computers only; phones don't put pictures together. To see it: `people_shots.mjs … --moving=0.45` (nobody holds still, points as on a middling computer) or `--live`.
- `nature.rail` (`cast/life.ts`, `RAIL`): whoever sits in an armchair of `rooms/furniture.ts` (`caneChair`) lays one forearm along its arm, the hand hanging over the end. Pablo leaned back before, too, but from in front nobody saw it ("have him leaning on the chair, more laid back").
- **A hand that was on its way down jumped back up** from one picture to the next when a word counted just then (`cast/counter.ts`, `Signs.word`; seen in Diego's talk). Now it goes down, and the next sign begins afterwards.
- **Every picture `people_shots.mjs` took before 27 Dec, 6:00 looks worse than the game**: it set the camera anew for each of the pictures the page puts together, and so took away what makes edges smooth (`shaders/steady.ts`): steps along every edge, hair and faces smeared as with a brush. Part of what the owner saw on his page was that. It keeps each picture's small shift now, ends with 96 pictures that nearly stand still, and leaves nobody out who stands before the game's own camera.
- Pictures: `tools/real/people_shots.mjs` waits for the eight in the street, takes the figure that stands there (some are there twice, in a small game of their own, too) and lets everything come to rest before it takes one: a moving head is smeared, for the page puts several pictures together (`--rest=S` waits longer; `THERE`: the learner stands where the picture is taken; `FACE`: from in front).
- **Not touched, for it isn't on his list**: a few smooth patches in photographed clothes (Luis' and Paty's waist, the lower part of Don Héctor's coat and Don Ernesto's shirt).

**Until then: one person after the other got a photo-like head, hair and clothes, out of pictures of an invented adult made with ChatGPT** (the owner, 24 Dec: the drawn portraits only say who
somebody is). How: `heads/README.md`; the numbers read from the pictures: `heads.py`. Nobody is done until ChatGPT gives our picture from the talk 8 of 10 for "could be a real person"
(the photograph itself gets 8.7).

Made that way: Mariana (`mia`), Officer Ramírez (`diaz`), Fernanda (`olivia`), Lucía (`marco_host`), Luis (`marco`), Don Héctor (`okafor`), Valeria (`chloe`), Ricardo (`aaron`), Gloria (`gloria`), Paty (`jessie`),
Don Ernesto (`patel`), Doctora Herrera (`carter`), Oficial Reyes (`reyes`), Itzel (`priya`).
Everybody else still has the older face, hair and clothes; they come next, in the order of the rooms (pictures of Don Chuy, Iván, Ana, Don Arturo, Don Raúl, Emilio, Daniela, Medina, Diego, Doña Lupita, Andrés, Paco, Natalia and Doña Licha are made).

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

## Talks as film (off unless chosen)

**27 Dec: everybody else in Puerto Colibrí, in the style the owner chose** (`?talk=film`): 54 people have their two clips now (Itzel and the 53 in the list in `talkfilm.ts`), each in four files, on average 2.6 MB for a computer and 1.4 MB for a phone; a person's clips are only fetched when one comes near them. All together 227 MB in `public/real/talk/`: they stay out of the private page (`pack_game.mjs`), a website serves them one person at a time. Made the same way for everybody (`README.md`, "The talks as film").
- Who has none yet, for Google's limit for pictures was reached in the night: Oficial Ramírez (`diaz`), Valeria (`chloe`), Don Raúl (`walter`), Andrés (`jake`). Don Rigo and Camila still have the first ones, which look more like photographs. The children get none (no made pictures of children); the aluxes neither, so far.
- Checked: the mouth closed all the time in the listening clip, first and last picture the same (every clip); 120 changes between listening and speaking in finished talks, the nine largest looked at picture by picture: no double faces, no jump. Loose curls: green that shone through them is taken out (`talk_clips.py --curls`). Two listening clips in which lips parted for a moment were closed by hand (`talk_quiet.py`: Diego and Santiago). Four starting pictures came with a collar as wide as the shoulders (Diego, Santiago, Don Chuy, Oficial Torres): drawn together with `talk_collar.py` before the clips were made.
- How large somebody is: `talk_size.py` (a face is as wide and high as faces are). They stand upright in their clips; below the hips their own figure's legs go on. Whoever sits (Doña Carmen on her bench, Doña Toña at the lotería) is shown upright at the height of the eyes they have there.
- Joining in later (Don Arturo, Luis, Gerardo, Pablo, Fátima, Marcos, Agente Medina, Natalia): `talkfilm.mjs` gets as far as that with the words of the situation's own simulations (`sim`), the film changes with whoever speaks.

What was tried first (26 Dec):

`?talk=film` switches it on, `?talk=figure` off (kept in the browser). `src/game/real/talkfilm.ts`: in a talk two short clips of the person stand where the figure is, in the finished picture, one in which they listen and one in which they speak; the figure stays everywhere else. `tools/real/talk_clips.py` cuts the clips out and packs them, `tools/real/README.md` says how they are made.

- **What the owner wants** (17:15, 18:30): not a filmed person cut out of a photograph but a character of a big game's cutscene, a little less like a photograph still, in the light, colours and softness of the room; the same face and clothes as the figure. After two seconds over the shoulder the camera goes to the learner's eyes (`talkcam.ts`, `face`): the person in the middle, from the waist up, twice as large, looking into the lens.
- **Itzel** (19:46, his choice out of two: "I prefer the new version"): the softer one is in the game behind the switch, 2.3 MB for computers, 1.1 MB for phones. It is a mix: shapes, light and surfaces of a picture that was asked to look like our game's own rendering, with 30 % of the fine detail of skin and cloth and half of the single hairs of the more photographic one, softened by 0.85 dots like the room behind her.
- **Don Rigo and Camila** (20:45, the same way): from our own frame with the figure in it, asked for the rendering of Itzel's picture. Don Rigo's head is halfway between two such pictures (one too much like a cartoon, one too much like a photograph), his body the second one, a little softer. 2.8 and 2.7 MB for computers, 1.3 MB each for phones. Don Rigo stands free: below the film his figure's own legs go on (`legs`, `near` in `WHO`), its bare hands are left out. Camila's lap and hands lie behind the table. Astra 6.3 saw all four clips picture by picture and 11 and 13 changes in the finished talks: no mistakes. While the learner sits down (seen from the side) the figure is there, the film begins with the first picture of the talk.
- **A talk begins as smoothly as with the figure** (26 Dec, 21:55): the figure's shaders with the cut and the card's own were made in the first picture of a talk, which stood still for 1.1 seconds. They are made beside the page now as soon as the person is near (`ahead`, with `shaders/warm.ts`); longest picture at the beginning now: Itzel 59, 97 and 161 ms in three runs (without the film 91), Don Rigo 285 ms. (What is left there belongs to every talk: the shader that blurs what is far off, `film.ts`, is made in the second picture.) While the talk runs: 59 pictures a second with the film, 59 without it (Itzel, his Mac, 2764 x 1600 dots), Don Rigo 54 to 56 and 52.
- **The change between listening and speaking**: the clip that comes next waits at a moment that fits (head, eyes and shoulders of every third picture compared beforehand, eyes in every picture), then both are bent into each other for a quarter of a second. Astra 6.3 looks at every clip and at the changes in the finished talk.
- Found on the way, not touched: **with the game's own recordings the lips of the realistic figures don't move in a talk.** Since the game's people act by themselves there, `ch.talking` isn't set any more, and `cast/voice.ts` (`Voice.read`) and `talkcam.ts` (`Cues.read`) wait for it. Repaired, not shared yet: see the top of this page.

## 26 Dec, afternoon: hair, eyes, necks and collars nearer to the photographs

**Marks from ChatGPT** ("could be a real person" / "the same person", each from a new chat): asked strictly: Mariana 7.3 / 8.5, Ramírez 7.0 / 8.3, Fernanda 7.3 / 8.5, Lucía 7.6 / 8.5, Luis 6.7 / 7.8, Ricardo 7.4 / 8.6 (the photograph itself: 8.7 / 9.0); asked plainly: Mariana 8.3 / 8.7, Fernanda 7.6 / 8.5 (the photograph: 9.3 / 9.4). The owner asks for 8: nobody is there when asked strictly.

- **Skin has pores now, and brows have hairs** (`head_fine.py`, new): the portraits a skin is made of were taken in flat light, without any shine, and skin made of them looked like wax. What is fine on a face, pores, small lines, single hairs of the brows and along the forehead, lips, now comes out of the photograph of the talk, dot for dot,
  at seven tenths of its strength (the page adds a grain of its own). The page reads the sheet a step sharper than the card would (`texture2D(…, -.9)`), and the front portrait's own outline is gone from under the jaw (it was a line like the edge of a mask).
- **Eyes**: irises are measured at three places (rim, sides, below) in both pictures and set by that (`steps/irisfit.py`): they were wine red, the film shows no blue under 20. The window in them is weaker, the pink corner smaller, upper lids a third lighter.
- **Hair is the photograph's own**, strand by strand, wherever the photograph of the talk shows it (`hair_relief.py`, `themselves`); a little less golden and shiny than there. Hair that goes behind a shoulder (`HAIR[ID]["behind"]`) lies behind it, with nothing dark under it.
  An ear one sees whole is no longer cut off in steps.
- **Eyes**: the white goes over into the wet corner without an edge, the lashes' roots no longer make a drawn line, irises as brown as in the photographs, the lower lid's edge lies in the brow's shade; light round the eyes only broad and of one colour (`head_light.py`, `lids_even`).
- **Under the chin** the page draws no shade of its own any more for people with a photographed light (`photo.ts`, `neck_`, `gLow`, `gRim`): what looks down there got a quarter of the light a photograph has, more than the sheet of the light can give back, and a soft chin had a dark band or a bright line under it. The same for the lower lid's edge (it was a black line).
  Two rounds of light after that, or the neck is too bright (`head_light.py` says so if it fails now; for an hour it had failed without a word and nothing got lighter or darker).
- **The hairline** keeps the photograph's short single hairs (`hair_roots.py`, `off`): cut off with the rest, hair began with a clean edge like a cap. Upper lashes are longer and lie over the lid, lower ones can be seen.
- **Clothes stand in the photograph's light**: `cloth_light.py` (new) reads after each round where the photograph has them lighter and darker, over a hand's breadth, and `cloth_photo.py` puts that on their picture. The sheet of the light itself (`ID-light.webp`) is one quiet light for clothes: photographed cloth doesn't take it, so it had run to its ends, and the sides of sleeves were purple with pale bands.
- **Lucía's blouse and Luis' shirt** are the ones of the photograph of the talk; below its edge and under her plait the drawn picture goes on, bent and coloured like it (`heads/README.md`, "needs no drawn picture"). `talk=.11` in `CLOTH`: such a picture stays where it is up to 11 cm from the middle and is pushed on to our outline only further out.
- **Necks**: no strip of the photograph's chin under ours (it was a line along the jaw like the edge of a mask); under dark chins the shade is the photograph's. Skin 12 % less orange than the photographs, which come in warm light (`sober`). Dark patches on cheeks, hair that lay there in the photograph, are taken out.
- **Clothes**: the weave goes on over shoulders and sleeves where no photograph shows them (`plainest`; its place are the numbers 10 and 11 in `worn.json`), embroidery keeps its colours (`tones`). What carries a neckline reaches further out if there is no standing collar (it ended in teeth), and stays near the neck under one.
  Collars sit where the photograph of the talk has them (`like`: the same places read in both pictures), narrower ones with `snug`; inside a light collar one sees its cloth in the shade.
- Gold at the ears is gold in the shade, too; badges are brushed, not mirrors, and lie before the cloth.
- New programs: castyoke33, :worn29, :under13(b), castcloth8, photoskin13, :photo11-, castunderglow10, castunder10, castrelief6, photoeye12, castwhite3 (`public/real/shaders*.bin` don't know them yet).
- `heads/steps/`: small tools: clothes cut out of the photograph of the talk itself (nobody has to draw them alone), a collar's strip as a net, pieces of both pictures one above the other.

## 26 Dec, 7:40: the night's round

**Marks from ChatGPT, our picture of the talk beside the target ("could be a real person" / "the same person"), each from a new chat**: Mariana 7.1 to 7.7 / 8.3 to 8.5, Ramírez 7.3 / 8.6, Fernanda 6.4 / 8.0 (before the last cleaning of her skin), Lucía 7.3 / 8.5, Luis 6.4 / 8.3.
The owner asks for 8; nobody is there yet. The same picture can swing by half a point; the photograph itself got 8.7 and 9.0. What it names again and again: hair in too even bundles, eyes a little like glass, skin a little too smooth or orange, stiff collars.

- **Made anew for everybody**: necks and chests are the photograph's own (no hard edges of shade, no more orange than the face), collars stand on a strip of their own with a dark band inside, photographed cloth goes over softly into its own colour on the shoulders (a dark strap goes on, nothing round it turns grey),
  no skin comes through a raised shoulder, freckles of the photograph are taken out of the light (they lay on ours a second time, like dirt), eyes with a soft window in them, fewer and fairer lower lashes, hair lies 14 mm nearer where the photograph shows hair (no cheek or collar through it).
- **Luis has a normal collar now**: the one he had lay on his shoulders like a sailor's.
- Rules for the shaders: `smoothstep` only with rising edges, cuts (`discard`) last, or some graphics cards draw black. Done in `cast.ts` and `cast/`; `folk*.ts`, `person.ts`, `rigo*.ts` still have falling ones.
- New programs: see above. Light sheets are 512 x 1792 where neck and chest are in them.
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

