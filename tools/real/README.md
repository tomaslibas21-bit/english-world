# The realistic look ("cinematic" world style): how it is made

Begun on 23 December 2026 with the taxi street and Don Rigo; on the night to the 24th the whole town outdoors, you as a
man or a woman seen from behind, and the townspeople. In the game it is the "Cinematic" option of the trial world styles
(`VITE_WORLD_STYLES=1`, or `?style=cinematic` in `npm run dev`); it is off unless chosen. Indoors, on rides and in the
mini-games the game still draws its usual look. Code: `src/game/real/`. Files it downloads: `public/real/` (the phone
takes the `-s` ones, `rigo.bin`, `hero-man.bin` or `hero-woman.bin`).

| Step | Command (needs `pip install bpy numpy pillow opencv-python scipy oidn`) |
|---|---|
| Sample pages | `npx vite --config tools/real/sample.config.ts`: `/real-sample.html` (bare, for tools) and `/real-page.html` (to walk and talk; copy `voice/` to `public/voice/` first) |
| Clouds | `python3 clouds.py` (with `clouds.c`) |
| Light, after ANY change to a fixed shape | start the sample server, `node export-bake.mjs shapes`, then for each part of town (`east`, `centre`, `west`, `south`, `beach`) `python3 bake.py shapes clouds.f32 z.npy ZONE 2048 40` and `python3 light.py z.npy shapes ../../public/real/light-ZONE.webp` (writes four files: brightness, colour `-c`, and the phone`s `-s`; light_sheet.py says why) |
| Light over the ground, for people and cars | in the repository's folder `npx tsx tools/real/walkmap.ts --open shapes` (notes where there is open ground, or whoever stands by a wall gets the dark inside of the house), then `python3 bake.py shapes clouds.f32 ../../public/real/field.webp field 0 64` |
| Where one can walk, after ANY change to what stands in the town | in the repository's folder `npx tsx tools/real/walkmap.ts` (half a minute, no browser; `--check` only says whether the map still fits), then `npx tsx tools/real/walk_town.ts`: a walker that goes up and down every staircase and to 300 places, and runs at walls |
| Don Rigo | `python3 rigo.py rigo.npz .`, `python3 pack_rigo.py rigo.npz - ../../public/real`, `python3 skin_rigo.py rigo.npz ../../public/real 2048` |
| The learner (man, woman) | `python3 hero_body.py man DIR` (body, face with `hero_face.py`: eyes, lids, lips; how the arms hang), `python3 hero_wear.py man DIR` (cuts, sews and drapes the clothes, 3 to 6 minutes; `ONLY=shirt` one piece, `PARTS=1` only collar, belt and such again), `python3 hero_pack.py man DIR MOCAP_DIR ../../public/real`, `python3 hero_skin.py man DIR ../../public/real 2048`; the same with `woman`. Look at them in `/real-studio.html` (`studio.mjs`) |
| The learner in autumn clothes (Maple Harbor, the English edition) | the same with `SEASON=fall`: `SEASON=fall python3 hero_wear.py man DIR` (the cut is in `hero_fall.py`; a minute), `SEASON=fall python3 hero_pack.py man DIR DIR ../../public/real-en`, then in the repository's folder `SEASON=fall node tools/real/hero_phone.cjs` (what phones draw of it). DIR has to hold the bodies the shared packs were made of (the packer says `not as in the shared file: nothing`). After a new face, body or new steps in `public/real/hero-*.bin` these need packing again: `tests/real-autumn.test.ts` tells. Fabrics, folds, boots and what is left off: `src/editions/en/game/real/maple/dress.ts`, `knit.ts`, `boots.ts`, taken up by `hero-season.ts` |
| What they wear in the water | `MPFB_DATA=… python3 swim_wear.py man DIR` (drapes shorts or suit), `swim_pack.py` (packs `swim-man.bin`), `swim_skin.py` (the skin street clothes hide); how it works in the game: `status/water.md` → `public/real/swim-*` |
| Nayeli's head for the surf lesson, after any new `hero-woman` | `python3 surf_head.py ../../public/real` (a second; needs nothing else) |
| The people into Maple Harbor | `python3 tools/real/take_people.py OTHER_COPY [--dry]`: brings figures, faces, hands and films into another copy of the game that has files of its own under the same names, and keeps what was changed there |
| The townspeople | `python3 cast.py X WORK shared` (once: `WORK/template.npz`), `python3 folk_skin.py WORK ../../public/real/cast ../../public/real` (their skin, once), `python3 folk.py WORK OUT [NAME[:up|:sit] …]` (standing and sitting; who they are: `folk_people.py`; 5 s each, one or two minutes when clothes have to be draped anew: the draped ones stay in `WORK/keep`), `python3 pack_folk.py OUT ../../public/real` (all of them, 2 minutes). Hair, head, hands and shoes always come from the standing one. `folk.py` keeps `thin.mjs` running: it makes the coarser finenesses with meshoptimizer (MIT, in `node_modules` with three's types). `folk_arms.json`: 36 ways people hold their arms, picked by `folk_arms.py` from what `check_folk.ts ROOM --arms=FILE` writes down; skin is kept under the clothes in all of them. Their faces: `python3 folk_heads.py PHOTO_DIR SHEETS_DIR NAME…` (12 s each; before `folk.py`): fits the portrait or the two that `folk_people.py` (`FACES`) names on their body and lays the skin round the head; writes `folk_heads/NAME.npz` and the sheets, which go to `public/real/folk/`. It needs `head_fit.py`, `head_skin.py` and what belongs to them (made for the people one talks to). `REAL_PORT=5202 node tools/real/faces.mjs OUT.jpg [--phone]`: all faces side by side in the same light |
| People in a room, after ANY change to its furniture or to where its guests are | in the repository's folder `npx tsx tools/real/check_folk.ts all --places` (12 s: measures seat, table, cups and chair arms round everybody into `src/game/real/folk/places.json`), then `npx tsx tools/real/check_folk.ts ROOM --moments=24` (no browser: how many millimetres anything of them goes into anything) |
| What makes a room heavy on phones | `npx tsx tools/real/weigh_room.ts ROOM`: triangles by the function that made them, computer and phone |
| Checks after building anything (no browser, seconds) | `npx tsx tools/real/check_hang.ts` (what touches nothing that stands on the ground: things without a support), `npx tsx tools/real/check_back.ts` (surfaces one sees from behind, so looks right through) |
| Checks after moving anything | `python3 check_ground.py shapes` (bare ground), `node check_places.mjs` (people in the air or in the road, things in the roadway) |

A part's light belongs to exactly that part's shapes: after a change in `town/*.ts`, `street.ts` or `buildTrunks`, bake
the parts it touches again, or their surfaces show the wrong light. Leaves, cars and people can change freely.

`light.py` cleans the light with Intel's Open Image Denoise. Its library folder has to be on `LD_LIBRARY_PATH` for that
command only (it breaks `bpy`).

## The code

- `town/`: `plan.ts` (what stands where, taken from the game's own layout), `ground.ts`, `buildings.ts`, `props.ts`,
  `parts.ts`, `signs.ts`, `murals.ts`, `water.ts`, `traffic.ts`, `ways.ts` (the map of where one can walk, unpacked from
  `ways.json`), `solid.ts` (floor, walls, cars and people for whoever walks), `people.ts` (who is outdoors and where they stroll), `litter.ts` (petals, leaves, paper, blown sand).
- `walkable.ts` (works out from any shapes where one can stand and walk; the town's map is made with it beforehand, a room
  is small enough to do it when it opens), `view.ts` (what the camera must not go through).
- `kit.ts` (shapes and where their light lies), `materials.ts`, `surfaces.ts`, `light.ts` (sun, sky, film curve),
  `stage.ts` (puts it together; shadows), `plants.ts`, `foliage.ts` (leaves drawn on one sheet), `taxi.ts` (all cars).
- Faces, skin, ears, hands, hair, clothes and embroidery of the people one talks to come from pictures made with ChatGPT in the owner's Chrome: invented adults, no real person
  (`public/real/cast/*-face|-ear|-zone|-light|-locks|-worn|-sewn.webp`, `hands-*.webp`, `cloth-*.webp`; how: `heads/README.md`; tools: `head_fit.py`, `head_skin.py`, `ear.py`, `hand_skin.py`,
  `cloth_sheet.py`, `moment.mjs`, `head_light.py`, `light_line.py`, `hair_relief.py`, `hair_drawn.py` (the same hair on a drawn head), `hair_roots.py`, `hair_strip.py`, `sheet4.py`, `moustache.py`, `smoother.py`, `skin_warm.py` (very light skin stays skin-coloured where a photograph was in shade), `cloth_photo.py`, `worn_low.py`, `worn_fill.py`, `sewn_sheet.py`, `film.py`). Eighteen of these heads are after pictures from the first pictures of their own talk films, made in the owner's account with Google's Nano Banana 3: in Gemini `jordan`, `russo`, `walter`, `frank`; in Flow `priya`, `nina`, `chloe`, `jessie`, `gloria`, `reyes`, `nora`, `kate`, `paul`, `emily`, `emma`, `carter`, `lucy`, `dot`: invented adults, too. People who live only in Maple Harbor (`tina`, `hana`, `earl`, `cashier`, who is Marcus, and nineteen whose files are called `mh_…`) are after pictures made there in the same way, from the words, colours and drawn portraits of that town: invented adults, not made after anybody.
- `cast.ts` and `cast/` (those one talks to indoors: one method, and what is different from person to person in `cast/people.ts` and
  `tools/real/cast_people.py`; how to look at them: the head of `sample/cast.ts`), `rooms/talkers.ts` (puts them into the rooms).
  Their tools: `cast.py` (bodies; faces by measures: `face_shape.py`; what a smile is: `cast_moods.py`), `skin_cast.py`, `cast_pose.mjs` (how they stand
  in their room), `cast_wear.py` (clothes draped over them in that stance), `cast_hair.py` (long hair hung over the clothes), `cast_body.py` (shared).
- `person.ts` (skin, hair, eyes, clothes), `rigo.ts`, `hero.ts`, `folk.ts` and `folk/` (townspeople: `shape.ts` unpacks them, `look.ts` is their surface, `doing.ts` what their hands
  do, `deeds.ts` who does what where nothing is said, `things.ts` what they hold, `places.json` what stands round them), `play.ts` (walking, camera,
  talk shots), `air.ts` (birds, sounds), `street-life.ts` (music, voices, cars going by), `band.ts` (the trio under the
  kiosk: tune, instruments, hands; the tune is made up here).
- `life/`: the small life: animals, wind in cloth, smoke, a kite, a fountain, bicycles, a rowing boat (`status/town-life*.md`; the animals' shapes: `python3 life.py ../../public/real`).
- `cinematic.ts`: the switch in the game. `sample/`: the page to try it on.

## Where things come from

- The interface's letters are Atkinson Hyperlegible Next, its digits Figtree (`public/real/fonts/next*.woff2`): SIL Open Font License, free in products that are sold; the licences lie beside them.
- Bodies, face shapes, expressions and bones start from the MakeHuman / MPFB base mesh and its shape targets: CC0 (free
  for any use, no credit needed).
- The two main characters' faces (`public/real/hero-*-face*.webp`, and the shape of their heads) are worked out by `tools/real/face/` from pictures that
  a picture generator made for this game: two people who do not exist. The finder of face points used for it is MediaPipe's face mesh (Apache 2.0);
  it only runs when a head is made, nothing of it is in the game.
- The talks as film (`public/real/talk/`, off unless chosen: `?talk=film`): the grown-ups one talks to in Puerto Colibrí, and, of Maple Harbor, Tina, Hana, Earl, Marcus and seventeen who look different from their namesakes (`mh_…`), not the children. A picture of each, upright (Doña Toña and Doña Carmen sitting) before one flat colour, made with Google's Nano Banana 3 after our own figure in
  our own game (and, for the way it is drawn, after Itzel's picture, the version the owner chose), and two clips from that picture made with Google Flow (Omni 1.2 Flash) in the owner's account: one in which they listen, one in which they speak. Invented adults, no real people.
  `tools/real/talk_clips.py` cuts the clips out, packs them and works out how one goes over into the other (`--curls` for loose curls the ground shines through), `talk_size.py` writes down how large they are in their clips (metres a dot, by the width and height of the face), `talk_even.py` spreads out a small jump inside a clip, `talk_quiet.py` closes lips that part in a listening clip, `talk_collar.py` draws a collar together that came out far too wide in the picture a clip begins with, `talk_figure.py` gives a grown woman a fuller figure in the picture her clips begin with (the twenty women with new films of 30 December; their pictures were asked for in Flow in clothes of a fitted cut, Nano Banana 3), `talk_half.py` makes a film out of clips in the small size (Sofía, Mariana), `talk_badge.py` takes the letters off a name badge (both games show the same film);
  `talkfilm.ts` shows them; `tools/real/talkfilm.mjs … --film` films a whole talk. Somebody new: both clips packed, the name in the list in `talkfilm.ts`.
- Walks and the way people stand, talk and sit: CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu. Free for
  any use, also in products that are sold; the recordings themselves may not be sold as they are. BVH files:
  github.com/una-dinosauria/cmu-mocap (B. Hahne's conversion). Taken from it for single moments of the two main characters
  (`tools/real/takes.py` cuts them, `hero-takes.ts` holds them): braking 127_17; turning round 143_42; the leap 127_26; the gym's jumping jacks 14_14 and squats 86_08 (`tools/real/takes_gym.py`, `games/gym-takes.ts`). Setting off was measured from 143_03 and 143_42.
- Everything else (town, cars, plants, surfaces, clouds, light, clothes, hair, skin, murals, signs, sounds, music) is made by the code
  here. Shop names, advertisements and murals are invented.
- The land on the world map in the post office: Natural Earth (naturalearthdata.com), public domain.
- `voice/` is a stand-in for the sample page only, spoken by Kokoro-82M (Apache 2.0). The game uses the recorded voices.
