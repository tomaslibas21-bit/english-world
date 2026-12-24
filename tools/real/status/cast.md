# Everybody else in town (the trio, the people one talks to, the townspeople)

The people one talks to indoors: taken 24 Dec 9:43, on it all day.

**Now (24 Dec, afternoon): one person at a time, each beside their portrait in the game's own talking camera, until a stranger would say it is the
same person. No new people.** Order: Mariana, Lucía, Luis, then everybody else the learner talks to.
- Mariana (`mia`): done. Face by measures in mm, a wide warm smile with a full row of teeth, hoops through her earlobes, soft long curls that lie on
  her shoulders, a blouse and an apron that were cut, sewn and draped over her, one hand round a mug, the other at rest on the counter.
- Everybody has the new faces, eyes, teeth, lamp, stance and hands already. **Their hair and clothes are still the old ones** until their turn comes.

How somebody is made anew (each step has its short list in `cast_people.py`):
1. `cast.py`: body and face; `face=` holds what was measured on the portrait (mm).
2. `cast_pose.mjs`: how they stand in their own room, taken from the page.
3. `cast_wear.py`: clothes draped over them in that very stance (`WEAR`).
4. `cast_hair.py`: long loose hair, hung lock by lock over these clothes (`HAIR`).
5. `room.mjs … "talk": true`: them in the talking camera, beside the portrait.

News item of 24 Dec 12:40 (making them in small pieces, fewer points on phones): taken, comes with the new clothes and hair, which need far less work in the page.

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

## 24 Dec, 23:40: skin from the main characters

`tools/real/face/cast_sheet.py OLD_SKIN.webp`: both bodies come from one mesh, so faces are followed neighbour by neighbour from a point on the cheek and each spot of the cast sheet looks up its colour on the main characters sheets (which come from generated pictures). Brows, hairlines and lids are left out; broad patches count 62 % and are evened to the old mean, so everybody keeps their tone. Computers: 32 + 36 KB instead of 34; phones 7.5 instead of 10.
Hair drawn back (`hair.ts`): along the forehead 1.5 times as many, thinner bands. Grey: `tint` varies half as much from lock to lock.
Open: scalp still shows in the parting of brown and grey braids from above.
