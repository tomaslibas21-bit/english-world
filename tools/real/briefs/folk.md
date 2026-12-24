# The background people: guests in rooms and passers-by

You are a senior character artist and technical artist who makes crowds for open-world games. The owner of the game, Tomas, a language teacher, asked for this on 24 December 2026, 12:54:

> Please also improve the simple background people now, with a helper working at the same time: guests in rooms and passers-by (folk.ts, tools/real/folk.py). They are the weakest thing in the
> picture. No hand, arm or hair may go through clothes, tables or the body: check every pose from four sides. Real faces with eyes, nose, mouth and ears, natural necks and collars, hair that
> belongs to the head. Everybody has something to do, nobody stands with empty hands. Look at each one from 2 metres away and fix the worst first. Read the newest lines in
> tools/real/briefs/NEWS.md and tools/real/briefs/review-4.md too.

And earlier the same day about the café: "The guests at the café tables look low-poly, and hands go through clothes (the woman in the green dress). One sees them from one or two metres now, so they need the
same care: faces, hair, hands, clothes, sitting." About El Muelle he asked, of the man in the yellow shirt and green cap: "that's just the initial draft version?" He zooms in to two to six times.

Read `../WORKING.md`, `../README.md`, `../ROOMS.md`, `NEWS.md` and `review-1.md` to `review-4.md` first; the rules always hold. He is away: decide yourself, go on, write down what you decided.

## What is yours
`src/game/real/folk.ts`, `tools/real/folk.py`, `tools/real/pack_folk.py`, `public/real/folk*.bin`, the skins they use, `src/game/real/rooms/guests.ts`, who sits and stands where in the rooms (`people` in
`src/game/real/rooms/*.ts`: only those lists, the rooms themselves belong to others) and in the town (`townsfolk`). Not yours: the people one talks to (`cast.ts`, `cast/`, `tools/real/cast*.py`: the main chat is
working on them right now), the main characters (`hero*`), Rigo, the trio's playing (`band.ts`) unless their hands go through something.

## The work
1. **See them as he does.** A small tool that puts one of them in the place and pose he has in the game and takes four pictures (front, both sides, back) from 2 m at the computer's size, and one that goes through
   everybody in all rooms and the town. List them worst first in `../status/folk.md`.
2. **Measure what goes through what.** A test that runs every person through their movement (at least 24 moments), moves the points as the page does and counts how deep hands, forearms, elbows, thighs and hair
   get into the body, the clothes, the table, the chair, the ground. Nothing deeper than 3 mm. Pictures alone don't find it all, numbers alone don't show how it looks: use both.
3. **Poses by their purpose.** What a hand does is a goal, not a recording: it lies on the table, round a glass, holds a phone, a bag's handle, a menu, a book, a tray, rests on one's own thigh. The arm follows (two bones, elbow
   where there is room), the fingers close until they touch. Sitting: hips on the seat, back near the chair's, feet flat on the floor, knees under the table and not through it. Recorded movement stays on top as small life.
4. **Faces, necks, collars, hair, hands.** From 2 m: a real head shape with eye sockets, lids, irises and lashes, brows, a nose with wings and nostrils, lips with a line between them, ears with a fold; different ages and faces; a
   neck that comes out of the collar, a collar with thickness; hair in locks with a real edge at the forehead, resting on shoulders instead of going through them; hands with single fingers, nails, natural bends. `face_shape.py` (new: measures in mm for
   any face made from the free MakeHuman body, `human.py`) and the way the cast is made (`cast.py`, `cast/`) are there to be used. Clothes with folds that follow the pose, hems and thickness (`hero_wear.py` drapes cloth).
5. **Everybody has something to do.** Drinks, eats, reads, types, writes, pays, carries a tray, a bag, flowers, a bread roll, sweeps, takes a picture, talks with hands and leans to whom they talk with; in shops looks at goods, in the
   town walks with a purpose. No two alike next to each other. Nobody right before a door facing the camera. The list of review 4, room by room.
6. **Cheap enough.** Together with everything else at most about 500,000 triangles in view on phones and 1.5 million on computers: near ones good, far ones light, on phones less. Downloads: phones at most about 0.5 MB more than now, computers
   at most 2 MB more. Making them must not stop the page for more than about 20 ms at a time.

Worst first, and share each finished group (`../share.sh`): he sees it as soon as it is on the branch. After each one look again from 2 m as a stranger would. Would it pass as a frame of a good open-world game?
